/**
 * Media handling for the local prototype.
 *
 * Media uploaded here is **session-only**. It lives in a browser object URL,
 * which dies when the page reloads. Nothing pretends to be a permanent
 * upload: `isSessionObjectUrl` lets the editor say so plainly.
 *
 * The real backend will store media and hand back a URL. Everything below is
 * written so that swapping `createMediaObjectUrl` for a storage call is the
 * only change needed.
 */

export type MediaKind = 'image' | 'video' | 'audio';

export interface MediaPolicy {
  label: string;
  maxBytes: number;
  mimeTypes: string[];
  extensions: string[];
}

export const MEDIA_POLICIES: Record<MediaKind, MediaPolicy> = {
  image: {
    label: 'JPEG, PNG, WebP or GIF up to 8 MB',
    maxBytes: 8 * 1024 * 1024,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
  },
  video: {
    label: 'MP4 or WebM up to 24 MB',
    maxBytes: 24 * 1024 * 1024,
    mimeTypes: ['video/mp4', 'video/webm'],
    extensions: ['mp4', 'webm'],
  },
  audio: {
    label: 'MP3, M4A, OGG or WAV up to 10 MB',
    maxBytes: 10 * 1024 * 1024,
    mimeTypes: [
      'audio/mpeg',
      'audio/mp3',
      'audio/mp4',
      'audio/x-m4a',
      'audio/m4a',
      'audio/ogg',
      'audio/wav',
      'audio/x-wav',
    ],
    extensions: ['mp3', 'm4a', 'ogg', 'wav'],
  },
};

const liveObjectUrls = new Set<string>();

/** True when the URL is a browser object URL and therefore session-only. */
export function isSessionObjectUrl(url: string): boolean {
  return typeof url === 'string' && url.startsWith('blob:');
}

/**
 * Create a session object URL for a file and track it for cleanup.
 * The caller is responsible for calling `revokeMediaObjectUrl` when the
 * asset is replaced.
 */
export function createMediaObjectUrl(file: File): string {
  const url = URL.createObjectURL(file);
  liveObjectUrls.add(url);
  return url;
}

/** Release a single object URL. Safe to call with a URL we do not own. */
export function revokeMediaObjectUrl(url: string | null | undefined): void {
  if (!url || !liveObjectUrls.has(url)) return;
  URL.revokeObjectURL(url);
  liveObjectUrls.delete(url);
}

/** Release every object URL this module created. */
export function revokeAllMediaObjectUrls(): void {
  liveObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  liveObjectUrls.clear();
}

/** How many object URLs are currently live. Used by the editor's status line. */
export function liveMediaCount(): number {
  return liveObjectUrls.size;
}

/**
 * Validate a file against a media policy.
 * Returns an empty string when the file is acceptable.
 */
export function validateMediaFile(file: File, kind: MediaKind): string {
  const policy = MEDIA_POLICIES[kind];
  if (!file) return 'Choose a file.';
  if (file.size <= 0) return 'That file is empty.';

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const typeOk = policy.mimeTypes.includes(file.type);
  const extensionOk = policy.extensions.includes(extension);

  if (!typeOk && !extensionOk) return `That file type is not supported. Use ${policy.label}.`;
  if (file.size > policy.maxBytes) return `That file is too large. Use ${policy.label}.`;
  return '';
}

/** Human-readable file size. */
export function describeFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  const rounded = exponent === 0 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${units[exponent]}`;
}

/**
 * Strip session-only media URLs out of a state object before it is written
 * to `localStorage`. A blob URL that survives a reload would resolve to
 * nothing, so it is removed rather than stored.
 */
export function stripSessionMedia<T>(state: T): T {
  return JSON.parse(
    JSON.stringify(state, (_key, value) => (isSessionObjectUrl(value) ? '' : value)),
  ) as T;
}
