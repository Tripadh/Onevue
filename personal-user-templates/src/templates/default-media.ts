/**
 * The media each template defaults to.
 *
 * Every template ships with its own background video and its own background
 * track, chosen for that template's aesthetic and graded to its palette. This
 * module is the single source of truth for that: the asset paths, the credit,
 * the licence, how the media sits behind the page, and the tone it implies.
 *
 * Nothing here is hardcoded into a visual component. `resolveTemplateMedia`
 * reads this module at render time and substitutes the active template's
 * defaults for anything the owner has not chosen themselves — which is what
 * makes switching templates swap the media for free, and what keeps an
 * owner's own upload from ever being overwritten.
 *
 * The assets are bundled locally under `public/media/defaults/`. They come
 * from Mixkit under the Mixkit Stock Video Free License and the Mixkit Stock
 * Music Free License; `public/media/defaults/ATTRIBUTION.md` records each
 * one, and `scripts/build-default-media.py` rebuilds them.
 */

import type {
  PersonalBackgroundFit,
  PersonalBackgroundPosition,
} from '../../shared/personal-profile-contract';
import type { TemplateId } from './types';

/** A scrim drawn over the media, as an `rgb()` triple plus an opacity. */
export interface TemplateMediaOverlay {
  /** `r g b`, so it can be dropped straight into `rgb(<triple> / <opacity>)`. */
  color: string;
  opacity: number;
}

/** How the media layer sits behind the page. */
export interface TemplateMediaTreatment {
  /** Darkness overlay opacity, 0–1. */
  dim: number;
  /** Blur radius in px applied to the media layer, 0–24. */
  blur: number;
  position: PersonalBackgroundPosition;
  fit: PersonalBackgroundFit;
  /** 6 % overscale of the media layer, for parallax headroom. */
  parallax: boolean;
}

export interface TemplateDefaultMedia {
  video: {
    /** Path under `/media/defaults/`. */
    src: string;
    /** The still shown before the first frame decodes. */
    poster: string;
    title: string;
    credit: string;
    sourceUrl: string;
  };
  audio: {
    src: string;
    title: string;
    artist: string;
    credit: string;
    sourceUrl: string;
  };
  treatment: TemplateMediaTreatment;
  /**
   * The scrim over the media. A template's own default media is chosen by
   * us, so we know how bright it is and can lay the right scrim over it.
   * Owner uploads keep the generic rule instead, because their brightness is
   * not knowable.
   */
  overlay: TemplateMediaOverlay;
  /**
   * The tone the media implies, used when `themeMode` is `"auto"`.
   *
   * The generic rule is that media is always dark, which is right for an
   * arbitrary owner upload over which white text is drawn. It is wrong for
   * a template's own bright default, where the template's palette is light
   * and its text is dark.
   */
  tone: 'dark' | 'light';
}

const DIR = '/media/defaults';

