/**
 * OneVue Template Compatibility Resolver
 * Deterministic capability-based matching engine for profile-to-template binding.
 */

import { DomainType, CompleteProfile } from "../profile-architecture/types";
import {
  TemplateManifest,
  CompatibilityReport,
  CompatibilityIssue,
} from "./types";

export const CANONICAL_DOMAINS: readonly DomainType[] = [
  "student",
  "professional",
  "freelancer",
  "creator",
  "business",
];

export const DOMAIN_ALIASES: Record<string, DomainType> = {
  creative: "creator",
  developer: "professional",
  enterprise: "business",
};

/**
 * Normalizes domain strings and handles legacy aliases (e.g. "creative" -> "creator").
 * Returns undefined if domain is completely unknown.
 */
export function normalizeDomain(rawDomain: string): DomainType | undefined {
  const lower = String(rawDomain || "").toLowerCase().trim();
  if (CANONICAL_DOMAINS.includes(lower as DomainType)) {
    return lower as DomainType;
  }
  if (DOMAIN_ALIASES[lower]) {
    return DOMAIN_ALIASES[lower];
  }
  return undefined;
}

export class TemplateCompatibilityResolver {
  /**
   * Evaluates deterministic compatibility between a profile and a template manifest.
   */
  static evaluate(
    profile: CompleteProfile | any,
    manifest: TemplateManifest
  ): CompatibilityReport {
    const fatalErrors: CompatibilityIssue[] = [];
    const warnings: CompatibilityIssue[] = [];
    const missingRequiredFields: string[] = [];
    const missingOptionalFields: string[] = [];
    const unsupportedCapabilities: string[] = [];

    let score = 100;

    const rawDomain = profile?.domain;
    const profileDomain = normalizeDomain(rawDomain);

    if (!profileDomain) {
      fatalErrors.push({
        code: "INVALID_PROFILE_DOMAIN",
        message: `Profile domain '${rawDomain}' is not a valid OneVue domain. Allowed domains: ${CANONICAL_DOMAINS.join(", ")}`,
        severity: "fatal",
      });
      return {
        templateId: manifest.id,
        domain: String(rawDomain || "unknown"),
        isCompatible: false,
        score: 0,
        fatalErrors,
        warnings,
        missingRequiredFields,
        missingOptionalFields,
        unsupportedCapabilities,
        evaluatedAt: new Date().toISOString(),
      };
    }

    const templateSupportedDomains = (manifest.supportedDomains || [])
      .map(normalizeDomain)
      .filter((d): d is DomainType => Boolean(d));

    // 1. Check for domain aliases in manifest
    const hasLegacyAlias = (manifest.supportedDomains || []).some(
      (d) => String(d).toLowerCase().trim() === "creative"
    );
    if (hasLegacyAlias) {
      warnings.push({
        code: "DOMAIN_ALIAS_NORMALIZED",
        message: "Manifest declared legacy domain 'creative' which was normalized to 'creator'.",
        severity: "warning",
      });
    }

    // 2. Evaluate Domain Compatibility
    const isDomainDirectlySupported = templateSupportedDomains.includes(profileDomain);
    const isUniversal = Boolean(manifest.isUniversal);

    if (!isDomainDirectlySupported && !isUniversal) {
      fatalErrors.push({
        code: "UNSUPPORTED_DOMAIN",
        message: `Template '${manifest.id}' does not support domain '${profileDomain}'. Supported: ${manifest.supportedDomains?.join(", ")}`,
        severity: "fatal",
      });
      score -= 50;
    } else if (!isDomainDirectlySupported && isUniversal) {
      warnings.push({
        code: "UNIVERSAL_FALLBACK_DOMAIN",
        message: `Template '${manifest.id}' is universal and will adapt domain '${profileDomain}' through normalized sections.`,
        severity: "warning",
      });
      score -= 5;
    }

    // 3. Evaluate Required Profile Fields
    const requiredFields = manifest.requiredProfileFields || [];
    for (const field of requiredFields) {
      const hasField = checkProfileField(profile, field);
      if (!hasField) {
        missingRequiredFields.push(field);
        fatalErrors.push({
          code: "MISSING_REQUIRED_FIELD",
          field,
          message: `Required profile field '${field}' is missing or empty.`,
          severity: "fatal",
        });
        score -= 25;
      }
    }

    // 4. Evaluate Optional Profile Fields (Non-fatal)
    const optionalFields = manifest.optionalProfileFields || [];
    for (const field of optionalFields) {
      const hasField = checkProfileField(profile, field);
      if (!hasField) {
        missingOptionalFields.push(field);
        warnings.push({
          code: "OPTIONAL_FIELD_ABSENT",
          field,
          message: `Optional profile field '${field}' is not populated. Template will hide or preserve undefined.`,
          severity: "warning",
        });
        score -= 3;
      }
    }

    // 5. Evaluate Capabilities (e.g. required media)
    if (manifest.capabilities?.imageUploads?.avatar && !hasAvatar(profile)) {
      warnings.push({
        code: "AVATAR_RECOMMENDED",
        capability: "imageUploads.avatar",
        message: `Template '${manifest.id}' features avatar display, but profile avatar is missing. Fallback initials avatar will be generated.`,
        severity: "warning",
      });
      score -= 5;
    }

    const finalScore = Math.max(0, Math.min(100, score));
    const isCompatible = fatalErrors.length === 0 && finalScore >= 50;

    return {
      templateId: manifest.id,
      domain: profileDomain,
      isCompatible,
      score: finalScore,
      fatalErrors,
      warnings,
      missingRequiredFields,
      missingOptionalFields,
      unsupportedCapabilities,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

function checkProfileField(profile: any, fieldName: string): boolean {
  if (!profile || typeof profile !== "object") return false;
  const shared = profile.shared || {};
  const contact = shared.contact || {};

  switch (fieldName.toLowerCase()) {
    case "fullname":
    case "name":
      return Boolean(shared.fullName && String(shared.fullName).trim().length > 0);

    case "headline":
    case "title":
      return Boolean(shared.headline && String(shared.headline).trim().length > 0);

    case "shortbio":
    case "bio":
    case "biography":
    case "abouttext":
      return Boolean((shared.biography || shared.bio) && String(shared.biography || shared.bio).trim().length > 0);

    case "contactemail":
    case "email": {
      const emailVal = contact.email || shared.contactEmail || shared.email;
      return Boolean(emailVal && String(emailVal).trim().length > 0);
    }

    case "location": {
      const locVal = contact.location || shared.contactLocation || shared.location;
      if (!locVal) return false;
      if (typeof locVal === "string") return locVal.trim().length > 0;
      return Boolean(locVal.city || locVal.country);
    }

    case "sociallinks":
      return (
        (Array.isArray(contact.socialLinks) && contact.socialLinks.length > 0) ||
        (Array.isArray(shared.socialLinks) && shared.socialLinks.length > 0)
      );

    case "skills": {
      const domainData = profile.domainData || profile.domainProfile || {};
      return (
        (Array.isArray(shared.skills) && shared.skills.length > 0) ||
        (Array.isArray(domainData.skills) && domainData.skills.length > 0)
      );
    }

    case "avatar":
    case "avatarurl":
    case "photo":
      return hasAvatar(profile);

    case "projects": {
      const d = profile.domainData || profile.domainProfile || {};
      return Array.isArray(d.projects) && d.projects.length > 0;
    }

    case "experience": {
      const d = profile.domainData || profile.domainProfile || {};
      return Array.isArray(d.experience) && d.experience.length > 0;
    }

    case "education": {
      const d = profile.domainData || profile.domainProfile || {};
      return Array.isArray(d.education) && d.education.length > 0;
    }

    case "services": {
      const d = profile.domainData || profile.domainProfile || {};
      return Array.isArray(d.services) && d.services.length > 0;
    }

    default:
      // General path check
      return hasDeepProperty(profile, fieldName);
  }
}

function hasAvatar(profile: any): boolean {
  const shared = profile?.shared || {};
  return Boolean(
    (shared.avatar && shared.avatar.url) ||
    (shared.photo && shared.photo.url) ||
    shared.avatarUrl
  );
}

function hasDeepProperty(obj: any, path: string): boolean {
  if (!obj) return false;
  const parts = path.split(".");
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return false;
    cur = cur[part];
  }
  return cur !== undefined && cur !== null && cur !== "";
}

