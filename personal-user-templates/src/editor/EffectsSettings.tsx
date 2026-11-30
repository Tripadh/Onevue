import { useState } from 'react';
import type {
  IPersonalEffects,
  IPersonalGlowTarget,
  PersonalAvatarDecoration,
  PersonalBackgroundEffect,
  PersonalCursorPreset,
  PersonalUsernameEffect,
} from '../../shared/personal-profile-contract';
import { templateEffects } from '../templates/registry';
import { createMediaObjectUrl, revokeMediaObjectUrl } from '../utils/media';
import type { ProfileStateApi } from '../utils/use-profile';
import {
  ColorInput,
  Field,
  FileInput,
  Group,
  Segmented,
  Select,
  Slider,
  Toggle,
} from './controls';

/**
 * The effects panel.
 *
 * Every effect here is optional and ships off, so the panel's job is mostly
 * to *not* be overwhelming: each group is small, each control says what it
 * does, and an effect a template cannot carry is simply not offered.
 *
 * The name's effect and the name's glow are separate controls, because they
 * are separate things — the reference measures the glow as a flat shadow
 * and the effect as a layer painted behind the glyphs.
 */

const USERNAME_LABELS: Record<PersonalUsernameEffect, string> = {
  none: 'Plain',
  gradient: 'Gradient',
  glow: 'Glow',
  rainbow: 'Rainbow',
  fire: 'Fire',
  sparkle: 'Sparkle',
  shimmer: 'Shimmer',
  typewriter: 'Typewriter',
};

const BACKGROUND_LABELS: Record<PersonalBackgroundEffect, string> = {
  none: 'Plain',
  aurora: 'Aurora',
  fire: 'Fire',
  matrix: 'Matrix',
  particles: 'Particles',
  rainbow: 'Rainbow',
  sparkle: 'Sparkle',
  pulse: 'Pulse',
  zoom: 'Zoom',
  blur: 'Blur',
  grain: 'Grain',
};

const AVATAR_LABELS: Record<PersonalAvatarDecoration, string> = {
  none: 'None',
  ring: 'Ring',
  glow: 'Glow',
  pulse: 'Pulse',
  orbit: 'Orbit',
  corner: 'Corner',
};

const CURSOR_PRESETS: { value: PersonalCursorPreset; label: string }[] = [
  { value: 'default', label: 'The system pointer' },
  { value: 'ring', label: 'A ring' },
  { value: 'crosshair', label: 'A crosshair' },
  { value: 'dot', label: 'A dot' },
  { value: 'arrow', label: 'An arrow' },
];

