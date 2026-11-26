const SOCIAL_HOSTS: Record<string, readonly string[]> = {
  instagram: ["instagram.com", "www.instagram.com"],
  discord: ["discord.com", "www.discord.com", "discord.gg"],
  github: ["github.com", "www.github.com"],
  x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
  youtube: ["youtube.com", "www.youtube.com", "youtu.be", "www.youtu.be"],
  twitch: ["twitch.tv", "www.twitch.tv"],
  spotify: ["open.spotify.com"],
  linkedin: ["linkedin.com", "www.linkedin.com"],
};

export function isSafePersonalUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value) return typeof value === "string";
  if (/[\u0000-\u0020]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}

export function isValidPersonalSocialLink(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  if (typeof row.url !== "string" || !row.url || !isSafePersonalUrl(row.url)) return false;
  if (row.provider === "custom") return true;
  if (typeof row.provider !== "string" || !SOCIAL_HOSTS[row.provider]) return false;
  try { return SOCIAL_HOSTS[row.provider].includes(new URL(row.url).hostname.toLowerCase()); }
  catch { return false; }
}

export function containsUnsafePersonalUrl(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsUnsafePersonalUrl);
  if (!value || typeof value !== "object") return false;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (key === "url" && child !== undefined && !isSafePersonalUrl(child)) return true;
    if (containsUnsafePersonalUrl(child)) return true;
  }
  return false;
}

export function containsUnsafePersonalProperty(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsUnsafePersonalProperty);
  if (!value || typeof value !== "object") return false;
  return Object.entries(value as Record<string, unknown>).some(([key, child]) =>
    key === "__proto__" || key === "constructor" || key === "prototype" || containsUnsafePersonalProperty(child)
  );
}

export function isValidPersonalMediaList(value: unknown): boolean {
  if (!Array.isArray(value) || value.length > 40) return false;
  return value.every((item) => {
    if (!item || typeof item !== "object") return false;
    const row = item as Record<string, unknown>;
    if (row.type === "image") return true;
    if (row.type === "youtube") return typeof row.providerId === "string" && /^[A-Za-z0-9_-]{11}$/.test(row.providerId);
    if (row.type === "spotify") return typeof row.providerId === "string" && /^(track|album|playlist|episode):[A-Za-z0-9]+$/.test(row.providerId);
    return false;
  });
}
