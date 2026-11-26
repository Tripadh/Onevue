/**
 * OneVue Domain & Universal Profile Adapters
 * Transforms validated profile data into normalized TemplateData for template engines.
 */

import {
  CompleteProfile,
  NormalizedItem,
  NormalizedSection,
  StudentProfileExtension,
  ProfessionalProfileExtension,
  FreelancerProfileExtension,
  CreatorProfileExtension,
  BusinessProfileExtension,
} from "./types";
import { sanitizeProfileForPublic } from "./sanitizer";

export interface AdapterOptions {
  context?: "public" | "owner-preview";
  templateId?: string;
  accentColor?: string;
  themeMode?: "light" | "dark" | "system";
  fontFamily?: string;
  visibleSectionIds?: string[];
  sectionOrder?: string[];
}

export class StudentProfileAdapter {
  static adapt(profile: CompleteProfile, options: AdapterOptions = {}): any {
    const publicProfile = sanitizeProfileForPublic(profile, options.context || "public");
    const student = ((profile as any).domainData || (profile as any).domainProfile || {}) as any;

    const sections: NormalizedSection[] = [];

    // 1. Projects Section
    const rawProjects = (student.projects || []).filter(Boolean);
    if (rawProjects.length > 0) {
      const items: NormalizedItem[] = rawProjects.map((p: any) => ({
        id: p.id,
        title: p.title || p.name,
        description: p.description || p.summary,
        imageUrl: p.thumbnail?.url || p.imageUrl,
        tags: p.tags || p.technologies || [],
        links: [
          ...(p.liveUrl || p.url ? [{ label: "Live Demo", url: p.liveUrl || p.url, type: "demo" as const }] : []),
          ...(p.repoUrl || p.githubUrl ? [{ label: "Source Code", url: p.repoUrl || p.githubUrl, type: "repo" as const }] : []),
        ],
        featured: p.featured,
      }));
      sections.push({
        id: "projects",
        type: "projects",
        title: "Featured Projects",
        items,
      });
    }

    // 2. Education Section
    const rawEducation = student.education || [];
    if (rawEducation.length > 0) {
      const items: NormalizedItem[] = rawEducation.map((e: any) => ({
        id: e.id,
        title: e.degree ? `${e.degree}${e.fieldOfStudy ? ` in ${e.fieldOfStudy}` : ""}` : e.institution,
        subtitle: e.institution,
        organization: e.institution,
        dateRange: e.endYear || e.endDate
          ? `${e.startYear || e.startDate} - ${e.endYear || e.endDate}`
          : `${e.startYear || e.startDate || "Current"} - Present`,
        description: e.description,
        metrics: e.gpa ? `GPA: ${e.gpa}` : undefined,
        tags: e.honors,
      }));
      sections.push({
        id: "education",
        type: "education",
        title: "Education",
        items,
      });
    }

    // 3. Certifications Section
    const rawCerts = student.certifications || [];
    if (rawCerts.length > 0) {
      const items: NormalizedItem[] = rawCerts.map((c: any) => ({
        id: c.id,
        title: c.name || c.title,
        subtitle: c.issuer,
        dateRange: c.issueDate || (c.issueYear ? String(c.issueYear) : undefined),
        links: c.credentialUrl ? [{ label: "Verify", url: c.credentialUrl, type: "external" as const }] : [],
      }));
      sections.push({
        id: "certifications",
        type: "timeline",
        title: "Licenses & Certifications",
        items,
      });
    }

    return createTemplateDataPayload(profile, publicProfile, sections, options);
  }
}

