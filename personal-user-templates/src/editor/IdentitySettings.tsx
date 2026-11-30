import { useMemo } from 'react';
import { Field, Group, TextInput, Textarea, Toggle } from './controls';
import type { ProfileStateApi } from '../utils/use-profile';
import { validateUsername } from '../utils/validation';

export function IdentitySettings({ api }: { api: ProfileStateApi }) {
  const { profile, setProfile } = api;

  const usernameCheck = useMemo(
    () => validateUsername(profile.meta.username),
    [profile.meta.username],
  );

  function updateProfile(patch: Partial<typeof profile.profile>) {
    setProfile((current) => ({ ...current, profile: { ...current.profile, ...patch } }));
  }

  function updatePersonal(patch: Partial<typeof profile.personal>) {
    setProfile((current) => ({ ...current, personal: { ...current.personal, ...patch } }));
  }



  return (
    <div className="flex flex-col gap-5">
      <Group title="Who you are" description="How the profile introduces itself.">
        <Field label="Display name" hint="The large name on the profile.">
          <TextInput
            value={profile.profile.displayName}
            onChange={(value) => updateProfile({ displayName: value })}
            placeholder="Your name"
          />
        </Field>

        <Field
          label="Username"
          hint="The handle, shown as @name."
          error={profile.meta.username && !usernameCheck.ok ? usernameCheck.message : undefined}
        >
          <TextInput
            value={profile.meta.username}
            onChange={(value) =>
              setProfile((current) => ({
                ...current,
                meta: { ...current.meta, username: value.trim() },
              }))
            }
            placeholder="yourhandle"
          />
        </Field>

        <Field label="Preferred name" hint="Optional. Used when the display name is long.">
          <TextInput
            value={profile.profile.preferredName}
            onChange={(value) => updateProfile({ preferredName: value })}
            placeholder="nickname"
          />
        </Field>

        <Field label="Initials" hint="Fallback shown when there is no avatar.">
          <TextInput
            value={profile.profile.initials}
            onChange={(value) => updateProfile({ initials: value.slice(0, 3).toUpperCase() })}
            placeholder="MD"
          />
        </Field>
      </Group>

      <Group title="Words" description="Short lines. They read better short.">
        <Field label="Status" hint="One line, shown under the name.">
          <Textarea
            rows={2}
            maxLength={140}
            value={profile.personal.status || profile.profile.headline}
            onChange={(value) => updatePersonal({ status: value })}
            placeholder="available for something interesting"
          />
        </Field>

        <Field label="Bio" hint="A sentence or two about you.">
          <Textarea
            rows={4}
            maxLength={400}
            value={profile.profile.bio}
            onChange={(value) => updateProfile({ bio: value })}
            placeholder="just a person on the internet"
          />
        </Field>

        <Field label="Location" hint="Free text. Nothing is inferred.">
          <TextInput
            value={profile.profile.location.formatted ?? ''}
            onChange={(value) =>
              updateProfile({
                location: { ...profile.profile.location, formatted: value },
              })
            }
            placeholder="Berlin, Germany"
          />
        </Field>
      </Group>

      <Group title="Metadata" description="Optional counters shown under the profile.">
        <Field label="UID" hint="A short public identifier.">
          <TextInput
            value={profile.personal.stats.uid}
            onChange={(value) =>
              updatePersonal({ stats: { ...profile.personal.stats, uid: value } })
            }
            placeholder="913459"
          />
        </Field>

        <Field label="View count">
          <TextInput
            type="number"
            value={String(profile.personal.stats.views)}
            onChange={(value) =>
              updatePersonal({
                stats: {
                  ...profile.personal.stats,
                  views: Math.max(0, Math.floor(Number(value) || 0)),
                },
              })
            }
          />
        </Field>

        <Toggle
          label="Hide the view count"
          checked={profile.personal.stats.hideViews}
          onChange={(checked) =>
            updatePersonal({ stats: { ...profile.personal.stats, hideViews: checked } })
          }
        />
      </Group>

      <button
        type="button"
        onClick={api.resetIdentity}
        className="self-start rounded-[9px] border border-shell-600 px-3 py-[7px] text-[11.5px] text-shell-300 transition-colors hover:border-shell-500 hover:text-shell-100"
      >
        Reset identity fields
      </button>
    </div>
  );
}
