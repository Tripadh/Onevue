/**
 * OneVue Phase 5 - DevPortfolio (tpl-devportfolio) Integration Types
 * Strictly mirrors and extends the native siteConfig contract expected by the Astro template.
 */

export interface DevPortfolioProject {
  /** Stable repeatable record ID preserved from Phase 3/4 */
  id?: string;
  name: string;
  description: string;
  link?: string;
  skills: string[];
}

export interface DevPortfolioExperience {
  /** Stable repeatable record ID preserved from Phase 3/4 */
  id?: string;
  company: string;
  title: string;
  dateRange: string;
  bullets: string[];
}

export interface DevPortfolioEducation {
  /** Stable repeatable record ID preserved from Phase 3/4 */
  id?: string;
  school: string;
  degree: string;
  dateRange: string;
  achievements: string[];
}

export interface DevPortfolioSocialLinks {
  email?: string;
  linkedin?: string;
  twitter?: string;
  github?: string;
}

export interface DevPortfolioSiteConfig {
  name: string;
  title: string;
  description: string;
  accentColor: string;
  social: DevPortfolioSocialLinks;
  /** Optional biography - undefined preserved when omitted in profile */
  aboutMe?: string;
  skills: string[];
  projects: DevPortfolioProject[];
  experience: DevPortfolioExperience[];
  education: DevPortfolioEducation[];
  /** Optional locale tag (e.g. 'en') */
  locale?: string;
}

export interface DevPortfolioAdapterOptions {
  locale?: string;
  accentColorFallback?: string;
}

