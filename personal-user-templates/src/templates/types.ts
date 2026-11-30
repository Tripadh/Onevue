/**
 * The signature every Personal User template in this workspace implements.
 *
 * Templates are pure: they receive the DTO, the customization blob and the
 * resolved theme, and render. They never read a router, never fetch, and
 * never own state that the editor needs to see. That is what lets the same
 * component serve the editor's live preview and the public profile page.
 */

import type {
  IPersonalCustomization,
  PersonalProfileDTO_v1,
} from '../../shared/personal-profile-contract';
import type { ResolvedTheme } from '../utils/theme';

export interface PersonalTemplateProps {
  dto: PersonalProfileDTO_v1;
  customization: IPersonalCustomization;
  theme: ResolvedTheme;
  /**
   * False while the enter gate is still up.
   *
   * Optional so that a template written against an older contract keeps
   * working: treat `undefined` as "already entered".
   */
  entered?: boolean;
}

/** The id of each template in this workspace. */
export const TEMPLATE_IDS = [
  'identity-archive',
  'night-shift',
  'open-canvas',
  'terminal',
  'scrapbook',
  'brutalist',
] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];
