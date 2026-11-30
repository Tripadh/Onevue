/**
 * Avatar.
 *
 * The research explicitly says *not* to copy guns.lol's 0×0 `<img>` trick —
 * it breaks assistive technology. The image stays a real, focusable `<img>`
 * with alt text; the corner radius is applied to the wrapper instead.
 */

export interface AvatarProps {
  src?: string;
  alt?: string;
  /** Fallback text when there is no image. */
  initials?: string;
  /** Diameter in px. */
  size?: number;
  /** Corner radius as a percentage of the box. */
  radius?: number;
  /** Draw a thin ring around the avatar. */
  ring?: boolean;
  /** Foreground colour for the initials fallback. */
  tone?: string;
  className?: string;
  /** Fill the parent box instead of taking a fixed size. */
  fill?: boolean;
  /**
   * Size of the initials fallback, as a CSS length. Pass a container-query
   * unit such as `24cqw` when the avatar fills a container.
   */
  initialsSize?: string;
}

export function Avatar({
  src,
  alt,
  initials,
  size = 88,
  radius = 50,
  ring = false,
  tone = '#fafafa',
  className,
  fill = false,
  initialsSize,
}: AvatarProps) {
  const dimension = `${size}px`;
  const box: React.CSSProperties = fill
    ? { width: '100%', height: '100%' }
    : { width: dimension, height: dimension };

  return (
    <span
      className={className}
      style={{
        display: 'inline-block',
        ...box,
        borderRadius: `${radius}%`,
        overflow: 'hidden',
        flexShrink: 0,
        boxShadow: ring ? `0 0 0 1px ${tone}33, 0 8px 30px rgb(0 0 0 / 0.35)` : undefined,
      }}
    >
      {src ? (
        <img
          src={src}
          alt={alt ?? ''}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        <span
          aria-hidden={initials ? undefined : true}
          style={{
            width: '100%',
            height: '100%',
            display: 'grid',
            placeItems: 'center',
            // Derived from the current text colour, so the fallback reads
            // correctly on a dark page and on paper alike.
            background: 'color-mix(in srgb, currentColor 8%, transparent)',
            color: 'inherit',
            fontFamily: 'var(--font-display)',
            fontSize: initialsSize ?? `${Math.round(size * 0.36)}px`,
            fontWeight: 700,
            letterSpacing: '-0.02em',
          }}
        >
          {initials ?? ''}
        </span>
      )}
    </span>
  );
}
