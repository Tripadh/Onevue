/**
 * Music player context.
 *
 * One hidden `<audio>` element per rendered profile, with the audio
 * mechanics measured on guns.lol:
 *   - `loop`, and **no `autoplay` attribute** — playback never starts on load.
 *   - app-level volume, defaulting to 0.25 rather than the browser's 1.0.
 *   - the element is hidden but keeps its 300×54 box.
 *
 * The element lives here rather than inside each control so that the enter
 * gate and the visible control drive the same player. The gate's click is the
 * autoplay unlock; the control is the fallback when the gate is off.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { IPersonalMusic } from '../../shared/personal-profile-contract';

export type MusicStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface MusicControls {
  status: MusicStatus;
  playing: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  error: string;
  /** Toggle playback. */
  togglePlay: () => void;
  /** Mute or unmute. Playback continues — mute does not pause. */
  toggleMute: () => void;
  setVolume: (value: number) => void;
  /** Start playback from a user gesture (the enter gate). */
  start: () => void;
}

const MusicContext = createContext<MusicControls | null>(null);

export function useMusic(): MusicControls | null {
  return useContext(MusicContext);
}

export interface MusicProviderProps {
  music: IPersonalMusic;
  children: ReactNode;
}

export function MusicProvider({ music, children }: MusicProviderProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [status, setStatus] = useState<MusicStatus>('idle');
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(music.muted);
  const [volume, setVolumeState] = useState(music.volume);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState('');

  // ---- Track source -------------------------------------------------------
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!music.enabled || !music.trackUrl) {
      audio.pause();
      audio.removeAttribute('src');
      setStatus('idle');
      setPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setError('');
      return;
    }

    setStatus('loading');
    setError('');
    if (audio.getAttribute('src') !== music.trackUrl) {
      audio.src = music.trackUrl;
      audio.load();
    }
  }, [music.enabled, music.trackUrl]);

  // ---- Volume and mute ----------------------------------------------------
  useEffect(() => {
    setMuted(music.muted);
  }, [music.muted]);

  useEffect(() => {
    setVolumeState(music.volume);
  }, [music.volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.min(1, Math.max(0, volume));
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = muted;
  }, [muted]);

  // ---- Element events -----------------------------------------------------
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onTime = () => setCurrentTime(audio.currentTime);
    const onLoaded = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      setStatus('ready');
    };
    const onError = () => {
      setStatus('error');
      setPlaying(false);
      setError('That track could not be loaded. Try a different file.');
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('error', onError);
    };
  }, []);

  // ---- Controls -----------------------------------------------------------
  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !music.enabled || !music.trackUrl) return;
    try {
      await audio.play();
      setError('');
    } catch {
      // The browser refused to start playback. Surface it rather than
      // pretending the track is playing.
      setError('Playback was blocked by the browser. Press play to start it.');
    }
  }, [music.enabled, music.trackUrl]);

  const controls = useMemo<MusicControls>(
    () => ({
      status,
      playing,
      muted,
      volume,
      currentTime,
      duration,
      error,
      togglePlay: () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) {
          void play();
        } else {
          audio.pause();
        }
      },
      toggleMute: () => setMuted((value) => !value),
      setVolume: (value: number) => setVolumeState(Math.min(1, Math.max(0, value))),
      start: () => {
        void play();
      },
    }),
    [status, playing, muted, volume, currentTime, duration, error, play],
  );

  return (
    <MusicContext.Provider value={controls}>
      {children}
      <audio
        ref={audioRef}
        loop
        preload="metadata"
        style={{ display: 'none', width: '300px', height: '54px' }}
      />
    </MusicContext.Provider>
  );
}
