/**
 * Public profile page.
 *
 * The public representation of a profile. It renders the **same**
 * `ProfileRenderer` as the editor's live preview — one component, two mounts
 * — and reads the saved draft rather than the editor's working state.
 *
 * Route: `#/p/:username`
 */

import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ProfileRenderer } from '../components/ProfileRenderer';
import { useProfileState } from '../utils/use-profile';

export function PublicProfilePage() {
  const { username } = useParams();
  const api = useProfileState();

  // The public page owns the document metadata, the way the research asks.
  useEffect(() => {
    const displayName = api.profile.profile.displayName;
    const previousTitle = document.title;
    if (displayName) {
      document.title = `${displayName} (@${api.profile.meta.username})`;
    }
    return () => {
      document.title = previousTitle;
    };
  }, [api.profile.profile.displayName, api.profile.meta.username]);

  return (
    <ProfileRenderer
      dto={{
        ...api.profile,
        meta: { ...api.profile.meta, username: username ?? api.profile.meta.username },
      }}
      customization={api.customization}
      templateId={api.templateId}
    />
  );
}
