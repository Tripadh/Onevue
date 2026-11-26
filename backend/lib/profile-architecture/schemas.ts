/**
 * OneVue Profile Validation Schemas
 * Pure TypeScript runtime schema validator with strict error reporting.
 */

import {
  DomainType,
  SharedProfile,
  StudentProfileExtension,
  ProfessionalProfileExtension,
  FreelancerProfileExtension,
  CreatorProfileExtension,
  BusinessProfileExtension,
  CompleteProfile,
  MediaReference,
  SocialLink,
  SkillItem,
  LanguageItem,
  VisibilitySettings,
} from "./types";
import { generateStableRecordId, isValidStableRecordId } from "./repeatable";

export class ValidationError extends Error {
  field: string;
  code: string;

  constructor(field: string, message: string, code = "INVALID_FIELD") {
    super(`Validation failed for '${field}': ${message}`);
    this.name = "ValidationError";
    this.field = field;
    this.code = code;
  }
}

export interface ValidationResult<T> {
  valid: boolean;
  errors: Array<{ field: string; message: string; code?: string }>;
  sanitized: T;
}

/* ========================================================================== */
/* PRIMITIVE VALIDATORS                                                       */
/* ========================================================================== */

export function isValidEmail(email: unknown): boolean {
  if (typeof email !== "string") return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(
    email.trim()
  );
}

export function isValidUrl(url: unknown): boolean {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidDateString(date: unknown): boolean {
  if (typeof date !== "string") return false;
  const trimmed = date.trim();
  // Supports YYYY, YYYY-MM, YYYY-MM-DD, or ISO 8601
  return /^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01])(?:T.*)?)?)?$/.test(trimmed);
}

export function isValidYear(year: unknown): boolean {
  return typeof year === "number" && !isNaN(year) && year >= 1950 && year <= 2100;
}

/* ========================================================================== */
/* MEDIA REFERENCE VALIDATOR                                                  */
/* ========================================================================== */

export function validateMediaReference(raw: unknown, field: string): MediaReference | undefined {
  if (!raw) return undefined;
  if (typeof raw !== "object" || Array.isArray(raw)) return undefined;

  const obj = raw as Record<string, unknown>;
  const url = typeof obj.url === "string" ? obj.url.trim() : "";
  if (!url) return undefined;

  return {
    assetId: typeof obj.assetId === "string" ? obj.assetId.trim() : "asset_default",
    url,
    altText: typeof obj.altText === "string" ? obj.altText.trim() : typeof obj.alt === "string" ? obj.alt.trim() : "",
    mimeType: typeof obj.mimeType === "string" ? obj.mimeType.trim() : "image/jpeg",
    sizeBytes: typeof obj.sizeBytes === "number" ? obj.sizeBytes : 0,
    width: typeof obj.width === "number" ? obj.width : undefined,
    height: typeof obj.height === "number" ? obj.height : undefined,
  };
}

/* ========================================================================== */
/* SHARED PROFILE SCHEMA VALIDATOR                                            */
/* ========================================================================== */

