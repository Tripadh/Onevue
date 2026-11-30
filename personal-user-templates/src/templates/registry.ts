/**
 * The local template registry.
 *
 * `PersonalTemplateDefinition` mirrors the backend's `TemplateDefinition`
 * field-for-field, so this catalog can be lifted into
 * `backend/lib/template-registry.ts` with minimal editing.
 *
 * Templates 04–06 are owned by another developer. They register themselves
 * against the same contract in their own workspace — the registry is a map,
 * so adding a template never changes this file's shape.
 */

import {
  registerPersonalTemplate,
  type PersonalTemplateDefinition,
} from '../../shared/personal-profile-contract';
import type {
  PersonalAvatarDecoration,
  PersonalBackgroundEffect,
  PersonalUsernameEffect,
} from '../../shared/personal-profile-contract';
import type { ThemeFont, ThemePalette } from '../utils/theme';

const RELEASED_AT = '2026-11-26T00:00:00.000Z';

const ALL_SECTIONS = [
  'identity',
  'status',
  'badges',
  'bio',
  'socials',
  'metadata',
  'music',
  'about',
  'tech',
  'projects',
  'personal',
] as const;

export const TEMPLATE_DEFINITIONS: PersonalTemplateDefinition[] = [
  {
    id: 'identity-archive',
    name: 'Identity Archive',
    description:
      'An editorial catalogue of a person: a typographic masthead, a structured About section, a technology archive grouped by category, and a numbered project record.',
    author: { name: 'OneVue' },
    repository: {
      type: 'git',
      url: 'https://github.com/onevue/onevue-personal-templates',
      defaultBranch: 'main',
    },
    tags: ['personal', 'editorial', 'structured', 'dark'],
    releases: {
      '1.0.0': {
        version: '1.0.0',
        approvalStatus: 'approved',
        supportedDtoVersions: ['personal-1.0.0'],
        supportedSections: ALL_SECTIONS,
        customizationOptions: {
          supportsAccentColor: true,
          supportsThemeMode: true,
          defaultAccentColor: '#e8b04b',
          defaultThemeMode: 'dark',
          allowedThemeModes: ['light', 'dark', 'system'],
        },
        artifact: {
          format: 'static',
          entrypoint: 'index.html',
          assetBaseUrl: '/templates/identity-archive/1.0.0/',
        },
        releasedAt: RELEASED_AT,
        notes: 'Initial release. Editorial, index-driven, Archivo display face.',
      },
    },
  },
  {
    id: 'night-shift',
    name: 'Night Shift',
    description:
      'A cinematic late-night site: a full-screen hero, oversized serif typography, moving technology strips, and project films that unfold as you scroll.',
    author: { name: 'OneVue' },
    repository: {
      type: 'git',
      url: 'https://github.com/onevue/onevue-personal-templates',
      defaultBranch: 'main',
    },
    tags: ['personal', 'cinematic', 'immersive', 'dark'],
    releases: {
      '1.0.0': {
        version: '1.0.0',
        approvalStatus: 'approved',
        supportedDtoVersions: ['personal-1.0.0'],
        supportedSections: ALL_SECTIONS,
        customizationOptions: {
          supportsAccentColor: true,
          supportsThemeMode: true,
          defaultAccentColor: '#ff4d5e',
          defaultThemeMode: 'dark',
          allowedThemeModes: ['light', 'dark', 'system'],
        },
        artifact: {
          format: 'static',
          entrypoint: 'index.html',
          assetBaseUrl: '/templates/night-shift/1.0.0/',
        },
        releasedAt: RELEASED_AT,
        notes: 'Initial release. Full-bleed media, Instrument Serif italic display face.',
      },
    },
  },
  {
    id: 'open-canvas',
    name: 'Open Canvas',
    description:
      'A light, loose and playful site: an asymmetric hero, a collage gallery, a technology cluster, and projects laid out on a grid that never quite lines up.',
    author: { name: 'OneVue' },
    repository: {
      type: 'git',
      url: 'https://github.com/onevue/onevue-personal-templates',
      defaultBranch: 'main',
    },
    tags: ['personal', 'playful', 'editorial', 'light'],
    releases: {
      '1.0.0': {
        version: '1.0.0',
        approvalStatus: 'approved',
        supportedDtoVersions: ['personal-1.0.0'],
        supportedSections: ALL_SECTIONS,
        customizationOptions: {
          supportsAccentColor: true,
          supportsThemeMode: true,
          defaultAccentColor: '#3b4bd8',
          defaultThemeMode: 'light',
          allowedThemeModes: ['light', 'dark', 'system'],
        },
        artifact: {
          format: 'static',
          entrypoint: 'index.html',
          assetBaseUrl: '/templates/open-canvas/1.0.0/',
        },
        releasedAt: RELEASED_AT,
        notes: 'Initial release. Paper-light, Bricolage Grotesque display face.',
      },
    },
  },
  {
    id: 'terminal',
    name: 'Terminal',
    description:
      'A personal terminal: a monospaced identity panel, technology listed as system modules, projects filed as repositories, and a page that reads like an environment rather than a portfolio.',
    author: { name: 'OneVue' },
    repository: {
      type: 'git',
      url: 'https://github.com/onevue/onevue-personal-templates',
      defaultBranch: 'main',
    },
    tags: ['personal', 'terminal', 'monospace', 'dark'],
    releases: {
      '1.0.0': {
        version: '1.0.0',
        approvalStatus: 'approved',
        supportedDtoVersions: ['personal-1.0.0'],
        supportedSections: ALL_SECTIONS,
        customizationOptions: {
          supportsAccentColor: true,
          supportsThemeMode: true,
          defaultAccentColor: '#8fce4e',
          defaultThemeMode: 'dark',
          allowedThemeModes: ['light', 'dark', 'system'],
        },
        artifact: {
          format: 'static',
          entrypoint: 'index.html',
          assetBaseUrl: '/templates/terminal/1.0.0/',
        },
        releasedAt: RELEASED_AT,
        notes: 'Initial release. Monospaced throughout, restrained lime accent, faint grid.',
      },
    },
  },
  {
    id: 'scrapbook',
    name: 'Scrapbook',
    description:
      'A personal corner of the internet: the identity card pinned to warm paper, technology as stickers, projects as collage pages, and photographs at slight angles.',
    author: { name: 'OneVue' },
    repository: {
      type: 'git',
      url: 'https://github.com/onevue/onevue-personal-templates',
      defaultBranch: 'main',
    },
    tags: ['personal', 'scrapbook', 'collage', 'light'],
    releases: {
      '1.0.0': {
        version: '1.0.0',
        approvalStatus: 'approved',
        supportedDtoVersions: ['personal-1.0.0'],
        supportedSections: ALL_SECTIONS,
        customizationOptions: {
          supportsAccentColor: true,
          supportsThemeMode: true,
          defaultAccentColor: '#3f6f6b',
          defaultThemeMode: 'light',
          allowedThemeModes: ['light', 'dark', 'system'],
        },
        artifact: {
          format: 'static',
          entrypoint: 'index.html',
          assetBaseUrl: '/templates/scrapbook/1.0.0/',
        },
        releasedAt: RELEASED_AT,
        notes: 'Initial release. Warm paper, dusty teal accent, collage composition.',
      },
    },
  },
  {
    id: 'brutalist',
    name: 'Brutalist',
    description:
      'A raw editorial page: an oversized handle, thick rules, hard shadows, numbered sections and no decoration that does not carry information.',
    author: { name: 'OneVue' },
    repository: {
      type: 'git',
      url: 'https://github.com/onevue/onevue-personal-templates',
      defaultBranch: 'main',
    },
    tags: ['personal', 'brutalist', 'editorial', 'light'],
    releases: {
      '1.0.0': {
        version: '1.0.0',
        approvalStatus: 'approved',
        supportedDtoVersions: ['personal-1.0.0'],
        supportedSections: ALL_SECTIONS,
        customizationOptions: {
          supportsAccentColor: true,
          supportsThemeMode: true,
          defaultAccentColor: '#ff3300',
          defaultThemeMode: 'light',
          allowedThemeModes: ['light', 'dark', 'system'],
        },
        artifact: {
          format: 'static',
          entrypoint: 'index.html',
          assetBaseUrl: '/templates/brutalist/1.0.0/',
        },
        releasedAt: RELEASED_AT,
        notes: 'Initial release. Black on white, hard offset shadows, Archivo at weight 900.',
      },
    },
  },
];

