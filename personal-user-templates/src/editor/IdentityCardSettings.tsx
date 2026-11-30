/**
 * Identity card settings.
 *
 * The card is the first thing a visitor sees, so it gets its own tab rather
 * than being buried in Appearance. Three groups — what the card says, how it
 * looks, and how it is arranged — because those are three different kinds of
 * decision.
 *
 * The defaults already look right, so every control here is optional: turn
 * something off, or leave the lot alone.
 */

import { ArrowDown, ArrowUp } from 'lucide-react';
import { ColorInput, Field, Group, Segmented, Select, Slider, Toggle } from './controls';
import type { ProfileStateApi } from '../utils/use-profile';
import type {
  PersonalCardMetadataItem,
  PersonalCardMetadataStyle,
} from '../../shared/personal-profile-contract';

const SURFACE_OPTIONS = [
  { value: 'glass', label: 'Glass' },
  { value: 'solid', label: 'Solid' },
  { value: 'outline', label: 'Outline' },
];

const BADGE_OPTIONS = [
  { value: 'soft', label: 'Soft' },
  { value: 'solid', label: 'Solid' },
  { value: 'outline', label: 'Outline' },
];

const METADATA_LAYOUT_OPTIONS = [
  { value: 'inline', label: 'Inline' },
  { value: 'stacked', label: 'Stacked' },
];

const BORDER_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'solid', label: 'Solid' },
  { value: 'dashed', label: 'Dashed' },
];

const METADATA_LABELS: Record<PersonalCardMetadataItem, string> = {
  views: 'Views',
  location: 'Location',
  uid: 'UID',
};

