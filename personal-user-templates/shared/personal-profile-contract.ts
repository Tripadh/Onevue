/**
 * =========================================================================
 * OneVue — Shared Personal Profile Contract
 * =========================================================================
 *
 * The data contract shared by ALL Personal User templates (01–06).
 *
 * Templates 01–03 live in `personal-user-templates/`.
 * Templates 04–06 are built by another developer in a separate workspace.
 * Both must produce the same shapes so that any of the six can be
 * registered, previewed and published interchangeably.
 *
 * ---- How this relates to the rest of OneVue --------------------------------
 *
 * `backend/lib/public-profile-dto.ts` defines `PublicProfileDTO_v1`
 * (`PUBLIC_PROFILE_SCHEMA_VERSION = "1.0.0"`) for the professional profile
 * types: student, professional, freelancer, creator, business. Those shapes
 * are résumé-shaped — education, projects, skills, credentials, achievements,
 * resume — and none of them belongs on a casual personal profile.
 *
 * So Personal User gets its OWN DTO family, `PersonalProfileDTO_v1`, whose
 * schema version is `"personal-1.0.0"`. It is deliberately distinct from
 * `"1.0.0"` so the two families can never be confused by the backend's
 * `supportedDtoVersions` check.
 *
 * It reuses the professional DTO's vocabulary wherever the meaning is
 * identical (`meta`, `profile`, `contact.socialLinks`, `media`) and adds a
 * `personal` block for the guns.lol-derived fields that have no professional
 * equivalent.
 *
 * `backend/lib/template-registry.ts` defines `TemplateDefinition` and
 * `TemplateRelease`. The registry types below mirror those field-for-field so
 * that a `PERSONAL_TEMPLATE_CATALOG` can be lifted into the backend with
 * minimal editing.
 *
 * ---- Rules ----------------------------------------------------------------
 *
 * 1. This file has ZERO dependencies — no React, no imports. It can be copied
 *    into any workspace, any bundler, any framework.
 * 2. Adding a template must not change these types. New fields go in the
 *    template's OWN customization namespace, not here.
 * 3. Verification is NOT modelled. There is no `verified` badge, no
 *    `isOfficial` flag. Badges are self-declared by the profile owner.
 * 4. Media URLs are whatever the host stores. This prototype uses browser
 *    object URLs, which are session-only by construction.
 *
 * =========================================================================
 */

/* =========================================================================
 * 1. Schema version
 * ========================================================================= */

/** Version string for this DTO family. Distinct from `"1.0.0"`. */
export const PERSONAL_PROFILE_SCHEMA_VERSION = "personal-1.0.0" as const;

/** Every DTO version this contract family understands. */
export const SUPPORTED_PERSONAL_DTO_VERSIONS = ["personal-1.0.0"] as const;

/**
 * The shipped default accent colour.
 *
 * A template resolves this to its own foreground when the theme is light, so
 * the default accent stays readable on both a near-black and a paper page.
 * Any other value is the owner's choice and is used as given.
 */
export const DEFAULT_ACCENT_COLOR = "#fafafa";

/**
 * The shipped default glow colour. Resolved the same way as the accent: on a
 * light theme it becomes the foreground, so it stays visible.
 */
export const DEFAULT_GLOW_COLOR = "#fafafa";

/**
 * The canonical section ids a personal template may declare support for.
 * Every template in the family MUST use these ids, so that hiding or
 * reordering a section behaves identically across all six.
 */
export const PERSONAL_TEMPLATE_SECTIONS = [
  "identity",      // avatar, display name, username
  "status",        // the one-line status / headline
  "badges",        // the badge strip
  "bio",           // the longer description
  "socials",       // the social link row
  "metadata",      // location, view count, uid
  "music",         // the music control
] as const;

export type PersonalTemplateSection = (typeof PERSONAL_TEMPLATE_SECTIONS)[number];

/* =========================================================================
 * 2. Public content — `PersonalProfileDTO_v1`
 * ========================================================================= */

export interface IPersonalLocation {
  city?: string;
  state?: string;
  country?: string;
  /** Single free-text line, e.g. "Berlin, Germany". Never inferred. */
  formatted?: string;
}

export interface IPersonalProfile {
  displayName: string;
  preferredName: string;
  /** Fallback avatar text, e.g. "MD". */
  initials: string;
  /** One-line status, rendered directly beneath the name. */
  headline: string;
  bio: string;
  /** Empty string means "no avatar". */
  profilePhoto: string;
  location: IPersonalLocation;
  currentStatus: string;
}

/**
 * A badge on the profile.
 *
 * `platform` badges are OneVue-styled chips rendered from `label` + `tone`.
 * `custom` badges are owner-supplied images and use `imageUrl`.
 *
 * There is intentionally NO verified/official badge. Verification is a backend
 * capability and cannot be asserted from the client.
 */
export interface IPersonalBadge {
  id: string;
  kind: "platform" | "custom";
  label: string;
  /** Present for `custom` badges. */
  imageUrl?: string;
  /** CSS colour for `platform` badges. */
  tone?: string;
}

export interface IPersonalSocialLink {
  id: string;
  /** Platform key, e.g. "github", "instagram", "discord". */
  platform: string;
  url: string;
  category: string;
  username?: string;
  isPrimary?: boolean;
}

export interface IPersonalMediaItem {
  id: string;
  mediaUrl: string;
  mediaType: string;
  title: string;
  description?: string;
  category: string;
  isFeatured?: boolean;
  altText?: string;
}

/** The signature treatment: one flat `text-shadow` in the owner's colour. */
export interface IPersonalGlow {
  enabled: boolean;
  color: string;
}

export interface IPersonalStats {
  uid: string;
  views: number;
  /** The owner may hide the counter. */
  hideViews: boolean;
}

