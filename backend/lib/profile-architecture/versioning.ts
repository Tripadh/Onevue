/**
 * OneVue Profile Versioning & Migration Engine
 * Ensures backward compatibility across schema iterations.
 */

import { CompleteProfile, DomainType } from "./types";
import { generateStableRecordId } from "./repeatable";

export function isV2Profile(doc: Record<string, unknown>): boolean {
  return doc.schemaVersion === "2.0";
}

export function migrateV1ProfileToV2(
  raw: Record<string, unknown>,
  userId: string,
  username: string,
  domain: DomainType
): CompleteProfile {
  if (isV2Profile(raw)) {
    return raw as unknown as CompleteProfile;
  }

  const rawDomain = (domain || raw.domain || raw.identity || "student") as DomainType;

  // Handle migration from legacy flat models (e.g. StudentProfile v1)
  const shared: CompleteProfile["shared"] = {
    fullName: String(raw.fullName || raw.name || "OneVue User").trim(),
    displayName: raw.displayName ? String(raw.displayName).trim() : undefined,
    headline: String(raw.headline || raw.title || "").trim(),
    biography: String(raw.biography || raw.bio || raw.about || "").trim(),
    avatar: raw.profilePhotoKey || raw.photo
      ? {
          assetId: String(raw.profilePhotoKey || "photo_legacy"),
          url: typeof raw.photo === "object" && raw.photo && (raw.photo as any).url
            ? (raw.photo as any).url
            : `/api/assets/${raw.profilePhotoKey || "photo"}`,
          altText: "Profile Photo",
          mimeType: "image/jpeg",
          sizeBytes: 0,
        }
      : undefined,
    contact: {
      email: String(raw.email || "user@onevue.id").trim(),
      phone: raw.phone ? String(raw.phone).trim() : undefined,
      location: typeof raw.location === "object" && raw.location !== null
        ? [(raw.location as any).city, (raw.location as any).state, (raw.location as any).country].filter(Boolean).join(", ")
        : raw.location ? String(raw.location).trim() : undefined,
      website: raw.website ? String(raw.website).trim() : undefined,
      socialLinks: migrateSocialLinks(raw.socialLinks || raw.socialMediaLinks),
      visibility: {
        email: "private",
        phone: "private",
        location: "public",
        profileStatus: "public",
      },
    } as any,
    skills: migrateSkills(raw.skills || raw.skillsList),
    languages: [],
    visibility: {
      email: "private",
      phone: "private",
      profileStatus: "public",
    },
    seo: {
      title: `${String(raw.fullName || raw.name || "OneVue User")} - Portfolio`,
      description: String(raw.headline || raw.bio || ""),
    },
  };

  const domainData = migrateDomainData(raw, rawDomain);

  return {
    schemaVersion: "2.0",
    userId: String(userId || raw.userId || raw.id || "usr_migrated"),
    username: String(username || raw.username || "user").toLowerCase().trim(),
    domain: rawDomain,
    shared,
    domainData,
    domainProfile: domainData,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as any as CompleteProfile;
}

export function migrateV1ToV2(
  raw: Record<string, unknown>,
  domain?: DomainType
): CompleteProfile {
  return migrateV1ProfileToV2(
    raw,
    String(raw.userId || raw.id || "usr_migrated"),
    String(raw.username || "user"),
    (domain || raw.domain || raw.identity || "student") as DomainType
  );
}

function migrateSocialLinks(raw: unknown): CompleteProfile["shared"]["contact"]["socialLinks"] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => ({
    id: generateStableRecordId("soc"),
    platform: typeof item === "string" ? "other" : (item.platform || "other"),
    url: typeof item === "string" ? item : (item.url || ""),
    label: typeof item === "object" && item ? item.label || item.handle : undefined,
  }));
}

function migrateSkills(raw: unknown): CompleteProfile["shared"]["skills"] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    if (typeof item === "string") {
      return {
        id: generateStableRecordId("sk"),
        name: item.trim(),
        category: "General",
        level: 75,
      };
    }
    return {
      id: item.id || generateStableRecordId("sk"),
      name: String(item.name || item.title || "Skill").trim(),
      category: item.category ? String(item.category).trim() : undefined,
      level: typeof item.level === "number" ? item.level : 75,
      icon: item.icon ? String(item.icon).trim() : undefined,
    };
  });
}