export function validateSharedProfile(raw: unknown): ValidationResult<SharedProfile> {
  const errors: Array<{ field: string; message: string; code?: string }> = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      valid: false,
      errors: [{ field: "shared", message: "Shared profile must be an object", code: "TYPE_ERROR" }],
      sanitized: {} as SharedProfile,
    };
  }

  const obj = raw as Record<string, unknown>;

  const fullName = typeof obj.fullName === "string" ? obj.fullName.trim() : "";
  if (!fullName) {
    errors.push({ field: "fullName", message: "Full name is required", code: "REQUIRED_FIELD" });
  }

  const headline = typeof obj.headline === "string" ? obj.headline.trim() : "";
  if (!headline) {
    errors.push({ field: "headline", message: "Headline is required", code: "REQUIRED_FIELD" });
  }

  const displayName = typeof obj.displayName === "string" ? obj.displayName.trim() : undefined;
  const biography = typeof obj.biography === "string" ? obj.biography.trim() : typeof obj.bio === "string" ? (obj.bio as string).trim() : "";

  const avatar = validateMediaReference(obj.avatar || obj.photo, "shared.avatar");
  const coverPhoto = validateMediaReference(obj.coverPhoto || obj.cover, "shared.coverPhoto");

  // Contact
  const contactObj = (obj.contact || {}) as Record<string, unknown>;
  const email = typeof contactObj.email === "string" ? contactObj.email.trim() : "";
  if (!email || !isValidEmail(email)) {
    errors.push({ field: "contact.email", message: "A valid contact email is required", code: "INVALID_EMAIL" });
  }

  const phone = typeof contactObj.phone === "string" ? contactObj.phone.trim() : undefined;
  const website = typeof contactObj.website === "string" ? contactObj.website.trim() : undefined;
  if (website && !isValidUrl(website)) {
    errors.push({ field: "contact.website", message: "Website must be a valid URL", code: "INVALID_URL" });
  }

  let location: any = undefined;
  if (contactObj.location) {
    if (typeof contactObj.location === "object") {
      location = contactObj.location;
    } else {
      location = String(contactObj.location).trim();
    }
  }

  // Social Links
  const rawSocial = Array.isArray(contactObj.socialLinks)
    ? contactObj.socialLinks
    : Array.isArray(obj.socialLinks)
    ? (obj.socialLinks as any[])
    : [];
  const socialLinks: SocialLink[] = rawSocial.map((s: any) => ({
    id: s.id && isValidStableRecordId(s.id) ? s.id : generateStableRecordId("soc"),
    platform: s.platform || "other",
    url: String(s.url || "").trim(),
    label: s.label || s.handle ? String(s.label || s.handle).trim() : undefined,
  }));

  // Skills
  const rawSkills = Array.isArray(obj.skills) ? obj.skills : [];
  const skills: any[] = rawSkills.map((sk: any) => {
    if (typeof sk === "string") {
      return {
        id: generateStableRecordId("sk"),
        name: sk.trim(),
        category: "General",
        proficiency: "intermediate",
      };
    }
    return {
      id: sk.id && isValidStableRecordId(sk.id) ? sk.id : generateStableRecordId("sk"),
      name: String(sk.name || "").trim(),
      category: sk.category ? String(sk.category).trim() : "General",
      proficiency: sk.proficiency || "intermediate",
      level: typeof sk.level === "number" ? sk.level : undefined,
      yearsOfExperience: typeof sk.yearsOfExperience === "number" ? sk.yearsOfExperience : undefined,
      icon: sk.icon ? String(sk.icon).trim() : undefined,
      order: typeof sk.order === "number" ? sk.order : 0,
    };
  });

  // Languages
  const rawLangs = Array.isArray(obj.languages) ? obj.languages : [];
  const languages: any[] = rawLangs.map((l: any) => ({
    id: l.id && isValidStableRecordId(l.id) ? l.id : generateStableRecordId("lang"),
    language: typeof l === "string" ? l.trim() : String(l.language || "").trim(),
    proficiency: l.proficiency || "conversational",
    order: typeof l.order === "number" ? l.order : 0,
  }));

  // Visibility
  const rawVis = (obj.visibility || contactObj.visibility || {}) as Record<string, unknown>;
  const visibility: any = {
    email: rawVis.email === "public" ? "public" : "private",
    phone: rawVis.phone === "public" ? "public" : "private",
    location: rawVis.location === "private" ? "private" : "public",
    profileStatus: rawVis.profileStatus || "public",
  };

  // SEO
  const rawSeo = (obj.seo || {}) as Record<string, unknown>;
  const seo = {
    title: typeof rawSeo.title === "string" ? rawSeo.title.trim() : "",
    description: typeof rawSeo.description === "string" ? rawSeo.description.trim() : "",
    keywords: Array.isArray(rawSeo.keywords) ? rawSeo.keywords.map(String) : [],
    ogImage: typeof rawSeo.ogImage === "string" ? rawSeo.ogImage.trim() : "",
  };

  const sanitized: any = {
    fullName,
    displayName: displayName || fullName,
    headline,
    biography,
    bio: biography,
    avatar,
    photo: avatar ? { url: avatar.url, alt: avatar.altText } : undefined,
    coverPhoto,
    cover: coverPhoto ? { url: coverPhoto.url, alt: coverPhoto.altText } : undefined,
    contact: {
      email,
      phone,
      location,
      website,
      socialLinks,
      visibility,
    },
    skills,
    languages,
    socialLinks,
    visibility,
    seo,
  };

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

/* ========================================================================== */
/* DOMAIN EXTENSION VALIDATORS                                                */
/* ========================================================================== */