/**
 * The optional "click to enter" curtain. It hides an arbitrary owner-supplied
 * background until the visitor commits, and doubles as the autoplay unlock
 * for background music. Appropriate for a personal profile; not for a
 * recruiter-facing résumé.
 */
export interface IPersonalEnterGate {
  enabled: boolean;
  text: string;
  subtitle: string;
}

export interface IPersonalMeta {
  schemaVersion: typeof PERSONAL_PROFILE_SCHEMA_VERSION;
  username: string;
  canonicalUrl: string;
  publishedAt: string;
  templateId: string;
  templateVersion: string;
}

/* -------------------------------------------------------------------------
 * Page content
 *
 * The blocks a full-length personal site is made of. Every template renders
 * the same content; only the composition and the order differ.
 * ---------------------------------------------------------------------- */

/** A paragraph or an image inside the About section. */
export interface IPersonalAboutBlock {
  id: string;
  kind: "text" | "image";
  /** Optional heading for a text block. */
  heading?: string;
  /** The paragraph body. */
  body?: string;
  /** Image URL, for `kind: "image"`. */
  imageUrl?: string;
  /** Alternative text. Required for anything meaningful. */
  alt?: string;
  /** Caption shown under an image block. */
  caption?: string;
}

/** A labelled fact — "Based in", "Currently", "Previously". */
export interface IPersonalDetail {
  id: string;
  label: string;
  value: string;
}

export interface IPersonalAbout {
  /** Section heading. */
  heading: string;
  /** The lead paragraph. */
  description: string;
  /** Mixed text and image blocks, in order. */
  blocks: IPersonalAboutBlock[];
  /** Label and value pairs shown as a small table or list. */
  details: IPersonalDetail[];
}

/** One entry in the technology list. */
export interface IPersonalTechnology {
  id: string;
  name: string;
  /** Key into the template's icon catalogue. */
  icon: string;
  /** "Languages", "Infrastructure", "Design"… */
  category: string;
  /** Optional label — "daily", "shipped in production", and so on. */
  proficiency?: string;
}

/** One project in the showcase. */
export interface IPersonalProject {
  id: string;
  title: string;
  /** One line, shown in the index and under the title. */
  summary: string;
  /** The longer description. */
  description?: string;
  /** Cover image URL. Optional — a template renders its own fallback. */
  coverImage?: string;
  /** Technology names, matched against `tech`. */
  tech: string[];
  repoUrl?: string;
  liveUrl?: string;
  /** Featured projects get the hero treatment. */
  featured: boolean;
}

/** A personal section the owner writes themselves. */
export interface IPersonalCustomSection {
  id: string;
  heading: string;
  body: string;
  imageUrl?: string;
  visible: boolean;
}

export interface IPersonalHobby {
  id: string;
  label: string;
  /** Key into the template's icon catalogue. */
  icon?: string;
}

export interface IPersonalTrack {
  id: string;
  title: string;
  artist: string;
}

export interface IPersonalQuote {
  id: string;
  text: string;
  source?: string;
}

export interface IPersonalFact {
  id: string;
  text: string;
}

export interface IPersonalGalleryItem {
  id: string;
  imageUrl: string;
  alt: string;
  caption?: string;
}

/** Favourite games, films, books — anything list-shaped. */
export interface IPersonalFavourite {
  id: string;
  label: string;
  detail?: string;
}

/**
 * The personal content beyond work: what the person is actually like.
 */
export interface IPersonalContent {
  hobbies: IPersonalHobby[];
  favouriteMusic: IPersonalTrack[];
  currentlyListening: { title: string; artist: string };
  quotes: IPersonalQuote[];
  facts: IPersonalFact[];
  gallery: IPersonalGalleryItem[];
  favourites: IPersonalFavourite[];
  /** Additional sections the owner writes themselves. */
  sections: IPersonalCustomSection[];
}

export interface PersonalProfileDTO_v1 {
  meta: IPersonalMeta;
  profile: IPersonalProfile;
  personal: {
    /** Short status line. Distinct from `profile.currentStatus`. */
    status: string;
    badges: IPersonalBadge[];
    glow: IPersonalGlow;
    stats: IPersonalStats;
    enterGate: IPersonalEnterGate;
  };
  about: IPersonalAbout;
  tech: IPersonalTechnology[];
  projects: IPersonalProject[];
  content: IPersonalContent;
  contact: {
    socialLinks: IPersonalSocialLink[];
  };
  media: IPersonalMediaItem[];
}

/* =========================================================================
 * 3. Customization — presentation, not content
 * =========================================================================
 *
 * Mirrors OneVue's existing split: profile content is delivered in the DTO,
 * while presentation settings travel separately (see `UserWebsiteConfig.customization`
 * in the backend). Keeping them apart means a template can be swapped without
 * touching the owner's content.
 * ========================================================================= */

export type PersonalBackgroundType = "none" | "color" | "gradient" | "image" | "video";
export type PersonalBackgroundPosition = "center" | "top" | "bottom" | "left" | "right";
export type PersonalBackgroundFit = "cover" | "contain";

/**
 * Where a piece of media comes from.
 *
 * `"template"` means the media currently shown is the active template's own
 * default — the background video or the default track the template ships with.
 * `"custom"` means the owner supplied the asset themselves.
 *
 * The distinction is explicit rather than inferred from an empty URL so that
 * "the owner turned the media off" and "the owner has not chosen yet" stay
 * distinguishable, and so that switching templates can swap the default
 * without ever touching an owner upload.
 */
export type PersonalMediaOrigin = "template" | "custom";