function migrateDomainData(raw: Record<string, unknown>, domain: DomainType): any {
  switch (domain) {
    case "student":
      return {
        domain: "student",
        education: Array.isArray(raw.education)
          ? raw.education.map((e: any) => ({
              id: e.id || generateStableRecordId("edu"),
              institution: String(e.institution || e.school || "University"),
              degree: String(e.degree || "Bachelor of Science"),
              fieldOfStudy: String(e.fieldOfStudy || e.major || "Computer Science"),
              startYear: e.startYear ? Number(e.startYear) : 2020,
              endYear: e.endYear ? Number(e.endYear) : 2024,
              gpa: e.gpa ? String(e.gpa) : undefined,
              honors: Array.isArray(e.honors) ? e.honors : [],
            }))
          : [],
        projects: Array.isArray(raw.projects)
          ? raw.projects.map((p: any) => ({
              id: p.id || generateStableRecordId("proj"),
              title: String(p.title || p.name || "Project"),
              description: String(p.description || p.summary || ""),
              tags: Array.isArray(p.tags || p.technologies) ? p.tags || p.technologies : [],
              liveUrl: p.liveUrl || p.url,
              repoUrl: p.repoUrl || p.githubUrl,
              featured: Boolean(p.featured),
            }))
          : [],
        certifications: Array.isArray(raw.certifications)
          ? raw.certifications.map((c: any) => ({
              id: c.id || generateStableRecordId("cert"),
              name: String(c.name || c.title || "Certification"),
              issuer: String(c.issuer || ""),
              issueYear: c.issueYear ? Number(c.issueYear) : 2023,
            }))
          : [],
        research: [],
        extracurriculars: [],
      };

    case "professional":
      return {
        domain: "professional",
        experience: Array.isArray(raw.experience)
          ? raw.experience.map((exp: any) => ({
              id: exp.id || generateStableRecordId("exp"),
              companyName: String(exp.companyName || exp.company || "Company"),
              roleTitle: String(exp.roleTitle || exp.role || exp.title || "Role"),
              employmentType: exp.employmentType || "full-time",
              startDate: String(exp.startDate || "2020-01"),
              endDate: exp.endDate ? String(exp.endDate) : undefined,
              isCurrent: Boolean(exp.isCurrent || exp.current),
              responsibilities: Array.isArray(exp.responsibilities || exp.highlights)
                ? exp.responsibilities || exp.highlights
                : [],
              technologies: Array.isArray(exp.technologies) ? exp.technologies : [],
            }))
          : [],
        projects: Array.isArray(raw.projects)
          ? raw.projects.map((p: any) => ({
              id: p.id || generateStableRecordId("proj"),
              title: String(p.title || p.name || "Project"),
              role: p.role,
              description: String(p.description || ""),
            }))
          : [],
        careerAchievements: [],
        education: [],
        certifications: [],
        publications: [],
        patents: [],
      };

    case "freelancer":
      return {
        domain: "freelancer",
        services: Array.isArray(raw.services)
          ? raw.services.map((s: any) => ({
              id: s.id || generateStableRecordId("srv"),
              title: String(s.title || "Service"),
              shortDescription: String(s.description || s.shortDescription || ""),
              deliverables: Array.isArray(s.deliverables) ? s.deliverables : [],
              pricing: s.pricing,
            }))
          : [],
        caseStudies: Array.isArray(raw.caseStudies || raw.portfolio)
          ? ((raw.caseStudies || raw.portfolio) as any[]).map((cs: any) => ({
              id: cs.id || generateStableRecordId("cs"),
              clientName: String(cs.client || cs.clientName || "Client"),
              projectTitle: String(cs.title || cs.projectTitle || "Project"),
              challenge: String(cs.challenge || ""),
              solution: String(cs.solution || cs.outcome || ""),
              results: String(cs.results || cs.outcome || ""),
              tags: Array.isArray(cs.tags) ? cs.tags : [],
            }))
          : [],
        testimonials: [],
        availability: {
          status: "available_now",
          workPreference: "remote_only",
        },
      };

    case "creator":
      return {
        domain: "creator",
        primaryNiche: String(raw.niche || "Content Creation"),
        contentChannels: Array.isArray(raw.channels)
          ? raw.channels.map((ch: any) => ({
              id: ch.id || generateStableRecordId("ch"),
              platform: ch.platform || "youtube",
              channelName: ch.handle || ch.channelName || "Channel",
              channelUrl: ch.url || "",
              subscriberCount: ch.followers || ch.subscriberCount,
            }))
          : [],
        featuredContent: [],
        brandCollaborations: [],
        gearList: Array.isArray(raw.equipment)
          ? raw.equipment.map((eq: any) => ({
              id: eq.id || generateStableRecordId("gear"),
              category: eq.category || "Gear",
              itemName: eq.name || eq.itemName || "Item",
            }))
          : [],
      };

    case "business":
      return {
        domain: "business",
        companyInfo: {
          legalName: String((raw.companyInfo as any)?.legalName || raw.companyName || "My Business"),
          brandName: String((raw.companyInfo as any)?.brandName || raw.companyName || "My Business"),
          tagline: String((raw.companyInfo as any)?.tagline || ""),
          industry: String((raw.companyInfo as any)?.industry || "Technology"),
        },
        productsOrServices: Array.isArray(raw.products)
          ? raw.products.map((pr: any) => ({
              id: pr.id || generateStableRecordId("prod"),
              name: String(pr.name || "Product"),
              description: String(pr.description || ""),
              productUrl: pr.url,
            }))
          : [],
        teamMembers: Array.isArray(raw.teamMembers)
          ? raw.teamMembers.map((tm: any) => ({
              id: tm.id || generateStableRecordId("tm"),
              name: String(tm.name || "Team Member"),
              role: String(tm.role || "Role"),
              isLeadership: true,
            }))
          : [],
        clientLogos: [],
      };
  }
}