export class ProfessionalProfileAdapter {
  static adapt(profile: CompleteProfile, options: AdapterOptions = {}): any {
    const publicProfile = sanitizeProfileForPublic(profile, options.context || "public");
    const pro = ((profile as any).domainData || (profile as any).domainProfile || {}) as any;

    const sections: NormalizedSection[] = [];

    // 1. Work Experience Section
    const rawExp = (pro.experience || []).filter(Boolean);
    if (rawExp.length > 0) {
      const items: NormalizedItem[] = rawExp.map((exp: any) => ({
        id: exp.id,
        title: exp.roleTitle || exp.role || exp.title,
        subtitle: exp.companyName || exp.company,
        organization: exp.companyName || exp.company,
        dateRange: exp.isCurrent || exp.current ? `${exp.startDate} - Present` : `${exp.startDate} - ${exp.endDate || ""}`,
        description: Array.isArray(exp.responsibilities || exp.highlights)
          ? (exp.responsibilities || exp.highlights).join("\n")
          : exp.description,
        tags: exp.technologies,
        imageUrl: exp.companyLogo?.url,
      }));
      sections.push({
        id: "experience",
        type: "timeline",
        title: "Work Experience",
        items,
      });
    }

    // 2. Career Achievements / Projects Section
    const rawProjects = pro.projects || pro.careerAchievements || [];
    if (rawProjects.length > 0) {
      const items: NormalizedItem[] = rawProjects.map((p: any) => ({
        id: p.id,
        title: p.title || p.name,
        subtitle: p.role,
        description: p.description,
        tags: p.technologies || p.skills,
        metrics: p.metrics,
      }));
      sections.push({
        id: "projects",
        type: "projects",
        title: "Featured Projects & Accomplishments",
        items,
      });
    }

    // 3. Education Section (if present)
    const rawEdu = (pro.education || []).filter(Boolean);
    if (rawEdu.length > 0) {
      const items: NormalizedItem[] = rawEdu.map((e: any) => ({
        id: e.id,
        title: e.degree ? `${e.degree}${e.fieldOfStudy ? ` in ${e.fieldOfStudy}` : ""}` : e.institution,
        subtitle: e.institution,
        organization: e.institution,
        dateRange: e.endYear || e.endDate
          ? `${e.startYear || e.startDate || ""} - ${e.endYear || e.endDate}`
          : e.startYear || e.startDate,
        description: e.description,
      }));
      sections.push({
        id: "education",
        type: "education",
        title: "Education",
        items,
      });
    }

    return createTemplateDataPayload(profile, publicProfile, sections, options);
  }
}

export class FreelancerProfileAdapter {
  static adapt(profile: CompleteProfile, options: AdapterOptions = {}): any {
    const publicProfile = sanitizeProfileForPublic(profile, options.context || "public");
    const free = ((profile as any).domainData || (profile as any).domainProfile || {}) as any;

    const sections: NormalizedSection[] = [];

    // 1. Services Section
    const rawServices = (free.services || []).filter(Boolean);
    if (rawServices.length > 0) {
      const items: NormalizedItem[] = rawServices.map((s: any) => ({
        id: s.id,
        title: s.title,
        description: s.shortDescription || s.description,
        tags: s.deliverables,
        metrics: s.pricing?.startingPrice ? `From ${s.pricing.currency || "$"}${s.pricing.startingPrice}` : undefined,
      }));
      sections.push({
        id: "services",
        type: "services",
        title: "Services & Offerings",
        items,
      });
    }

    // 2. Portfolio / Case Studies Section
    const rawPortfolio = free.portfolio || free.caseStudies || [];
    if (rawPortfolio.length > 0) {
      const items: NormalizedItem[] = rawPortfolio.map((item: any) => ({
        id: item.id,
        title: item.title || item.projectTitle,
        subtitle: item.client || item.clientName,
        description: item.challenge ? `${item.challenge}\n${item.solution}` : item.outcome || item.description,
        metrics: item.outcome || item.results,
        imageUrl: item.thumbnail?.url || item.imageUrl,
        tags: item.tags,
        links: item.deliverableUrl || item.url
          ? [{ label: "View Project", url: item.deliverableUrl || item.url, type: "demo" as const }]
          : [],
      }));
      sections.push({
        id: "projects",
        type: "projects",
        title: "Portfolio & Case Studies",
        items,
      });
    }

    // 3. Testimonials / Reviews
    const rawReviews = free.testimonials || free.clientReviews || [];
    if (rawReviews.length > 0) {
      const items: NormalizedItem[] = rawReviews.map((r: any) => ({
        id: r.id,
        title: r.clientName || r.author,
        subtitle: r.clientTitle ? `${r.clientTitle} at ${r.clientCompany}` : r.clientCompany,
        description: r.quote || r.content,
        metrics: r.rating ? `${r.rating}/5 Stars` : undefined,
      }));
      sections.push({
        id: "testimonials",
        type: "testimonials",
        title: "Client Testimonials",
        items,
      });
    }

    return createTemplateDataPayload(profile, publicProfile, sections, options);
  }
}

