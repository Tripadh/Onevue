/**
 * Shared motion primitives.
 *
 * Every template composes the page out of these, so the vocabulary is
 * consistent even though the personalities are not. The personality is a
 * prop, not a separate implementation.
 */

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from 'framer-motion';
import { useMemo, type ElementType, type ReactNode } from 'react';
import { MOTION_PROFILES, type MotionStyle } from './styles';

export type { MotionStyle } from './styles';
export { MOTION_PROFILES, sectionDelay } from './styles';

/* =========================================================================
 * Split text
 * ========================================================================= */

export interface SplitTextProps {
  text: string;
  /** The element to render. Defaults to `h2`. */
  as?: ElementType;
  style: MotionStyle;
  /** Split by word or by character. */
  mode?: 'words' | 'chars';
  /** Extra classes on the wrapper. */
  className?: string;
  /** Delay in seconds before the reveal starts. */
  delay?: number;
  /** Reveal as soon as the page loads rather than on scroll. */
  immediate?: boolean;
}

export function SplitText({
  text,
  as: Tag = 'h2',
  style,
  mode = 'words',
  className,
  delay = 0,
  immediate = false,
}: SplitTextProps) {
  const reduceMotion = useReducedMotion();
  const profile = MOTION_PROFILES[style];
  const still = reduceMotion || style === 'none';

  const tokens = useMemo(() => {
    if (still) return [text];
    if (mode === 'chars') return Array.from(text);
    // Keep the whitespace so the wrapping is identical to the plain text.
    return text.split(/(\s+)/).filter((token) => token.length > 0);
  }, [text, mode, still]);

  const variants: Variants = useMemo(
    () => ({
      hidden: {
        opacity: 0,
        y: profile.from.y,
        rotate: profile.from.rotate,
        scale: profile.from.scale,
        filter: profile.from.blur ? `blur(${profile.from.blur}px)` : 'blur(0px)',
      },
      show: {
        opacity: 1,
        y: 0,
        rotate: 0,
        scale: 1,
        filter: 'blur(0px)',
        transition: { duration: profile.duration, ease: profile.ease },
      },
    }),
    [profile],
  );

  const container: Variants = useMemo(
    () => ({
      hidden: {},
      show: {
        transition: { staggerChildren: profile.stagger, delayChildren: delay },
      },
    }),
    [profile.stagger, delay],
  );

  if (still) {
    return <Tag className={className}>{text}</Tag>;
  }

  const MotionTag = motion(Tag as never) as typeof motion.div;

  return (
    <MotionTag
      className={className}
      variants={container}
      initial="hidden"
      animate={immediate ? 'show' : undefined}
      whileInView={immediate ? undefined : 'show'}
      viewport={{ once: true, margin: '-8% 0px -8% 0px' }}
    >
      {tokens.map((token, index) =>
        /^\s+$/.test(token) ? (
          <span key={`${token}-${index}`}>{token}</span>
        ) : (
          <motion.span
            key={`${token}-${index}`}
            variants={variants}
            style={{ display: 'inline-block', willChange: 'transform, opacity' }}
          >
            {token}
          </motion.span>
        ),
      )}
    </MotionTag>
  );
}

/* =========================================================================
 * Reveal — a block that arrives when it is scrolled to
 * ========================================================================= */

export interface RevealProps {
  children: ReactNode;
  style: MotionStyle;
  className?: string;
  delay?: number;
  /** How far it travels before settling. */
  y?: number;
}

export function Reveal({ children, style, className, delay = 0, y }: RevealProps) {
  const reduceMotion = useReducedMotion();
  const profile = MOTION_PROFILES[style];
  const still = reduceMotion || style === 'none';

  const variants: Variants = useMemo(
    () => ({
      hidden: { opacity: 0, y: y ?? profile.from.y },
      show: {
        opacity: 1,
        y: 0,
        transition: { duration: profile.duration, ease: profile.ease, delay },
      },
    }),
    [style, profile, delay, y],
  );

  if (still) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-10% 0px -10% 0px' }}
    >
      {children}
    </motion.div>
  );
}

/* =========================================================================
 * Blink — a block cursor
 *
 * Used sparingly: one cursor at the end of a line that is meant to look live.
 * ========================================================================= */

export function Blink({ className }: { className?: string }) {
  return <span className={className ? `ov-blink ${className}` : 'ov-blink'} aria-hidden="true" />;
}

