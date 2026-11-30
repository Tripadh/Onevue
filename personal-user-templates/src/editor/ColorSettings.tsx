import type { PersonalFontKey, PersonalThemeMode } from '../../shared/personal-profile-contract';
import type { ProfileStateApi } from '../utils/use-profile';
import {
  ColorInput,
  Field,
  Group,
  Segmented,
  Slider,
} from './controls';

/**
 * The colours panel.
 *
 * A template brings its own palette, and the owner's choices sit on top of
 * it. An empty colour therefore means "use the template's own", which is
 * what keeps a template looking like itself when the owner has not touched
 * it — the same rule the reference works to.
 */

const THEME_OPTIONS = [
  { value: 'auto', label: 'Template' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const FONT_OPTIONS = [
  { value: 'template', label: 'Template' },
  { value: 'archivo', label: 'Archivo' },
  { value: 'inter', label: 'Inter' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Mono' },
];

/** Gradient presets. Each is a pair of stops and an angle. */
const GRADIENTS: { label: string; from: string; to: string; angle: number }[] = [
  { label: 'Ember', from: '#e8b04b', to: '#1a0f06', angle: 160 },
  { label: 'Rose', from: '#ff4d5e', to: '#12060c', angle: 150 },
  { label: 'Cobalt', from: '#3b4bd8', to: '#eef0f3', angle: 170 },
  { label: 'Moss', from: '#3f6f6b', to: '#efe6d6', angle: 140 },
  { label: 'Signal', from: '#8fce4e', to: '#070907', angle: 155 },
  { label: 'Concrete', from: '#e8e8e6', to: '#0a0a0a', angle: 180 },
];

export function ColorSettings({ api }: { api: ProfileStateApi }) {
  const { customization, setCustomization } = api;
  const { appearance, background } = customization;

  function updateAppearance(patch: Partial<typeof appearance>) {
    setCustomization((current) => ({
      ...current,
      appearance: { ...current.appearance, ...patch },
    }));
  }

  function updateBackground(patch: Partial<typeof background>) {
    setCustomization((current) => ({
      ...current,
      background: { ...current.background, ...patch },
    }));
  }

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Tone"
        description="Template follows the template's own palette."
      >
        <Segmented
          ariaLabel="Theme mode"
          value={appearance.themeMode}
          onChange={(value) =>
            updateAppearance({ themeMode: value as PersonalThemeMode })
          }
          options={THEME_OPTIONS}
        />

        <Field label="Accent">
          <ColorInput
            label="Accent"
            value={appearance.accentColor}
            onChange={(value) => updateAppearance({ accentColor: value })}
          />
        </Field>

        <Field label="Text" hint="Empty uses the template's own text colour.">
          <ColorInput
            label="Text"
            value={appearance.textColor}
            onChange={(value) => updateAppearance({ textColor: value })}
          />
        </Field>

        <Field label="Icons" hint="Empty inherits the text colour.">
          <ColorInput
            label="Icons"
            value={appearance.iconColor}
            onChange={(value) => updateAppearance({ iconColor: value })}
          />
        </Field>
      </Group>

      <Group
        title="Glow"
        description="The flat halo the reference measures. Per-element glows are in Effects."
      >
        <Segmented
          ariaLabel="Glow"
          value={appearance.glowEnabled ? 'on' : 'off'}
          onChange={(value) => updateAppearance({ glowEnabled: value === 'on' })}
          options={[
            { value: 'on', label: 'On' },
            { value: 'off', label: 'Off' },
          ]}
        />
        {appearance.glowEnabled ? (
          <Field label="Glow colour">
            <ColorInput
              label="Glow colour"
              value={appearance.glowColor}
              onChange={(value) => updateAppearance({ glowColor: value })}
            />
          </Field>
        ) : null}
      </Group>

      <Group
        title="Background gradient"
        description="A preset sets the stops and switches the background to a gradient."
      >
        <div className="grid grid-cols-3 gap-2">
          {GRADIENTS.map((preset) => {
            const active =
              background.type === 'gradient' &&
              background.gradientFrom === preset.from &&
              background.gradientTo === preset.to;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  updateBackground({
                    type: 'gradient',
                    gradientFrom: preset.from,
                    gradientTo: preset.to,
                    gradientAngle: preset.angle,
                  })
                }
                className={`flex flex-col gap-1.5 rounded-[9px] border p-1.5 transition-colors ${
                  active
                    ? 'border-shell-400'
                    : 'border-shell-700 hover:border-shell-600'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="block h-7 w-full rounded-[5px]"
                  style={{
                    background: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                  }}
                />
                <span className="text-[10.5px] text-shell-300">{preset.label}</span>
              </button>
            );
          })}
        </div>

        {background.type === 'gradient' ? (
          <>
            <Field label="From">
              <ColorInput
                label="From"
                value={background.gradientFrom}
                onChange={(value) => updateBackground({ gradientFrom: value })}
              />
            </Field>
            <Field label="To">
              <ColorInput
                label="To"
                value={background.gradientTo}
                onChange={(value) => updateBackground({ gradientTo: value })}
              />
            </Field>
            <Slider
              label="Angle"
              min={0}
              max={360}
              value={background.gradientAngle}
              onChange={(value) => updateBackground({ gradientAngle: value })}
              format={(value) => `${value}°`}
            />
          </>
        ) : null}
      </Group>

      <Group title="Type" description="The template's own face, or another.">
        <Segmented
          ariaLabel="Font"
          value={appearance.font}
          onChange={(value) => updateAppearance({ font: value as PersonalFontKey })}
          options={FONT_OPTIONS}
        />
      </Group>
    </div>
  );
}
