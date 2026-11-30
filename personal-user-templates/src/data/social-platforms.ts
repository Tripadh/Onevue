/**
 * Social platform catalogue.
 *
 * Brand marks are inline SVG on a 24-unit grid sized at `1em` and filled with
 * `currentColor` — the treatment measured on guns.lol, and the reason the row
 * can be recoloured by the theme rather than shipping one icon set per
 * platform colour.
 *
 * The path data is vendored in `brand-paths.ts` (extracted from `simple-icons`,
 * MIT). Platforms with no brand mark fall back to a Lucide glyph.
 */

import { BRAND_PATHS } from './brand-paths';

export interface SocialPlatform {
  /** Stable key stored on the link. */
  key: string;
  label: string;
  /** SVG path data, when the platform has a brand mark. */
  path?: string;
  /** Brand colour, used for the editor's swatch only. */
  color: string;
  /** Hostnames that resolve to this platform. */
  hosts: string[];
  /** True for platforms that are not social networks (email, website). */
  generic?: boolean;
}

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { key: 'github', label: 'GitHub', path: BRAND_PATHS.github, color: '#fafafa', hosts: ['github.com'] },
  { key: 'gitlab', label: 'GitLab', path: BRAND_PATHS.gitlab, color: '#fc6d26', hosts: ['gitlab.com'] },
  { key: 'gitea', label: 'Gitea', path: BRAND_PATHS.gitea, color: '#609926', hosts: ['gitea.com', 'codeberg.org'] },
  { key: 'instagram', label: 'Instagram', path: BRAND_PATHS.instagram, color: '#e4405f', hosts: ['instagram.com'] },
  { key: 'x', label: 'X', path: BRAND_PATHS.x, color: '#fafafa', hosts: ['x.com', 'twitter.com'] },
  { key: 'discord', label: 'Discord', path: BRAND_PATHS.discord, color: '#5865f2', hosts: ['discord.com', 'discord.gg', 'discordapp.com'] },
  { key: 'youtube', label: 'YouTube', path: BRAND_PATHS.youtube, color: '#ff0000', hosts: ['youtube.com', 'youtu.be'] },
  { key: 'youtubemusic', label: 'YouTube Music', path: BRAND_PATHS.youtubemusic, color: '#ff0000', hosts: ['music.youtube.com'] },
  { key: 'twitch', label: 'Twitch', path: BRAND_PATHS.twitch, color: '#9146ff', hosts: ['twitch.tv'] },
  { key: 'tiktok', label: 'TikTok', path: BRAND_PATHS.tiktok, color: '#fafafa', hosts: ['tiktok.com'] },
  { key: 'reddit', label: 'Reddit', path: BRAND_PATHS.reddit, color: '#ff4500', hosts: ['reddit.com'] },
  { key: 'spotify', label: 'Spotify', path: BRAND_PATHS.spotify, color: '#1db954', hosts: ['spotify.com'] },
  { key: 'applemusic', label: 'Apple Music', path: BRAND_PATHS.applemusic, color: '#fa243c', hosts: ['music.apple.com'] },
  { key: 'soundcloud', label: 'SoundCloud', path: BRAND_PATHS.soundcloud, color: '#ff5500', hosts: ['soundcloud.com'] },
  { key: 'mixcloud', label: 'Mixcloud', path: BRAND_PATHS.mixcloud, color: '#5000ff', hosts: ['mixcloud.com'] },
  { key: 'bandcamp', label: 'Bandcamp', path: BRAND_PATHS.bandcamp, color: '#629aa9', hosts: ['bandcamp.com'] },
  { key: 'lastdotfm', label: 'Last.fm', path: BRAND_PATHS.lastdotfm, color: '#b32029', hosts: ['last.fm'] },
  { key: 'vimeo', label: 'Vimeo', path: BRAND_PATHS.vimeo, color: '#1ab7ea', hosts: ['vimeo.com'] },
  { key: 'telegram', label: 'Telegram', path: BRAND_PATHS.telegram, color: '#26a5e4', hosts: ['t.me', 'telegram.me', 'telegram.org'] },
  { key: 'signal', label: 'Signal', path: BRAND_PATHS.signal, color: '#3a76f0', hosts: ['signal.org'] },
  { key: 'facebook', label: 'Facebook', path: BRAND_PATHS.facebook, color: '#1877f2', hosts: ['facebook.com', 'fb.com'] },
  { key: 'pinterest', label: 'Pinterest', path: BRAND_PATHS.pinterest, color: '#e60023', hosts: ['pinterest.com'] },
  { key: 'bluesky', label: 'Bluesky', path: BRAND_PATHS.bluesky, color: '#0085ff', hosts: ['bsky.app'] },
  { key: 'snapchat', label: 'Snapchat', path: BRAND_PATHS.snapchat, color: '#fcfd00', hosts: ['snapchat.com'] },
  { key: 'threads', label: 'Threads', path: BRAND_PATHS.threads, color: '#fafafa', hosts: ['threads.net'] },
  { key: 'mastodon', label: 'Mastodon', path: BRAND_PATHS.mastodon, color: '#6364ff', hosts: ['mastodon.social', 'mastodon.online'] },
  { key: 'kofi', label: 'Ko-fi', path: BRAND_PATHS.kofi, color: '#ff5f5f', hosts: ['ko-fi.com'] },
  { key: 'patreon', label: 'Patreon', path: BRAND_PATHS.patreon, color: '#f96854', hosts: ['patreon.com'] },
  { key: 'paypal', label: 'PayPal', path: BRAND_PATHS.paypal, color: '#003087', hosts: ['paypal.com'] },
  { key: 'buymeacoffee', label: 'Buy Me a Coffee', color: '#ffdd00', hosts: ['buymeacoffee.com'] },
  { key: 'substack', label: 'Substack', path: BRAND_PATHS.substack, color: '#ff6719', hosts: ['substack.com'] },
  { key: 'medium', label: 'Medium', path: BRAND_PATHS.medium, color: '#fafafa', hosts: ['medium.com'] },
  { key: 'dribbble', label: 'Dribbble', path: BRAND_PATHS.dribbble, color: '#ea4c89', hosts: ['dribbble.com'] },
  { key: 'behance', label: 'Behance', path: BRAND_PATHS.behance, color: '#1769ff', hosts: ['behance.net'] },
  { key: 'figma', label: 'Figma', path: BRAND_PATHS.figma, color: '#f24e1e', hosts: ['figma.com'] },
  { key: 'notion', label: 'Notion', path: BRAND_PATHS.notion, color: '#fafafa', hosts: ['notion.so', 'notion.site'] },
  { key: 'obsidian', label: 'Obsidian', path: BRAND_PATHS.obsidian, color: '#7c3aed', hosts: ['obsidian.md'] },
  { key: 'trello', label: 'Trello', path: BRAND_PATHS.trello, color: '#0079bf', hosts: ['trello.com'] },
  { key: 'bilibili', label: 'Bilibili', path: BRAND_PATHS.bilibili, color: '#fb7299', hosts: ['bilibili.com'] },
  { key: 'sinaweibo', label: 'Weibo', path: BRAND_PATHS.sinaweibo, color: '#e6162d', hosts: ['weibo.com'] },
  { key: 'steam', label: 'Steam', path: BRAND_PATHS.steam, color: '#66c0f4', hosts: ['steampowered.com', 'steamcommunity.com'] },
  { key: 'linktree', label: 'Linktree', path: BRAND_PATHS.linktree, color: '#39e36f', hosts: ['linktr.ee'] },
  { key: 'chrome', label: 'Chrome', path: BRAND_PATHS.googlechrome, color: '#4285f4', hosts: [] },
  { key: 'firefox', label: 'Firefox', path: BRAND_PATHS.firefox, color: '#ff7139', hosts: [] },
  { key: 'deno', label: 'Deno', path: BRAND_PATHS.deno, color: '#70ffaf', hosts: [] },
  { key: 'email', label: 'Email', color: '#fafafa', hosts: [], generic: true },
  { key: 'website', label: 'Website', color: '#fafafa', hosts: [], generic: true },
  { key: 'link', label: 'Link', color: '#fafafa', hosts: [], generic: true },
];

const BY_KEY = new Map(SOCIAL_PLATFORMS.map((platform) => [platform.key, platform]));

/** Look up a platform definition by key. */
export function getSocialPlatform(key: string): SocialPlatform | null {
  return BY_KEY.get(key) || null;
}

/**
 * Find the platform whose host list matches, longest hostname first so
 * `music.youtube.com` beats `youtube.com`.
 */
export function findPlatformByHost(hostname: string): SocialPlatform | null {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  const matches = SOCIAL_PLATFORMS.filter((platform) =>
    platform.hosts.some((candidate) => host === candidate || host.endsWith(`.${candidate}`)),
  );
  if (!matches.length) return null;
  matches.sort(
    (a, b) =>
      Math.max(...b.hosts.map((h) => h.length)) - Math.max(...a.hosts.map((h) => h.length)),
  );
  return matches[0];
}