export function validateStudentProfile(raw: unknown): ValidationResult<any> {
  const errors: Array<{ field: string; message: string; code?: string }> = [];
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      errors: [{ field: "domainProfile", message: "Student data must be an object", code: "TYPE_ERROR" }],
      sanitized: { domain: "student", education: [], projects: [], certifications: [] },
    };
  }

  const obj = raw as Record<string, unknown>;

  const education = Array.isArray(obj.education)
    ? obj.education.map((e: any) => ({
        id: e.id && isValidStableRecordId(e.id) ? e.id : generateStableRecordId("edu"),
        institution: String(e.institution || e.school || "").trim(),
        degree: String(e.degree || "").trim(),
        fieldOfStudy: String(e.fieldOfStudy || e.major || "").trim(),
        startDate: e.startDate || (e.startYear ? String(e.startYear) : "2020"),
        endDate: e.endDate || (e.endYear ? String(e.endYear) : undefined),
        startYear: e.startYear ? Number(e.startYear) : undefined,
        endYear: e.endYear ? Number(e.endYear) : undefined,
        current: Boolean(e.current),
        gpa: e.gpa ? String(e.gpa).trim() : undefined,
        honors: Array.isArray(e.honors) ? e.honors.map(String) : [],
        description: e.description ? String(e.description).trim() : undefined,
      }))
    : [];

  const projects = Array.isArray(obj.projects)
    ? obj.projects.map((p: any) => ({
        id: p.id && isValidStableRecordId(p.id) ? p.id : generateStableRecordId("proj"),
        title: String(p.title || p.name || "").trim(),
        description: String(p.description || p.summary || "").trim(),
        technologies: Array.isArray(p.technologies || p.tags) ? (p.technologies || p.tags).map(String) : [],
        tags: Array.isArray(p.tags || p.technologies) ? (p.tags || p.technologies).map(String) : [],
        liveUrl: p.liveUrl || p.url,
        repoUrl: p.repoUrl || p.githubUrl,
        featured: Boolean(p.featured),
        thumbnail: validateMediaReference(p.thumbnail, "student.projects.thumbnail"),
      }))
    : [];

  const certifications = Array.isArray(obj.certifications)
    ? obj.certifications.map((c: any) => ({
        id: c.id && isValidStableRecordId(c.id) ? c.id : generateStableRecordId("cert"),
        name: String(c.name || c.title || "").trim(),
        issuer: String(c.issuer || "").trim(),
        issueDate: c.issueDate || (c.issueYear ? String(c.issueYear) : undefined),
        credentialUrl: c.credentialUrl || c.url,
      }))
    : [];

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      domain: "student",
      education,
      projects,
      certifications,
      research: Array.isArray(obj.research) ? obj.research : [],
      extracurriculars: Array.isArray(obj.extracurriculars) ? obj.extracurriculars : [],
    },
  };
}

export function validateProfessionalProfile(raw: unknown): ValidationResult<any> {
  const errors: Array<{ field: string; message: string; code?: string }> = [];
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      errors: [{ field: "domainProfile", message: "Professional data must be an object", code: "TYPE_ERROR" }],
      sanitized: { domain: "professional", experience: [], projects: [], skills: [] },
    };
  }

  const obj = raw as Record<string, unknown>;

  const experience = Array.isArray(obj.experience)
    ? obj.experience.map((exp: any) => ({
        id: exp.id && isValidStableRecordId(exp.id) ? exp.id : generateStableRecordId("exp"),
        company: String(exp.company || exp.companyName || "").trim(),
        companyName: String(exp.companyName || exp.company || "").trim(),
        role: String(exp.role || exp.roleTitle || "").trim(),
        roleTitle: String(exp.roleTitle || exp.role || "").trim(),
        employmentType: exp.employmentType || "full-time",
        startDate: String(exp.startDate || "2020-01"),
        endDate: exp.endDate ? String(exp.endDate) : undefined,
        current: Boolean(exp.current || exp.isCurrent),
        isCurrent: Boolean(exp.isCurrent || exp.current),
        highlights: Array.isArray(exp.highlights || exp.responsibilities) ? exp.highlights || exp.responsibilities : [],
        responsibilities: Array.isArray(exp.responsibilities || exp.highlights) ? exp.responsibilities || exp.highlights : [],
        technologies: Array.isArray(exp.technologies) ? exp.technologies.map(String) : [],
      }))
    : [];

  const projects = Array.isArray(obj.projects)
    ? obj.projects.map((p: any) => ({
        id: p.id && isValidStableRecordId(p.id) ? p.id : generateStableRecordId("proj"),
        title: String(p.title || p.name || "").trim(),
        role: p.role ? String(p.role).trim() : undefined,
        description: String(p.description || "").trim(),
        technologies: Array.isArray(p.technologies) ? p.technologies.map(String) : [],
      }))
    : [];

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      domain: "professional",
      experience,
      projects,
      skills: Array.isArray(obj.skills) ? obj.skills : [],
      education: Array.isArray(obj.education) ? obj.education : [],
      certifications: Array.isArray(obj.certifications) ? obj.certifications : [],
      publications: Array.isArray(obj.publications) ? obj.publications : [],
      patents: Array.isArray(obj.patents) ? obj.patents : [],
    },
  };
}

