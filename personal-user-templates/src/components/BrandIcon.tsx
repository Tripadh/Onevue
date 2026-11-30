/**
 * Brand icon renderer.
 *
 * Brand marks are inline SVG on a 24-unit grid sized at `1em` and filled with
 * `currentColor` — the treatment measured on guns.lol, and the reason a social
 * row can be recoloured by the theme rather than shipping one icon set per
 * platform colour.
 *
 * Platforms with no brand mark fall back to a Lucide glyph.
 */

import { Globe, Link as LinkIcon, Mail } from 'lucide-react';
import { getSocialPlatform } from '../data/social-platforms';

export interface BrandIconProps {
  platform: string;
  size?: number;
  className?: string;
}

export function BrandIcon({ platform, size = 20, className }: BrandIconProps) {
  const definition = getSocialPlatform(platform);
  // The effects reach the icons through the document root, so every icon
  // carries the hook class whether or not a template passes one.
  const classes = className ? `ov-fx-icon ${className}` : 'ov-fx-icon';

  if (definition?.path) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        className={classes}
        aria-hidden="true"
        focusable="false"
      >
        <path d={definition.path} />
      </svg>
    );
  }

  const Fallback =
    platform === 'email' ? Mail : platform === 'website' ? Globe : LinkIcon;

  return (
    <Fallback
      size={size}
      className={classes}
      strokeWidth={1.75}
      aria-hidden="true"
      focusable="false"
    />
  );
}
