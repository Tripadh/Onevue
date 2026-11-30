/**
 * Validation helpers shared by the editor and the templates.
 *
 * These mirror the server-side checks conceptually, but the browser is never
 * the authority — the backend revalidates everything.
 */

import { findPlatformByHost } from '../data/social-platforms';

export interface UrlValidation {
  ok: boolean;
  message: string;
  /** A URL safe to put in an `href`. Empty when invalid. */
  href: string;
}

/**
 * Normalise a user-typed link into an absolute https URL.
 * A bare `github.com/x` becomes `https://github.com/x`.
 */
export function normalizeUrl(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed;
  if (/^(mailto|tel):/i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

/** Schemes a profile link may use. Everything else is rejected. */
const ALLOWED_SCHEMES = ['http', 'https', 'mailto', 'tel'];

/**
 * Validate a social link.
 *
 * `javascript:`, `data:` and every other scheme are rejected outright — they
 * are the classic way a profile page turns into a script injection vector.
 */
export function validateSocialUrl(input: string): UrlValidation {
  const trimmed = (input || '').trim();
  if (!trimmed) return { ok: false, message: 'Enter a URL.', href: '' };

  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed)?.[1]?.toLowerCase();
  if (scheme && !ALLOWED_SCHEMES.includes(scheme)) {
    return {
      ok: false,
      message: 'Only http, https, mailto and tel links are allowed.',
      href: '',
    };
  }

  if (scheme === 'mailto' || scheme === 'tel') {
    return { ok: true, message: 'Link looks good.', href: trimmed };
  }

  const candidate = normalizeUrl(trimmed);
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, message: 'That does not look like a valid URL.', href: '' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      message: 'Only http, https, mailto and tel links are allowed.',
      href: '',
    };
  }
  if (!parsed.hostname.includes('.')) {
    return { ok: false, message: 'Enter a full domain, e.g. github.com/you.', href: '' };
  }

  const known = findPlatformByHost(parsed.hostname) !== null;

  return {
    ok: true,
    message: known ? 'Link looks good.' : 'Link is valid but not a recognised platform.',
    href: parsed.toString(),
  };
}

/** Guess the platform key from a URL. Falls back to `link`. */
export function detectPlatform(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(normalizeUrl(url));
  } catch {
    return 'link';
  }
  return findPlatformByHost(parsed.hostname)?.key ?? 'link';
}

/** Username rules: 3–24 characters, letters, digits, `_` and `-`. */
export function validateUsername(input: string): UrlValidation {
  const trimmed = (input || '').trim();
  if (trimmed.length < 3) return { ok: false, message: 'Use at least 3 characters.', href: '' };
  if (trimmed.length > 24) return { ok: false, message: 'Use at most 24 characters.', href: '' };
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return { ok: false, message: 'Use letters, numbers, underscores and dashes only.', href: '' };
  }
  return { ok: true, message: 'Username is available.', href: trimmed };
}

/** Clamp a number into a range. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Thousands-separated integer, e.g. `231,779`. */
export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('en-US');
}

/** Compact count for tight spaces, e.g. `98.2K`. */
export function formatCompactCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value < 1000) return String(Math.round(value));
  if (value < 1_000_000) {
    const thousands = value / 1000;
    return `${thousands >= 100 ? Math.round(thousands) : Math.round(thousands * 10) / 10}K`;
  }
  const millions = value / 1_000_000;
  return `${millions >= 100 ? Math.round(millions) : Math.round(millions * 10) / 10}M`;
}

/** `m:ss` from a duration in seconds. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const remainder = whole % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
}

/**
 * Relative luminance of a hex colour, used to pick a readable foreground
 * when the appearance theme mode is `auto`.
 */
export function hexLuminance(hex: string): number {
  const match = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec((hex || '').trim());
  if (!match) return 0;
  let value = match[1];
  if (value.length === 3) {
    value = value
      .split('')
      .map((char) => char + char)
      .join('');
  }
  const red = parseInt(value.slice(0, 2), 16) / 255;
  const green = parseInt(value.slice(2, 4), 16) / 255;
  const blue = parseInt(value.slice(4, 6), 16) / 255;
  const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

/** True when a hex colour reads as light. */
export function isLightColor(hex: string): boolean {
  return hexLuminance(hex) > 0.45;
}
