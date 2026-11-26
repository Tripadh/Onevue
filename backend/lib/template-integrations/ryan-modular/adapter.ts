/**
 * OneVue Phase 5 - Ryan Modular (tpl-ryan-modular) Integration Adapter
 * Transforms normalized TemplateData into modular section JSON files for the Vite + Swiper SPA.
 */

import { CompleteProfile, TemplateData } from "../../profile-architecture/types";
import { ITemplateAdapter, AdapterExecutionOptions } from "../../template-pipeline/types";
import { UniversalTemplateAdapter, AdapterRegistry } from "../../template-pipeline/registry";
import {
  RyanModularPayload,
  RyanProfileJson,
  RyanSectionsJson,
  RyanSectionDescriptor,
  RyanSectionData,
  RyanTimelineItem,
  RyanPortfolioItem,
  RyanModularAdapterOptions,
} from "./types";

export class RyanModularAdapter implements ITemplateAdapter {
  readonly id = "adapter-tpl-ryan-modular";
  readonly templateId = "tpl-ryan-modular";
  readonly version = "1.0.0";
  readonly supportedDomains = ["student", "professional", "freelancer", "creator", "business"] as const;

  private universalAdapter: UniversalTemplateAdapter;

  constructor() {
    this.universalAdapter = new UniversalTemplateAdapter(this.templateId);
  }

  isCompatible(profile: CompleteProfile, manifest?: any): boolean {
    return this.universalAdapter.isCompatible(profile, manifest);
  }

  adapt(profile: CompleteProfile, options: AdapterExecutionOptions): TemplateData {
    return this.universalAdapter.adapt(profile, options);
  }