export function validateFreelancerProfile(raw: unknown): ValidationResult<any> {
  const errors: Array<{ field: string; message: string; code?: string }> = [];
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      errors: [{ field: "domainProfile", message: "Freelancer data must be an object", code: "TYPE_ERROR" }],
      sanitized: { domain: "freelancer", services: [], portfolio: [], clientReviews: [] },
    };
  }

  const obj = raw as Record<string, unknown>;

  const services = Array.isArray(obj.services)
    ? obj.services.map((s: any) => ({
        id: s.id && isValidStableRecordId(s.id) ? s.id : generateStableRecordId("srv"),
        title: String(s.title || "").trim(),
        description: String(s.description || s.shortDescription || "").trim(),
        pricing: s.pricing,
        deliverables: Array.isArray(s.deliverables) ? s.deliverables.map(String) : [],
      }))
    : [];

  const portfolioList = (obj.portfolio || obj.caseStudies) as any[];
  const portfolio = Array.isArray(portfolioList)
    ? portfolioList.map((p: any) => ({
        id: p.id && isValidStableRecordId(p.id) ? p.id : generateStableRecordId("port"),
        title: String(p.title || p.projectTitle || "").trim(),
        client: p.client ? String(p.client).trim() : undefined,
        outcome: p.outcome ? String(p.outcome).trim() : undefined,
        description: String(p.description || p.challenge || "").trim(),
        url: p.url || p.deliverableUrl,
      }))
    : [];

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      domain: "freelancer",
      services,
      portfolio,
      clientReviews: Array.isArray(obj.clientReviews || obj.testimonials) ? obj.clientReviews || obj.testimonials : [],
      rateCard: obj.rateCard,
      availability: obj.availability || { status: "available" },
      caseStudies: portfolio,
    },
  };
}

export function validateCreatorProfile(raw: unknown): ValidationResult<any> {
  const errors: Array<{ field: string; message: string; code?: string }> = [];
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      errors: [{ field: "domainProfile", message: "Creator data must be an object", code: "TYPE_ERROR" }],
      sanitized: { domain: "creator", channels: [], equipment: [] },
    };
  }

  const obj = raw as Record<string, unknown>;

  const channelsList = (obj.channels || obj.contentChannels) as any[];
  const channels = Array.isArray(channelsList)
    ? channelsList.map((ch: any) => ({
        id: ch.id && isValidStableRecordId(ch.id) ? ch.id : generateStableRecordId("ch"),
        platform: String(ch.platform || "other").trim(),
        url: String(ch.url || ch.channelUrl || "").trim(),
        handle: ch.handle ? String(ch.handle).trim() : undefined,
        followers: typeof ch.followers === "number" ? ch.followers : undefined,
      }))
    : [];

  const equipmentList = (obj.equipment || obj.gearList) as any[];
  const equipment = Array.isArray(equipmentList)
    ? equipmentList.map((eq: any) => ({
        id: eq.id && isValidStableRecordId(eq.id) ? eq.id : generateStableRecordId("gear"),
        category: String(eq.category || "General").trim(),
        name: String(eq.name || eq.itemName || "").trim(),
      }))
    : [];

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      domain: "creator",
      channels,
      equipment,
      contentChannels: channels,
      gearList: equipment,
      contentShowcase: Array.isArray(obj.contentShowcase || obj.featuredContent) ? obj.contentShowcase || obj.featuredContent : [],
      collaborations: Array.isArray(obj.collaborations || obj.brandCollaborations) ? obj.collaborations || obj.brandCollaborations : [],
      pressKit: obj.pressKit,
    },
  };
}

