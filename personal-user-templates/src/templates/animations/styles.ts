/**
 * The three animation personalities.
 *
 * The brief asks for three templates with genuinely different motion, not one
 * motion applied three times. Rather than three separate implementations,
 * each template picks a personality here and the shared primitives read it.
 *
 *   editorial — precise, staggered, clean. Nothing overshoots.
 *   cinematic — slow, atmospheric, deeper. Things fade in from further away.
 *   playful    — light rotation, quick stagger, a little spring.
 */

export type MotionStyle =
  | 'editorial'
  | 'cinematic'
  | 'playful'
  | 'terminal'
  | 'scrapbook'
  | 'brutalist'
  | 'none';

export interface MotionProfile {
  /** Seconds between each word or character. */
  stagger: number;
  /** Seconds one element takes. */
  duration: number;
  /** CSS easing. */
  ease: [number, number, number, number];
  /** Where a word comes from. */
  from: { y: number; rotate: number; scale: number; blur: number };
}

export const MOTION_PROFILES: Record<MotionStyle, MotionProfile> = {
  editorial: {
    stagger: 0.042,
    duration: 0.62,
    ease: [0.22, 1, 0.36, 1],
    from: { y: 16, rotate: 0, scale: 1, blur: 0 },
  },
  cinematic: {
    stagger: 0.085,
    duration: 1.15,
    ease: [0.16, 1, 0.3, 1],
    from: { y: 30, rotate: 0, scale: 1.02, blur: 9 },
  },
  playful: {
    stagger: 0.034,
    duration: 0.52,
    ease: [0.34, 1.56, 0.64, 1],
    from: { y: 14, rotate: -2.4, scale: 0.96, blur: 0 },
  },
  terminal: {
    stagger: 0.05,
    duration: 0.45,
    ease: [0.2, 0.8, 0.2, 1],
    from: { y: 8, rotate: 0, scale: 1, blur: 0 },
  },
  scrapbook: {
    stagger: 0.062,
    duration: 0.72,
    ease: [0.34, 1.16, 0.64, 1],
    from: { y: 18, rotate: -1.6, scale: 0.97, blur: 0 },
  },
  brutalist: {
    stagger: 0.028,
    duration: 0.36,
    ease: [0.85, 0, 0.15, 1],
    from: { y: 0, rotate: 0, scale: 1, blur: 0 },
  },
  none: {
    stagger: 0,
    duration: 0,
    ease: [0, 0, 1, 1],
    from: { y: 0, rotate: 0, scale: 1, blur: 0 },
  },
};

/** Per-section rhythm — a later section should not arrive at the same pace. */
export function sectionDelay(index: number, style: MotionStyle): number {
  if (style === 'editorial') return index * 0.05;
  if (style === 'cinematic') return index * 0.14;
  if (style === 'terminal') return index * 0.06;
  if (style === 'brutalist') return index * 0.03;
  if (style === 'none') return 0;
  return index * 0.07;
}