/** How the media layer sits behind the page. */
export interface IPersonalMediaTreatment {
  /** Blur radius in px applied to the media layer. 0–24. */
  blur: number;
  /** Darkness overlay opacity, 0–1. */
  dim: number;
  position: PersonalBackgroundPosition;
  fit: PersonalBackgroundFit;
  /** 6 % overscale of the media layer, for parallax headroom. */
  parallax: boolean;
}

export interface IPersonalBackground {
  type: PersonalBackgroundType;
  /** Used when `type === "color"`. */
  color: string;
  gradientFrom: string;
  gradientTo: string;
  /** Degrees, 0–360. */
  gradientAngle: number;
  imageUrl: string;
  videoUrl: string;
  position: PersonalBackgroundPosition;
  fit: PersonalBackgroundFit;
  /** Blur radius in px applied to the media layer. 0–24. */
  blur: number;
  /** Darkness overlay opacity, 0–1. */
  dim: number;
  /** 6 % overscale of the media layer, for parallax headroom. */
  parallax: boolean;
  /**
   * Whether the media layer shows the template's default or the owner's own
   * asset. Only meaningful while `type` is `"image"` or `"video"`.
   */
  mediaOrigin: PersonalMediaOrigin;
  /**
   * The owner's treatment overrides, keyed by template id.
   *
   * A template's own default treatment applies until the owner changes
   * something, and then their change sticks for that template only — so
   * darkening the Night Shift background does not drag the Brutalist one
   * down with it when the template changes.
   */
  treatmentOverrides: Record<string, Partial<IPersonalMediaTreatment>>;
}

/** The owner chooses the track; the browser plays it only after a gesture. */
export interface IPersonalMusic {
  enabled: boolean;
  /** Empty string means "no track selected yet". */
  trackUrl: string;
  title: string;
  artist: string;
  /** 0–1. The shipped default track plays at 0.15. */
  volume: number;
  muted: boolean;
  /** Show the elapsed/total readouts, not just the control. */
  showPlayer: boolean;
  /**
   * Whether the selected track is the template's default or the owner's own
   * upload. `"template"` means the active template's own track is selected.
   */
  mediaOrigin: PersonalMediaOrigin;
}

export type PersonalThemeMode = "light" | "dark" | "auto";
/**
 * `template` means "use this template's own default face". Every other value
 * overrides it. A template that ignores this setting should still accept the
 * key, so that switching templates never loses the owner's preference.
 */
export type PersonalFontKey = "template" | "archivo" | "inter" | "serif" | "mono";
export type PersonalBorderStyle = "none" | "solid" | "dashed";
export type PersonalAnimation = "none" | "fade" | "rise" | "scale";
export type PersonalSpacing = "compact" | "normal" | "relaxed";

/** Which elements the owner wants shown. */
export interface IPersonalVisibility {
  avatar: boolean;
  displayName: boolean;
  username: boolean;
  status: boolean;
  bio: boolean;
  badges: boolean;
  socials: boolean;
  location: boolean;
  views: boolean;
  uid: boolean;
  music: boolean;
}

/** Which sections of the page are rendered. */
export interface IPersonalSectionVisibility {
  hero: boolean;
  about: boolean;
  tech: boolean;
  projects: boolean;
  personal: boolean;
}

/* -------------------------------------------------------------------------
 * Optional sections
 *
 * The identity page is the product. About, Tech, Projects and the personal
 * bundle are the four sections that already have a bespoke composition in
 * each template; everything else a profile owner might want — Experience,
 * Education, Achievements, Interests, a Gallery, Favourite music, Games,
 * Movies, a Timeline, or a block of their own prose — is expressed through
 * the generic section engine below.
 *
 * A generic section is a list of typed items drawn by one shared renderer
 * that takes a per-template look. That is what lets a newly added section
 * blend into whichever template it lands in without every template having
 * to hand-build every kind.
 * ---------------------------------------------------------------------- */

export type PersonalSectionKind =
  /** Free text blocks. */
  | "text"
  /** A grid of images. */
  | "image"
  /** Photographs. */
  | "gallery"
  /** Dated entries, newest first. */
  | "timeline"
  /** Role, organisation, period. */
  | "experience"
  /** Course, organisation, period. */
  | "education"
  /** Something worth listing. */
  | "achievement"
  /** A label and a value — a hobby, a favourite. */
  | "interest"
  /** A title and a creator — favourite music, a game, a film. */
  | "media";

export interface IPersonalSectionItem {
  id: string;
  /** The item's own name. */
  title: string;
  /** Organisation, creator, studio, category. */
  subtitle: string;
  /** Long-form body. */
  body: string;
  /** An image, where the kind takes one. */
  imageUrl: string;
  /** An optional link. */
  url: string;
  /** A period label — "2023 — now". */
  period: string;
}

export interface IPersonalSection {
  id: string;
  kind: PersonalSectionKind;
  /** Off sections stay in the list, in order, but are not rendered. */
  enabled: boolean;
  title: string;
  items: IPersonalSectionItem[];
}

/** Every section on the page, in the order it is rendered. */
export interface IPersonalSections {
  /** The built-in sections' flags. */
  visible: IPersonalSectionVisibility;
  /**
   * Section ids in display order — the built-in ids (`about`, `tech`,
   * `projects`, `personal`) and the ids of the generic sections alike.
   */
  order: string[];
  /** The generic sections. */
  extra: IPersonalSection[];
}

/* -------------------------------------------------------------------------
 * Effects
 *
 * Every effect here is optional and ships off. The defaults are chosen so
 * that a profile which nobody has touched reads as a finished page rather
 * than as a page wearing every effect at once.
 *
 * The vocabulary follows the reference implementation's: the name's effect
 * paints behind the glyphs, the glow is a separate flat shadow, and the
 * background effects are animated layers drawn between the media and the
 * content.
 * ---------------------------------------------------------------------- */

