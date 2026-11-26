/**
 * OneVue Production-Grade Profile Data Architecture
 * Core TypeScript Types & Interfaces (v2.0)
 */

export type DomainType = "student" | "professional" | "freelancer" | "creator" | "business";

export type SocialPlatform =
  | "github"
  | "linkedin"
  | "twitter"
  | "instagram"
  | "youtube"
  | "twitch"
  | "dribbble"
  | "behance"
  | "website"
  | "other";

export type VisibilityLevel = "public" | "private";

export interface MediaReference {
  assetId: string;
  url: string;
  altText: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
    aspectRatio: string;
  };
}

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  url: string;
  label?: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category?: string;
  level?: number;
  icon?: string;
}

export interface LanguageItem {
  id: string;
  language: string;
  proficiency: "native" | "fluent" | "professional" | "conversational" | "basic";
}

export interface VisibilitySettings {
  email: VisibilityLevel;
  phone: VisibilityLevel;
  profileStatus: "public" | "unlisted" | "private";
}

export interface SeoSettings {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
}

export interface SharedProfile {
  fullName: string;
  displayName?: string;
  headline: string;
  biography: string;
  avatar?: MediaReference;
  coverPhoto?: MediaReference;
  contact: {
    email: string;
    phone?: string;
    location?: string;
    website?: string;
    socialLinks: SocialLink[];
  };
  skills: SkillItem[];
  languages: LanguageItem[];
  visibility: VisibilitySettings;
  seo: SeoSettings;
}

/* ========================================================================== */
/* DOMAIN SPECIFIC EXTENSIONS                                                 */
/* ========================================================================== */

export interface StudentEducation {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: number;
  endYear?: number;
  gpa?: string;
  honors?: string[];
  activities?: string;
  description?: string;
}

export interface StudentProject {
  id: string;
  title: string;
  description: string;
  thumbnail?: MediaReference;
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
  featured: boolean;
}

export interface StudentCertification {
  id: string;
  name: string;
  issuer: string;
  issueDate: string;
  expirationDate?: string;
  credentialUrl?: string;
  credentialId?: string;
}

export interface StudentResearch {
  id: string;
  title: string;
  authors?: string[];
  publication?: string;
  date?: string;
  paperUrl?: string;
  summary: string;
}

export interface StudentExtracurricular {
  id: string;
  role: string;
  organization: string;
  startYear: number;
  endYear?: number;
  description?: string;
}

export interface StudentProfileExtension {
  domain: "student";
  education: StudentEducation[];
  projects: StudentProject[];
  certifications: StudentCertification[];
  research: StudentResearch[];
  extracurriculars: StudentExtracurricular[];
  resume?: {
    assetId: string;
    downloadUrl: string;
    filename: string;
    fileSizeBytes: number;
    updatedAt: string;
  };
}

export interface ProfessionalExperience {
  id: string;
  companyName: string;
  roleTitle: string;
  employmentType: "full-time" | "part-time" | "contract" | "freelance";
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  responsibilities: string[];
  technologies?: string[];
  companyLogo?: MediaReference;
}

export interface ProfessionalAchievement {
  id: string;
  title: string;
  year?: number;
  metrics?: string;
  description?: string;
}

export interface ProfessionalRecommendation {
  id: string;
  authorName: string;
  authorRole: string;
  authorCompany: string;
  authorAvatar?: MediaReference;
  relationship: string;
  text: string;
}

export interface ProfessionalProfileExtension {
  domain: "professional";
  currentPosition?: {
    roleTitle: string;
    companyName: string;
    since: string;
    employmentType: "full-time" | "part-time" | "contract" | "consulting";
  };
  experience: ProfessionalExperience[];
  careerAchievements: ProfessionalAchievement[];
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    fieldOfStudy: string;
    graduationYear?: number;
  }>;
  certifications: StudentCertification[];
  recommendations: ProfessionalRecommendation[];
  resume?: {
    assetId: string;
    downloadUrl: string;
    filename: string;
    fileSizeBytes: number;
    updatedAt: string;
  };
}

export interface FreelancerService {
  id: string;
  title: string;
  shortDescription: string;
  deliverables: string[];
  pricing?: {
    model: "hourly" | "fixed_project" | "retainer" | "contact_for_pricing";
    startingPrice?: number;
    currency?: string;
    unit?: string;
  };
  icon?: string;
}

export interface FreelancerCaseStudy {
  id: string;
  clientName: string;
  projectTitle: string;
  challenge: string;
  solution: string;
  results: string;
  thumbnail?: MediaReference;
  deliverableUrl?: string;
  tags: string[];
}

export interface FreelancerPortfolioItem {
  id: string;
  title: string;
  category: string;
  thumbnail: MediaReference;
  galleryImages?: MediaReference[];
  client?: string;
  year?: number;
  url?: string;
}

export interface FreelancerTestimonial {
  id: string;
  clientName: string;
  clientTitle: string;
  clientCompany: string;
  clientAvatar?: MediaReference;
  quote: string;
  projectReferenceId?: string;
  rating?: number;
}

