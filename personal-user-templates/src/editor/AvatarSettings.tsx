import { useState } from 'react';
import { FileInput, Group } from './controls';
import { createMediaObjectUrl, revokeMediaObjectUrl, validateMediaFile } from '../utils/media';
import type { ProfileStateApi } from '../utils/use-profile';

/**
 * The avatar asset.
 *
 * The portrait is an asset rather than a setting, so it sits with the other
 * assets. Its size, shape and framing belong to the Identity Card panel and
 * to the template.
 *
 * Like every owner upload it is session-only: the object URL is revoked
 * when it is replaced, and it is stripped before the draft is written.
 */
export function AvatarSettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;
  const [error, setError] = useState('');
  const [name, setName] = useState('');

  function onFile(file: File) {
    const problem = validateMediaFile(file, 'image');
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    const url = createMediaObjectUrl(file);
    revokeMediaObjectUrl(profile.profile.profilePhoto);
    setName(file.name);
    setProfile((current) => ({
      ...current,
      profile: { ...current.profile, profilePhoto: url },
    }));
  }

  function clear() {
    revokeMediaObjectUrl(profile.profile.profilePhoto);
    setName('');
    setProfile((current) => ({
      ...current,
      profile: { ...current.profile, profilePhoto: '' },
    }));
  }

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Portrait"
        description="Uploaded for this session only. Never sent anywhere."
      >
        <FileInput
          label="Image"
          accept="image/png,image/jpeg,image/webp,image/gif"
          fileName={name || (profile.profile.profilePhoto ? 'Uploaded image' : '')}
          onFile={onFile}
          onClear={clear}
          error={error}
          hint="JPEG, PNG, WebP or GIF up to 8 MB. Without one, the initials are used."
        />
      </Group>
    </div>
  );
}
