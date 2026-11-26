import type { TemplateData, NormalizedItem } from "../../profile-architecture/types";

export interface NextJsDirectItem {
  id: string;
  title: string;
  description: string;
  organization?: string;
  duration?: string;
  technologies: string[];
  link: string;
  github: string;
  image?: string;
}

export interface NextJsDirectProfile {
  name: string;
  title: string;
  bio: string;
  skills: string[];
  projects: NextJsDirectItem[];
  experience: NextJsDirectItem[];
  education: NextJsDirectItem[];
  social: {
    github: string;
    linkedin: string;
    email: string;
    twitter: string;
  };
  avatar: string | null;
}

function normalizeEmail(value: string | undefined): string {
  return String(value || "").trim().replace(/^mailto:/i, "");
}

function sectionItems(data: TemplateData, ids: string[]): NormalizedItem[] {
  const section = data.sections.find((item) => ids.includes(item.id) || ids.includes(item.type));
  return Array.isArray(section?.items) ? section.items : [];
}

function mapItems(items: NormalizedItem[]): NextJsDirectItem[] {
  return items.map((item) => {
    const links = Array.isArray(item.links) ? item.links : [];
    const demo = links.find((link) => link.type === "demo" || link.type === "external");
    const repo = links.find((link) => link.type === "repo");
    return {
      id: item.id,
      title: item.title || "Untitled",
      description: item.description || item.subtitle || "",
      organization: item.subtitle,
      duration: item.dateRange,
      technologies: Array.isArray(item.tags) ? item.tags.filter(Boolean) : [],
      link: demo?.url || links[0]?.url || "",
      github: repo?.url || "",
      image: item.imageUrl,
    };
  });
}

export function mapTemplateDataToNextJsDirectProfile(data: TemplateData): NextJsDirectProfile {
  const social: NextJsDirectProfile["social"] = {
    github: "",
    linkedin: "",
    email: normalizeEmail(data.contact?.email),
    twitter: "",
  };

  for (const item of data.contact?.socialLinks || []) {
    const platform = String(item.platform || "").toLowerCase();
    if (platform === "github" && !social.github) social.github = item.url || "";
    if (platform === "linkedin" && !social.linkedin) social.linkedin = item.url || "";
    if ((platform === "twitter" || platform === "x") && !social.twitter) social.twitter = item.url || "";
    if (platform === "email" && !social.email) social.email = normalizeEmail(item.url);
  }

  return {
    name: data.identity?.displayName || data.identity?.fullName || "Your Name",
    title: data.identity?.headline || "Developer",
    bio: data.identity?.biography || "",
    skills: (data.skills || []).map((skill) => skill.name).filter(Boolean),
    projects: mapItems(sectionItems(data, ["projects"])),
    experience: mapItems(sectionItems(data, ["experience", "work-experience", "timeline"])),
    education: mapItems(sectionItems(data, ["education"])),
    social,
    avatar: data.identity?.avatarUrl || null,
  };
}
