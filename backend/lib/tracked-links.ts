export const TRACKED_LINK_ALIAS = /^[a-z0-9][a-z0-9_-]{2,63}$/;

export function normalizeAlias(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const alias = value.trim().toLowerCase();
  return TRACKED_LINK_ALIAS.test(alias) ? alias : null;
}

export function normalizeDestination(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 2048) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function createGeneratedAlias(): string {
  return `link-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}
