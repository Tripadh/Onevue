/**
 * OneVue Phase 5 - Ryan Modular (tpl-ryan-modular) Integration Types
 * Defines the exact modular JSON contracts expected by the React + Vite + Swiper SPA.
 */

export interface RyanLocaleProfile {
  localized_name?: string;
  localized_name_stylized?: string;
  status_message_available_for_freelance?: string;
  roles: string[];
  name_pronunciation_ipa?: string;
  name_pronunciation_audio_url?: string;
}

export interface RyanProfileJson {
  name: string;
  profilePictureUrl: string;
  resumePdfUrl: string;
  statusCircleVisible: boolean;
  statusCircleVariant: "available" | "busy" | "away";
  statusCircleHoverMessage: string;
  locales: Record<string, RyanLocaleProfile>;
}

export interface RyanSectionDescriptor {
  id: string;
  categoryId: "home" | "background" | "showcase" | "more";
  jsonPath: string;
  faIcon: string;
}

export interface RyanSectionsJson {
  sections: RyanSectionDescriptor[];
}

export interface RyanSectionTitleLocale {
  title_short: string;
  title_short_nav: string;
  title_long_prefix: string;
  title_long: string;
}

export interface RyanSectionTitle {
  locales: Record<string, RyanSectionTitleLocale>;
}

export interface RyanTimelineItemLocale {
  title: string;
  province?: string;
  country?: string;
  institution?: string;
  text: string;
  list?: string[];
  tags?: string[];
}

export interface RyanTimelineItem {
  id: string | number;
  img?: string;
  faIcon?: string;
  faIconColors?: { bg: string; fill: string };
  dateStart?: { year: number; month?: number };
  dateEnd?: { year: number; month?: number };
  locales: Record<string, RyanTimelineItemLocale>;
}

export interface RyanPortfolioLink {
  href: string;
  tooltipString: string;
  faIcon: string;
}

export interface RyanPortfolioItemLocale {
  title: string;
  text: string;
  tags: string[];
}

export interface RyanPortfolioItem {
  id: string | number;
  categoryId: string;
  img?: string;
  faIcon?: string;
  faIconColors?: { bg: string; fill: string };
  preview?: {
    links?: RyanPortfolioLink[];
    screenshots?: string[];
    screenshotsAspectRatio?: string;
    youtubeVideo?: string;
  };
  locales: Record<string, RyanPortfolioItemLocale>;
}

export interface RyanSectionArticle<TItem = any> {
  id: number;
  component: string;
  settings?: Record<string, any>;
  locales: Record<string, any>;
  items: TItem[] | null;
}

export interface RyanSectionData<TItem = any> {
  title: RyanSectionTitle;
  articles: Array<RyanSectionArticle<TItem>>;
}

export interface RyanModularPayload {
  profile: RyanProfileJson;
  sections: RyanSectionsJson;
  coverSection: RyanSectionData;
  educationSection?: RyanSectionData<RyanTimelineItem>;
  experienceSection?: RyanSectionData<RyanTimelineItem>;
  portfolioSection?: RyanSectionData<RyanPortfolioItem>;
  skillsSection?: RyanSectionData;
  contactSection: RyanSectionData;
}

export interface RyanModularAdapterOptions {
  locale?: string;
  statusCircleVariant?: "available" | "busy" | "away";
}