/** How the username is painted. */
export type PersonalUsernameEffect =
  | "none"
  /** A two-colour gradient. */
  | "gradient"
  /** A soft halo behind the glyphs. */
  | "glow"
  /** An animated hue sweep. */
  | "rainbow"
  /** A warm, flickering gradient. */
  | "fire"
  /** A highlight travelling across the letters. */
  | "sparkle"
  /** The name types itself out. */
  | "typewriter"
  /** A soft light band drifting across the letters. */
  | "shimmer";

/** The animated layer drawn over the background media. */
export type PersonalBackgroundEffect =
  | "none"
  | "aurora"
  | "fire"
  | "matrix"
  | "particles"
  | "rainbow"
  | "sparkle"
  | "pulse"
  | "zoom"
  | "blur"
  | "grain";

/** The frame drawn around the avatar. */
export type PersonalAvatarDecoration =
  | "none"
  | "ring"
  | "glow"
  | "pulse"
  | "orbit"
  | "corner";

/** The cursor presets that ship with the product. */
export type PersonalCursorPreset = "default" | "ring" | "crosshair" | "dot" | "arrow";

/** One element's glow. */
export interface IPersonalGlowTarget {
  enabled: boolean;
  color: string;
  /** Blur radius in px. */
  size: number;
}

export interface IPersonalEffects {
  username: {
    effect: PersonalUsernameEffect;
    /** The primary colour, where the effect takes one. */
    color: string;
    /** The secondary colour, where the effect takes two. */
    colorSecondary: string;
    /** Seconds per cycle. */
    speed: number;
  };
  /** Glow is configured per element, so a profile can light its name without
   * lighting everything around it. */
  glow: {
    username: IPersonalGlowTarget;
    socials: IPersonalGlowTarget;
    badges: IPersonalGlowTarget;
  };
  icons: {
    /** Force every social and status icon to one colour. */
    monochrome: boolean;
    color: string;
  };
  avatar: {
    decoration: PersonalAvatarDecoration;
    color: string;
  };
  background: {
    effect: PersonalBackgroundEffect;
    color: string;
    speed: number;
  };
  cursor: {
    mode: "default" | "preset" | "custom";
    preset: PersonalCursorPreset;
    /** The owner's own cursor, as a session object URL. */
    customUrl: string;
    hotspotX: number;
    hotspotY: number;
  };
}

export interface IPersonalAppearance {
  /** `auto` picks light or dark from the background's luminance. */
  themeMode: PersonalThemeMode;
  accentColor: string;
  glowEnabled: boolean;
  glowColor: string;
  /**
   * The owner's text colour. Empty means "use the template's own colour",
   * which is what keeps a template looking like itself.
   */
  textColor: string;
  /**
   * The owner's icon colour. Empty means "inherit from the text", matching
   * the reference's `icon_color` mechanism.
   */
  iconColor: string;
  font: PersonalFontKey;
  /** Avatar diameter in px. */
  avatarSize: number;
  /** Avatar corner radius as a percentage of its box. */
  avatarRadius: number;
  /** Draw a surface behind the identity block. */
  showCard: boolean;
  borderStyle: PersonalBorderStyle;
  borderWidth: number;
  borderColor: string;
  borderRadius: number;
  animation: PersonalAnimation;
  spacing: PersonalSpacing;
  visibility: IPersonalVisibility;
}

/* -------------------------------------------------------------------------
 * Identity card
 *
 * The compact identity panel a visitor sees first, before anything else on
 * the page. Every field is optional — the owner switches off what they do
 * not want shown, and the card shrinks to fit what is left.
 *
 * Geometry (width, radius, padding, sizes, colours) belongs to the owner.
 * Typography and treatment belong to the template. That split is what lets
 * the same profile read as an editorial record in one template and a pinned
 * note in another, without either one hardcoding the other's styling.
 * ---------------------------------------------------------------------- */

/** How the card's surface is drawn. */
export type PersonalCardSurface = "glass" | "solid" | "outline";
/** How the badges inside the card are drawn. */
export type PersonalCardBadgeStyle = "solid" | "soft" | "outline";
/** Whether the metadata row runs on one line or stacks. */
export type PersonalCardMetadataStyle = "inline" | "stacked";
/** The metadata the card can show. */
export type PersonalCardMetadataItem = "views" | "location" | "uid";

export interface IPersonalIdentityCard {
  /** Off leaves the template's own identity layout in place. */
  enabled: boolean;
  showAvatar: boolean;
  showUsername: boolean;
  showDisplayName: boolean;
  showStatus: boolean;
  showBio: boolean;
  showBadges: boolean;
  showSocials: boolean;
  showViews: boolean;
  showLocation: boolean;
  showUid: boolean;
  /** How the surface is drawn. */
  surface: PersonalCardSurface;
  /** Empty means "the template's own surface colour". */
  backgroundColor: string;
  /** 0–1. Applied to the surface fill. */
  backgroundOpacity: number;
  /** Empty means "the template's own border colour". */
  borderColor: string;
  borderWidth: number;
  borderStyle: PersonalBorderStyle;
  borderRadius: number;
  /** Blur the page behind the surface. */
  blur: boolean;
  /** Maximum card width, in px. */
  width: number;
  /** Avatar diameter, in px. */
  avatarSize: number;
  /** Username type size, in px. */
  usernameSize: number;
  /** Inner padding, in px. */
  padding: number;
  /** Space between the card's blocks, in px. */
  gap: number;
  badgeStyle: PersonalCardBadgeStyle;
  metadataStyle: PersonalCardMetadataStyle;
  /** Hairlines between the metadata items. */
  metadataDividers: boolean;
  /** The order the metadata items appear in. */
  metadataOrder: PersonalCardMetadataItem[];
}

