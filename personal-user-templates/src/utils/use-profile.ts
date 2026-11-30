/**
 * The editor's state hook.
 *
 * Holds the profile DTO, the customization blob and the selected template,
 * persists them to `localStorage`, and revokes session media when media is
 * replaced or the state is reset.
 *
 * Deliberately isolated: swapping this hook for the real OneVue API is the
 * only change needed to make the templates backend-ready.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  IPersonalCustomization,
  PersonalProfileDTO_v1,
} from '../../shared/personal-profile-contract';
import { revokeMediaObjectUrl } from './media';
import {
  createDefaultWorkspaceState,
  loadDraft,
  saveDraft,
  type PersonalWorkspaceState,
} from './storage';

export interface ProfileStateApi {
  profile: PersonalProfileDTO_v1;
  customization: IPersonalCustomization;
  templateId: string;
  setProfile: (updater: (profile: PersonalProfileDTO_v1) => PersonalProfileDTO_v1) => void;
  setCustomization: (
    updater: (customization: IPersonalCustomization) => IPersonalCustomization,
  ) => void;
  setTemplateId: (templateId: string) => void;
  /** Restore the identity fields to their defaults, keeping everything else. */
  resetIdentity: () => void;
  /** Restore everything to the defaults, keeping the selected template. */
  resetAll: () => void;
  /** True when the state has diverged from the shipped defaults. */
  isDirty: boolean;
}

function collectMediaUrls(state: PersonalWorkspaceState): string[] {
  const { profile, customization } = state;
  return [
    profile.profile.profilePhoto,
    customization.background.imageUrl,
    customization.background.videoUrl,
    customization.music.trackUrl,
  ].filter((url): url is string => Boolean(url));
}

/**
 * Drop the session-only media URLs before comparing, so that a page reload
 * (which loses them) does not read as "the owner changed something".
 */
function stripMedia(value: PersonalProfileDTO_v1 | IPersonalCustomization): unknown {
  return JSON.parse(
    JSON.stringify(value, (key, entry) => {
      if (key === 'profilePhoto' || key === 'imageUrl' || key === 'videoUrl' || key === 'trackUrl') {
        return '';
      }
      return entry;
    }),
  );
}

export function useProfileState(): ProfileStateApi {
  const [state, setState] = useState<PersonalWorkspaceState>(() => {
    const stored = loadDraft();
    return stored ?? createDefaultWorkspaceState();
  });

  // Persist on every change. The draft is small and local.
  useEffect(() => {
    saveDraft(state);
  }, [state]);

  const setProfile = useCallback(
    (updater: (profile: PersonalProfileDTO_v1) => PersonalProfileDTO_v1) => {
      setState((previous) => ({ ...previous, profile: updater(previous.profile) }));
    },
    [],
  );

  const setCustomization = useCallback(
    (updater: (customization: IPersonalCustomization) => IPersonalCustomization) => {
      setState((previous) => ({ ...previous, customization: updater(previous.customization) }));
    },
    [],
  );

  const setTemplateId = useCallback((templateId: string) => {
    setState((previous) => ({
      ...previous,
      profile: { ...previous.profile, meta: { ...previous.profile.meta, templateId } },
    }));
  }, []);

  const resetIdentity = useCallback(() => {
    setState((previous) => {
      const defaults = createDefaultWorkspaceState();
      return {
        ...previous,
        profile: { ...defaults.profile, meta: { ...defaults.profile.meta, templateId: previous.profile.meta.templateId } },
      };
    });
  }, []);

  const resetAll = useCallback(() => {
    setState((previous) => {
      // Release any session media before it is thrown away.
      collectMediaUrls(previous).forEach(revokeMediaObjectUrl);
      const defaults = createDefaultWorkspaceState();
      return {
        profile: { ...defaults.profile, meta: { ...defaults.profile.meta, templateId: previous.profile.meta.templateId } },
        customization: defaults.customization,
      };
    });
  }, []);

  const isDirty = useMemo(() => {
    const defaults = createDefaultWorkspaceState();
    return (
      JSON.stringify(stripMedia(state.profile)) !== JSON.stringify(stripMedia(defaults.profile)) ||
      JSON.stringify(stripMedia(state.customization)) !==
        JSON.stringify(stripMedia(defaults.customization))
    );
  }, [state]);

  return {
    profile: state.profile,
    customization: state.customization,
    templateId: state.profile.meta.templateId,
    setProfile,
    setCustomization,
    setTemplateId,
    resetIdentity,
    resetAll,
    isDirty,
  };
}