export interface CompletenessReport {
  score: number; // 0 to 100
  level: "incomplete" | "basic" | "good" | "complete";
  missingFields: string[];
  missingRequired: string[];
  missingRecommended: string[];
  breakdown: {
    identity: number;
    contact: number;
    skills: number;
    domain: number;
  };
}

export function evaluateProfileCompleteness(profile: any): CompletenessReport {
  const missingRequired: string[] = [];
  const missingRecommended: string[] = [];
  const missingFields: string[] = [];

  const breakdown = {
    identity: 0,
    contact: 0,
    skills: 0,
    domain: 0,
  };

  const shared = profile.shared || {};
  const contact = shared.contact || {};
  const domainData = profile.domainData || profile.domainProfile || {};

  // Identity checks (up to 35 points)
  if (shared.fullName) {
    breakdown.identity += 15;
  } else {
    missingRequired.push("Full Name");
    missingFields.push("shared.fullName");
  }

  if (shared.headline) {
    breakdown.identity += 10;
  } else {
    missingRequired.push("Headline");
    missingFields.push("shared.headline");
  }

  if (shared.biography || shared.bio) {
    breakdown.identity += 10;
  } else {
    missingRecommended.push("Biography");
    missingFields.push("shared.bio");
  }

  if (shared.avatar || shared.photo) {
    breakdown.identity += 10;
  } else {
    missingRecommended.push("Photo");
    missingFields.push("shared.photo");
  }

  // Contact checks (up to 20 points)
  if (contact.email) {
    breakdown.contact += 10;
  } else {
    missingRequired.push("Email");
    missingFields.push("shared.contact.email");
  }

  if (contact.website || contact.location) {
    breakdown.contact += 5;
  }

  if (Array.isArray(contact.socialLinks) && contact.socialLinks.length > 0) {
    breakdown.contact += 5;
  } else if (Array.isArray(shared.socialLinks) && shared.socialLinks.length > 0) {
    breakdown.contact += 5;
  }

  // Skills checks (up to 15 points)
  if (Array.isArray(shared.skills) && shared.skills.length > 0) {
    breakdown.skills += 15;
  } else {
    missingRecommended.push("Skills");
    missingFields.push("shared.skills");
  }

  // Domain checks (up to 30 points)
  const d = domainData as any;
  const domain = profile.domain || "student";

  if (domain === "student") {
    if (Array.isArray(d.education) && d.education.length > 0) {
      breakdown.domain += 15;
    } else {
      missingRecommended.push("Education");
      missingFields.push("domainProfile.education");
    }
    if (Array.isArray(d.projects) && d.projects.length > 0) {
      breakdown.domain += 15;
    } else {
      missingRecommended.push("Projects");
      missingFields.push("domainProfile.projects");
    }
  } else if (domain === "professional") {
    if (Array.isArray(d.experience) && d.experience.length > 0) {
      breakdown.domain += 15;
    } else {
      missingRecommended.push("Experience");
      missingFields.push("domainProfile.experience");
    }
    if (Array.isArray(d.projects) && d.projects.length > 0) {
      breakdown.domain += 15;
    }
  } else if (domain === "freelancer") {
    if (Array.isArray(d.services) && d.services.length > 0) {
      breakdown.domain += 15;
    } else {
      missingRecommended.push("Services");
      missingFields.push("domainProfile.services");
    }
    if (Array.isArray(d.caseStudies || d.portfolio) && (d.caseStudies || d.portfolio).length > 0) {
      breakdown.domain += 15;
    }
  } else if (domain === "creator") {
    if (Array.isArray(d.channels || d.contentChannels) && (d.channels || d.contentChannels).length > 0) {
      breakdown.domain += 15;
    }
    if (Array.isArray(d.featuredContent) && d.featuredContent.length > 0) {
      breakdown.domain += 15;
    }
  } else if (domain === "business") {
    if (d.companyInfo?.legalName || d.companyInfo?.brandName) {
      breakdown.domain += 15;
    }
    if (Array.isArray(d.productsOrServices || d.products) && (d.productsOrServices || d.products).length > 0) {
      breakdown.domain += 15;
    }
  }

  const rawScore = breakdown.identity + breakdown.contact + breakdown.skills + breakdown.domain;
  const score = Math.min(100, Math.max(0, rawScore));

  let level: CompletenessReport["level"] = "incomplete";
  if (score >= 85) level = "complete";
  else if (score >= 60) level = "good";
  else if (score >= 40) level = "basic";

  return {
    score,
    level,
    missingFields,
    missingRequired,
    missingRecommended,
    breakdown,
  };
}

export const calculateCompleteness = evaluateProfileCompleteness;