export interface IPersonalCustomization {
  background: IPersonalBackground;
  music: IPersonalMusic;
  appearance: IPersonalAppearance;
  /** The identity card shown at the top of the page. */
  identityCard: IPersonalIdentityCard;
  /** Which page sections are shown, and in what order. */
  sections: IPersonalSections;
  /** The optional visual effects. All of them ship off. */
  effects: IPersonalEffects;
}

/* =========================================================================
 * 4. Template registry
 * =========================================================================
 *
 * Mirrors `backend/lib/template-registry.ts` field-for-field.
 * ========================================================================= */

export type TemplateApprovalStatus = "approved" | "deprecated" | "experimental" | "rejected";

export type PersonalTemplateThemeMode = "light" | "dark" | "system";

export interface PersonalTemplateCustomizationOptions {
  supportsAccentColor: boolean;
  supportsThemeMode: boolean;
  defaultAccentColor: string;
  defaultThemeMode: PersonalTemplateThemeMode;
  allowedThemeModes: readonly PersonalTemplateThemeMode[];
}

export interface PersonalTemplateArtifact {
  format: "static" | "ssr-bundle" | "esm";
  entrypoint: string;
  assetBaseUrl: string;
  checksum?: string;
}

export interface PersonalTemplateRelease {
  version: string;
  approvalStatus: TemplateApprovalStatus;
  /** Must include `"personal-1.0.0"`. */
  supportedDtoVersions: readonly string[];
  /** Must be a subset of `PERSONAL_TEMPLATE_SECTIONS`. */
  supportedSections: readonly string[];
  customizationOptions: PersonalTemplateCustomizationOptions;
  artifact: PersonalTemplateArtifact;
  releasedAt: string;
  notes?: string;
}

export interface PersonalTemplateItem {
  id: string;
  name: string;
  description: string;
  author: { name: string; url?: string };
  repository: { type: string; url: string; defaultBranch?: string };
  tags: readonly string[];
}

export interface PersonalTemplateDefinition extends PersonalTemplateItem {
  releases: Record<string, PersonalTemplateRelease>;
}

/* =========================================================================
 * 5. Registry helpers
 * ========================================================================= */

const registry = new Map<string, PersonalTemplateDefinition>();

/** Register (or replace) a template definition. */
export function registerPersonalTemplate(definition: PersonalTemplateDefinition): void {
  registry.set(definition.id, definition);
}

/** Look up a template by id. */
export function getPersonalTemplate(id: string): PersonalTemplateDefinition | null {
  return registry.get(id) || null;
}

