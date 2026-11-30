import { useState } from 'react';
import { Field, FileInput, Group, Slider, TextInput, Toggle } from './controls';
import { createMediaObjectUrl, revokeMediaObjectUrl, validateMediaFile } from '../utils/media';
import { templateMedia } from '../templates/default-media';
import type { ProfileStateApi } from '../utils/use-profile';

/**
 * The audio panel.
 *
 * Every template ships with its own default track, and it is selected from
 * the start — but it never plays on its own. The enter gate's click is the
 * autoplay unlock, and the player starts only if the owner has left music
 * enabled.
 */

export function MusicSettings({ api }: { api: ProfileStateApi }) {
  const { customization, setCustomization, templateId } = api;
  const music = customization.music;
  const media = templateMedia(templateId);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');

  function update(patch: Partial<typeof music>) {
    setCustomization((current) => ({ ...current, music: { ...current.music, ...patch } }));
  }

  function onFile(file: File) {
    const problem = validateMediaFile(file, 'audio');
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    const url = createMediaObjectUrl(file);
    revokeMediaObjectUrl(music.trackUrl);
    setFileName(file.name);
    update({ trackUrl: url, enabled: true, mediaOrigin: 'custom' });
  }

  function clearFile() {
    revokeMediaObjectUrl(music.trackUrl);
    setFileName('');
    update({ trackUrl: '' });
  }

  const usesTemplateTrack = music.mediaOrigin === 'template';

  return (
    <div className="flex flex-col gap-5">
      <Group
        title="Background music"
        description="Never starts on its own. It waits for a click."
      >
        <Toggle
          label="Enable music"
          checked={music.enabled}
          onChange={(checked) => update({ enabled: checked })}
          hint="With the enter gate on, the gate's click starts it."
        />

        {usesTemplateTrack ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] uppercase tracking-[0.16em] text-shell-300">
              Track
            </span>
            <p className="text-[12px] text-shell-100">
              {media.audio.title}
              <span className="text-shell-400"> — {media.audio.artist}</span>
            </p>
            <p className="text-[11px] leading-snug text-shell-400">
              This template&rsquo;s own track. It changes when you change template.
            </p>
          </div>
        ) : (
          <FileInput
            label="Track"
            accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/x-m4a"
            fileName={fileName || (music.trackUrl ? 'Uploaded track' : '')}
            onFile={onFile}
            onClear={clearFile}
            error={error}
            hint="MP3, M4A, OGG or WAV up to 10 MB. Uploaded for this session only."
          />
        )}

        {music.mediaOrigin === 'custom' ? (
          <button
            type="button"
            onClick={() => {
              revokeMediaObjectUrl(music.trackUrl);
              setFileName('');
              update({
                trackUrl: '',
                title: '',
                artist: '',
                mediaOrigin: 'template',
              });
            }}
            className="rounded-[9px] border border-shell-600 px-3 py-[7px] text-[12px] text-shell-300 transition-colors hover:border-shell-500 hover:text-shell-100"
          >
            Use the template&rsquo;s track again
          </button>
        ) : null}

        <Field label="Track title">
          <TextInput
            value={music.title}
            onChange={(value) => update({ title: value })}
            placeholder="Midnight Drive"
          />
        </Field>

        <Field label="Artist">
          <TextInput
            value={music.artist}
            onChange={(value) => update({ artist: value })}
            placeholder="Unknown"
          />
        </Field>

        <Slider
          label="Volume"
          min={0}
          max={100}
          value={Math.round(music.volume * 100)}
          onChange={(value) => update({ volume: value / 100 })}
          format={(value) => `${value}%`}
        />

        <Toggle
          label="Muted"
          checked={music.muted}
          onChange={(checked) => update({ muted: checked })}
          hint="Muting keeps the track playing, silently."
        />

        <Toggle
          label="Show the elapsed time"
          checked={music.showPlayer}
          onChange={(checked) => update({ showPlayer: checked })}
        />
      </Group>
    </div>
  );
}