export interface FreelancerProfileExtension {
  domain: "freelancer";
  availability: {
    status: "available_now" | "available_soon" | "booked_out" | "not_accepting";
    nextAvailableDate?: string;
    workPreference: "remote_only" | "hybrid" | "on_site";
  };
  services: FreelancerService[];
  caseStudies: FreelancerCaseStudy[];
  portfolio: FreelancerPortfolioItem[];
  testimonials: FreelancerTestimonial[];
  booking: {
    calendarUrl?: string;
    hourlyRateDisplay?: string;
    minimumProjectBudget?: string;
  };
}

export interface CreatorPlatform {
  id: string;
  platformName: "youtube" | "twitch" | "tiktok" | "podcast" | "substack" | "patreon" | "github_sponsors" | "discord";
  channelUrl: string;
  handle: string;
  subscriberCount?: string;
}

export interface CreatorFeaturedContent {
  id: string;
  title: string;
  type: "video" | "podcast_episode" | "article" | "open_source_tool";
  embedUrl?: string;
  directUrl: string;
  thumbnail?: MediaReference;
  publishedDate?: string;
  viewOrReadCount?: string;
}

export interface CreatorCollaboration {
  id: string;
  brandName: string;
  brandLogo?: MediaReference;
  campaignDescription?: string;
  campaignUrl?: string;
}

export interface CreatorProfileExtension {
  domain: "creator";
  category: "developer_educator" | "tech_reviewer" | "digital_artist" | "podcaster" | "writer" | "video_creator" | "other";
  platforms: CreatorPlatform[];
  featuredContent: CreatorFeaturedContent[];
  collaborations: CreatorCollaboration[];
  merchOrStoreLinks: Array<{
    id: string;
    title: string;
    url: string;
    thumbnail?: MediaReference;
    price?: string;
  }>;
}

export interface BusinessProductOrService {
  id: string;
  name: string;
  description: string;
  iconOrImage?: MediaReference;
  featureList: string[];
  pricingTier?: string;
  actionUrl?: string;
}

export interface BusinessTeamMember {
  id: string;
  name: string;
  role: string;
  avatar?: MediaReference;
  bio?: string;
  linkedInUrl?: string;
  twitterUrl?: string;
  isLeadership: boolean;
}

export interface BusinessProfileExtension {
  domain: "business";
  companyInfo: {
    legalName: string;
    brandName: string;
    tagline: string;
    logo?: MediaReference;
    industry: string;
    companySize?: "1-10" | "11-50" | "51-200" | "201-500" | "500+";
    foundedYear?: number;
    headquarters?: string;
  };
  productsOrServices: BusinessProductOrService[];
  teamMembers: BusinessTeamMember[];
  clientLogos: Array<{
    id: string;
    clientName: string;
    logo: MediaReference;
    websiteUrl?: string;
  }>;
  businessHours?: Array<{
    day: "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
    hours: string;
  }>;
}

export type DomainProfileExtension =
  | StudentProfileExtension
  | ProfessionalProfileExtension
  | FreelancerProfileExtension
  | CreatorProfileExtension
  | BusinessProfileExtension;

export interface CompleteProfile {
  schemaVersion: "2.0";
  userId: string;
  username: string;
  domain: DomainType;
  shared: SharedProfile;
  domainData: DomainProfileExtension;
  createdAt: string;
  updatedAt: string;
}

/* ========================================================================== */
/* TEMPLATE-FACING NORMALIZED CONTRACT (TemplateData)                         */
/* ========================================================================== */

export type SectionType = 
  | "projects"
  | "timeline"
  | "education"
  | "services"
  | "testimonials"
  | "content"
  | "team"
  | "custom";

export interface NormalizedItem {
  id: string;
  title: string;
  subtitle?: string;
  dateRange?: string;
  description?: string;
  imageUrl?: string;
  tags?: string[];
  links?: Array<{ label: string; url: string; type: "demo" | "repo" | "article" | "external" }>;
  metrics?: string;
  featured?: boolean;
  extra?: Record<string, unknown>;
}

export interface NormalizedSection {
  id: string;
  type: SectionType;
  title: string;
  description?: string;
  items: NormalizedItem[];
}

export interface TemplateData {
  version: "2.0";
  domain: DomainType;
  templateId: string;
  identity: {
    username: string;
    fullName: string;
    displayName: string;
    headline: string;
    biography: string;
    avatarUrl?: string;
    coverPhotoUrl?: string;
    location?: string;
  };
  contact: {
    email?: string;
    phone?: string;
    website?: string;
    bookingUrl?: string;
    socialLinks: Array<{ platform: string; url: string; label?: string }>;
  };
  skills: Array<{ name: string; category?: string; level?: number; icon?: string }>;
  languages: Array<{ language: string; proficiency: string }>;
  sections: NormalizedSection[];
  customization: {
    accentColor: string;
    themeMode: "light" | "dark" | "system";
    fontFamily: string;
    visibleSectionIds: string[];
    sectionOrder: string[];
  };
  seo: {
    title: string;
    description: string;
    ogImageUrl?: string;
  };
}