/** All registered templates, sorted by id. */
export function listPersonalTemplates(): PersonalTemplateDefinition[] {
  return Array.from(registry.values()).sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Resolve a template release. Falls back to the newest approved release when
 * no version is given — the same rule the backend registry uses.
 */
export function getPersonalTemplateRelease(
  id: string,
  version?: string,
): { template: PersonalTemplateItem; release: PersonalTemplateRelease } | null {
  const template = registry.get(id);
  if (!template) return null;

  if (version) {
    const release = template.releases[version];
    if (!release || release.approvalStatus !== "approved") return null;
    return {
      template: {
        id: template.id,
        name: template.name,
        description: template.description,
        author: template.author,
        repository: template.repository,
        tags: template.tags,
      },
      release,
    };
  }

  const approved = Object.values(template.releases)
    .filter((release) => release.approvalStatus === "approved")
    .sort((a, b) => compareVersions(a.version, b.version));
  if (!approved.length) return null;
  return {
    template: {
      id: template.id,
      name: template.name,
      description: template.description,
      author: template.author,
      repository: template.repository,
      tags: template.tags,
    },
    release: approved[approved.length - 1],
  };
}

/** True when the id has at least one approved release. */
export function isPersonalTemplateApproved(id: string): boolean {
  return getPersonalTemplateRelease(id) !== null;
}

/** Semver-ish comparison. Returns <0, 0 or >0. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(/[.-]/);
  const pb = b.split(/[.-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const na = Number(pa[i]);
    const nb = Number(pb[i]);
    if (Number.isNaN(na) || Number.isNaN(nb)) {
      if ((pa[i] || "") === (pb[i] || "")) continue;
      return (pa[i] || "") < (pb[i] || "") ? -1 : 1;
    }
    if (na !== nb) return na - nb;
  }
  return 0;
}

/* =========================================================================
 * 6. Defaults
 * ========================================================================= */

export function createDefaultPersonalProfile(username = "monkedevltd"): PersonalProfileDTO_v1 {
  return {
    meta: {
      schemaVersion: PERSONAL_PROFILE_SCHEMA_VERSION,
      username,
      canonicalUrl: "",
      publishedAt: "",
      templateId: "identity-archive",
      templateVersion: "1.0.0",
    },
    profile: {
      displayName: "Monke Dev",
      preferredName: "Monke",
      initials: "MD",
      headline: "building things that look better than they work",
      bio: "just a person on the internet. i make small websites, take photos of empty parking lots, and stay up far too late.",
      profilePhoto: "",
      location: { city: "Berlin", country: "Germany", formatted: "Berlin, Germany" },
      currentStatus: "available",
    },
    personal: {
      status: "available for something interesting",
      badges: [],
      glow: { enabled: true, color: "#fafafa" },
      stats: { uid: "913459", views: 98231, hideViews: false },
      enterGate: { enabled: false, text: "click to enter", subtitle: "" },
    },
    // The identity page is the product. About, Tech, Projects and the
    // personal bundle are opt-in sections, and they ship empty — a profile
    // nobody has filled in reads as a finished identity page rather than as
    // a portfolio waiting to be written.
    about: {
      heading: "",
      description: "",
      blocks: [],
      details: [],
    },
    tech: [],
    projects: [],
    content: {
      hobbies: [],
      favouriteMusic: [],
      currentlyListening: { title: "", artist: "" },
      quotes: [],
      facts: [],
      gallery: [],
      favourites: [],
      sections: [],
    },
    contact: {
      socialLinks: [
        {
          id: "link-github",
          platform: "github",
          url: "https://github.com/",
          category: "code",
          username: "monkedevltd",
        },
        {
          id: "link-instagram",
          platform: "instagram",
          url: "https://instagram.com/",
          category: "social",
          username: "monke",
        },
        {
          id: "link-discord",
          platform: "discord",
          url: "https://discord.com/",
          category: "social",
          username: "monke",
        },
      ],
    },
    media: [],
  };
}

/**
 * The shipped identity card.
 *
 * The defaults already look right: a translucent surface over the template's
 * own colour, a circular avatar, the handle and name side by side, and a
 * metadata row separated by hairlines.
 */
export function createDefaultPersonalIdentityCard(): IPersonalIdentityCard {
  return {
    enabled: true,
    showAvatar: true,
    showUsername: true,
    showDisplayName: true,
    showStatus: true,
    showBio: true,
    showBadges: true,
    showSocials: true,
    showViews: true,
    showLocation: true,
    showUid: true,
    surface: "glass",
    backgroundColor: "",
    backgroundOpacity: 0.55,
    borderColor: "",
    borderWidth: 1,
    borderStyle: "solid",
    borderRadius: 16,
    blur: true,
    width: 520,
    avatarSize: 76,
    usernameSize: 21,
    padding: 20,
    gap: 14,
    badgeStyle: "soft",
    metadataStyle: "inline",
    metadataDividers: true,
    metadataOrder: ["views", "location", "uid"],
  };
}

export function createDefaultPersonalCustomization(): IPersonalCustomization {
  return {
    background: {
      // The page opens on the template's own default video. "template" means
      // the asset comes from the active template, so switching templates
      // swaps the media without touching anything the owner chose.
      type: "video",
      color: "#0a0a0a",
      gradientFrom: "#1b1b2e",
      gradientTo: "#080808",
      gradientAngle: 160,
      imageUrl: "",
      videoUrl: "",
      position: "center",
      fit: "cover",
      blur: 0,
      dim: 0.25,
      parallax: true,
      mediaOrigin: "template",
      treatmentOverrides: {},
    },
    music: {
      // The template's own track is selected and enabled, but it never
      // autoplays: the enter gate's click is the unlock.
      enabled: true,
      trackUrl: "",
      title: "",
      artist: "",
      volume: 0.15,
      muted: false,
      showPlayer: true,
      mediaOrigin: "template",
    },
    appearance: {
      themeMode: "auto",
      accentColor: "#fafafa",
      glowEnabled: true,
      glowColor: "#fafafa",
      textColor: "",
      iconColor: "",
      font: "archivo",
      avatarSize: 88,
      avatarRadius: 50,
      showCard: true,
      borderStyle: "none",
      borderWidth: 2,
      borderColor: "#ffffff",
      borderRadius: 20,
      animation: "rise",
      spacing: "normal",
      visibility: {
        avatar: true,
        displayName: true,
        username: true,
        status: true,
        bio: true,
        badges: true,
        socials: true,
        location: true,
        views: true,
        uid: true,
        music: true,
      },
    },
    identityCard: createDefaultPersonalIdentityCard(),
    sections: {
      // The identity page is the product. Every optional section is off
      // until the owner asks for it, so a new profile reads as a finished
      // page rather than as an empty portfolio.
      visible: {
        hero: true,
        about: false,
        tech: false,
        projects: false,
        personal: false,
      },
      order: ["about", "tech", "projects", "personal"],
      extra: [],
    },
    effects: {
      username: {
        effect: "none",
        color: "#fafafa",
        colorSecondary: "#e8b04b",
        speed: 6,
      },
      glow: {
        username: { enabled: false, color: "#fafafa", size: 16 },
        socials: { enabled: false, color: "#fafafa", size: 12 },
        badges: { enabled: false, color: "#fafafa", size: 12 },
      },
      icons: { monochrome: false, color: "" },
      avatar: { decoration: "none", color: "#fafafa" },
      background: { effect: "none", color: "#fafafa", speed: 8 },
      cursor: {
        mode: "default",
        preset: "default",
        customUrl: "",
        hotspotX: 16,
        hotspotY: 16,
      },
    },
  };
}

/* =========================================================================
 * 7. Normalisation
 * ========================================================================= */

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Coerce arbitrary input into a valid `PersonalProfileDTO_v1`.
 *
 * The backend does the same on its side; this exists so that a template
 * rendering untrusted or partial data cannot crash. Unknown extra keys are
 * dropped; nothing is invented.
 */
export function normalizePersonalProfileDTO(raw: unknown): PersonalProfileDTO_v1 {
  const base = createDefaultPersonalProfile();
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Record<string, any>;

  const meta = (input.meta || {}) as Record<string, any>;
  const profile = (input.profile || {}) as Record<string, any>;
  const personal = (input.personal || {}) as Record<string, any>;
  const contact = (input.contact || {}) as Record<string, any>;
  const location = (profile.location || {}) as Record<string, any>;
  const glow = (personal.glow || {}) as Record<string, any>;
  const stats = (personal.stats || {}) as Record<string, any>;
  const gate = (personal.enterGate || {}) as Record<string, any>;

  const badges = Array.isArray(personal.badges)
    ? personal.badges
        .filter((badge: any) => badge && typeof badge === "object")
        .map((badge: any, index: number) => ({
          id: str(badge.id, `badge_${index}`),
          kind: badge.kind === "custom" ? ("custom" as const) : ("platform" as const),
          label: str(badge.label, "badge"),
          imageUrl: str(badge.imageUrl, "") || undefined,
          tone: str(badge.tone, "") || undefined,
        }))
    : [];

  const socialLinks = Array.isArray(contact.socialLinks)
    ? contact.socialLinks
        .filter((link: any) => link && typeof link === "object" && typeof link.url === "string")
        .map((link: any, index: number) => ({
          id: str(link.id, `link_${index}`),
          platform: str(link.platform, "link"),
          url: link.url,
          category: str(link.category, "social"),
          username: str(link.username, "") || undefined,
          isPrimary: bool(link.isPrimary, false),
        }))
    : [];

  return {
    meta: {
      schemaVersion: PERSONAL_PROFILE_SCHEMA_VERSION,
      username: str(meta.username, base.meta.username),
      canonicalUrl: str(meta.canonicalUrl, ""),
      publishedAt: str(meta.publishedAt, ""),
      templateId: str(meta.templateId, base.meta.templateId),
      templateVersion: str(meta.templateVersion, "1.0.0"),
    },
    profile: {
      displayName: str(profile.displayName, ""),
      preferredName: str(profile.preferredName, ""),
      initials: str(profile.initials, ""),
      headline: str(profile.headline, ""),
      bio: str(profile.bio, ""),
      profilePhoto: str(profile.profilePhoto, ""),
      location: {
        city: str(location.city, "") || undefined,
        state: str(location.state, "") || undefined,
        country: str(location.country, "") || undefined,
        formatted: str(location.formatted, "") || undefined,
      },
      currentStatus: str(profile.currentStatus, ""),
    },
    personal: {
      status: str(personal.status, ""),
      badges,
      glow: {
        enabled: bool(glow.enabled, true),
        color: str(glow.color, "#fafafa"),
      },
      stats: {
        uid: str(stats.uid, ""),
        views: Math.max(0, Math.floor(num(stats.views, 0))),
        hideViews: bool(stats.hideViews, false),
      },
      enterGate: {
        enabled: bool(gate.enabled, false),
        text: str(gate.text, "click to enter"),
        subtitle: str(gate.subtitle, ""),
      },
    },
    about: normalizeAbout(input.about),
    tech: normalizeTech(input.tech),
    projects: normalizeProjects(input.projects),
    content: normalizeContent(input.content),
    contact: { socialLinks },
    media: Array.isArray(input.media)
      ? input.media
          .filter((item: any) => item && typeof item === "object" && typeof item.mediaUrl === "string")
          .map((item: any, index: number) => ({
            id: str(item.id, `media_${index}`),
            mediaUrl: item.mediaUrl,
            mediaType: str(item.mediaType, "image"),
            title: str(item.title, "Media"),
            description: str(item.description, "") || undefined,
            category: str(item.category, "media"),
            isFeatured: bool(item.isFeatured, false),
            altText: str(item.altText, "") || undefined,
          }))
      : [],
  };
}

/* -------------------------------------------------------------------------
 * Normalisers for the page content
 * ---------------------------------------------------------------------- */

function normalizeAbout(raw: unknown): IPersonalAbout {
  const base = createDefaultPersonalProfile().about;
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Record<string, any>;

  const blocks = Array.isArray(input.blocks)
    ? input.blocks
        .filter((block: any) => block && typeof block === "object")
        .map((block: any, index: number) => ({
          id: str(block.id, `about_block_${index}`),
          kind: block.kind === "image" ? ("image" as const) : ("text" as const),
          heading: str(block.heading, "") || undefined,
          body: str(block.body, "") || undefined,
          imageUrl: str(block.imageUrl, "") || undefined,
          alt: str(block.alt, "") || undefined,
          caption: str(block.caption, "") || undefined,
        }))
    : base.blocks;

  const details = Array.isArray(input.details)
    ? input.details
        .filter((detail: any) => detail && typeof detail === "object")
        .map((detail: any, index: number) => ({
          id: str(detail.id, `detail_${index}`),
          label: str(detail.label, ""),
          value: str(detail.value, ""),
        }))
    : base.details;

  return {
    heading: str(input.heading, base.heading),
    description: str(input.description, base.description),
    blocks,
    details,
  };
}

function normalizeTech(raw: unknown): IPersonalTechnology[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item: any) => item && typeof item === "object")
    .map((item: any, index: number) => ({
      id: str(item.id, `tech_${index}`),
      name: str(item.name, ""),
      icon: str(item.icon, "code"),
      category: str(item.category, "Other"),
      proficiency: str(item.proficiency, "") || undefined,
    }));
}