  /**
   * Transforms normalized TemplateData into the complete set of modular JSON files.
   */
  mapToPayload(
    data: TemplateData,
    options: RyanModularAdapterOptions = {}
  ): RyanModularPayload {
    const locale = options.locale || "en";
    const fullName = data.identity.fullName || "";

    // 1. Roles list from headline
    const roles: string[] = [];
    if (data.identity.headline) {
      if (data.identity.headline.includes("|")) {
        roles.push(...data.identity.headline.split("|").map((s) => s.trim()).filter(Boolean));
      } else if (data.identity.headline.includes("&")) {
        roles.push(...data.identity.headline.split("&").map((s) => s.trim()).filter(Boolean));
      } else {
        roles.push(data.identity.headline);
      }
    } else {
      roles.push(data.domain === "student" ? "Student & Developer" : "Professional Engineer");
    }

    // 2. Profile JSON (public/data/profile.json)
    const profile: RyanProfileJson = {
      name: fullName,
      profilePictureUrl: data.identity.avatarUrl || "images/pictures/profile-picture-{theme}.jpg",
      resumePdfUrl: "",
      statusCircleVisible: true,
      statusCircleVariant: options.statusCircleVariant || "available",
      statusCircleHoverMessage: "status_message_available_for_freelance",
      locales: {
        [locale]: {
          localized_name: fullName,
          localized_name_stylized: `[[${fullName}]]`,
          status_message_available_for_freelance: "Available for new projects!",
          roles,
        },
      },
    };

    // 3. Dynamic Section Registry (public/data/sections.json)
    const sectionDescriptors: RyanSectionDescriptor[] = [
      {
        id: "about",
        categoryId: "home",
        jsonPath: "/data/sections/cover.json",
        faIcon: "fa-solid fa-address-card",
      },
    ];

    // Education items (Preserves stable repeatable IDs)
    const eduSection = data.sections?.find((s) => s.id === "education" || s.type === "education");
    const hasEducation = Array.isArray(eduSection?.items) && eduSection.items.length > 0;
    if (hasEducation) {
      sectionDescriptors.push({
        id: "education",
        categoryId: "background",
        jsonPath: "/data/sections/education.json",
        faIcon: "fa-solid fa-graduation-cap",
      });
    }

    // Skills
    const hasSkills = Array.isArray(data.skills) && data.skills.length > 0;
    if (hasSkills) {
      sectionDescriptors.push({
        id: "skills",
        categoryId: "showcase",
        jsonPath: "/data/sections/skills.json",
        faIcon: "fa-solid fa-tools",
      });
    }

    // Experience items (Preserves stable repeatable IDs)
    const expSection = data.sections?.find((s) => s.id === "experience" || s.type === "timeline");
    const hasExperience = Array.isArray(expSection?.items) && expSection.items.length > 0;
    if (hasExperience) {
      sectionDescriptors.push({
        id: "experience",
        categoryId: "background",
        jsonPath: "/data/sections/experience.json",
        faIcon: "fa-solid fa-briefcase",
      });
    }

    // Projects / Portfolio (Preserves stable repeatable IDs)
    const projSection = data.sections?.find((s) => s.id === "projects" || s.type === "projects");
    const hasProjects = Array.isArray(projSection?.items) && projSection.items.length > 0;
    if (hasProjects) {
      sectionDescriptors.push({
        id: "portfolio",
        categoryId: "showcase",
        jsonPath: "/data/sections/portfolio.json",
        faIcon: "fa-solid fa-folder-open",
      });
    }

    // Contact
    sectionDescriptors.push({
      id: "contact",
      categoryId: "more",
      jsonPath: "/data/sections/contact.json",
      faIcon: "fa-solid fa-pen-to-square",
    });

    const sections: RyanSectionsJson = {
      sections: sectionDescriptors,
    };

    // 4. Cover Section (public/data/sections/cover.json)
    const coverInlineItems: Array<{ id: number; label: string; link: { href: string; tooltipString: string }; faIcon: string }> = [];
    let inlineIdCounter = 1;

    if (data.identity.location) {
      coverInlineItems.push({
        id: inlineIdCounter++,
        label: data.identity.location,
        link: { href: "", tooltipString: "" },
        faIcon: "pi pi-map-marker",
      });
    }

    if (data.contact?.email) {
      coverInlineItems.push({
        id: inlineIdCounter++,
        label: data.contact.email,
        link: { href: `mailto:${data.contact.email}`, tooltipString: "email_me" },
        faIcon: "fa-regular fa-envelope",
      });
    }

    if (Array.isArray(data.contact?.socialLinks)) {
      for (const link of data.contact.socialLinks) {
        const plat = (link.platform || "").toLowerCase();
        let icon = "fa-solid fa-globe";
        if (plat === "github") icon = "fa-brands fa-github";
        else if (plat === "linkedin") icon = "fa-brands fa-linkedin";
        else if (plat === "twitter" || plat === "x") icon = "fa-brands fa-twitter";

        coverInlineItems.push({
          id: inlineIdCounter++,
          label: link.label || link.platform,
          link: { href: link.url, tooltipString: link.platform },
          faIcon: icon,
        });
      }
    }

    const coverSection: RyanSectionData = {
      title: {
        locales: {
          [locale]: {
            title_short: "Welcome!",
            title_short_nav: "About me",
            title_long_prefix: "Hello...",
            title_long: `I'm {{${fullName}!}}`,
          },
        },
      },
      articles: [
        {
          id: 1,
          component: "ArticleInlineList",
          locales: {},
          settings: {
            order_items_by: "id",
            order_items_sort: "asc",
            display_as_list_if_width_is_lower_than: 380,
          },
          items: coverInlineItems,
        },
        {
          id: 2,
          component: "ArticleText",
          locales: {
            [locale]: {
              title: "A bit about {{myself}}",
              text: data.identity.biography || "Welcome to my portfolio website.",
            },
          },
          settings: {},
          items: null,
        },
      ],
    };

    // 5. Experience Section (public/data/sections/experience.json)
    let experienceSection: RyanSectionData<RyanTimelineItem> | undefined = undefined;
    if (hasExperience) {
      const items: RyanTimelineItem[] = expSection!.items.map((item, idx) => ({
        id: item.id || idx + 1, // Preserves stable repeatable ID
        faIcon: "fa-solid fa-briefcase",
        faIconColors: { bg: "", fill: "" },
        locales: {
          [locale]: {
            title: item.title,
            institution: item.subtitle || "",
            text: item.description || item.title,
            list: [],
            tags: item.tags || [],
          },
        },
      }));

      experienceSection = {
        title: {
          locales: {
            [locale]: {
              title_short: "Experience",
              title_short_nav: "Experience",
              title_long_prefix: "Summary of my",
              title_long: "{{Work}} Experience",
            },
          },
        },
        articles: [
          {
            id: 1,
            component: "ArticleTimeline",
            locales: {},
            settings: { order_items_by: "id", order_items_sort: "asc" },
            items,
          },
        ],
      };
    }

    // 6. Education Section (public/data/sections/education.json)
    let educationSection: RyanSectionData<RyanTimelineItem> | undefined = undefined;
    if (hasEducation) {
      const items: RyanTimelineItem[] = eduSection!.items.map((item, idx) => ({
        id: item.id || idx + 1, // Preserves stable repeatable ID
        faIcon: "fa-solid fa-graduation-cap",
        faIconColors: { bg: "", fill: "" },
        locales: {
          [locale]: {
            title: item.title,
            institution: item.subtitle || (item.extra?.organization as string) || "",
            text: item.description || item.title,
            list: [],
            tags: item.tags || [],
          },
        },
      }));

      educationSection = {
        title: {
          locales: {
            [locale]: {
              title_short: "Education",
              title_short_nav: "Education",
              title_long_prefix: "Academic",
              title_long: "{{Education}} & Training",
            },
          },
        },
        articles: [
          {
            id: 1,
            component: "ArticleTimeline",
            locales: {},
            settings: { order_items_by: "id", order_items_sort: "asc" },
            items,
          },
        ],
      };
    }

    // 7. Portfolio Section (public/data/sections/portfolio.json)
    let portfolioSection: RyanSectionData<RyanPortfolioItem> | undefined = undefined;
    if (hasProjects) {
      const items: RyanPortfolioItem[] = projSection!.items.map((item, idx) => {
        const links: Array<{ href: string; tooltipString: string; faIcon: string }> = [];
        if (Array.isArray(item.links)) {
          for (const l of item.links) {
            links.push({
              href: l.url,
              tooltipString: l.label || (l.type === "repo" ? "GitHub" : "Demo"),
              faIcon: l.type === "repo" ? "fa-brands fa-github" : "fa-solid fa-arrow-up-right-from-square",
            });
          }
        }

        return {
          id: item.id || idx + 1, // Preserves stable repeatable ID
          categoryId: "category_projects",
          faIcon: "fa-solid fa-laptop-code",
          preview: {
            links,
          },
          locales: {
            [locale]: {
              title: item.title || item.subtitle || "Project",
              text: item.description || item.subtitle || "",
              tags: Array.isArray(item.tags) ? item.tags : [],
            },
          },
        };
      });

      portfolioSection = {
        title: {
          locales: {
            [locale]: {
              title_short: "Projects",
              title_short_nav: "Projects",
              title_long_prefix: "Showcase of my",
              title_long: "{{Featured}} Projects",
            },
          },
        },
        articles: [
          {
            id: 1,
            component: "ArticlePortfolio",
            locales: {
              [locale]: {
                category_all: "All",
                category_projects: "Projects",
              },
            },
            settings: {
              categorize_by: ["category_projects"],
              order_items_by: "id",
              order_items_sort: "asc",
            },
            items,
          },
        ],
      };
    }

    // 8. Skills Section (public/data/sections/skills.json)
    let skillsSection: RyanSectionData | undefined = undefined;
    if (hasSkills) {
      const skillItems = (data.skills || []).map((sk, idx) => ({
        id: idx + 1,
        faIcon: "fa-solid fa-code",
        value: 90,
        locales: {
          [locale]: {
            title: sk.name,
          },
        },
      }));

      skillsSection = {
        title: {
          locales: {
            [locale]: {
              title_short: "Skills",
              title_short_nav: "Skills",
              title_long_prefix: "Technical",
              title_long: "{{Core}} Capabilities",
            },
          },
        },
        articles: [
          {
            id: 1,
            component: "ArticleSkills",
            locales: {},
            settings: { order_items_by: "id", order_items_sort: "asc" },
            items: skillItems,
          },
        ],
      };
    }

    // 9. Contact Section (public/data/sections/contact.json)
    const contactInfoItems: Array<any> = [];
    let contactIdCounter = 1;

    if (data.contact?.email) {
      contactInfoItems.push({
        id: contactIdCounter++,
        faIcon: "fa-solid fa-envelope",
        label: data.contact.email,
        link: { href: `mailto:${data.contact.email}`, tooltipString: "email_me" },
        copyToClipboardButton: true,
        locales: {
          [locale]: { title: "E-mail" },
        },
      });
    }

    if (data.contact?.phone) {
      contactInfoItems.push({
        id: contactIdCounter++,
        faIcon: "fa-solid fa-phone",
        label: data.contact.phone,
        link: { href: `tel:${data.contact.phone}`, tooltipString: "call_me" },
        copyToClipboardButton: true,
        locales: {
          [locale]: { title: "Phone" },
        },
      });
    }

    const contactSection: RyanSectionData = {
      title: {
        locales: {
          [locale]: {
            title_short: "Contact",
            title_short_nav: "Contact",
            title_long_prefix: "Get in touch",
            title_long: "{{Contact}} Me",
          },
        },
      },
      articles: [
        {
          id: 1,
          component: "ArticleInfoList",
          settings: { order_items_by: "id", order_items_sort: "asc" },
          locales: {
            [locale]: { title: "Direct Contact Information" },
          },
          items: contactInfoItems,
        },
      ],
    };

    return {
      profile,
      sections,
      coverSection,
      educationSection,
      experienceSection,
      portfolioSection,
      skillsSection,
      contactSection,
    };
  }
}

// Auto-register adapter with central AdapterRegistry
AdapterRegistry.register(new RyanModularAdapter());

