/**
 * The custom cursor.
 *
 * The reference applies the cursor to `html` — `cursor: url("….cur") 16 16,
 * auto` — so every element inherits it. That is what is done here.
 *
 * Three things matter for it to be safe:
 *
 *   - the `auto` fallback stays in the declaration, so a cursor that fails
 *     to load leaves a usable pointer rather than an invisible one;
 *   - the rule is wrapped in `@media (pointer: fine)`, so a touch device
 *     never sees it and tapping is never intercepted;
 *   - it is a *cursor*, not an overlay. It follows the pointer, it never
 *     captures clicks, and it never sits above the content.
 */

import { useEffect } from 'react';
import type { PersonalCursorPreset } from '../../shared/personal-profile-contract';

export interface CursorLayerProps {
  mode: 'default' | 'preset' | 'custom';
  preset: PersonalCursorPreset;
  /** The owner's own cursor. A session object URL, or empty. */
  customUrl: string;
  hotspotX: number;
  hotspotY: number;
}

/**
 * The preset cursors, as inline SVG data URLs.
 *
 * Each is drawn at 24×24 with its own hotspot, so they stay sharp on a
 * high-density display without a download.
 */
const PRESETS: Record<Exclude<PersonalCursorPreset, 'default'>, { svg: string; x: number; y: number }> = {
  ring: {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="6" fill="none" stroke="#ffffff" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#000000" stroke-opacity="0.55" stroke-width="1"/></svg>`,
    x: 12,
    y: 12,
  },
  crosshair: {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="M12 3v6M12 15v6M3 12h6M15 12h6" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6" stroke="#000000" stroke-opacity="0.5" stroke-width="1" stroke-linecap="round"/></svg>`,
    x: 12,
    y: 12,
  },
  dot: {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="3.5" fill="#ffffff" stroke="#000000" stroke-opacity="0.5" stroke-width="1"/></svg>`,
    x: 12,
    y: 12,
  },
  arrow: {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="M5 3l14 8-6 1.6L10.4 19 5 3z" fill="#ffffff" stroke="#000000" stroke-opacity="0.55" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
    x: 5,
    y: 3,
  },
};

function dataUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function CursorLayer({
  mode,
  preset,
  customUrl,
  hotspotX,
  hotspotY,
}: CursorLayerProps) {
  useEffect(() => {
    if (mode === 'default') return undefined;

    let cursor: string;
    let x = 16;
    let y = 16;

    if (mode === 'custom' && customUrl) {
      cursor = `url("${customUrl}")`;
      x = hotspotX;
      y = hotspotY;
    } else {
      const chosen = PRESETS[preset as Exclude<PersonalCursorPreset, 'default'>] ?? PRESETS.ring;
      cursor = dataUrl(chosen.svg);
      x = chosen.x;
      y = chosen.y;
    }

    const style = document.createElement('style');
    style.setAttribute('data-onevue-cursor', 'true');
    style.textContent = `@media (pointer: fine) { html { cursor: ${cursor} ${x} ${y}, auto; } }`;
    document.head.appendChild(style);

    return () => {
      style.remove();
    };
  }, [mode, preset, customUrl, hotspotX, hotspotY]);

  return null;
}