/* =========================================================================
 * ClipReveal — content uncovered by a hard travelling edge
 *
 * No movement, no softness. The edge travels and the content is simply
 * uncovered — the treatment that carries the Brutalist template.
 * ========================================================================= */

export interface ClipRevealProps {
  children: ReactNode;
  style: MotionStyle;
  className?: string;
  delay?: number;
  /** Which edge the reveal travels from. */
  from?: 'left' | 'bottom';
}

export function ClipReveal({
  children,
  style,
  className,
  delay = 0,
  from = 'left',
}: ClipRevealProps) {
  const reduceMotion = useReducedMotion();
  const profile = MOTION_PROFILES[style];
  const still = reduceMotion || style === 'none';

  const hidden = from === 'left' ? 'inset(0% 100% 0% 0%)' : 'inset(100% 0% 0% 0%)';
  const shown = 'inset(0% 0% 0% 0%)';

  const variants: Variants = useMemo(
    () => ({
      hidden: { clipPath: hidden },
      show: {
        clipPath: shown,
        transition: { duration: profile.duration * 1.6, ease: [0.85, 0, 0.15, 1], delay },
      },
    }),
    [hidden, shown, profile.duration, delay],
  );

  if (still) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-8% 0px -8% 0px' }}
    >
      {children}
    </motion.div>
  );
}

/* =========================================================================
 * Mask image — an image revealed from behind a mask
 * ========================================================================= */

export interface MaskImageProps {
  src: string;
  alt: string;
  style: MotionStyle;
  className?: string;
  /** Caption shown under the image. */
  caption?: string;
  /** How the image is sized inside its frame. */
  fit?: 'cover' | 'contain';
  delay?: number;
  /** Rendered when there is no image. */
  fallback?: ReactNode;
}

export function MaskImage({
  src,
  alt,
  style,
  className,
  caption,
  fit = 'cover',
  delay = 0,
  fallback,
}: MaskImageProps) {
  const reduceMotion = useReducedMotion();
  const still = reduceMotion || style === 'none';

  const variants: Variants = useMemo(() => {
    if (style === 'cinematic') {
      return {
        hidden: { clipPath: 'inset(48% 0% 48% 0%)', scale: 1.14 },
        show: {
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          transition: { duration: 1.25, ease: [0.16, 1, 0.3, 1], delay },
        },
      };
    }
    if (style === 'playful') {
      return {
        hidden: { clipPath: 'polygon(0% 12%, 100% 0%, 92% 88%, 8% 100%)', scale: 0.94 },
        show: {
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
          scale: 1,
          transition: { duration: 0.72, ease: [0.34, 1.56, 0.64, 1], delay },
        },
      };
    }
    return {
      hidden: { clipPath: 'inset(100% 0% 0% 0%)' },
      show: {
        clipPath: 'inset(0% 0% 0% 0%)',
        transition: { duration: 0.82, ease: [0.22, 1, 0.36, 1], delay },
      },
    };
  }, [style, delay]);

  if (!src) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <motion.figure
      className={className}
      variants={still ? undefined : variants}
      initial={still ? undefined : 'hidden'}
      whileInView={still ? undefined : 'show'}
      viewport={{ once: true, margin: '-8% 0px -8% 0px' }}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }}
      />
      {caption ? <figcaption>{caption}</figcaption> : null}
    </motion.figure>
  );
}

/* =========================================================================
 * Divider — a rule that draws itself
 * ========================================================================= */

export function Divider({ style, className }: { style: MotionStyle; className?: string }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <hr className={className} />;
  }

  const duration = style === 'cinematic' ? 1.1 : style === 'playful' ? 0.5 : 0.7;

  return (
    <motion.hr
      className={className}
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, margin: '-6% 0px -6% 0px' }}
      transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: 'left center' }}
    />
  );
}

/* =========================================================================
 * Scroll progress
 * ========================================================================= */

export function ScrollProgress({ className }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      className={className}
      style={{ scaleX, transformOrigin: 'left center' }}
      aria-hidden="true"
    />
  );
}

/* =========================================================================
 * Parallax — a layer that drifts against the scroll
 * ========================================================================= */

export function Parallax({
  children,
  className,
  /** How far it travels, as a fraction of the viewport. */
  distance = 0.12,
}: {
  children: ReactNode;
  className?: string;
  distance?: number;
}) {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], [distance * 120, -distance * 120]);

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div className={className} style={{ y }}>
      {children}
    </motion.div>
  );
}
