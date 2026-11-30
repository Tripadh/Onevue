/**
 * Music control.
 *
 * Three presentations over one player:
 *   - `pill`    — Mono Identity. A single quiet line under the card.
 *   - `capsule` — Afterhours. A floating "now playing" capsule.
 *   - `row`     — Bare. A plain inline row.
 *
 * Controls: play/pause (the requester's requirement), mute (the research's
 * measured guns.lol behaviour — mute does not pause), and a volume slider
 * revealed on hover.
 */

import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useMusic } from './MusicProvider';
import { formatDuration } from '../utils/validation';

export type MusicControlVariant = 'pill' | 'capsule' | 'row';

export interface MusicControlProps {
  variant?: MusicControlVariant;
  /** Track title. Falls back to the configured title. */
  title?: string;
  artist?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function MusicControl({
  variant = 'pill',
  title,
  artist,
  className,
  style,
}: MusicControlProps) {
  const music = useMusic();
  if (!music) return null;

  const { playing, muted, volume, currentTime, duration, error } = music;
  const trackTitle = title ?? '';
  const trackArtist = artist ?? '';
  const label = trackTitle || trackArtist || 'No track';

  if (variant === 'row') {
    return (
      <div
        className={className}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          ...style,
        }}
      >
        <button
          type="button"
          onClick={music.togglePlay}
          aria-label={playing ? 'Pause music' : 'Play music'}
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 30,
            height: 30,
            borderRadius: '50%',
            border: '1px solid currentColor',
            background: 'transparent',
            color: 'inherit',
            opacity: 0.75,
          }}
        >
          {playing ? <Pause size={13} strokeWidth={2} /> : <Play size={13} strokeWidth={2} />}
        </button>

        <span
          style={{
            fontSize: 13,
            opacity: 0.7,
            maxWidth: '46ch',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
          {trackArtist && trackTitle ? ` — ${trackArtist}` : ''}
        </span>

        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(event) => music.setVolume(Number(event.target.value) / 100)}
          aria-label="Volume"
          style={{ width: 76, accentColor: 'currentColor' }}
        />

        <button
          type="button"
          onClick={music.toggleMute}
          aria-label={muted ? 'Unmute music' : 'Mute music'}
          aria-pressed={muted}
          style={{ background: 'transparent', border: 'none', color: 'inherit', opacity: 0.6 }}
        >
          {muted ? <VolumeX size={14} strokeWidth={2} /> : <Volume2 size={14} strokeWidth={2} />}
        </button>

        {error ? (
          <span role="status" style={{ fontSize: 11, color: '#ff8a7a' }}>
            {error}
          </span>
        ) : null}
      </div>
    );
  }

  const isCapsule = variant === 'capsule';

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isCapsule ? 14 : 10,
        padding: isCapsule ? '10px 14px' : '6px 12px',
        borderRadius: 999,
        border: isCapsule ? '1px solid rgb(255 255 255 / 0.12)' : '1px solid rgb(255 255 255 / 0.08)',
        background: isCapsule ? 'rgb(20 20 20 / 0.55)' : 'rgb(255 255 255 / 0.04)',
        backdropFilter: isCapsule ? 'blur(10px)' : undefined,
        WebkitBackdropFilter: isCapsule ? 'blur(10px)' : undefined,
        maxWidth: '100%',
        ...style,
      }}
    >
      {isCapsule ? (
        <span
          aria-hidden="true"
          style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 16 }}
        >
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              style={{
                display: 'block',
                width: 3,
                height: '100%',
                borderRadius: 2,
                background: 'currentColor',
                opacity: playing ? 0.9 : 0.4,
                transformOrigin: 'bottom',
                animation: playing
                  ? `ov-equalizer ${0.9 + index * 0.18}s ease-in-out ${index * 0.12}s infinite`
                  : 'none',
                transform: 'scaleY(0.35)',
              }}
            />
          ))}
        </span>
      ) : (
        <span aria-hidden="true" style={{ fontSize: 12, opacity: 0.8 }}>
          ♪
        </span>
      )}

      <span
        style={{
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          lineHeight: 1.25,
        }}
      >
        <span
          style={{
            fontSize: isCapsule ? 12.5 : 12,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            maxWidth: isCapsule ? '30ch' : '34ch',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
        {trackArtist && trackTitle ? (
          <span
            style={{
              fontSize: 11,
              opacity: 0.55,
              maxWidth: isCapsule ? '30ch' : '34ch',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {trackArtist}
          </span>
        ) : null}
      </span>

      {isCapsule && music.status !== 'idle' ? (
        <span
          style={{
            fontVariantNumeric: 'tabular-nums',
            fontSize: 11,
            opacity: 0.55,
            fontFamily: 'var(--font-mono)',
          }}
        >
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </span>
      ) : null}

      <button
        type="button"
        onClick={music.togglePlay}
        aria-label={playing ? 'Pause music' : 'Play music'}
        style={{
          display: 'grid',
          placeItems: 'center',
          width: 26,
          height: 26,
          borderRadius: '50%',
          border: '1px solid rgb(255 255 255 / 0.16)',
          background: 'transparent',
          color: 'inherit',
          flexShrink: 0,
        }}
      >
        {playing ? <Pause size={12} strokeWidth={2} /> : <Play size={12} strokeWidth={2} />}
      </button>

      <button
        type="button"
        onClick={music.toggleMute}
        aria-label={muted ? 'Unmute music' : 'Mute music'}
        aria-pressed={muted}
        style={{
          display: 'grid',
          placeItems: 'center',
          width: 24,
          height: 24,
          border: 'none',
          background: 'transparent',
          color: 'inherit',
          opacity: muted ? 0.45 : 0.75,
          flexShrink: 0,
        }}
      >
        {muted ? <VolumeX size={14} strokeWidth={2} /> : <Volume2 size={14} strokeWidth={2} />}
      </button>

      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          opacity: 0,
          transition: 'opacity 160ms ease',
        }}
        onMouseEnter={(event) => {
          event.currentTarget.style.opacity = '1';
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.opacity = '0';
        }}
        onFocus={(event) => {
          event.currentTarget.style.opacity = '1';
        }}
      >
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(event) => music.setVolume(Number(event.target.value) / 100)}
          aria-label="Volume"
          style={{ width: isCapsule ? 72 : 60, accentColor: 'currentColor' }}
        />
      </span>

      {error ? (
        <span role="status" style={{ fontSize: 10.5, color: '#ff8a7a', maxWidth: '22ch' }}>
          {error}
        </span>
      ) : null}
    </div>
  );
}
