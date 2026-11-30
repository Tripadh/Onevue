/**
 * The section registry.
 *
 * The identity page is the product; everything below it is opt-in. This
 * module is where that is stated once, rather than six times in six
 * templates:
 *
 *   - which sections exist, and what the editor calls them;
 *   - which item fields each kind actually uses, so the editor can show the
 *     right inputs;
 *   - and the rule that decides whether a section has anything to show.
 *
 * The rule is the important one. "Do not show empty section headings" is a
 * product promise, and it is kept here so that a new section kind cannot
 * accidentally break it.
 */

import type {
  IPersonalAbout,
  IPersonalContent,
  IPersonalProject,
  IPersonalSection,
  IPersonalSectionItem,
  IPersonalTechnology,
  PersonalSectionKind,
} from '../../shared/personal-profile-contract';

/** The four sections that have a bespoke composition in every template. */
export const BUILT_IN_SECTION_IDS = ['about', 'tech', 'projects', 'personal'] as const;

export type BuiltInSectionId = (typeof BUILT_IN_SECTION_IDS)[number];

/**
 * The order with every built-in section present.
 *
 * A stored blob — or one arriving from the backend — could be missing an id
 * from its order list, and a section that is missing from the order is a
 * section that never renders. Rather than make every template defensive
 * about it, the order is completed once, where the blob is read.
 */
export function withBuiltIns(order: string[]): string[] {
  const result = [...order];
  BUILT_IN_SECTION_IDS.forEach((id) => {
    if (!result.includes(id)) result.push(id);
  });
  return result;
}

/** The item fields a section kind uses. */
export type SectionItemField =
  | 'title'
  | 'subtitle'
  | 'body'
  | 'imageUrl'
  | 'url'
  | 'period';

export interface SectionKindDefinition {
  /** What the editor calls the section. */
  label: string;
  /** The button that adds one. */
  addLabel: string;
  /** One line of help under the button. */
  description: string;
  /** The fields this kind reads. */
  fields: readonly SectionItemField[];
  /** Whether the kind needs an image per item. */
  hasImages: boolean;
}

export const SECTION_KINDS: Record<PersonalSectionKind, SectionKindDefinition> = {
  text: {
    label: 'Text',
    addLabel: 'Add a text section',
    description: 'A heading and a few paragraphs of your own prose.',
    fields: ['title', 'body'],
    hasImages: false,
  },
  image: {
    label: 'Images',
    addLabel: 'Add an image section',
    description: 'A grid of images, each with its own caption.',
    fields: ['title', 'imageUrl', 'body'],
    hasImages: true,
  },
  gallery: {
    label: 'Gallery',
    addLabel: 'Add a gallery',
    description: 'Photographs, laid out as a grid.',
    fields: ['title', 'imageUrl', 'body'],
    hasImages: true,
  },
  timeline: {
    label: 'Timeline',
    addLabel: 'Add a timeline',
    description: 'Dated entries, newest first.',
    fields: ['title', 'subtitle', 'period', 'body'],
    hasImages: false,
  },
  experience: {
    label: 'Experience',
    addLabel: 'Add experience',
    description: 'A role, the organisation, and the period you held it.',
    fields: ['title', 'subtitle', 'period', 'body', 'url'],
    hasImages: false,
  },
  education: {
    label: 'Education',
    addLabel: 'Add education',
    description: 'A course, the institution, and when you took it.',
    fields: ['title', 'subtitle', 'period', 'body'],
    hasImages: false,
  },
  achievement: {
    label: 'Achievements',
    addLabel: 'Add achievements',
    description: 'Things worth listing.',
    fields: ['title', 'subtitle', 'period', 'body'],
    hasImages: false,
  },
  interest: {
    label: 'Interests',
    addLabel: 'Add interests',
    description: 'A label and a value — a hobby, a favourite, a habit.',
    fields: ['title', 'subtitle', 'body'],
    hasImages: false,
  },
  media: {
    label: 'Music, games and films',
    addLabel: 'Add favourites',
    description: 'A title and who made it — favourite music, a game, a film.',
    fields: ['title', 'subtitle', 'body', 'imageUrl'],
    hasImages: false,
  },
};

/** The kinds the editor offers, in the order it offers them. */
export const SECTION_KIND_ORDER: PersonalSectionKind[] = [
  'text',
  'timeline',
  'experience',
  'education',
  'achievement',
  'interest',
  'media',
  'gallery',
  'image',
];

/** True when an item has something worth drawing. */
export function itemHasContent(item: IPersonalSectionItem): boolean {
  return Boolean(
    item.title.trim() ||
      item.subtitle.trim() ||
      item.body.trim() ||
      item.imageUrl.trim() ||
      item.period.trim() ||
      item.url.trim(),
  );
}

/**
 * True when a generic section has enough in it to be worth rendering.
 *
 * A section with no items, or with nothing but empty items, is not rendered
 * at all — no heading, no rule, no empty grid.
 */
export function sectionHasContent(section: IPersonalSection): boolean {
  if (!section.enabled) return false;
  if (section.title.trim() && section.items.some(itemHasContent)) return true;
  // A section with no heading is still worth drawing if its items are.
  return section.items.some(itemHasContent);
}

/** A short, unique-enough id for a new section. */
export function newSectionId(kind: PersonalSectionKind): string {
  const suffix = Math.random().toString(36).slice(2, 8);
  return `section-${kind}-${suffix}`;
}

/* -------------------------------------------------------------------------
 * The built-in sections
 *
 * "Do not show empty section headings" applies to these too: a section the
 * owner has switched on but never filled in is not rendered at all. The
 * predicates live here so the rule is stated once.
 * ---------------------------------------------------------------------- */

export function aboutHasContent(about: IPersonalAbout): boolean {
  return Boolean(
    about.heading.trim() ||
      about.description.trim() ||
      about.blocks.length ||
      about.details.length,
  );
}

export function techHasContent(tech: IPersonalTechnology[]): boolean {
  return tech.length > 0;
}

export function projectsHaveContent(projects: IPersonalProject[]): boolean {
  return projects.length > 0;
}

export function personalHasContent(content: IPersonalContent): boolean {
  return Boolean(
    content.hobbies.length ||
      content.favouriteMusic.length ||
      content.quotes.length ||
      content.facts.length ||
      content.gallery.length ||
      content.favourites.length ||
      content.sections.length ||
      content.currentlyListening.title.trim() ||
      content.currentlyListening.artist.trim(),
  );
}

/** An empty item. Every kind reads the same fields; the editor shows only
 * the ones the kind uses. */
export function newSectionItem(): IPersonalSectionItem {
  return {
    id: `item-${Math.random().toString(36).slice(2, 8)}`,
    title: '',
    subtitle: '',
    body: '',
    imageUrl: '',
    url: '',
    period: '',
  };
}