function normalizeProjects(raw: unknown): IPersonalProject[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item: any) => item && typeof item === "object")
    .map((item: any, index: number) => ({
      id: str(item.id, `project_${index}`),
      title: str(item.title, "Untitled"),
      summary: str(item.summary, ""),
      description: str(item.description, "") || undefined,
      coverImage: str(item.coverImage, "") || undefined,
      tech: Array.isArray(item.tech)
        ? item.tech.filter((tech: any) => typeof tech === "string").map((tech: any) => str(tech))
        : [],
      repoUrl: str(item.repoUrl, "") || undefined,
      liveUrl: str(item.liveUrl, "") || undefined,
      featured: bool(item.featured, false),
    }));
}

function normalizeContent(raw: unknown): IPersonalContent {
  const base = createDefaultPersonalProfile().content;
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Record<string, any>;

  return {
    hobbies: Array.isArray(input.hobbies)
      ? input.hobbies
          .filter((item: any) => item && typeof item === "object")
          .map((item: any, index: number) => ({
            id: str(item.id, `hobby_${index}`),
            label: str(item.label, ""),
            icon: str(item.icon, "") || undefined,
          }))
      : base.hobbies,
    favouriteMusic: Array.isArray(input.favouriteMusic)
      ? input.favouriteMusic
          .filter((item: any) => item && typeof item === "object")
          .map((item: any, index: number) => ({
            id: str(item.id, `track_${index}`),
            title: str(item.title, ""),
            artist: str(item.artist, ""),
          }))
      : base.favouriteMusic,
    currentlyListening: {
      title: str(input.currentlyListening?.title, base.currentlyListening.title),
      artist: str(input.currentlyListening?.artist, base.currentlyListening.artist),
    },
    quotes: Array.isArray(input.quotes)
      ? input.quotes
          .filter((item: any) => item && typeof item === "object")
          .map((item: any, index: number) => ({
            id: str(item.id, `quote_${index}`),
            text: str(item.text, ""),
            source: str(item.source, "") || undefined,
          }))
      : base.quotes,
    facts: Array.isArray(input.facts)
      ? input.facts
          .filter((item: any) => item && typeof item === "object")
          .map((item: any, index: number) => ({
            id: str(item.id, `fact_${index}`),
            text: str(item.text, ""),
          }))
      : base.facts,
    gallery: Array.isArray(input.gallery)
      ? input.gallery
          .filter((item: any) => item && typeof item === "object" && typeof item.imageUrl === "string")
          .map((item: any, index: number) => ({
            id: str(item.id, `gallery_${index}`),
            imageUrl: item.imageUrl,
            alt: str(item.alt, ""),
            caption: str(item.caption, "") || undefined,
          }))
      : base.gallery,
    favourites: Array.isArray(input.favourites)
      ? input.favourites
          .filter((item: any) => item && typeof item === "object")
          .map((item: any, index: number) => ({
            id: str(item.id, `favourite_${index}`),
            label: str(item.label, ""),
            detail: str(item.detail, "") || undefined,
          }))
      : base.favourites,
    sections: Array.isArray(input.sections)
      ? input.sections
          .filter((item: any) => item && typeof item === "object")
          .map((item: any, index: number) => ({
            id: str(item.id, `section_${index}`),
            heading: str(item.heading, ""),
            body: str(item.body, ""),
            imageUrl: str(item.imageUrl, "") || undefined,
            visible: bool(item.visible, true),
          }))
      : base.sections,
  };
}

