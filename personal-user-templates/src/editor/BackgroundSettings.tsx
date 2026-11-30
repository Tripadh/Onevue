import { useState } from 'react';
import {
  ColorInput,
  Field,
  FileInput,
  Group,
  Segmented,
  Select,
  Slider,
  TextInput,
  Toggle,
} from './controls';
import { createMediaObjectUrl, revokeMediaObjectUrl, validateMediaFile } from '../utils/media';
import { templateMedia } from '../templates/default-media';
import type { ProfileStateApi } from '../utils/use-profile';

/**
 * The background panel.
 *
 * The background is either the template's own default — which every template
 * ships with, and which changes when the template changes — or the owner's.
 * The two are kept distinct by `mediaOrigin`, so that "the owner uploaded
 * this" and "the owner has not chosen yet" never collapse into each other.
 *
 * The treatment (position, fit, blur, darkness) follows the same split. A
 * template's own default treatment applies until the owner changes
 * something, and then their change sticks for that template alone.
 */

const TYPE_OPTIONS = [
  { value: 'default', label: 'Template' },
  { value: 'color', label: 'Colour' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'image', label: 'Image' },
  { value: 'video', label: 'Video' },
  { value: 'none', label: 'None' },
];

const POSITION_OPTIONS = [
  { value: 'center', label: 'Centre' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

const FIT_OPTIONS = [
  { value: 'cover', label: 'Fill' },
  { value: 'contain', label: 'Fit' },
];

export function BackgroundSettings({ api }: { api: ProfileStateApi }) {
  const { customization, setCustomization, profile, setProfile, templateId } = api;
  const background = customization.background;
  const media = templateMedia(templateId);
  const [imageError, setImageError] = useState('');
  const [videoError, setVideoError] = useState('');
  const [imageName, setImageName] = useState('');
  const [videoName, setVideoName] = useState('');

  // The type the panel shows, which is a little richer than what is stored:
  // the stored state separates "video" from "whose video", and the panel
  // shows that as one choice.
  const selected: string =
    background.type === 'video' && background.mediaOrigin === 'template'
      ? 'default'
      : background.type;

  function update(patch: Partial<typeof background>) {
    setCustomization((current) => ({
      ...current,
      background: { ...current.background, ...patch },
    }));
  }

  function selectType(next: string) {
    switch (next) {
      case 'default':
        revokeMediaObjectUrl(background.videoUrl);
        setVideoName('');
        update({ type: 'video', mediaOrigin: 'template', videoUrl: '' });
        break;
      case 'color':
        update({ type: 'color' });
        break;
      case 'gradient':
        update({ type: 'gradient' });
        break;
      case 'image':
        update({ type: 'image', mediaOrigin: 'custom' });
        break;
      case 'video':
        update({ type: 'video', mediaOrigin: 'custom' });
        break;
      default:
        update({ type: 'none' });
        break;
    }
  }

  function updateGate(patch: Partial<typeof profile.personal.enterGate>) {
    setProfile((current) => ({
      ...current,
      personal: {
        ...current.personal,
        enterGate: { ...current.personal.enterGate, ...patch },
      },
    }));
  }

  function onImage(file: File) {
    const error = validateMediaFile(file, 'image');
    if (error) {
      setImageError(error);
      return;
    }
    setImageError('');
    const url = createMediaObjectUrl(file);
    revokeMediaObjectUrl(background.imageUrl);
    setImageName(file.name);
    update({ imageUrl: url, type: 'image', mediaOrigin: 'custom' });
  }

  function onVideo(file: File) {
    const error = validateMediaFile(file, 'video');
    if (error) {
      setVideoError(error);
      return;
    }
    setVideoError('');
    const url = createMediaObjectUrl(file);
    revokeMediaObjectUrl(background.videoUrl);
    setVideoName(file.name);
    update({ videoUrl: url, type: 'video', mediaOrigin: 'custom' });
  }

  function clearImage() {
    revokeMediaObjectUrl(background.imageUrl);
    setImageName('');
    update({ imageUrl: '' });
  }

  function clearVideo() {
    revokeMediaObjectUrl(background.videoUrl);
    setVideoName('');
    update({ videoUrl: '' });
  }

  /**
   * The treatment the panel is editing.
   *
   * While the template's own media is showing, the owner's changes are
   * pinned to this template; while their own asset is showing, they are
   * global, because the asset is global.
   */
  const usesTemplateMedia = background.mediaOrigin === 'template';

  function updateTreatment(patch: Partial<{
    blur: number;
    dim: number;
    position: typeof background.position;
    fit: typeof background.fit;
    parallax: boolean;
  }>) {
    if (usesTemplateMedia) {
      setCustomization((current) => ({
        ...current,
        background: {
          ...current.background,
          treatmentOverrides: {
            ...current.background.treatmentOverrides,
            [templateId]: { ...current.background.treatmentOverrides[templateId], ...patch },
          },
        },
      }));
      return;
    }
    update(patch);
  }

  const treatment = usesTemplateMedia
    ? {
        blur: background.treatmentOverrides[templateId]?.blur ?? media.treatment.blur,
        dim: background.treatmentOverrides[templateId]?.dim ?? media.treatment.dim,
        position:
          background.treatmentOverrides[templateId]?.position ?? media.treatment.position,
        fit: background.treatmentOverrides[templateId]?.fit ?? media.treatment.fit,
        parallax:
          background.treatmentOverrides[templateId]?.parallax ?? media.treatment.parallax,
      }
    : {
        blur: background.blur,
        dim: background.dim,
        position: background.position,
        fit: background.fit,
        parallax: background.parallax,
      };

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Enter gate"
        description="A curtain over the page until the visitor clicks. It also unlocks music playback."
      >
        <Toggle
          label="Show the enter gate"
          checked={profile.personal.enterGate.enabled}
          onChange={(checked) => updateGate({ enabled: checked })}
          hint="Best with a photo or video behind it. Without it, the music control starts playback instead."
        />

        {profile.personal.enterGate.enabled ? (
          <>
            <Field label="Gate text">
              <TextInput
                value={profile.personal.enterGate.text}
                onChange={(value) => updateGate({ text: value })}
                placeholder="click to enter"
              />
            </Field>
            <Field label="Gate subtitle" hint="Optional.">
              <TextInput
                value={profile.personal.enterGate.subtitle}
                onChange={(value) => updateGate({ subtitle: value })}
                placeholder="it's quieter in here"
              />
            </Field>
          </>
        ) : null}
      </Group>

      <Group
        title="Background"
        description="Every template ships with its own background video. Replace it, or turn it off."
      >
        <Segmented
          ariaLabel="Background type"
          value={selected}
          onChange={selectType}
          options={TYPE_OPTIONS}
        />

        {selected === 'default' ? (
          <p className="text-[11px] leading-snug text-shell-400">
            Using <span className="text-shell-200">{media.video.title}</span>, this
            template&rsquo;s own background. It changes when you change template.
          </p>
        ) : null}

        {background.type === 'color' ? (
          <Field label="Colour">
            <ColorInput
              label="Colour"
              value={background.color}
              onChange={(value) => update({ color: value })}
            />
          </Field>
        ) : null}

        {background.type === 'gradient' ? (
          <>
            <Field label="Gradient from">
              <ColorInput
                label="Gradient from"
                value={background.gradientFrom}
                onChange={(value) => update({ gradientFrom: value })}
              />
            </Field>
            <Field label="Gradient to">
              <ColorInput
                label="Gradient to"
                value={background.gradientTo}
                onChange={(value) => update({ gradientTo: value })}
              />
            </Field>
            <Slider
              label="Angle"
              min={0}
              max={360}
              value={background.gradientAngle}
              onChange={(value) => update({ gradientAngle: value })}
              format={(value) => `${value}°`}
            />
          </>
        ) : null}

        {background.type === 'image' ? (
          <FileInput
            label="Image"
            accept="image/png,image/jpeg,image/webp,image/gif"
            fileName={imageName || (background.imageUrl ? 'Uploaded image' : '')}
            onFile={onImage}
            onClear={clearImage}
            error={imageError}
            hint="JPEG, PNG, WebP or GIF up to 8 MB."
          />
        ) : null}

        {background.type === 'video' && background.mediaOrigin === 'custom' ? (
          <FileInput
            label="Video"
            accept="video/mp4,video/webm"
            fileName={videoName || (background.videoUrl ? 'Uploaded video' : '')}
            onFile={onVideo}
            onClear={clearVideo}
            error={videoError}
            hint="MP4 or WebM up to 24 MB. Plays muted, on a loop."
          />
        ) : null}

        {background.mediaOrigin === 'custom' && background.type === 'video' ? (
          <button
            type="button"
            onClick={() => {
              revokeMediaObjectUrl(background.videoUrl);
              setVideoName('');
              update({ type: 'video', mediaOrigin: 'template', videoUrl: '' });
            }}
            className="rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-300 transition-colors hover:border-shell-500 hover:text-shell-100"
          >
            Use the template&rsquo;s background again
          </button>
        ) : null}
      </Group>

      {background.type === 'image' || background.type === 'video' ? (
        <Group title="Media" description="How the picture sits behind the profile.">
          <Field label="Position">
            <Select
              value={treatment.position}
              onChange={(value) =>
                updateTreatment({ position: value as typeof background.position })
              }
              options={POSITION_OPTIONS}
            />
          </Field>

          <Field label="Fit">
            <Select
              value={treatment.fit}
              onChange={(value) => updateTreatment({ fit: value as typeof background.fit })}
              options={FIT_OPTIONS}
            />
          </Field>

          <Slider
            label="Blur"
            min={0}
            max={24}
            value={treatment.blur}
            onChange={(value) => updateTreatment({ blur: value })}
            format={(value) => `${value}px`}
          />

          <Slider
            label="Darkness"
            min={0}
            max={100}
            value={Math.round(treatment.dim * 100)}
            onChange={(value) => updateTreatment({ dim: value / 100 })}
            format={(value) => `${value}%`}
          />

          <Toggle
            label="Parallax overscale"
            hint="Scales the media 6% larger so it can drift without showing an edge."
            checked={treatment.parallax}
            onChange={(checked) => updateTreatment({ parallax: checked })}
          />
        </Group>
      ) : null}
    </div>
  );
}
