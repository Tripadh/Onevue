/**
 * Browser-local persistence for the workspace.
 *
 * Two things are stored:
 *   - the profile content (`PersonalProfileDTO_v1`)
 *   - the customization blob (`IPersonalCustomization`)
 *
 * Media is **not** stored. A browser object URL dies on reload, so storing it
 * would leave a broken reference behind. The stored state simply has no media
 * after a reload, and the editor says so.
 *
 * This is a prototype store, deliberately isolated so it can be replaced by
 * the OneVue backend without touching the templates.
 */

import {
  createDefaultPersonalCustomization,
  createDefaultPersonalProfile,
  normalizePersonalProfileDTO,
  type IPersonalCustomization,
  type PersonalProfileDTO_v1,
} from '../../shared/personal-profile-contract';
import { stripSessionMedia } from './media';
import { withBuiltIns } from '../sections/registry';

export const DRAFT_STORAGE_KEY = 'ov_personal_profile_draft_v1';

/**
 * Template ids that were renamed during the redesign. A draft saved before
 * the rename still points at the old id, which would leave the workspace
 * with no template selected.
 */
const RENAMED_TEMPLATE_IDS: Record<string, string> = {
  'mono-identity': 'identity-archive',
  afterhours: 'night-shift',
  bare: 'open-canvas',
};

export interface PersonalWorkspaceState {
  profile: PersonalProfileDTO_v1;
  customization: IPersonalCustomization;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/** Read the saved draft. Returns `null` when there is none or it is corrupt. */
export function loadDraft(): PersonalWorkspaceState | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersonalWorkspaceState>;
    if (!parsed || typeof parsed !== 'object') return null;

    const profile = normalizePersonalProfileDTO(parsed.profile);
    const migrated = RENAMED_TEMPLATE_IDS[profile.meta.templateId];
    if (migrated) {
      profile.meta.templateId = migrated;
    }

    const customization = parsed.customization
      ? mergeCustomization(parsed.customization)
      : createDefaultPersonalCustomization();

    return { profile, customization };
  } catch {
    return null;
  }
}

/** Write the draft. Media URLs are stripped first. */
export function saveDraft(state: PersonalWorkspaceState): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify(stripSessionMedia(state)),
    );
    return true;
  } catch {
    return false;
  }
}

/** Remove the draft from storage. */
export function clearDraft(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    /* The in-memory state remains; storage is best-effort. */
  }
}

/** The factory state a reset returns to. */
export function createDefaultWorkspaceState(): PersonalWorkspaceState {
  return {
    profile: createDefaultPersonalProfile(),
    customization: createDefaultPersonalCustomization(),
  };
}

/**
 * Merge a stored customization blob over the defaults, so a blob saved by an
 * older build still loads without losing new fields.
 *
 * Three shapes have changed since the first drafts were written, and each
 * needs its own handling rather than a blind spread:
 *
 *   - `sections` was a flat set of flags and is now `{ visible, order, extra }`;
 *   - `background` and `music` gained a `mediaOrigin`, which is what tells the
 *     template's default media apart from the owner's own;
 *   - `effects` is new.
 *
 * A draft written before the media-origin change has no way to say "the owner
 * chose this video", so its media is treated as untouched and it picks up the
 * shipped defaults — which is the point of the change.
 */