export function validateBusinessProfile(raw: unknown): ValidationResult<any> {
  const errors: Array<{ field: string; message: string; code?: string }> = [];
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      errors: [{ field: "domainProfile", message: "Business data must be an object", code: "TYPE_ERROR" }],
      sanitized: { domain: "business", companyInfo: { legalName: "" }, products: [], teamMembers: [] },
    };
  }

  const obj = raw as Record<string, unknown>;
  const companyInfo = (obj.companyInfo || {}) as Record<string, unknown>;

  const productsList = (obj.products || obj.productsOrServices) as any[];
  const products = Array.isArray(productsList)
    ? productsList.map((pr: any) => ({
        id: pr.id && isValidStableRecordId(pr.id) ? pr.id : generateStableRecordId("prod"),
        name: String(pr.name || "").trim(),
        description: String(pr.description || "").trim(),
        url: pr.url || pr.productUrl,
      }))
    : [];

  const teamMembers = Array.isArray(obj.teamMembers)
    ? obj.teamMembers.map((tm: any) => ({
        id: tm.id && isValidStableRecordId(tm.id) ? tm.id : generateStableRecordId("tm"),
        name: String(tm.name || "").trim(),
        role: String(tm.role || "").trim(),
      }))
    : [];

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      domain: "business",
      companyInfo: {
        legalName: String(companyInfo.legalName || "").trim(),
        brandName: String(companyInfo.brandName || companyInfo.legalName || "").trim(),
        industry: String(companyInfo.industry || "").trim(),
        companySize: companyInfo.companySize,
        tagline: String(companyInfo.tagline || "").trim(),
      },
      products,
      productsOrServices: products,
      teamMembers,
      testimonials: Array.isArray(obj.testimonials) ? obj.testimonials : [],
    },
  };
}

/* ========================================================================== */
/* COMPLETE PROFILE DISCRIMINATED UNION VALIDATOR                             */
/* ========================================================================== */

export function validateCompleteProfile(raw: unknown): ValidationResult<any> {
  const errors: Array<{ field: string; message: string; code?: string }> = [];
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      errors: [{ field: "profile", message: "Profile must be an object", code: "TYPE_ERROR" }],
      sanitized: {} as any,
    };
  }

  const obj = raw as Record<string, unknown>;
  const userId = typeof obj.userId === "string" ? obj.userId.trim() : "";
  if (!userId) {
    errors.push({ field: "userId", message: "User ID is required", code: "REQUIRED_FIELD" });
  }

  const username = typeof obj.username === "string" ? obj.username.trim().toLowerCase() : "";
  if (!username) {
    errors.push({ field: "username", message: "Username is required", code: "REQUIRED_FIELD" });
  }

  const domain = (obj.domain || "student") as DomainType;
  if (!["student", "professional", "freelancer", "creator", "business"].includes(domain)) {
    errors.push({ field: "domain", message: `Unsupported domain: ${domain}`, code: "INVALID_DOMAIN" });
  }

  const sharedRes = validateSharedProfile(obj.shared);
  if (!sharedRes.valid) {
    errors.push(...sharedRes.errors.map((e) => ({ ...e, field: `shared.${e.field}` })));
  }

  const rawDomainData = obj.domainData || obj.domainProfile || {};
  let domainRes: ValidationResult<any>;

  switch (domain) {
    case "student":
      domainRes = validateStudentProfile(rawDomainData);
      break;
    case "professional":
      domainRes = validateProfessionalProfile(rawDomainData);
      break;
    case "freelancer":
      domainRes = validateFreelancerProfile(rawDomainData);
      break;
    case "creator":
      domainRes = validateCreatorProfile(rawDomainData);
      break;
    case "business":
      domainRes = validateBusinessProfile(rawDomainData);
      break;
    default:
      domainRes = { valid: false, errors: [{ field: "domain", message: "Invalid domain" }], sanitized: {} };
  }

  if (!domainRes.valid) {
    errors.push(...domainRes.errors.map((e) => ({ ...e, field: `domainProfile.${e.field}` })));
  }

  const sanitized: any = {
    schemaVersion: "2.0",
    userId,
    username,
    domain,
    shared: sharedRes.sanitized,
    domainProfile: domainRes.sanitized,
    domainData: domainRes.sanitized,
    profileVisibility: obj.profileVisibility || { public: true, searchIndexed: true, templateAccess: [] },
    createdAt: typeof obj.createdAt === "string" ? obj.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}
