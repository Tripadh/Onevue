/**
 * OneVue Phase 5 - Mayank Vite (tpl-mayank-vite) Integration Adapter
 * Transforms normalized TemplateData into the constituent JSON files required by the React Vite SPA.
 */

import { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { UniversalTemplateAdapter, AdapterRegistry } from "../../template-pipeline/registry";
import {
  MayankVitePayload,
  MayankNavbar,
  MayankNavbarSection,
  MayankRoutes,
  MayankRoute,
  MayankHome,
  MayankSocial,
  MayankSocialLink,
  MayankAbout,
  MayankSkills,
  MayankSkillGroup,
  MayankEducation,
  MayankEducationItem,
  MayankExperiences,
  MayankExperienceItem,
  MayankProjects,
  MayankProjectItem,
  MayankViteAdapterOptions,
} from "./types";

export class MayankViteAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-mayank-vite";
  readonly templateId = "tpl-mayank-vite";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "professional", "freelancer"] as const;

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
   * Transforms normalized TemplateData into the complete set of JSON payloads required by tpl-mayank-vite.
   */
  mapToPayload(
    data: TemplateData,
    options: MayankViteAdapterOptions = {}
  ): MayankVitePayload {
    // 1. Home
    const roles: string[] = [];
    if (data.identity.headline) {
      // Split by separator like '|' or ',' or use headline
      if (data.identity.headline.includes("|")) {
        roles.push(...data.identity.headline.split("|").map((r) => r.trim()).filter(Boolean));
      } else if (data.identity.headline.includes("&")) {
        roles.push(...data.identity.headline.split("&").map((r) => r.trim()).filter(Boolean));
      } else {
        roles.push(data.identity.headline);
      }
    } else {
      roles.push(data.domain === "student" ? "Student" : "Professional");
    }

    const home: MayankHome = {
      name: data.identity.fullName || "",
      roles,
      status: options.statusMessageFallback || "Open to building cool things",
    };

    // 2. About (Optional biography and avatar preserved without blanket fallback poisoning)
    const about: MayankAbout = {
      about: data.identity.biography || undefined,
      imageSource: data.identity.avatarUrl || undefined,
    };

    // 3. Social Links (Privacy-safe: only contains emails permitted by pipeline context)
    const socialLinks: MayankSocialLink[] = [];
    if (Array.isArray(data.contact?.socialLinks)) {
      for (const link of data.contact.socialLinks) {
        const platform = (link.platform || "").toLowerCase().trim();
        socialLinks.push({
          network: platform === "x" ? "twitter" : platform,
          href: link.url,
        });
      }
    }
    if (data.contact?.email) {
      socialLinks.push({
        network: "email",
        href: `mailto:${data.contact.email}`,
      });
    }

    const social: MayankSocial = {
      social: socialLinks,
    };

    // 4. Skills (Grouped by category or general)
    const skillGroupsMap = new Map<string, Array<{ id?: string; title: string }>>();
    if (Array.isArray(data.skills) && data.skills.length > 0) {
      for (const sk of data.skills) {
        const category = sk.category || "Core Technologies";
        if (!skillGroupsMap.has(category)) {
          skillGroupsMap.set(category, []);
        }
        skillGroupsMap.get(category)!.push({
          title: sk.name,
        });
      }
    }

    const skillGroups: MayankSkillGroup[] = [];
    skillGroupsMap.forEach((items, title) => {
      skillGroups.push({ title, items });
    });

    const skills: MayankSkills = {
      intro: "Technologies and tools I work with:",
      skills: skillGroups,
    };

    // 5. Education (Preserves stable repeatable IDs)
    const eduSection = data.sections?.find(
      (s) => s.id === "education" || s.type === "education"
    );
    const educationItems: MayankEducationItem[] = Array.isArray(eduSection?.items)
      ? eduSection.items.map((item) => {
          const school = item.subtitle || (item.extra?.organization as string) || item.title;
          const degree = item.subtitle ? item.title : item.subtitle || "Degree";

          return {
            id: item.id, // Preserves stable repeatable ID
            title: item.dateRange || "Period",
            cardTitle: degree,
            cardSubtitle: school,
            cardDetailedText: item.description || (item.metrics ? `Grade: ${item.metrics}` : undefined),
          };
        })
      : [];

    const education: MayankEducation = {
      education: educationItems,
    };

    // 6. Experiences (Preserves stable repeatable IDs)
    const expSection = data.sections?.find(
      (s) => s.id === "experience" || s.type === "timeline"
    );
    const experienceItems: MayankExperienceItem[] = Array.isArray(expSection?.items)
      ? expSection.items.map((item) => {
          const workDescription: string[] = item.description
            ? item.description.split("\n").map((b) => b.trim()).filter(Boolean)
            : [];

          return {
            id: item.id, // Preserves stable repeatable ID
            title: item.title,
            subtitle: item.subtitle || "",
            workType: (item.extra?.workType as string) || "Full-time",
            workDescription: workDescription.length > 0 ? workDescription : [item.title],
            dateText: item.dateRange || "Current",
          };
        })
      : [];

    const experiences: MayankExperiences = {
      experiences: experienceItems,
    };

    // 7. Projects (Preserves stable repeatable IDs)
    const projSection = data.sections?.find(
      (s) => s.id === "projects" || s.type === "projects"
    );
    const projectItems: MayankProjectItem[] = Array.isArray(projSection?.items)
      ? projSection.items.map((item) => {
          const links = (item.links || []).map((l) => ({
            text: l.label || (l.type === "repo" ? "GitHub" : "Live Demo"),
            href: l.url,
          }));

          return {
            id: item.id, // Preserves stable repeatable ID
            title: item.title,
            bodyText: item.description || item.subtitle || "",
            image: item.imageUrl || undefined,
            links,
            tags: Array.isArray(item.tags) ? item.tags : [],
          };
        })
      : [];

    const projects: MayankProjects = {
      projects: projectItems,
    };

    // 8. Dynamic Navigation & Routes (Generated ONLY for populated sections)
    const navSections: MayankNavbarSection[] = [{ title: "Home", href: "/" }];
    const routeSections: MayankRoute[] = [];

    if (about.about) {
      navSections.push({ title: "About", href: "/about" });
      routeSections.push({ component: "About", path: "/about", headerTitle: "About" });
    }

    if (skills.skills.length > 0) {
      navSections.push({ title: "Skills", href: "/skills" });
      routeSections.push({ component: "Skills", path: "/skills", headerTitle: "Skills" });
    }

    if (education.education.length > 0) {
      navSections.push({ title: "Education", href: "/education" });
      routeSections.push({ component: "Education", path: "/education", headerTitle: "Education" });
    }

    if (experiences.experiences.length > 0) {
      navSections.push({ title: "Experience", href: "/experience" });
      routeSections.push({ component: "Experience", path: "/experience", headerTitle: "Experience" });
    }

    if (projects.projects.length > 0) {
      navSections.push({ title: "Projects", href: "/projects" });
      routeSections.push({ component: "Projects", path: "/projects", headerTitle: "Projects" });
    }

    const navbar: MayankNavbar = {
      logo: {
        text: data.identity.fullName || "Portfolio",
        height: 45,
        width: 50,
      },
      sections: navSections,
    };

    const routes: MayankRoutes = {
      sections: routeSections,
    };

    return {
      navbar,
      routes,
      home,
      social,
      about,
      skills,
      education,
      experiences,
      projects,
    };
  }
}

// Auto-register adapter with central AdapterRegistry
AdapterRegistry.register(new MayankViteAdapter());

