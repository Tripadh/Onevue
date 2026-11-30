import { Field, Group, Segmented, Select, Slider, Toggle, ColorInput } from './controls';
import type { ProfileStateApi } from '../utils/use-profile';

const ANIMATION_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade' },
  { value: 'rise', label: 'Rise' },
  { value: 'scale', label: 'Scale' },
];

const SPACING_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'normal', label: 'Normal' },
  { value: 'relaxed', label: 'Relaxed' },
];

const BORDER_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'solid', label: 'Solid' },
  { value: 'dashed', label: 'Dashed' },
];

export function AppearanceSettings({ api }: { api: ProfileStateApi }) {
  const { customization, setCustomization } = api;
  const appearance = customization.appearance;
  const visibility = appearance.visibility;

  function update(patch: Partial<typeof appearance>) {
    setCustomization((current) => ({
      ...current,
      appearance: { ...current.appearance, ...patch },
    }));
  }

  function updateVisibility(key: keyof typeof visibility, checked: boolean) {
    update({ visibility: { ...visibility, [key]: checked } });
  }

  return (
    <div className="flex flex-col gap-5">
      <Group title="Shape" description="The frame around the profile, when it has one.">
        <Toggle
          label="Draw a card"
          checked={appearance.showCard}
          onChange={(checked) => update({ showCard: checked })}
          hint="Off leaves the content floating on the background."
        />

        <Field label="Border style">
          <Select
            value={appearance.borderStyle}
            onChange={(value) =>
              update({ borderStyle: value as typeof appearance.borderStyle })
            }
            options={BORDER_OPTIONS}
          />
        </Field>

        {appearance.borderStyle !== 'none' ? (
          <>
            <Slider
              label="Border width"
              min={0}
              max={8}
              value={appearance.borderWidth}
              onChange={(value) => update({ borderWidth: value })}
              format={(value) => `${value}px`}
            />
            <Field label="Border colour">
              <ColorInput
                label="Border colour"
                value={appearance.borderColor}
                onChange={(value) => update({ borderColor: value })}
              />
            </Field>
          </>
        ) : null}

        <Slider
          label="Corner radius"
          min={0}
          max={48}
          value={appearance.borderRadius}
          onChange={(value) => update({ borderRadius: value })}
          format={(value) => `${value}px`}
        />

        <Slider
          label="Avatar size"
          min={32}
          max={180}
          value={appearance.avatarSize}
          onChange={(value) => update({ avatarSize: value })}
          format={(value) => `${value}px`}
        />

        <Slider
          label="Avatar roundness"
          min={0}
          max={50}
          value={appearance.avatarRadius}
          onChange={(value) => update({ avatarRadius: value })}
          format={(value) => `${value}%`}
        />
      </Group>

      <Group title="Motion and spacing" description="How the page settles in.">
        <Field label="Entrance" group>
          <Segmented
            ariaLabel="Entrance animation"
            value={appearance.animation}
            onChange={(value) => update({ animation: value as typeof appearance.animation })}
            options={ANIMATION_OPTIONS}
          />
        </Field>

        <Field label="Spacing" group>
          <Segmented
            ariaLabel="Spacing"
            value={appearance.spacing}
            onChange={(value) => update({ spacing: value as typeof appearance.spacing })}
            options={SPACING_OPTIONS}
          />
        </Field>
      </Group>

      <Group title="What shows" description="Hide anything you do not want on the page.">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Toggle
            label="Avatar"
            checked={visibility.avatar}
            onChange={(checked) => updateVisibility('avatar', checked)}
          />
          <Toggle
            label="Name"
            checked={visibility.displayName}
            onChange={(checked) => updateVisibility('displayName', checked)}
          />
          <Toggle
            label="Handle"
            checked={visibility.username}
            onChange={(checked) => updateVisibility('username', checked)}
          />
          <Toggle
            label="Status"
            checked={visibility.status}
            onChange={(checked) => updateVisibility('status', checked)}
          />
          <Toggle
            label="Bio"
            checked={visibility.bio}
            onChange={(checked) => updateVisibility('bio', checked)}
          />
          <Toggle
            label="Badges"
            checked={visibility.badges}
            onChange={(checked) => updateVisibility('badges', checked)}
          />
          <Toggle
            label="Links"
            checked={visibility.socials}
            onChange={(checked) => updateVisibility('socials', checked)}
          />
          <Toggle
            label="Location"
            checked={visibility.location}
            onChange={(checked) => updateVisibility('location', checked)}
          />
          <Toggle
            label="Views"
            checked={visibility.views}
            onChange={(checked) => updateVisibility('views', checked)}
          />
          <Toggle
            label="UID"
            checked={visibility.uid}
            onChange={(checked) => updateVisibility('uid', checked)}
          />
          <Toggle
            label="Music"
            checked={visibility.music}
            onChange={(checked) => updateVisibility('music', checked)}
          />
        </div>
      </Group>
    </div>
  );
}
