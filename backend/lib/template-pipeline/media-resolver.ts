/**
 * OneVue Media Resolution Interface
 * Manages asset resolution, deterministic SVG initials fallbacks, aspect ratios, and privacy stripping.
 */

import { MediaReference } from "../profile-architecture/types";
import { MediaResolutionOptions, ResolvedMedia } from "./types";
import { Transforms } from "./field-mapping";

export class MediaResolver {
  /**
   * Resolves a user avatar with deterministic SVG initials fallback if missing.
   */
  static resolveAvatar(
    rawAvatar: MediaReference | any,
    userName: string,
    options: MediaResolutionOptions = {}
  ): ResolvedMedia {
    const isPrivate = rawAvatar?.visibility === "private" || rawAvatar?.isPrivate === true;
    const candidateUrl = options.context === "public" && isPrivate ? undefined : extractUrl(rawAvatar);

    if (candidateUrl) {
      return {
        url: candidateUrl,
        alt: rawAvatar?.altText || rawAvatar?.alt || `${userName}'s avatar`,
        width: typeof rawAvatar?.width === "number" ? rawAvatar.width : options.avatarDimension || 256,
        height: typeof rawAvatar?.height === "number" ? rawAvatar.height : options.avatarDimension || 256,
        isFallback: false,
      };
    }

    // Generate deterministic initials SVG fallback
    const initials = Transforms.initials(userName);
    const accentColor = options.defaultAccentColor || "#2563eb";
    const svgUrl = generateInitialsSvgDataUri(initials, accentColor);

    return {
      url: svgUrl,
      alt: `${userName}'s initials (${initials})`,
      width: options.avatarDimension || 256,
      height: options.avatarDimension || 256,
      isFallback: true,
      initials,
    };
  }

  /**
   * Resolves a cover photo. Returns undefined if missing or private in public context.
   */
  static resolveCoverPhoto(
    rawCover: MediaReference | any,
    userName: string,
    options: MediaResolutionOptions = {}
  ): ResolvedMedia | undefined {
    const isPrivate = rawCover?.visibility === "private" || rawCover?.isPrivate === true;
    if (options.context === "public" && isPrivate) return undefined;

    const candidateUrl = extractUrl(rawCover);
    if (!candidateUrl) return undefined;

    return {
      url: candidateUrl,
      alt: rawCover?.altText || rawCover?.alt || `${userName}'s cover photo`,
      width: typeof rawCover?.width === "number" ? rawCover.width : 1200,
      height: typeof rawCover?.height === "number" ? rawCover.height : 400,
      isFallback: false,
    };
  }

  /**
   * Resolves a project thumbnail or content image. Returns undefined if missing or private in public context.
   */
  static resolveContentImage(
    rawMedia: MediaReference | any,
    fallbackAlt: string,
    options: MediaResolutionOptions = {}
  ): ResolvedMedia | undefined {
    const isPrivate = rawMedia?.visibility === "private" || rawMedia?.isPrivate === true;
    if (options.context === "public" && isPrivate) return undefined;

    const candidateUrl = extractUrl(rawMedia);
    if (!candidateUrl) return undefined;

    return {
      url: candidateUrl,
      alt: rawMedia?.altText || rawMedia?.alt || fallbackAlt,
      width: typeof rawMedia?.width === "number" ? rawMedia.width : undefined,
      height: typeof rawMedia?.height === "number" ? rawMedia.height : undefined,
      isFallback: false,
    };
  }

  /**
   * Resolves an array of gallery images, filtering out broken, empty, or private references.
   */
  static resolveGallery(
    gallery: any[],
    baseAlt: string,
    options: MediaResolutionOptions = {}
  ): ResolvedMedia[] {
    if (!Array.isArray(gallery)) return [];

    return gallery
      .map((item, idx) =>
        MediaResolver.resolveContentImage(item, `${baseAlt} image ${idx + 1}`, options)
      )
      .filter((resolved): resolved is ResolvedMedia => Boolean(resolved));
  }
}

function extractUrl(media: any): string | undefined {
  if (!media) return undefined;
  if (typeof media === "string") {
    return Transforms.urlOrUndefined(media);
  }
  if (typeof media === "object" && typeof media.url === "string") {
    return Transforms.urlOrUndefined(media.url);
  }
  return undefined;
}

/**
 * Creates an inline SVG Data URI containing the initials on an elegant gradient/accent background.
 */
export function generateInitialsSvgDataUri(
  initials: string,
  backgroundColor: string,
  textColor = "#ffffff"
): string {
  const safeInitials = (initials || "OV").slice(0, 3).toUpperCase();
  const safeBg = isValidHexColor(backgroundColor) ? backgroundColor : "#2563eb";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <rect width="256" height="256" fill="${safeBg}" rx="128"/>
  <text x="128" y="160" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="96" font-weight="700" fill="${textColor}" text-anchor="middle">${safeInitials}</text>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function isValidHexColor(hex: string): boolean {
  return /^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/.test(hex);
}