export class CreatorProfileAdapter {
  static adapt(profile: CompleteProfile, options: AdapterOptions = {}): any {
    const publicProfile = sanitizeProfileForPublic(profile, options.context || "public");
    const creator = ((profile as any).domainData || (profile as any).domainProfile || {}) as any;

    const sections: NormalizedSection[] = [];

    // 1. Content Showcase
    const rawContent = (creator.featuredContent || creator.contentShowcase || []).filter(Boolean);
    if (rawContent.length > 0) {
      const items: NormalizedItem[] = rawContent.map((c: any) => ({
        id: c.id,
        title: c.title,
        subtitle: c.platform,
        description: c.description,
        imageUrl: c.thumbnail?.url || c.thumbnailUrl,
        links: c.contentUrl ? [{ label: "Watch / Read", url: c.contentUrl, type: "external" as const }] : [],
        metrics: c.viewCount ? `${Number(c.viewCount).toLocaleString()} views` : undefined,
      }));
      sections.push({
        id: "content",
        type: "content",
        title: "Featured Content",
        items,
      });
    }

    // 2. Channels
    const rawChannels = creator.channels || creator.contentChannels || [];
    if (rawChannels.length > 0) {
      const items: NormalizedItem[] = rawChannels.map((ch: any) => ({
        id: ch.id,
        title: ch.platform ? `${ch.platform.toUpperCase()}: ${ch.handle || ch.channelName || ""}` : ch.channelName,
        subtitle: ch.handle,
        links: ch.url ? [{ label: "Visit Channel", url: ch.url, type: "external" as const }] : [],
        metrics: ch.followers ? `${Number(ch.followers).toLocaleString()} followers` : undefined,
      }));
      sections.push({
        id: "channels",
        type: "services",
        title: "Content Channels",
        items,
      });
    }

    return createTemplateDataPayload(profile, publicProfile, sections, options);
  }
}

export class BusinessProfileAdapter {
  static adapt(profile: CompleteProfile, options: AdapterOptions = {}): any {
    const publicProfile = sanitizeProfileForPublic(profile, options.context || "public");
    const biz = ((profile as any).domainData || (profile as any).domainProfile || {}) as any;

    const sections: NormalizedSection[] = [];

    // 1. Products or Services
    const rawProducts = (biz.products || biz.productsOrServices || []).filter(Boolean);
    if (rawProducts.length > 0) {
      const items: NormalizedItem[] = rawProducts.map((p: any) => ({
        id: p.id,
        title: p.name || p.title,
        description: p.description,
        links: p.url || p.productUrl ? [{ label: "Learn More", url: p.url || p.productUrl, type: "external" as const }] : [],
        imageUrl: p.imageUrl || p.logo?.url,
      }));
      sections.push({
        id: "products",
        type: "services",
        title: "Products & Solutions",
        items,
      });
    }

    // 2. Team Members
    const rawTeam = biz.teamMembers || [];
    if (rawTeam.length > 0) {
      const items: NormalizedItem[] = rawTeam.map((m: any) => ({
        id: m.id,
        title: m.name,
        subtitle: m.role || m.title,
        description: m.bio,
        imageUrl: m.avatar?.url || m.imageUrl,
      }));
      sections.push({
        id: "team",
        type: "team",
        title: "Leadership & Team",
        items,
      });
    }

    return createTemplateDataPayload(profile, publicProfile, sections, options);
  }
}