function mergeCustomization(stored: Partial<IPersonalCustomization>): IPersonalCustomization {
  const defaults = createDefaultPersonalCustomization();
  const incoming = (stored ?? {}) as Record<string, any>;
  const base = defaults as unknown as Record<string, any>;

  const merged: Record<string, any> = { ...base };
  Object.keys(base).forEach((group) => {
    const groupDefault = base[group] ?? {};
    const groupIncoming = incoming[group];
    if (!groupIncoming || typeof groupIncoming !== 'object') return;
    merged[group] = { ...groupDefault, ...groupIncoming };
  });

  // ---- appearance ---------------------------------------------------------
  const appearance = merged.appearance ?? {};
  const visibilityDefault = defaults.appearance.visibility;
  const visibilityIncoming = incoming.appearance?.visibility;
  appearance.visibility = {
    ...visibilityDefault,
    ...(visibilityIncoming && typeof visibilityIncoming === 'object' ? visibilityIncoming : {}),
  };
  merged.appearance = appearance;

  // ---- background ---------------------------------------------------------
  const background = merged.background ?? {};
  const backgroundIncoming = incoming.background;
  if (backgroundIncoming && typeof backgroundIncoming === 'object') {
    if (typeof backgroundIncoming.mediaOrigin !== 'string') {
      // Written before media origins existed. Nothing in it can mean "the
      // owner chose this", so it takes the shipped defaults wholesale.
      merged.background = { ...defaults.background };
    } else {
      background.treatmentOverrides = {
        ...defaults.background.treatmentOverrides,
        ...(backgroundIncoming.treatmentOverrides ?? {}),
      };
      merged.background = background;
    }
  }

  // ---- music --------------------------------------------------------------
  const music = merged.music ?? {};
  const musicIncoming = incoming.music;
  if (musicIncoming && typeof musicIncoming === 'object') {
    if (typeof musicIncoming.mediaOrigin !== 'string') {
      merged.music = { ...defaults.music };
    } else {
      merged.music = music;
    }
  }

  // ---- sections -----------------------------------------------------------
  const sectionsIncoming = incoming.sections;
  if (sectionsIncoming && typeof sectionsIncoming === 'object') {
    if (sectionsIncoming.visible && typeof sectionsIncoming.visible === 'object') {
      merged.sections = {
        visible: {
          ...defaults.sections.visible,
          ...sectionsIncoming.visible,
        },
        order: Array.isArray(sectionsIncoming.order)
          ? withBuiltIns(sectionsIncoming.order)
          : defaults.sections.order,
        extra: Array.isArray(sectionsIncoming.extra)
          ? sectionsIncoming.extra
          : defaults.sections.extra,
      };
    } else {
      // The old flat shape: `{ hero, about, tech, projects, personal }`.
      const legacy = sectionsIncoming as Record<string, unknown>;
      merged.sections = {
        visible: {
          ...defaults.sections.visible,
          ...(Object.keys(legacy).includes('about')
            ? {
                hero: legacy.hero === true,
                about: legacy.about === true,
                tech: legacy.tech === true,
                projects: legacy.projects === true,
                personal: legacy.personal === true,
              }
            : {}),
        },
        order: defaults.sections.order,
        extra: defaults.sections.extra,
      };
    }
  }

  // ---- effects ------------------------------------------------------------
  const effectsIncoming = incoming.effects;
  if (effectsIncoming && typeof effectsIncoming === 'object') {
    const effects = merged.effects ?? {};
    const glowIncoming = effectsIncoming.glow;
    effects.glow = {
      username: {
        ...defaults.effects.glow.username,
        ...(glowIncoming?.username ?? {}),
      },
      socials: {
        ...defaults.effects.glow.socials,
        ...(glowIncoming?.socials ?? {}),
      },
      badges: {
        ...defaults.effects.glow.badges,
        ...(glowIncoming?.badges ?? {}),
      },
    };
    effects.username = { ...defaults.effects.username, ...(effectsIncoming.username ?? {}) };
    effects.icons = { ...defaults.effects.icons, ...(effectsIncoming.icons ?? {}) };
    effects.avatar = { ...defaults.effects.avatar, ...(effectsIncoming.avatar ?? {}) };
    effects.background = {
      ...defaults.effects.background,
      ...(effectsIncoming.background ?? {}),
    };
    effects.cursor = { ...defaults.effects.cursor, ...(effectsIncoming.cursor ?? {}) };
    merged.effects = effects;
  }

  return merged as unknown as IPersonalCustomization;
}