export const TEMPLATE_MEDIA: Record<TemplateId, TemplateDefaultMedia> = {
  'identity-archive': {
    video: {
      src: `${DIR}/identity-archive/amber-glow.mp4`,
      poster: `${DIR}/identity-archive/amber-glow.jpg`,
      title: 'Abstract Orange Glow',
      credit: 'Mixkit — Stock Video Free License',
      sourceUrl:
        'https://mixkit.co/free-stock-video/abstract-orange-glow-101440/',
    },
    audio: {
      src: `${DIR}/identity-archive/lo-fi-02.mp3`,
      title: 'Lo-Fi 02',
      artist: 'Lily J',
      credit: 'Mixkit — Stock Music Free License',
      sourceUrl: 'https://mixkit.co/free-stock-music/lo-fi-02/',
    },
    treatment: { dim: 0.42, blur: 2, position: 'center', fit: 'cover', parallax: true },
    // A warm black rather than a flat one, so the amber still reads as amber.
    overlay: { color: '18 11 4', opacity: 0.34 },
    tone: 'dark',
  },
  'night-shift': {
    video: {
      src: `${DIR}/night-shift/rainy-traffic.mp4`,
      poster: `${DIR}/night-shift/rainy-traffic.jpg`,
      title: 'Traffic on a rainy night',
      credit: 'Mixkit — Stock Video Free License',
      sourceUrl: 'https://mixkit.co/free-stock-video/traffic-on-a-rainy-night-4331/',
    },
    audio: {
      src: `${DIR}/night-shift/feedback-dreams.mp3`,
      title: 'Feedback Dreams',
      artist: 'Eugenio Mininni',
      credit: 'Mixkit — Stock Music Free License',
      sourceUrl: 'https://mixkit.co/free-stock-music/feedback-dreams/',
    },
    treatment: { dim: 0.16, blur: 1, position: 'center', fit: 'cover', parallax: true },
    overlay: { color: '4 6 14', opacity: 0.08 },
    tone: 'dark',
  },
  'open-canvas': {
    video: {
      src: `${DIR}/open-canvas/cloud-tops.mp4`,
      poster: `${DIR}/open-canvas/cloud-tops.jpg`,
      title: 'Clouds and blue sky background',
      credit: 'Mixkit — Stock Video Free License',
      sourceUrl: 'https://mixkit.co/free-stock-video/clouds-and-blue-sky-background-2408/',
    },
    audio: {
      src: `${DIR}/open-canvas/slow-pop.mp3`,
      title: 'Slow Pop',
      artist: 'Arulo',
      credit: 'Mixkit — Stock Music Free License',
      sourceUrl: 'https://mixkit.co/free-stock-music/slow-pop/',
    },
    treatment: { dim: 0.3, blur: 0, position: 'center', fit: 'cover', parallax: true },
    // Paper, not black. Open Canvas draws dark type, so the scrim lightens
    // the sky towards the template's paper rather than dimming it to night.
    overlay: { color: '243 245 248', opacity: 0.58 },
    tone: 'light',
  },
  terminal: {
    video: {
      src: `${DIR}/terminal/green-screens.mp4`,
      poster: `${DIR}/terminal/green-screens.jpg`,
      title: 'A laptop and four screens running green text scripts',
      credit: 'Mixkit — Stock Video Free License',
      sourceUrl:
        'https://mixkit.co/free-stock-video/a-laptop-and-four-screens-running-green-text-scripts-50749/',
    },
    audio: {
      src: `${DIR}/terminal/deep-techno-ambience.mp3`,
      title: 'Deep Techno Ambience',
      artist: 'Alejandro Magaña (A. M.)',
      credit: 'Mixkit — Stock Music Free License',
      sourceUrl: 'https://mixkit.co/free-stock-music/deep-techno-ambience/',
    },
    treatment: { dim: 0.36, blur: 2, position: 'center', fit: 'cover', parallax: true },
    overlay: { color: '2 6 2', opacity: 0.26 },
    tone: 'dark',
  },
  scrapbook: {
    video: {
      src: `${DIR}/scrapbook/sunset-palms.mp4`,
      poster: `${DIR}/scrapbook/sunset-palms.jpg`,
      title: 'Bright orange sunset on beach',
      credit: 'Mixkit — Stock Video Free License',
      sourceUrl: 'https://mixkit.co/free-stock-video/bright-orange-sunset-on-beach-2168/',
    },
    audio: {
      src: `${DIR}/scrapbook/long-gone.mp3`,
      title: 'Long Gone',
      artist: 'Michael Ramir C.',
      credit: 'Mixkit — Stock Music Free License',
      sourceUrl: 'https://mixkit.co/free-stock-music/long-gone/',
    },
    treatment: { dim: 0.16, blur: 1, position: 'center', fit: 'cover', parallax: true },
    // Warm paper, so the golden hour stays golden.
    overlay: { color: '250 243 229', opacity: 0.3 },
    tone: 'light',
  },
  brutalist: {
    video: {
      src: `${DIR}/brutalist/concrete-plain.mp4`,
      poster: `${DIR}/brutalist/concrete-plain.jpg`,
      title: 'A vast concrete road with vehicles moving through its lanes',
      credit: 'Mixkit — Stock Video Free License',
      sourceUrl:
        'https://mixkit.co/free-stock-video/a-vast-concrete-road-with-vehicles-moving-through-its-lanes-52022/',
    },
    audio: {
      src: `${DIR}/brutalist/new-bass-01.mp3`,
      title: 'New Bass 01',
      artist: 'Lily J',
      credit: 'Mixkit — Stock Music Free License',
      sourceUrl: 'https://mixkit.co/free-stock-music/new-bass-01/',
    },
    treatment: { dim: 0.1, blur: 0, position: 'center', fit: 'cover', parallax: true },
    // Near-white. Brutalist is black type on white, and the concrete road's
    // hard diagonal reads best as a pale field with one rule across it — so
    // the scrim stays light enough to let the diagonal through.
    overlay: { color: '252 252 252', opacity: 0.2 },
    tone: 'light',
  },
};

/** The default media for a template, falling back to the first template. */
export function templateMedia(templateId: string): TemplateDefaultMedia {
  return TEMPLATE_MEDIA[templateId as TemplateId] ?? TEMPLATE_MEDIA['identity-archive'];
}
