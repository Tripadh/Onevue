/**
 * Resolving the media a profile actually shows.
 *
 * The customization blob records only what the owner *chose*. The template
 * records what it *defaults to*. This module joins the two, at render time,
 * and hands the templates a customization that already has concrete URLs.
 *
 * The rule is one line:
 *
 *   - `mediaOrigin === "template"` → the active template's own media.
 *   - `mediaOrigin === "custom"`  → the owner's own media, untouched.
 *
 * Because the join happens at render time rather than in state, switching
 * templates swaps the default media for free, and an owner's upload is never
 * overwritten — not by a template switch, not by a reset of anything else.
 */

import type {
  IPersonalCustomization,
  IPersonalMediaTreatment,
} from '../../shared/personal-profile-contract';
import { templateMedia } from '../templates/default-media';

/** The treatment the owner has pinned for one template, if any. */
function overrideFor(
  customization: IPersonalCustomization,
  templateId: string,
): Partial<IPersonalMediaTreatment> {
  return customization.background.treatmentOverrides?.[templateId] ?? {};
}

/**
 * The treatment in force for the current template.
 *
 * The template's own default applies until the owner changes something, and
 * then their change sticks for that template alone — so darkening the Night
 * Shift background does not drag the Brutalist one down with it.
 */
export function effectiveTreatment(
  customization: IPersonalCustomization,
  templateId: string,
): IPersonalMediaTreatment {
  const media = templateMedia(templateId);
  const override = overrideFor(customization, templateId);
  return {
    ...media.treatment,
    ...override,
  };
}

/**
 * Resolve the media for the active template.
 *
 * Returns a new customization; the input is not mutated.
 */
export function resolveTemplateMedia(
  customization: IPersonalCustomization,
  templateId: string,
): IPersonalCustomization {
  const media = templateMedia(templateId);
  const background = customization.background;
  const music = customization.music;

  let resolvedBackground = background;
  let resolvedMusic = music;

  if (background.mediaOrigin === 'template') {
    if (background.type === 'video') {
      const treatment = effectiveTreatment(customization, templateId);
      resolvedBackground = {
        ...background,
        videoUrl: media.video.src,
        position: treatment.position,
        fit: treatment.fit,
        blur: treatment.blur,
        dim: treatment.dim,
        parallax: treatment.parallax,
      };
    }
  } else if (background.mediaOrigin === 'custom') {
    // The owner's own asset keeps the treatment fields as they are: those
    // belong to the asset, not to the template.
    resolvedBackground = { ...background };
  }

  if (music.mediaOrigin === 'template') {
    resolvedMusic = {
      ...music,
      trackUrl: media.audio.src,
      title: media.audio.title,
      artist: media.audio.artist,
    };
  }

  return {
    ...customization,
    background: resolvedBackground,
    music: resolvedMusic,
  };
}

/**
 * The poster for the background video, when the active media is a template
 * default that has one.
 */
export function templatePoster(
  customization: IPersonalCustomization,
  templateId: string,
): string {
  if (customization.background.mediaOrigin !== 'template') return '';
  if (customization.background.type !== 'video') return '';
  return templateMedia(templateId).video.poster;
}