export function IdentityCardSettings({ api }: { api: ProfileStateApi }) {
  const { customization, setCustomization } = api;
  const card = customization.identityCard;

  function update(patch: Partial<typeof card>) {
    setCustomization((current) => ({
      ...current,
      identityCard: { ...current.identityCard, ...patch },
    }));
  }

  function moveMetadata(index: number, direction: -1 | 1) {
    const next = [...card.metadataOrder];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    update({ metadataOrder: next });
  }

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="The card"
        description="The panel a visitor sees first."
      >
        <Toggle
          label="Show the identity card"
          checked={card.enabled}
          onChange={(checked) => update({ enabled: checked })}
          hint="Off restores the template's own identity layout."
        />
      </Group>

      <Group title="What it shows" description="Hide anything you would rather not.">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Toggle
            label="Avatar"
            checked={card.showAvatar}
            onChange={(checked) => update({ showAvatar: checked })}
          />
          <Toggle
            label="Name"
            checked={card.showDisplayName}
            onChange={(checked) => update({ showDisplayName: checked })}
          />
          <Toggle
            label="Handle"
            checked={card.showUsername}
            onChange={(checked) => update({ showUsername: checked })}
          />
          <Toggle
            label="Status"
            checked={card.showStatus}
            onChange={(checked) => update({ showStatus: checked })}
          />
          <Toggle
            label="Bio"
            checked={card.showBio}
            onChange={(checked) => update({ showBio: checked })}
          />
          <Toggle
            label="Badges"
            checked={card.showBadges}
            onChange={(checked) => update({ showBadges: checked })}
          />
          <Toggle
            label="Links"
            checked={card.showSocials}
            onChange={(checked) => update({ showSocials: checked })}
          />
          <Toggle
            label="Views"
            checked={card.showViews}
            onChange={(checked) => update({ showViews: checked })}
          />
          <Toggle
            label="Location"
            checked={card.showLocation}
            onChange={(checked) => update({ showLocation: checked })}
          />
          <Toggle
            label="UID"
            checked={card.showUid}
            onChange={(checked) => update({ showUid: checked })}
          />
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <span className="text-[10px] uppercase tracking-[0.16em] text-shell-300">
            Metadata order
          </span>
          <ul className="flex flex-col gap-1.5">
            {card.metadataOrder.map((item, index) => (
              <li
                key={item}
                className="flex items-center gap-2 rounded-[9px] border border-shell-700 bg-shell-900 px-2.5 py-1.5"
              >
                <span className="min-w-0 flex-1 truncate text-[12px] text-shell-100">
                  {METADATA_LABELS[item]}
                </span>
                <button
                  type="button"
                  onClick={() => moveMetadata(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${METADATA_LABELS[item]} up`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30 disabled:hover:text-shell-400"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => moveMetadata(index, 1)}
                  disabled={index === card.metadataOrder.length - 1}
                  aria-label={`Move ${METADATA_LABELS[item]} down`}
                  className="rounded-[7px] p-1 text-shell-400 transition-colors hover:text-shell-100 disabled:opacity-30 disabled:hover:text-shell-400"
                >
                  <ArrowDown size={13} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Group>

      <Group title="Surface" description="How the card sits on the page.">
        <Field label="Style" group>
          <Segmented
            ariaLabel="Card surface style"
            value={card.surface}
            onChange={(value) => update({ surface: value as typeof card.surface })}
            options={SURFACE_OPTIONS}
          />
        </Field>

        <Toggle
          label="Use a custom card colour"
          checked={Boolean(card.backgroundColor)}
          onChange={(checked) => update({ backgroundColor: checked ? '#101219' : '' })}
          hint="Off uses the template's own surface."
        />

        {card.backgroundColor ? (
          <>
            <Field label="Card colour">
              <ColorInput
                label="Card colour"
                value={card.backgroundColor}
                onChange={(value) => update({ backgroundColor: value })}
              />
            </Field>

            {card.surface === 'glass' ? (
              <Slider
                label="Opacity"
                min={0}
                max={1}
                step={0.01}
                value={card.backgroundOpacity}
                onChange={(value) => update({ backgroundOpacity: value })}
                format={(value) => `${Math.round(value * 100)}%`}
              />
            ) : null}
          </>
        ) : null}

        <Toggle
          label="Blur the page behind"
          checked={card.blur}
          onChange={(checked) => update({ blur: checked })}
          hint="Only visible on the glass style."
        />

        <Field label="Border style">
          <Select
            value={card.borderStyle}
            onChange={(value) =>
              update({ borderStyle: value as typeof card.borderStyle })
            }
            options={BORDER_OPTIONS}
          />
        </Field>

        {card.borderStyle !== 'none' ? (
          <>
            <Slider
              label="Border width"
              min={0}
              max={4}
              value={card.borderWidth}
              onChange={(value) => update({ borderWidth: value })}
              format={(value) => `${value}px`}
            />

            <Toggle
              label="Use a custom border colour"
              checked={Boolean(card.borderColor)}
              onChange={(checked) => update({ borderColor: checked ? '#ffffff' : '' })}
              hint="Off uses a hairline that suits the surface."
            />

            {card.borderColor ? (
              <Field label="Border colour">
                <ColorInput
                  label="Border colour"
                  value={card.borderColor}
                  onChange={(value) => update({ borderColor: value })}
                />
              </Field>
            ) : null}
          </>
        ) : null}

        <Slider
          label="Corner radius"
          min={0}
          max={40}
          value={card.borderRadius}
          onChange={(value) => update({ borderRadius: value })}
          format={(value) => `${value}px`}
        />
      </Group>

      <Group title="Layout" description="The shape and the spacing.">
        <Slider
          label="Card width"
          min={260}
          max={720}
          step={10}
          value={card.width}
          onChange={(value) => update({ width: value })}
          format={(value) => `${value}px`}
        />

        <Slider
          label="Avatar size"
          min={40}
          max={160}
          value={card.avatarSize}
          onChange={(value) => update({ avatarSize: value })}
          format={(value) => `${value}px`}
        />

        <Slider
          label="Handle size"
          min={12}
          max={40}
          value={card.usernameSize}
          onChange={(value) => update({ usernameSize: value })}
          format={(value) => `${value}px`}
        />

        <Slider
          label="Padding"
          min={10}
          max={48}
          value={card.padding}
          onChange={(value) => update({ padding: value })}
          format={(value) => `${value}px`}
        />

        <Slider
          label="Spacing"
          min={6}
          max={36}
          value={card.gap}
          onChange={(value) => update({ gap: value })}
          format={(value) => `${value}px`}
        />

        <Field label="Badge style">
          <Segmented
            ariaLabel="Badge style"
            value={card.badgeStyle}
            onChange={(value) => update({ badgeStyle: value as typeof card.badgeStyle })}
            options={BADGE_OPTIONS}
          />
        </Field>

        <Field label="Metadata layout">
          <Segmented
            ariaLabel="Metadata layout"
            value={card.metadataStyle}
            onChange={(value) =>
              update({ metadataStyle: value as PersonalCardMetadataStyle })
            }
            options={METADATA_LAYOUT_OPTIONS}
          />
        </Field>

        <Toggle
          label="Separate the metadata with rules"
          checked={card.metadataDividers}
          onChange={(checked) => update({ metadataDividers: checked })}
        />
      </Group>
    </div>
  );
}
