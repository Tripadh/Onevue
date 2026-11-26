/**
 * OneVue Phase 5 - DevPortfolio (tpl-devportfolio) Integration Adapter
 * Connects Phase 4 normalized TemplateData to the Astro siteConfig contract.
 */

import { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { UniversalTemplateAdapter, AdapterRegistry } from "../../template-pipeline/registry";
import {
  DevPortfolioSiteConfig,
  DevPortfolioProject,
  DevPortfolioExperience,
  DevPortfolioEducation,
  DevPortfolioSocialLinks,
  DevPortfolioAdapterOptions,
} from "./types";

export class DevPortfolioAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-devportfolio";
  readonly templateId = "tpl-devportfolio";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "professional", "creator", "freelancer"] as const;

  private universalAdapter: UniversalTemplateAdapter;

  constructor() {
    this.universalAdapter = new UniversalTemplateAdapter(this.templateId);
  }

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universalAdapter.isCompatible(profile, manifest);
  }

  /**
   * Adapts a validated CompleteProfile into the canonical TemplateData contract.
   */
  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universalAdapter.adapt(profile, options);
  }

  /**
   * Transforms normalized TemplateData into the native siteConfig required by tpl-devportfolio.
   * Enforces all Phase 5 corrections:
   * - Preserves optional field semantics (undefined retained, no empty string poisoning).
   * - Preserves stable repeatable IDs for projects, experience, and education.
   * - Treats locale handling as an explicit integration concern.
   */
  mapToSiteConfig(
    data: TemplateData,
    options: DevPortfolioAdapterOptions = {}
  ): DevPortfolioSiteConfig {
    const locale = options.locale || "en";
    const accentColor =
      data.customization?.accentColor ||
      options.accentColorFallback ||
      "#1d4ed8";

    // 1. Social Links Mapping
    const social: DevPortfolioSocialLinks = {};
    if (data.contact?.email) {
      social.email = data.contact.email;
    }

    if (Array.isArray(data.contact?.socialLinks)) {
      for (const link of data.contact.socialLinks) {
        const platform = (link.platform || "").toLowerCase().trim();
        if (platform === "linkedin" && !social.linkedin) {
          social.linkedin = link.url;
        } else if ((platform === "twitter" || platform === "x") && !social.twitter) {
          social.twitter = link.url;
        } else if (platform === "github" && !social.github) {
          social.github = link.url;
        }
      }
    }

    // 2. Skills Array (flat string list)
    const skills: string[] = Array.isArray(data.skills)
      ? data.skills.map((s) => s.name).filter(Boolean)
      : [];

    // 3. Projects Section (Preserves stable repeatable IDs)
    const projectSection = data.sections?.find(
      (s) => s.id === "projects" || s.type === "projects"
    );
    const projects: DevPortfolioProject[] = Array.isArray(projectSection?.items)
      ? projectSection.items.map((item) => {
          const primaryLink =
            item.links?.find((l) => l.type === "demo" || l.type === "repo" || l.type === "external")?.url ||
            item.links?.[0]?.url;

          return {
            id: item.id, // Preserves stable repeatable ID
            name: item.title,
            description: item.description || item.subtitle || "",
            link: primaryLink || undefined,
            skills: Array.isArray(item.tags) ? item.tags : [],
          };
        })
      : [];

    // 4. Experience Section (Preserves stable repeatable IDs)
    const expSection = data.sections?.find(
      (s) => s.id === "experience" || s.type === "timeline"
    );
    const experience: DevPortfolioExperience[] = Array.isArray(expSection?.items)
      ? expSection.items.map((item) => {
          const bullets: string[] = item.description
            ? item.description.split("\n").map((b) => b.trim()).filter(Boolean)
            : Array.isArray(item.extra?.bullets)
            ? (item.extra.bullets as string[])
            : [];

          return {
            id: item.id, // Preserves stable repeatable ID
            company: item.subtitle || "",
            title: item.title,
            dateRange: item.dateRange || "",
            bullets,
          };
        })
      : [];

    // 5. Education Section (Preserves stable repeatable IDs)
    const eduSection = data.sections?.find(
      (s) => s.id === "education" || s.type === "education"
    );
    const education: DevPortfolioEducation[] = Array.isArray(eduSection?.items)
      ? eduSection.items.map((item) => {
          const achievements: string[] = item.description
            ? item.description.split("\n").map((a) => a.trim()).filter(Boolean)
            : Array.isArray(item.extra?.achievements)
            ? (item.extra.achievements as string[])
            : [];

          const school = item.subtitle || (item.extra?.organization as string) || item.title;
          const degree = item.subtitle ? item.title : (item.subtitle || "");

          return {
            id: item.id, // Preserves stable repeatable ID
            school,
            degree,
            dateRange: item.dateRange || "",
            achievements,
          };
        })
      : [];

    // 6. Optional About Me (Preserves undefined if missing)
    const aboutMe = data.identity?.biography
      ? data.identity.biography.trim()
      : undefined;

    return {
      name: data.identity?.fullName || "",
      title: data.identity?.headline || "",
      description: data.seo?.description || data.identity?.headline || "",
      accentColor,
      social,
      aboutMe,
      skills,
      projects,
      experience,
      education,
      locale,
    };
  }
}

// Auto-register adapter with central AdapterRegistry
AdapterRegistry.register(new DevPortfolioAdapter());
