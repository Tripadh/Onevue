/**
 * The effects provider.
 *
 * The owner's effect settings reach the page two ways:
 *
 *   - through this context, for the components that need to *choose* how to
 *     draw something — the name's effect, for instance;
 *   - through attributes and custom properties on the document root, for the
 *     things that are better expressed as CSS — the icon desaturation and the
 *     per-element glows.
 *
 * The root approach means the templates do not have to be changed to support
 * an effect: an icon drawn three templates deep still picks it up, because
 * the custom property is inherited from `<html>`. It is also what the
 * reference does with the cursor.
 */

import {
  createContext,
  useContext,
  useEffect,
  type ReactNode,
} from 'react';
import type { IPersonalEffects } from '../../shared/personal-profile-contract';

const EffectsContext = createContext<IPersonalEffects | null>(null);

/**
 * The owner's effect settings.
 *
 * Returns `null` outside a provider, so a component that is rendered on its
 * own still works — it just has no effects.
 */
export function useEffects(): IPersonalEffects | null {
  return useContext(EffectsContext);
}

export interface EffectsProviderProps {
  effects: IPersonalEffects;
  children: ReactNode;
}

export function EffectsProvider({ effects, children }: EffectsProviderProps) {
  useEffect(() => {
    const root = document.documentElement;

    const set = (name: string, value: string) => {
      root.setAttribute(name, value);
    };
    const setVar = (name: string, value: string) => {
      root.style.setProperty(name, value);
    };

    set('data-fx-icons-mono', effects.icons.monochrome ? 'true' : 'false');
    set('data-fx-glow-socials', effects.glow.socials.enabled ? 'true' : 'false');
    set('data-fx-glow-badges', effects.glow.badges.enabled ? 'true' : 'false');

    setVar('--ov-fx-glow-socials-color', effects.glow.socials.color);
    setVar('--ov-fx-glow-socials-size', `${Math.max(0, effects.glow.socials.size)}px`);
    setVar('--ov-fx-glow-badges-color', effects.glow.badges.color);
    setVar('--ov-fx-glow-badges-size', `${Math.max(0, effects.glow.badges.size)}px`);

    if (effects.icons.color) {
      setVar('--ov-fx-icon-color', effects.icons.color);
    } else {
      root.style.removeProperty('--ov-fx-icon-color');
    }

    return () => {
      root.removeAttribute('data-fx-icons-mono');
      root.removeAttribute('data-fx-glow-socials');
      root.removeAttribute('data-fx-glow-badges');
      root.style.removeProperty('--ov-fx-glow-socials-color');
      root.style.removeProperty('--ov-fx-glow-socials-size');
      root.style.removeProperty('--ov-fx-glow-badges-color');
      root.style.removeProperty('--ov-fx-glow-badges-size');
      root.style.removeProperty('--ov-fx-icon-color');
    };
  }, [effects]);

  return (
    <EffectsContext.Provider value={effects}>{children}</EffectsContext.Provider>
  );
}
