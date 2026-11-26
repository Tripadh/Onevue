import UnifiedProfile from "../../models/UnifiedProfile";
import StudentProfile from "../../models/StudentProfile";
import { migrateV1ProfileToV2 } from "./versioning";
import type { DomainType, CompleteProfile } from "./types";

type Owner = { _id: unknown; name?: string; email?: string; username?: string; identity?: string };

function safeUsername(value: unknown, fallback: string): string {
  const candidate = String(value || "").toLowerCase().trim().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  return candidate || fallback;
}

/**
 * Resolve the authenticated owner's Phase 3 profile. Student accounts created
 * before UnifiedProfile was introduced are projected through the existing V1
 * migration so preview and selection still use the canonical Phase 3 -> 4 -> 5
 * pipeline. The projection is owner scoped and is never persisted or published.
 */
export async function loadOwnerCompleteProfile(owner: Owner, usernameOverride?: string): Promise<CompleteProfile | null> {
  const userId = String(owner._id);
  const unified = await UnifiedProfile.findOne({ userId }).lean();
  if (unified) {
    return { ...unified, userId, shared: { ...unified.shared, visibility: unified.profileVisibility } } as unknown as CompleteProfile;
  }

  if (String(owner.identity || "").toLowerCase() !== "student") return null;
  const legacy = await StudentProfile.findOne({ userId: owner._id }).lean() as any;
  if (!legacy) return null;

  const fallbackUsername = safeUsername(owner.username || owner.email?.split("@")[0], `student-${userId.slice(-8)}`);
  const username = safeUsername(usernameOverride || legacy.username || fallbackUsername, fallbackUsername);
  const location = {
    city: legacy.city || legacy.contacts?.city || "",
    state: legacy.state || legacy.contacts?.state || "",
    country: legacy.country || legacy.contacts?.country || "",
  };
  const flatLegacyProfile = {
    userId,
    username,
    domain: "student" as DomainType,
    fullName: legacy.preferredName || owner.name || "",
    displayName: legacy.preferredName || owner.name || "",
    headline: legacy.headline || "",
    bio: legacy.bio || "",
    photo: legacy.profilePhoto ? { url: legacy.profilePhoto } : undefined,
    email: legacy.contacts?.email || owner.email || "",
    phone: legacy.contacts?.phone || "",
    location,
    website: legacy.contacts?.portfolio || "",
    socialLinks: (Array.isArray(legacy.links) ? legacy.links : []).map((link: any) => ({ platform: link.platform, url: link.url, label: link.username })),
    skills: Array.isArray(legacy.skills) ? legacy.skills.map((skill: any) => ({ id: skill.id, name: skill.name, category: skill.category, level: skill.level })) : [],
    education: Array.isArray(legacy.education) ? legacy.education : [],
    projects: Array.isArray(legacy.projects) ? legacy.projects : [],
    certifications: Array.isArray(legacy.credentials) ? legacy.credentials.map((credential: any) => ({ ...credential, name: credential.title, issueYear: credential.issueDate })) : [],
    createdAt: legacy.createdAt,
  };

  return migrateV1ProfileToV2(flatLegacyProfile, userId, username, "student");
}
