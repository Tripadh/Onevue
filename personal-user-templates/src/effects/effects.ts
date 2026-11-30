/**
 * The effects system.
 *
 * Every effect is optional and ships off. The helpers here turn the owner's
 * effect settings into the class names and inline styles the components
 * need, so that the effect vocabulary lives in one place and no component
 * has to know how a gradient or a glow is drawn.
 *
 * The reference's measurements drive two decisions here:
 *
 *   - a name's *effect* paints behind the glyphs, while its *glow* is a
 *     separate flat shadow. The two are configured independently, and the
 *     glow is the flat `0 0 <size>px` shadow the reference measured;
 *   - icons are inline SVG at `1em` with `fill: currentColor`, so recolouring
 *     them is a matter of setting the colour they inherit.
 */

import type { CSSProperties } from 'react';
import type {
  IPersonalGlowTarget,
  PersonalAvatarDecoration,
  PersonalBackgroundEffect,
  PersonalUsernameEffect,
} from '../../shared/personal-profile-contract';

export interface UsernameEffectConfig {
  effect: PersonalUsernameEffect;
  color: string;
  colorSecondary: string;
  /** Seconds per cycle. */
  speed: number;
}

export interface EffectProps {
  className: string;
  style: CSSProperties;
}

/**
 * The name's effect and glow, composed into one set of props.
 *
 * The glow knob comes first and the effect's own bloom second, so that
 * turning the effect on never silently discards the owner's glow setting.
 */
export function usernameEffectProps(
  config: UsernameEffectConfig,
  glow: IPersonalGlowTarget,
  textLength: number,
): EffectProps {
  const classNames = ['ov-fx-username'];
  const style: CSSProperties = {
    '--ov-fx-a': config.color,
    '--ov-fx-b': config.colorSecondary,
    '--ov-fx-speed': `${Math.max(1, config.speed)}s`,
  } as CSSProperties;

  const shadows: string[] = [];
  if (glow.enabled && glow.color) {
    shadows.push(`0 0 ${Math.max(0, glow.size)}px ${glow.color}`);
  }

  switch (config.effect) {
    case 'gradient':
      classNames.push('ov-fx-username--gradient');
      break;
    case 'rainbow':
      classNames.push('ov-fx-username--rainbow');
      break;
    case 'fire':
      classNames.push('ov-fx-username--fire');
      break;
    case 'sparkle':
      classNames.push('ov-fx-username--sparkle');
      break;
    case 'shimmer':
      classNames.push('ov-fx-username--shimmer');
      break;
    case 'typewriter': {
      classNames.push('ov-fx-username--typewriter');
      // `steps()` needs a literal, so the animation is written out here
      // rather than left to a custom property.
      const steps = Math.max(1, textLength);
      style.animation = `ov-fx-typewriter ${Math.max(0.6, config.speed)}s steps(${steps}) forwards`;
      break;
    }
    case 'glow':
      classNames.push('ov-fx-username--glow');
      break;
    default:
      break;
  }

  if (config.effect === 'glow' && config.color) {
    shadows.push(
      `0 0 6px ${config.color}`,
      `0 0 18px ${config.color}`,
      `0 0 38px ${config.color}`,
    );
  }

  if (shadows.length) {
    style.textShadow = shadows.join(', ');
  }

  return { className: classNames.join(' '), style };
}

/**
 * The props that recolour and desaturate the icon set.
 *
 * `monochrome` is the reference's behaviour: one filter over the whole set,
 * so every platform's glyph reads as the same shape.
 */
export function iconEffectProps(
  monochrome: boolean,
  color: string,
): { style: CSSProperties; className: string } {
  const style: CSSProperties = {};
  if (monochrome) {
    style.filter = 'grayscale(1)';
  }
  if (color) {
    style.color = color;
  }
  return { style, className: monochrome ? 'ov-fx-icons-mono' : '' };
}

/** The frame drawn around the avatar. */
export function avatarDecorationProps(
  decoration: PersonalAvatarDecoration,
  color: string,
): { className: string; style: CSSProperties } {
  if (decoration === 'none') return { className: '', style: {} };
  return {
    className: `ov-fx-avatar ov-fx-avatar--${decoration}`,
    style: { '--ov-fx-color': color } as CSSProperties,
  };
}

/**
 * The class and variables for the animated layer drawn over the background.
 *
 * Returns nothing when the effect is off, so the caller can skip the layer
 * entirely rather than drawing an empty fixed div over the page.
 */
export function backgroundEffectProps(
  effect: PersonalBackgroundEffect,
  color: string,
  speed: number,
): { className: string; style: CSSProperties } | null {
  if (effect === 'none') return null;
  return {
    className: `ov-fx-bg ov-fx-bg--${effect}`,
    style: {
      '--ov-fx-color': color,
      '--ov-fx-speed': `${Math.max(1, speed)}s`,
    } as CSSProperties,
  };
}
