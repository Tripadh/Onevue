/**
 * OneVue Phase 5 - Mayank Vite (tpl-mayank-vite) Integration Types
 * Defines the exact JSON contracts expected by the React 18 client-side SPA.
 */

export interface MayankNavbarSection {
  title: string;
  href: string;
  type?: "link";
}

export interface MayankNavbar {
  logo?: {
    source?: string;
    text?: string;
    height?: number;
    width?: number;
  };
  sections: MayankNavbarSection[];
}

export interface MayankRoute {
  component: "About" | "Skills" | "Education" | "Experience" | "Projects";
  path: string;
  headerTitle: string;
}

export interface MayankRoutes {
  sections: MayankRoute[];
}

export interface MayankHome {
  name: string;
  roles: string[];
  status?: string;
}

export interface MayankSocialLink {
  network: string;
  href: string;
}

export interface MayankSocial {
  social: MayankSocialLink[];
}

export interface MayankAbout {
  about?: string;
  imageSource?: string;
}

export interface MayankSkillItem {
  id?: string;
  title: string;
  icon?: string;
}

export interface MayankSkillGroup {
  title: string;
  items: MayankSkillItem[];
}

export interface MayankSkills {
  intro: string;
  skills: MayankSkillGroup[];
}

export interface MayankEducationItem {
  id?: string;
  title: string;
  cardTitle: string;
  cardSubtitle: string;
  cardDetailedText?: string;
  icon?: {
    src?: string;
  };
}

export interface MayankEducation {
  education: MayankEducationItem[];
}

export interface MayankExperienceItem {
  id?: string;
  title: string;
  subtitle: string;
  workType?: string;
  workDescription: string[];
  dateText: string;
}

export interface MayankExperiences {
  experiences: MayankExperienceItem[];
}

export interface MayankProjectLink {
  text: string;
  href: string;
}

export interface MayankProjectItem {
  id?: string;
  title: string;
  bodyText: string;
  image?: string;
  links: MayankProjectLink[];
  tags: string[];
}

export interface MayankProjects {
  projects: MayankProjectItem[];
}

export interface MayankVitePayload {
  navbar: MayankNavbar;
  routes: MayankRoutes;
  home: MayankHome;
  social: MayankSocial;
  about: MayankAbout;
  skills: MayankSkills;
  education: MayankEducation;
  experiences: MayankExperiences;
  projects: MayankProjects;
}

export interface MayankViteAdapterOptions {
  locale?: string;
  statusMessageFallback?: string;
}

