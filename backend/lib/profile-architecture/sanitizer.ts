/**
 * OneVue Public Profile Sanitizer
 * Enforces field-level privacy and strips internal database/storage keys.
 */

import { CompleteProfile, SharedProfile } from "./types";

export interface PublicSanitizedProfile {
  schemaVersion: "2.0";
  username: string;
  domain: CompleteProfile["domain"];
  userId?: never;
  shared: {
    fullName: string;
    displayName: string;
    headline: string;
    biography: string;
    avatarUrl?: string;
    coverPhotoUrl?: string;
    photo?: { url: string; alt?: string };
    contact: {
      email?: string;
      phone?: string;
      location?: string;
      website?: string;
      socialLinks: Array<{ platform: string; url: string; label?: string }>;
    };
    skills: Array<{ name: string; category?: string; level?: number; icon?: string }>;
    languages: Array<{ language: string; proficiency: string }>;
  };
  domainData: Record<string, unknown>;
  domainProfile?: Record<string, unknown>;
  seo: SharedProfile["seo"];
}

export class PrivateProfileError extends Error {
  constructor(username: string) {
    super(`Profile for user '${username}' is private.`);
    this.name = "PrivateProfileError";
  }
}

export function sanitizeProfileForPublic(profile: any, context: "public" | "owner-preview" = "public"): any {
  if (!profile || typeof profile !== "object") {
    throw new Error("Invalid profile provided for sanitization");
  }

  const shared = profile.shared || {};
  const visibility = shared.visibility || profile.profileVisibility || {};
  const contact = shared.contact || {};

  // Check profile status
  const profileStatus = visibility.profileStatus || (visibility.public === false ? "private" : "public");
  if (context === "public" && profileStatus === "private") {
    throw new PrivateProfileError(profile.username || "unknown");
  }

  const contactVis = contact.visibility || visibility;
  const isEmailPublic = context === "owner-preview" || contactVis.email === "public";
  const isPhonePublic = context === "owner-preview" || contactVis.phone === "public";

  let cleanLocation: any = undefined;
  if (contact.location) {
    if (typeof contact.location === "object") {
      cleanLocation = {
        city: contact.location.city,
        state: contact.location.state,
        country: contact.location.country,
        remote: contact.location.remote,
      };
    } else {
      cleanLocation = String(contact.location);
    }
  }

  const cleanContact: any = {
    email: isEmailPublic ? contact.email : undefined,
    phone: isPhonePublic ? contact.phone : undefined,
    location: cleanLocation,
    website: contact.website,
    socialLinks: (contact.socialLinks || shared.socialLinks || []).map((s: any) => ({
      platform: s.platform,
      url: s.url,
      label: s.label || s.handle,
    })),
  };

  const domainData = profile.domainData || profile.domainProfile || {};
  const cleanDomainData = deepSanitizeDomain(domainData, context);

  const seo = shared.seo || {};

  const isAvatarPrivate =
    context === "public" &&
    (shared.avatar?.visibility === "private" ||
      shared.avatar?.isPrivate === true ||
      shared.photo?.visibility === "private" ||
      shared.photo?.isPrivate === true);

  const isCoverPrivate =
    context === "public" &&
    (shared.coverPhoto?.visibility === "private" ||
      shared.coverPhoto?.isPrivate === true ||
      shared.cover?.visibility === "private" ||
      shared.cover?.isPrivate === true);

  const photoUrl = isAvatarPrivate ? undefined : shared.avatar?.url || shared.photo?.url;
  const coverUrl = isCoverPrivate ? undefined : shared.coverPhoto?.url || shared.cover?.url;

  return {
    schemaVersion: "2.0",
    username: profile.username || "",
    domain: profile.domain || "student",
    shared: {
      fullName: shared.fullName || "",
      displayName: shared.displayName || shared.fullName || "",
      headline: shared.headline || "",
      biography: shared.biography || shared.bio || "",
      avatarUrl: photoUrl,
      coverPhotoUrl: coverUrl,
      photo: photoUrl ? { url: photoUrl, alt: shared.photo?.alt || shared.avatar?.altText || "Photo" } : undefined,
      visibility: {
        email: isEmailPublic ? "public" : "private",
        phone: isPhonePublic ? "public" : "private",
        profileStatus: profileStatus as any,
      },
      contact: cleanContact,
      skills: (shared.skills || []).map((sk: any) => ({
        name: typeof sk === "string" ? sk : sk.name,
        category: sk.category,
        level: sk.level || sk.yearsOfExperience,
        icon: sk.icon,
      })),
      languages: (shared.languages || []).map((l: any) => ({
        language: typeof l === "string" ? l : l.language,
        proficiency: l.proficiency,
      })),
    },
    domainData: cleanDomainData,
    domainProfile: cleanDomainData,
    seo: {
      title: seo.title || `${shared.fullName || profile.username} | OneVue Portfolio`,
      description: seo.description || shared.headline || `Personal portfolio of ${shared.fullName || profile.username}`,
      ogImage: seo.ogImage || photoUrl,
    },
  };
}

const INTERNAL_KEYS = new Set([
  "_id",
  "userId",
  "__v",
  "assetId",
  "storageKey",
  "documentStorageKey",
  "registrationNumber",
  "key",
]);

function deepSanitizeDomain(val: unknown, context: "public" | "owner-preview" = "public"): any {
  if (Array.isArray(val)) {
    return val
      .map((item) => deepSanitizeDomain(item, context))
      .filter((x) => x !== null && x !== undefined);
  }
  if (!val || typeof val !== "object") {
    return val;
  }
  const obj = val as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const [k, v] of Object.entries(obj)) {
    if (context === "public" && INTERNAL_KEYS.has(k)) continue;
    // Strip draft records only in public context
    if (context === "public" && k === "isDraft" && v === true) return null;
    out[k] = deepSanitizeDomain(v, context);
  }
  return out;
}
