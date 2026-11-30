/**
 * The background effect layer.
 *
 * A single fixed layer between the media and the content, carrying the
 * owner's chosen background effect. It sits behind everything and never
 * takes pointer events.
 *
 * When no effect is chosen, nothing is rendered at all — not an empty fixed
 * div over the page.
 */

import type {
  PersonalBackgroundEffect,
} from '../../shared/personal-profile-contract';
import { backgroundEffectProps } from './effects';
import './effects.css';

export interface BackgroundEffectLayerProps {
  effect: PersonalBackgroundEffect;
  color: string;
  /** Seconds per cycle. */
  speed: number;
}

export function BackgroundEffectLayer({
  effect,
  color,
  speed,
}: BackgroundEffectLayerProps) {
  const props = backgroundEffectProps(effect, color, speed);
  if (!props) return null;

  return (
    <div aria-hidden="true" className={props.className} style={props.style}>
      <span />
    </div>
  );
}
