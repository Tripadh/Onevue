/**
 * Theme resolution.
 *
 * Turns the customization blob into the concrete values a template renders
 * against. Every template reads the same resolver, so switching templates
 * never changes what the profile *means* — only how it looks.
 *
 * The resolved values are handed to templates as CSS custom properties on the
 * template root, so the CSS of each template can reference `var(--ov-fg)`
 * rather than hardcoding a palette.
 *
 * Each template brings its own palette and its own default face. The owner's
 * choices — accent colour, glow, font, spacing — sit on top.
 */

import {
  DEFAULT_ACCENT_COLOR,
  DEFAULT_GLOW_COLOR,
  type IPersonalBackground,
  type IPersonalCustomization,
  type PersonalFontKey,
} from '../../shared/personal-profile-contract';
import type { CSSProperties } from 'react';
import { hexLuminance, isLightColor } from './validation';

/** A template's own colours. */
export interface ThemePalette {
  /** The page colour, behind everything. */
  page: string;
  /** Primary text. */
  fg: string;
  /** Secondary text. */
  muted: string;
  /** Tertiary text and rules. */
  faint: string;
  /** A panel behind the content. */
  surface: string;
  /** A solid panel. */
  surfaceSolid: string;
  /** A subtle raised fill. */
  surfaceRaised: string;
  /** Hairlines and borders. */
  border: string;
  /** The signature accent, used when the owner has not picked one. */
  accent: string;
  /** The shadow under a panel. */
  shadow: string;
}

/** A display and body pairing. */
export interface ThemeFont {
  display: string;
  body: string;
}

export interface ResolvedTheme {
  isDark: boolean;
  /** CSS custom properties to spread onto the template root. */
  vars: CSSProperties;
  /** Resolved font stacks, for inline use. */
  displayFont: string;
  bodyFont: string;
  monoFont: string;
  /** Spacing multiplier derived from `appearance.spacing`. */
  spacing: number;
}

export const DARK_PALETTE: ThemePalette = {
  page: '#0a0a0a',
  fg: '#fafafa',
  muted: '#8f8f8f',
  faint: '#616161',
  surface: 'rgb(16 16 16 / 0.88)',
  surfaceSolid: '#141414',
  surfaceRaised: 'rgb(255 255 255 / 0.05)',
  border: 'rgb(255 255 255 / 0.1)',
  accent: '#fafafa',
  shadow: '0 24px 60px rgb(0 0 0 / 0.55)',
};

export const LIGHT_PALETTE: ThemePalette = {
  page: '#faf9f7',
  fg: '#141414',
  muted: '#6a6a6a',
  faint: '#9b9b9b',
  surface: 'rgb(255 255 255 / 0.92)',
  surfaceSolid: '#ffffff',
  surfaceRaised: 'rgb(0 0 0 / 0.04)',
  border: 'rgb(0 0 0 / 0.1)',
  accent: '#141414',
  shadow: '0 24px 60px rgb(0 0 0 / 0.12)',
};

/** The faces the owner can pick from, independent of any template. */
export const FONT_STACKS: Record<Exclude<PersonalFontKey, 'template'>, ThemeFont> = {
  archivo: { display: 'var(--font-display)', body: 'var(--font-body)' },
  inter: { display: 'var(--font-body)', body: 'var(--font-body)' },
  serif: { display: 'var(--font-editorial)', body: 'var(--font-body)' },
  mono: { display: 'var(--font-mono)', body: 'var(--font-body)' },
};

/**
 * The colour the profile effectively sits on.
 *
 * `none` means "the template's own page colour" — which is how the three
 * templates keep different base tones while sharing one background setting.
 *
 * Media always resolves to a dark tone, matching guns.lol: white text over
 * the picture, with the darkness overlay doing the work.
 */
export function effectiveBackgroundColor(
  background: IPersonalBackground,
  fallback: string,
  /**
   * The tone a template's *own* default media implies.
   *
   * The generic rule is that media is always dark, which is right for an
   * arbitrary owner upload — white text over a picture we have never seen.
   * It is wrong for a template's own default, where the template chose the
   * media and knows whether it is bright: Open Canvas's sky is light, and
   * its type is dark.
   */
  mediaTone?: 'dark' | 'light',
): string {
  switch (background.type) {
    case 'color':
      return background.color;
    case 'gradient': {
      // Average the two stops so a dark-to-dark gradient reads dark and a
      // light-to-light gradient reads light.
      const from = hexLuminance(background.gradientFrom);
      const to = hexLuminance(background.gradientTo);
      return from + to > 0.9 ? '#fafafa' : '#101010';
    }
    case 'image':
    case 'video':
      return mediaTone === 'light' ? '#fafafa' : '#101010';
    default:
      return fallback;
  }
}