export class UniversalProfileAdapter {
  static adapt(profile: CompleteProfile, options: AdapterOptions = {}): any {
    const domain = (profile as any).domain || "student";
    switch (domain) {
      case "student":
        return StudentProfileAdapter.adapt(profile, options);
      case "professional":
        return ProfessionalProfileAdapter.adapt(profile, options);
      case "freelancer":
        return FreelancerProfileAdapter.adapt(profile, options);
      case "creator":
        return CreatorProfileAdapter.adapt(profile, options);
      case "business":
        return BusinessProfileAdapter.adapt(profile, options);
      default:
        return StudentProfileAdapter.adapt(profile, options);
    }
  }
}

function createTemplateDataPayload(
  profile: CompleteProfile,
  publicProfile: ReturnType<typeof sanitizeProfileForPublic>,
  sections: NormalizedSection[],
  options: AdapterOptions
): any {
  const visibleIds = options.visibleSectionIds || sections.map((s) => s.id);
  const orderedIds = options.sectionOrder || sections.map((s) => s.id);

  const sectionMap = new Map<string, NormalizedSection>();
  sections.forEach((s) => sectionMap.set(s.id, s));

  const sortedSections: NormalizedSection[] = [];
  for (const id of orderedIds) {
    if (visibleIds.includes(id) && sectionMap.has(id)) {
      sortedSections.push(sectionMap.get(id)!);
    }
  }

  // Pre-calculate flattened item buckets for rapid template consumption
  const projects = (sections.find((s) => s.id === "projects" || s.type === "projects")?.items || []);
  const timeline = (sections.find((s) => s.type === "timeline" || s.type === "education")?.items || []);
  const services = (sections.find((s) => s.type === "services")?.items || []);
  const testimonials = (sections.find((s) => s.type === "testimonials")?.items || []);

  const identity = {
    username: (profile as any).username || "",
    fullName: publicProfile.shared.fullName,
    displayName: publicProfile.shared.displayName,
    headline: publicProfile.shared.headline,
    biography: publicProfile.shared.biography,
    avatarUrl: publicProfile.shared.avatarUrl,
    coverPhotoUrl: publicProfile.shared.coverPhotoUrl,
    location: publicProfile.shared.contact.location,
  };

  return {
    version: "2.0",
    domain: (profile as any).domain || "student",
    templateId: options.templateId || "tpl-default",
    identity,
    hero: {
      title: identity.fullName,
      subtitle: identity.headline,
      avatarUrl: identity.avatarUrl,
      coverPhotoUrl: identity.coverPhotoUrl,
    },
    about: {
      biography: identity.biography,
      location: identity.location,
    },
    contact: {
      email: publicProfile.shared.contact.email,
      phone: publicProfile.shared.contact.phone,
      website: publicProfile.shared.contact.website,
      location: publicProfile.shared.contact.location,
      socialLinks: publicProfile.shared.contact.socialLinks,
    },
    skills: publicProfile.shared.skills,
    languages: publicProfile.shared.languages,
    sections: sortedSections,
    projects,
    timeline,
    services,
    testimonials,
    customization: {
      accentColor: options.accentColor || "#1d4ed8",
      themeMode: options.themeMode || "dark",
      fontFamily: options.fontFamily || "Inter, sans-serif",
      visibleSectionIds: visibleIds,
      sectionOrder: orderedIds,
    },
    seo: {
      title: publicProfile.seo.title || `${publicProfile.shared.fullName} | OneVue`,
      description: publicProfile.seo.description || publicProfile.shared.headline,
      ogImageUrl: publicProfile.seo.ogImage,
    },
  };
}