export function EffectsSettings({ api }: { api: ProfileStateApi }) {
  const { customization, setCustomization, templateId } = api;
  const effects = customization.effects;
  const support = templateEffects(templateId);
  const [cursorError, setCursorError] = useState('');
  const [cursorName, setCursorName] = useState('');

  function update(patch: Partial<IPersonalEffects>) {
    setCustomization((current) => ({
      ...current,
      effects: { ...current.effects, ...patch },
    }));
  }

  function updateGlow(
    target: 'username' | 'socials' | 'badges',
    patch: Partial<IPersonalGlowTarget>,
  ) {
    setCustomization((current) => ({
      ...current,
      effects: {
        ...current.effects,
        glow: {
          ...current.effects.glow,
          [target]: { ...current.effects.glow[target], ...patch },
        },
      },
    }));
  }

  function onCursor(file: File) {
    if (!/\.(cur|png)$/i.test(file.name)) {
      setCursorError('Use a .cur or .png file.');
      return;
    }
    if (file.size > 256 * 1024) {
      setCursorError('Keep the cursor under 256 KB.');
      return;
    }
    setCursorError('');
    const url = createMediaObjectUrl(file);
    revokeMediaObjectUrl(effects.cursor.customUrl);
    setCursorName(file.name);
    setCustomization((current) => ({
      ...current,
      effects: {
        ...current.effects,
        cursor: { ...current.effects.cursor, mode: 'custom', customUrl: url },
      },
    }));
  }

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Username effect"
        description="How the handle is painted. The glow below is a separate control."
      >
        <Segmented
          ariaLabel="Username effect"
          value={effects.username.effect}
          onChange={(value) =>
            update({
              username: {
                ...effects.username,
                effect: value as PersonalUsernameEffect,
              },
            })
          }
          options={support.username.map((effect) => ({
            value: effect,
            label: USERNAME_LABELS[effect],
          }))}
        />

        {effects.username.effect !== 'none' ? (
          <>
            <Field label="Colour">
              <ColorInput
                label="Colour"
                value={effects.username.color}
                onChange={(value) =>
                  update({
                    username: { ...effects.username, color: value },
                  })
                }
              />
            </Field>
            {effects.username.effect === 'gradient' ? (
              <Field label="Second colour">
                <ColorInput
                  label="Second colour"
                  value={effects.username.colorSecondary}
                  onChange={(value) =>
                    update({
                      username: { ...effects.username, colorSecondary: value },
                    })
                  }
                />
              </Field>
            ) : null}
            <Slider
              label="Speed"
              min={2}
              max={20}
              value={effects.username.speed}
              onChange={(value) =>
                update({ username: { ...effects.username, speed: value } })
              }
              format={(value) => `${value}s`}
            />
          </>
        ) : null}
      </Group>

      <Group
        title="Glow"
        description="Each element glows on its own, or not at all."
      >
        {(['username', 'socials', 'badges'] as const).map((target) => (
          <div key={target} className="flex flex-col gap-2.5">
            <Toggle
              label={
                target === 'username'
                  ? 'Glow the name'
                  : target === 'socials'
                    ? 'Glow the social icons'
                    : 'Glow the badges'
              }
              checked={effects.glow[target].enabled}
              onChange={(checked) => updateGlow(target, { enabled: checked })}
            />
            {effects.glow[target].enabled ? (
              <>
                <Field label="Colour">
                  <ColorInput
                    label="Colour"
                    value={effects.glow[target].color}
                    onChange={(value) => updateGlow(target, { color: value })}
                  />
                </Field>
                <Slider
                  label="Size"
                  min={0}
                  max={40}
                  value={effects.glow[target].size}
                  onChange={(value) => updateGlow(target, { size: value })}
                  format={(value) => `${value}px`}
                />
              </>
            ) : null}
          </div>
        ))}
      </Group>

      {support.iconEffects ? (
        <Group title="Icons" description="The social and status glyphs.">
          <Toggle
            label="Monochrome icons"
            checked={effects.icons.monochrome}
            onChange={(checked) =>
              update({ icons: { ...effects.icons, monochrome: checked } })
            }
            hint="Every platform's mark takes the same colour."
          />
          <Field label="Icon colour" hint="Leave empty to inherit the text colour.">
            <ColorInput
              label="Icon colour"
              value={effects.icons.color}
              onChange={(value) => update({ icons: { ...effects.icons, color: value } })}
            />
          </Field>
        </Group>
      ) : null}

      <Group title="Avatar" description="A frame around the portrait.">
        <Segmented
          ariaLabel="Avatar decoration"
          value={effects.avatar.decoration}
          onChange={(value) =>
            update({
              avatar: {
                ...effects.avatar,
                decoration: value as PersonalAvatarDecoration,
              },
            })
          }
          options={support.avatar.map((decoration) => ({
            value: decoration,
            label: AVATAR_LABELS[decoration],
          }))}
        />
        {effects.avatar.decoration !== 'none' ? (
          <Field label="Colour">
            <ColorInput
              label="Colour"
              value={effects.avatar.color}
              onChange={(value) => update({ avatar: { ...effects.avatar, color: value } })}
            />
          </Field>
        ) : null}
      </Group>

      <Group
        title="Background effect"
        description="An animated layer over the background media."
      >
        <Segmented
          ariaLabel="Background effect"
          value={effects.background.effect}
          onChange={(value) =>
            update({
              background: {
                ...effects.background,
                effect: value as PersonalBackgroundEffect,
              },
            })
          }
          options={support.background.map((effect) => ({
            value: effect,
            label: BACKGROUND_LABELS[effect],
          }))}
        />
        {effects.background.effect !== 'none' ? (
          <>
            <Field label="Colour">
              <ColorInput
                label="Colour"
                value={effects.background.color}
                onChange={(value) =>
                  update({ background: { ...effects.background, color: value } })
                }
              />
            </Field>
            <Slider
              label="Speed"
              min={2}
              max={30}
              value={effects.background.speed}
              onChange={(value) =>
                update({ background: { ...effects.background, speed: value } })
              }
              format={(value) => `${value}s`}
            />
          </>
        ) : null}
      </Group>

      {support.cursor ? (
        <Group
          title="Cursor"
          description="A custom pointer. Touch devices keep the system one."
        >
          <Segmented
            ariaLabel="Cursor mode"
            value={effects.cursor.mode}
            onChange={(value) =>
              update({
                cursor: {
                  ...effects.cursor,
                  mode: value as 'default' | 'preset' | 'custom',
                },
              })
            }
            options={[
              { value: 'default', label: 'Default' },
              { value: 'preset', label: 'Preset' },
              { value: 'custom', label: 'Upload' },
            ]}
          />

          {effects.cursor.mode === 'preset' ? (
            <Field label="Preset">
              <Select
                value={effects.cursor.preset}
                onChange={(value) =>
                  update({
                    cursor: {
                      ...effects.cursor,
                      preset: value as PersonalCursorPreset,
                    },
                  })
                }
                options={CURSOR_PRESETS}
              />
            </Field>
          ) : null}

          {effects.cursor.mode === 'custom' ? (
            <>
              <FileInput
                label="Cursor file"
                accept=".cur,.png,image/png"
                fileName={cursorName || (effects.cursor.customUrl ? 'Uploaded cursor' : '')}
                onFile={onCursor}
                onClear={() => {
                  revokeMediaObjectUrl(effects.cursor.customUrl);
                  setCursorName('');
                  update({
                    cursor: { ...effects.cursor, customUrl: '' },
                  });
                }}
                error={cursorError}
                hint="A .cur or .png file, under 256 KB. Uploaded for this session only."
              />
              <Field label="Hotspot X" hint="Where the pointer's tip sits in the image.">
                <Slider
                  label="Hotspot X"
                  min={0}
                  max={48}
                  value={effects.cursor.hotspotX}
                  onChange={(value) =>
                    update({ cursor: { ...effects.cursor, hotspotX: value } })
                  }
                  format={(value) => `${value}px`}
                />
              </Field>
              <Field label="Hotspot Y">
                <Slider
                  label="Hotspot Y"
                  min={0}
                  max={48}
                  value={effects.cursor.hotspotY}
                  onChange={(value) =>
                    update({ cursor: { ...effects.cursor, hotspotY: value } })
                  }
                  format={(value) => `${value}px`}
                />
              </Field>
            </>
          ) : null}
        </Group>
      ) : null}
    </div>
  );
}