/** Register every template in this workspace with the shared registry. */
export function registerWorkspaceTemplates(): void {
  TEMPLATE_DEFINITIONS.forEach((definition) => registerPersonalTemplate(definition));
}

/**
 * Each template's own palette, default face and base tone.
 *
 * The tone is what `themeMode: "auto"` resolves to when the background is
 * `none` — the page then takes the template's own colour.
 */
export const TEMPLATE_STYLES: Record<
  string,
  { font: ThemeFont; tone: 'dark' | 'light'; palette: ThemePalette }
> = {
  'identity-archive': {
    font: { display: 'var(--font-display)', body: 'var(--font-body)' },
    tone: 'dark',
    palette: {
      page: '#0b0d12',
      fg: '#e9edf4',
      muted: '#8c94a4',
      faint: '#5d6472',
      surface: 'rgb(18 22 31 / 0.82)',
      surfaceSolid: '#141821',
      surfaceRaised: 'rgb(233 237 244 / 0.045)',
      border: 'rgb(233 237 244 / 0.12)',
      accent: '#e8b04b',
      shadow: '0 30px 80px rgb(0 0 0 / 0.6)',
    },
  },
  'night-shift': {
    font: { display: 'var(--font-editorial)', body: 'var(--font-body)' },
    tone: 'dark',
    palette: {
      page: '#08090c',
      fg: '#f4f1ee',
      muted: '#9a9590',
      faint: '#5f5c58',
      surface: 'rgb(13 14 19 / 0.66)',
      surfaceSolid: '#101219',
      surfaceRaised: 'rgb(244 241 238 / 0.05)',
      border: 'rgb(244 241 238 / 0.1)',
      accent: '#ff4d5e',
      shadow: '0 40px 100px rgb(0 0 0 / 0.72)',
    },
  },
  'open-canvas': {
    font: { display: 'var(--font-canvas)', body: 'var(--font-body)' },
    tone: 'light',
    palette: {
      page: '#eef0f3',
      fg: '#16181c',
      muted: '#5f6672',
      faint: '#9aa1ad',
      surface: 'rgb(255 255 255 / 0.86)',
      surfaceSolid: '#ffffff',
      surfaceRaised: 'rgb(22 24 28 / 0.04)',
      border: 'rgb(22 24 28 / 0.12)',
      accent: '#3b4bd8',
      shadow: '0 24px 60px rgb(22 24 28 / 0.14)',
    },
  },
  terminal: {
    font: { display: 'var(--font-mono)', body: 'var(--font-mono)' },
    tone: 'dark',
    palette: {
      page: '#070907',
      fg: '#d7e6d1',
      muted: '#8b9c88',
      faint: '#57654f',
      surface: 'rgb(13 17 12 / 0.86)',
      surfaceSolid: '#0d110c',
      surfaceRaised: 'rgb(215 230 209 / 0.05)',
      border: 'rgb(143 206 78 / 0.2)',
      accent: '#8fce4e',
      shadow: '0 30px 80px rgb(0 0 0 / 0.72)',
    },
  },
  scrapbook: {
    font: { display: 'var(--font-editorial)', body: 'var(--font-body)' },
    tone: 'light',
    palette: {
      page: '#efe6d6',
      fg: '#2a2622',
      muted: '#6d6355',
      faint: '#9b8f7e',
      surface: 'rgb(252 247 237 / 0.9)',
      surfaceSolid: '#fbf6ec',
      surfaceRaised: 'rgb(42 38 34 / 0.05)',
      border: 'rgb(42 38 34 / 0.18)',
      accent: '#3f6f6b',
      shadow: '0 18px 40px rgb(74 60 40 / 0.2)',
    },
  },
  brutalist: {
    font: { display: 'var(--font-display)', body: 'var(--font-body)' },
    tone: 'light',
    palette: {
      page: '#ffffff',
      fg: '#0a0a0a',
      muted: '#4a4a4a',
      faint: '#8c8c8c',
      surface: 'rgb(255 255 255 / 0.96)',
      surfaceSolid: '#ffffff',
      surfaceRaised: 'rgb(10 10 10 / 0.05)',
      border: 'rgb(10 10 10 / 0.85)',
      accent: '#ff3300',
      // A hard offset, not a blur. The shadow is a printed shape.
      shadow: '7px 7px 0 0 rgb(10 10 10 / 1)',
    },
  },
};