/**
 * Resolve the theme.
 *
 * `templateFont` is the template's own default face, used when the owner has
 * not picked one (`appearance.font === 'template'`).
 *
 * `templateTone` is the template's own base tone, used when
 * `appearance.themeMode` is `auto` — meaning "let the template decide".
 *
 * `palette` is the template's own colours. Without it the generic dark or
 * light palette is used, chosen by the resolved tone.
 */
export function resolveTheme(
  customization: IPersonalCustomization,
  templateFont: ThemeFont,
  templateTone: 'dark' | 'light' = 'dark',
  palette?: ThemePalette,
  /**
   * The tone the active template's own default media implies. Only supplied
   * when the media *is* the template's default; an owner upload keeps the
   * generic "media is dark" rule.
   */
  mediaTone?: 'dark' | 'light',
): ResolvedTheme {
  const { appearance, background } = customization;

  const isDark =
    appearance.themeMode === 'dark'
      ? true
      : appearance.themeMode === 'light'
        ? false
        : !isLightColor(
            effectiveBackgroundColor(
              background,
              templateTone === 'light' ? LIGHT_PALETTE.page : DARK_PALETTE.page,
              mediaTone,
            ),
          );

  const base = palette ?? (isDark ? DARK_PALETTE : LIGHT_PALETTE);

  // The shipped default accent is a near-white, which is right on a dark page
  // and invisible on paper. A template brings its own signature accent; the
  // owner's choice is always used as given.
  const isDefaultAccent =
    appearance.accentColor.trim().toLowerCase() === DEFAULT_ACCENT_COLOR.toLowerCase();
  const accent = isDefaultAccent ? base.accent : appearance.accentColor;

  const isDefaultGlow =
    appearance.glowColor.trim().toLowerCase() === DEFAULT_GLOW_COLOR.toLowerCase();
  const glowColor = !appearance.glowEnabled
    ? 'transparent'
    : isDefaultGlow
      ? isDark
        ? '#fafafa'
        : base.fg
      : appearance.glowColor;

  const chosen =
    appearance.font === 'template'
      ? templateFont
      : (FONT_STACKS[appearance.font as Exclude<PersonalFontKey, 'template'>] ??
        FONT_STACKS.archivo);

  const spacing = { compact: 0.82, normal: 1, relaxed: 1.22 }[appearance.spacing] ?? 1;

  const vars: CSSProperties = {
    '--ov-page': base.page,
    '--ov-fg': base.fg,
    '--ov-muted': base.muted,
    '--ov-faint': base.faint,
    '--ov-surface': base.surface,
    '--ov-surface-solid': base.surfaceSolid,
    '--ov-surface-raised': base.surfaceRaised,
    '--ov-border': base.border,
    '--ov-shadow': base.shadow,
    '--ov-accent': accent,
    '--ov-glow': glowColor,
    '--ov-font-display': chosen.display,
    '--ov-font-body': chosen.body,
    '--ov-font-mono': 'var(--font-mono)',
    '--ov-radius': `${appearance.borderRadius}px`,
    '--ov-border-style': appearance.borderStyle,
    '--ov-border-width': `${appearance.borderWidth}px`,
    '--ov-border-color': appearance.borderColor,
    '--ov-space': String(spacing),
  };

  // The owner's own text and icon colours, when they have chosen them. An
  // empty value means "use the template's colour", which is what keeps a
  // template looking like itself.
  if (appearance.textColor?.trim()) {
    vars['--ov-fg'] = appearance.textColor.trim();
    vars['--ov-muted'] = appearance.textColor.trim();
  }
  if (appearance.iconColor?.trim()) {
    vars['--ov-fx-icon-color'] = appearance.iconColor.trim();
  }

  return {
    isDark,
    vars,
    displayFont: chosen.display,
    bodyFont: chosen.body,
    monoFont: 'var(--font-mono)',
    spacing,
  };
}
