/**
 * Self-declared badge catalogue.
 *
 * These are **not** verification badges. There is no `verified`, no
 * `official`, no issuer signature — a badge here is something the profile
 * owner chose to say about themselves, exactly like a sticker on a laptop lid.
 * The editor labels them as self-declared so nobody mistakes them for an
 * authenticated signal.
 */

import {
  BookOpen,
  Camera,
  Code2,
  Coffee,
  Gamepad2,
  Guitar,
  Headphones,
  Leaf,
  Moon,
  MoonStar,
  Palette,
  Plane,
  Sparkles,
  Sun,
  Wand2,
  type LucideIcon,
} from 'lucide-react';

export interface BadgeOption {
  id: string;
  label: string;
  /** Shown in the editor's tooltip. Explains what the badge claims. */
  description: string;
  /** Chip colour. */
  tone: string;
  icon: LucideIcon;
}

export const BADGE_CATALOG: BadgeOption[] = [
  {
    id: 'night-owl',
    label: 'night owl',
    description: 'Claims to be up later than is sensible.',
    tone: '#a8c4ff',
    icon: Moon,
  },
  {
    id: 'night-shift',
    label: 'night shift',
    description: 'Does their best work after midnight.',
    tone: '#9d4edd',
    icon: MoonStar,
  },
  {
    id: 'early-bird',
    label: 'early bird',
    description: 'Claims to be awake before anyone else.',
    tone: '#ffc857',
    icon: Sun,
  },
  {
    id: 'coffee-dependent',
    label: 'coffee dependent',
    description: 'Runs on caffeine and stubbornness.',
    tone: '#c98a5e',
    icon: Coffee,
  },
  {
    id: 'builder',
    label: 'builder',
    description: 'Makes things and ships them.',
    tone: '#7ee787',
    icon: Code2,
  },
  {
    id: 'dreamer',
    label: 'dreamer',
    description: 'Has more ideas than hours in the day.',
    tone: '#ff8fab',
    icon: Sparkles,
  },
  {
    id: 'maker',
    label: 'maker',
    description: 'Messes with tools and materials.',
    tone: '#f4a261',
    icon: Wand2,
  },
  {
    id: 'photographer',
    label: 'photographer',
    description: 'Shoots things, mostly at night.',
    tone: '#ff8fab',
    icon: Camera,
  },
  {
    id: 'illustrator',
    label: 'illustrator',
    description: 'Draws for a living or for fun.',
    tone: '#c77dff',
    icon: Palette,
  },
  {
    id: 'music-lover',
    label: 'music lover',
    description: 'Has a track playing almost always.',
    tone: '#c77dff',
    icon: Headphones,
  },
  {
    id: 'musician',
    label: 'musician',
    description: 'Plays something, badly or well.',
    tone: '#ff6b3d',
    icon: Guitar,
  },
  {
    id: 'gamer',
    label: 'gamer',
    description: 'Plays games, takes it seriously.',
    tone: '#48cae4',
    icon: Gamepad2,
  },
  {
    id: 'reader',
    label: 'reader',
    description: 'Finishes more books than posts.',
    tone: '#d4a373',
    icon: BookOpen,
  },
  {
    id: 'traveler',
    label: 'traveler',
    description: 'Collects departures and arrivals.',
    tone: '#48cae4',
    icon: Plane,
  },
  {
    id: 'plant-based',
    label: 'plant based',
    description: 'Eats more plants than meat.',
    tone: '#95d5b2',
    icon: Leaf,
  },
];

const BY_ID = new Map(BADGE_CATALOG.map((badge) => [badge.id, badge]));

/** Look up a catalogue badge by id. */
export function getBadgeOption(id: string): BadgeOption | null {
  return BY_ID.get(id) || null;
}