/**
 * Which effects each template offers.
 *
 * Not every effect suits every template, and offering one that damages a
 * template's design is worse than not offering it at all. The editor reads
 * this to decide which options to show, so a Terminal never lists a
 * rainbow and a Brutalist never lists a particle field.
 *
 * The "none" option is always present — turning an effect off must always
 * be possible.
 */
export interface TemplateEffectSupport {
  username: readonly PersonalUsernameEffect[];
  background: readonly PersonalBackgroundEffect[];
  avatar: readonly PersonalAvatarDecoration[];
  cursor: boolean;
  iconEffects: boolean;
}

export const TEMPLATE_EFFECTS: Record<string, TemplateEffectSupport> = {
  // 01 — editorial. Fine, precise, quiet. No drifting particles.
  'identity-archive': {
    username: ['none', 'gradient', 'glow', 'shimmer', 'typewriter'],
    background: ['none', 'grain', 'blur', 'pulse'],
    avatar: ['none', 'ring'],
    cursor: true,
    iconEffects: true,
  },
  // 02 — cinematic. The template that moves. Everything atmospheric.
  'night-shift': {
    username: ['none', 'gradient', 'glow', 'rainbow', 'shimmer'],
    background: [
      'none',
      'aurora',
      'fire',
      'particles',
      'rainbow',
      'blur',
      'grain',
      'zoom',
    ],
    avatar: ['none', 'ring', 'glow', 'pulse'],
    cursor: true,
    iconEffects: true,
  },
  // 03 — creative. The playful end of every range.
  'open-canvas': {
    username: [
      'none',
      'gradient',
      'glow',
      'rainbow',
      'fire',
      'sparkle',
      'shimmer',
      'typewriter',
    ],
    background: [
      'none',
      'aurora',
      'fire',
      'matrix',
      'particles',
      'rainbow',
      'sparkle',
      'pulse',
      'zoom',
      'blur',
      'grain',
    ],
    avatar: ['none', 'ring', 'glow', 'pulse', 'orbit', 'corner'],
    cursor: true,
    iconEffects: true,
  },
  // 04 — terminal. Green, monospaced, technical. A typewriter and a scanline.
  terminal: {
    username: ['none', 'glow', 'gradient', 'typewriter'],
    background: ['none', 'matrix', 'grain', 'blur', 'pulse'],
    avatar: ['none', 'ring', 'glow', 'pulse'],
    cursor: true,
    iconEffects: true,
  },
  // 05 — scrapbook. Sticker-like, warm, a little handmade.
  scrapbook: {
    username: [
      'none',
      'gradient',
      'glow',
      'rainbow',
      'sparkle',
      'shimmer',
      'typewriter',
    ],
    background: ['none', 'particles', 'sparkle', 'rainbow', 'grain'],
    avatar: ['none', 'ring', 'glow', 'pulse', 'orbit', 'corner'],
    cursor: true,
    iconEffects: true,
  },
  // 06 — brutalist. Bold, sharp, still. Nothing drifts.
  brutalist: {
    username: ['none', 'gradient', 'glow', 'typewriter'],
    background: ['none', 'grain', 'zoom', 'blur'],
    avatar: ['none', 'ring', 'corner'],
    cursor: true,
    iconEffects: true,
  },
};

/** The effects a template offers, falling back to the first template. */
export function templateEffects(templateId: string): TemplateEffectSupport {
  return TEMPLATE_EFFECTS[templateId] ?? TEMPLATE_EFFECTS['identity-archive'];
}