/**
 * Coerce arbitrary input into a valid `IPersonalIdentityCard`.
 *
 * The backend does the same on its side; this exists so that a template
 * rendering untrusted or partial customization cannot crash.
 */
export function normalizeIdentityCard(raw: unknown): IPersonalIdentityCard {
  const base = createDefaultPersonalIdentityCard();
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Record<string, any>;

  const order = Array.isArray(input.metadataOrder)
    ? input.metadataOrder.filter((item: any): item is PersonalCardMetadataItem =>
        item === "views" || item === "location" || item === "uid",
      )
    : base.metadataOrder;

  const surface: PersonalCardSurface =
    input.surface === "solid" || input.surface === "outline" ? input.surface : base.surface;

  const badgeStyle: PersonalCardBadgeStyle =
    input.badgeStyle === "solid" || input.badgeStyle === "outline"
      ? input.badgeStyle
      : base.badgeStyle;

  const metadataStyle: PersonalCardMetadataStyle =
    input.metadataStyle === "stacked" ? "stacked" : base.metadataStyle;

  const borderStyle: PersonalBorderStyle =
    input.borderStyle === "none" || input.borderStyle === "dashed"
      ? input.borderStyle
      : base.borderStyle;

  return {
    enabled: bool(input.enabled, base.enabled),
    showAvatar: bool(input.showAvatar, base.showAvatar),
    showUsername: bool(input.showUsername, base.showUsername),
    showDisplayName: bool(input.showDisplayName, base.showDisplayName),
    showStatus: bool(input.showStatus, base.showStatus),
    showBio: bool(input.showBio, base.showBio),
    showBadges: bool(input.showBadges, base.showBadges),
    showSocials: bool(input.showSocials, base.showSocials),
    showViews: bool(input.showViews, base.showViews),
    showLocation: bool(input.showLocation, base.showLocation),
    showUid: bool(input.showUid, base.showUid),
    surface,
    backgroundColor: str(input.backgroundColor, base.backgroundColor),
    backgroundOpacity: clamp(num(input.backgroundOpacity, base.backgroundOpacity), 0, 1),
    borderColor: str(input.borderColor, base.borderColor),
    borderWidth: clamp(num(input.borderWidth, base.borderWidth), 0, 8),
    borderStyle,
    borderRadius: clamp(num(input.borderRadius, base.borderRadius), 0, 48),
    blur: bool(input.blur, base.blur),
    width: clamp(num(input.width, base.width), 260, 760),
    avatarSize: clamp(num(input.avatarSize, base.avatarSize), 40, 180),
    usernameSize: clamp(num(input.usernameSize, base.usernameSize), 12, 44),
    padding: clamp(num(input.padding, base.padding), 10, 56),
    gap: clamp(num(input.gap, base.gap), 6, 40),
    badgeStyle,
    metadataStyle,
    metadataDividers: bool(input.metadataDividers, base.metadataDividers),
    metadataOrder: order.length ? order : base.metadataOrder,
  };
}

/** Clamp a background blur value into the supported range. */
export function normalizeBlur(value: number): number {
  return clamp(value, 0, 24);
}

/** Clamp a dim/opacity value into 0–1. */
export function normalizeOpacity(value: number): number {
  return clamp(value, 0, 1);
}

/** Clamp a volume value into 0–1. */
export function normalizeVolume(value: number): number {
  return clamp(value, 0, 1);
}
