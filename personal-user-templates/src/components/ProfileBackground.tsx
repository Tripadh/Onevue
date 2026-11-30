/**
 * Background layer stack.
 *
 * Adopted from the research's explicit recommendation — a stack, not a single
 * element:
 *
 *   z -2   base colour or gradient
 *   z -1   media layer — fixed, overscaled 6 % for parallax headroom
 *   z -1   darkness overlay — `--ov-bg-dim`
 *   z  0   content
 *
 * The blur filter is applied to the media layer only, never to the content.
 *
 * Two additions since the stack was first measured:
 *
 *   - a **poster**, so there is no black flash between the first paint and
 *     the video's first frame, and so a video that fails to decode still
 *     leaves a picture behind rather than a black rectangle;
 *   - a **template-supplied overlay**. A template's own default media is
 *     chosen by us, so we know how bright it is and can lay the right scrim
 *     over it. An owner upload keeps the generic rule instead, because the
 *     brightness of an arbitrary photograph is not knowable.
 */

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { IPersonalBackground } from '../../shared/personal-profile-contract';

export interface ProfileBackgroundProps {
  background: IPersonalBackground;
  children?: ReactNode;
  className?: string;
  /** Extra styles applied to the content layer. */
  contentStyle?: CSSProperties;
  /**
   * The resolved tone of the content. When the content is light, a paper
   * scrim is laid over the media so text stays legible over an arbitrary
   * owner-supplied photo.
   */
  isDark?: boolean;
  /** The page colour used when the background type is `none`. */
  pageColor?: string;
  /**
   * The still shown before the video decodes, and instead of it if the
   * video cannot play at all.
   */
  poster?: string;
  /**
   * A template's own scrim, used in place of the generic one. Supplied when
   * the media is the template's default.
   */
  overlay?: { color: string; opacity: number };
  /**
   * The animated layer drawn over the media and under the content — the
   * background effects. It belongs inside this stack so that it lands
   * between the scrim and the page rather than on top of it.
   */
  effectLayer?: ReactNode;
}

const POSITION_MAP: Record<string, string> = {
  center: '50% 50%',
  top: '50% 0%',
  bottom: '50% 100%',
  left: '0% 50%',
  right: '100% 50%',
};

export function ProfileBackground({
  background,
  children,
  className,
  contentStyle,
  isDark = true,
  pageColor,
  poster,
  overlay,
  effectLayer,
}: ProfileBackgroundProps) {
  const PAPER = '#faf9f7';

  // The base layer carries the page colour behind everything. The template
  // roots are transparent, so this is what a page with no media of its own
  // sits on — and it is also what shows through in the moment before the
  // media has decoded.
  const baseStyle: CSSProperties = {
    position: 'fixed',
    inset: 0,
    zIndex: -2,
    background: pageColor ?? (isDark ? '#0a0a0a' : PAPER),
  };

  if (background.type === 'color') {
    baseStyle.background = background.color;
  } else if (background.type === 'gradient') {
    baseStyle.background = `linear-gradient(${background.gradientAngle}deg, ${background.gradientFrom}, ${background.gradientTo})`;
  }

  const hasMedia = background.type === 'image' || background.type === 'video';

  // The scrim keeps the foreground readable over an arbitrary owner-supplied
  // background. Its colour follows the theme: black over dark, paper over
  // light.
  const scrimColor = isDark ? '0 0 0' : '250 249 247';
  const scrimOpacity = isDark ? background.dim : Math.max(background.dim, 0.72);
  const showScrim = background.type !== 'none' && scrimOpacity > 0;

  const mediaStyle: CSSProperties = {
    position: 'fixed',
    inset: hasMedia && background.parallax ? '-3% -3%' : 0,
    zIndex: -1,
    width: '106%',
    height: '106%',
    margin: hasMedia && background.parallax ? '-3%' : undefined,
    overflow: 'hidden',
  };

  // A video that cannot decode falls back to its poster rather than leaving
  // a black rectangle behind the profile.
  const [videoFailed, setVideoFailed] = useState(false);
  useEffect(() => {
    setVideoFailed(false);
  }, [background.videoUrl]);

  const templateOverlay = overlay && overlay.opacity > 0;
  const effectiveScrim = templateOverlay
    ? `rgb(${overlay.color} / ${overlay.opacity})`
    : `rgb(${scrimColor} / ${scrimOpacity})`;
  const scrimVisible = templateOverlay ? true : showScrim;

  return (
    <div className={className} style={{ position: 'relative', minHeight: '100dvh', isolation: 'isolate' }}>
      <div aria-hidden="true" style={baseStyle} />

      {background.type === 'image' && background.imageUrl ? (
        <div
          aria-hidden="true"
          style={{
            ...mediaStyle,
            backgroundImage: `url("${background.imageUrl}")`,
            backgroundPosition: POSITION_MAP[background.position] ?? POSITION_MAP.center,
            backgroundSize: background.fit,
            backgroundRepeat: 'no-repeat',
            filter: background.blur > 0 ? `blur(${background.blur}px)` : undefined,
            transform: 'scale(1.01)',
          }}
        />
      ) : null}

      {background.type === 'video' && background.videoUrl && !videoFailed ? (
        <video
          aria-hidden="true"
          src={background.videoUrl}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          style={{
            ...mediaStyle,
            objectFit: background.fit,
            objectPosition: POSITION_MAP[background.position] ?? POSITION_MAP.center,
            filter: background.blur > 0 ? `blur(${background.blur}px)` : undefined,
          }}
        />
      ) : null}

      {background.type === 'video' && background.videoUrl && videoFailed && poster ? (
        <div
          aria-hidden="true"
          style={{
            ...mediaStyle,
            backgroundImage: `url("${poster}")`,
            backgroundPosition: POSITION_MAP[background.position] ?? POSITION_MAP.center,
            backgroundSize: background.fit,
            backgroundRepeat: 'no-repeat',
          }}
        />
      ) : null}

      {scrimVisible ? (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: -1,
            background: effectiveScrim,
          }}
        />
      ) : null}

      {effectLayer}

      <div style={{ position: 'relative', zIndex: 0, ...contentStyle }}>{children}</div>
    </div>
  );
}
