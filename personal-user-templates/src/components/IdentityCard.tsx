/**
 * The identity card.
 *
 * The compact identity panel a visitor sees first. It is shared surface —
 * all three templates render this same component — but each one dresses it
 * differently, through the `variant` class and the template's own CSS.
 *
 * The split is deliberate:
 *
 *   - **Geometry belongs to the owner.** Width, radius, padding, spacing,
 *     avatar size, username size, colours, and which fields appear at all.
 *   - **Treatment belongs to the template.** Typeface, alignment, border
 *     language, and the mood of the surface.
 *
 * That is what lets one profile read as an editorial record in one template
 * and a pinned note in another, without either hardcoding the other's
 * styling — and without a second data model.
 *
 * Text colour is *derived* from the blended surface rather than inherited
 * from the template, so the card stays legible whatever colour the owner
 * picks on whichever template they choose.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { Eye, Hash, MapPin } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type {
  IPersonalIdentityCard,
  PersonalCardMetadataItem,
  PersonalProfileDTO_v1,
} from '../../shared/personal-profile-contract';
import { useEffects } from '../effects/EffectsProvider';
import { avatarDecorationProps, usernameEffectProps } from '../effects/effects';
import { MOTION_PROFILES } from '../templates/animations/styles';
import type { ResolvedTheme } from '../utils/theme';
import { isLightColor } from '../utils/validation';
import { Avatar } from './Avatar';
import { BadgeList } from './BadgeList';
import { BrandIcon } from './BrandIcon';

export type IdentityCardVariant =
  | 'editorial'
  | 'cinematic'
  | 'playful'
  | 'terminal'
  | 'scrapbook'
  | 'brutalist';

export interface IdentityCardProps {
  dto: PersonalProfileDTO_v1;
  card: IPersonalIdentityCard;
  variant: IdentityCardVariant;
  theme: ResolvedTheme;
  /** False until the visitor dismisses the enter gate. */
  entered: boolean;
  className?: string;
  /**
   * Optional content above the card's body — a title bar, a prompt line.
   *
   * It lives inside the card so it shares the card's width and its border,
   * rather than floating above it as a separate line.
   */
  header?: ReactNode;
}

/* ------------------------------------------------------------------ colour */

function hexToRgb(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec((hex || '').trim());
  if (!match) return null;
  let value = match[1];
  if (value.length === 3) {
    value = value
      .split('')
      .map((char) => char + char)
      .join('');
  }
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

/**
 * Blend `overlay` over `backdrop` by `amount` (0–1).
 *
 * Used to work out what colour the card's text has to sit on when the
 * surface is partly transparent over the page.
 */
export function mixHex(backdrop: string, overlay: string, amount: number): string {
  const back = hexToRgb(backdrop);
  const front = hexToRgb(overlay);
  if (!back) return overlay || '#000000';
  if (!front) return backdrop || '#000000';
  const t = Math.min(1, Math.max(0, amount));
  const channels = back.map((channel, index) =>
    Math.round(channel + (front[index] - channel) * t),
  );
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/* ------------------------------------------------------------------- motion */

/**
 * The entrance choreography, per template personality.
 *
 * One orchestrated moment: the card assembles itself — avatar, then name,
 * then the handle and badges, then the words, then the metadata — and after
 * that the page is still.
 */
const CHOREOGRAPHY: Record<IdentityCardVariant, { avatar: number; name: number; handle: number; words: number; meta: number; links: number }> = {
  editorial: { avatar: 0.04, name: 0.1, handle: 0.16, words: 0.24, meta: 0.34, links: 0.4 },
  cinematic: { avatar: 0.1, name: 0.2, handle: 0.3, words: 0.44, meta: 0.58, links: 0.66 },
  playful: { avatar: 0.02, name: 0.07, handle: 0.12, words: 0.18, meta: 0.26, links: 0.32 },
  terminal: { avatar: 0.05, name: 0.12, handle: 0.2, words: 0.28, meta: 0.38, links: 0.46 },
  scrapbook: { avatar: 0.03, name: 0.08, handle: 0.15, words: 0.21, meta: 0.3, links: 0.36 },
  brutalist: { avatar: 0, name: 0.06, handle: 0.12, words: 0.2, meta: 0.3, links: 0.36 },
};

/* ---------------------------------------------------------------- component */

export function IdentityCard({
  dto,
  card,
  variant,
  theme,
  entered,
  className,
  header,
}: IdentityCardProps) {
  const reduceMotion = useReducedMotion();
  const motionProfile = MOTION_PROFILES[variant];
  const still = reduceMotion;
  const beats = CHOREOGRAPHY[variant];

  const { profile: person, personal, contact } = dto;

  /* -- colours, derived from the surface the owner actually chose --------- */
  const pageColor = String(theme.vars['--ov-page'] ?? '#0a0a0a');
  const templateSurface = String(theme.vars['--ov-surface-solid'] ?? '#141414');
  const base = card.backgroundColor.trim() || templateSurface;
  const fill =
    card.surface === 'solid' ? 1 : card.surface === 'outline' ? 0 : card.backgroundOpacity;
  const blended = mixHex(pageColor, base, fill);
  const onDark = !isLightColor(blended);

  const fg = onDark ? '#f7f7f4' : '#15161a';
  const muted = onDark ? 'rgb(247 247 244 / 0.66)' : 'rgb(21 22 26 / 0.62)';
  const hairline = onDark ? 'rgb(247 247 244 / 0.16)' : 'rgb(21 22 26 / 0.13)';
  const borderColor = card.borderColor.trim() || hairline;

  const surfaceStyle: CSSProperties = {
    maxWidth: card.width,
    color: fg,
    // The card's own derived colours, so the template stylesheet can reach
    // them without having to know how they were computed.
    '--ov-card-gap': `${card.gap}px`,
    '--ov-card-hairline': hairline,
    '--ov-card-fg': fg,
    '--ov-card-page': pageColor,
    // Geometry the owner chose, expressed as values the template may scale.
    // The owner keeps the last word: a template sets the character, the
    // owner's number still moves it.
    '--ov-card-radius': `${card.borderRadius}px`,
    '--ov-card-username-size': `${card.usernameSize}px`,
    '--ov-card-padding': `${card.padding}px`,
    '--ov-card-avatar-size': `${card.avatarSize}px`,
    '--ov-card-border-width': `${card.borderWidth}px`,
    '--ov-card-border-style': card.borderStyle,
    '--ov-card-border-color': borderColor,
    background:
      card.surface === 'outline'
        ? 'transparent'
        : `color-mix(in srgb, ${base} ${Math.round(fill * 100)}%, transparent)`,
    backdropFilter:
      card.blur && card.surface === 'glass' ? 'blur(18px) saturate(1.3)' : undefined,
    WebkitBackdropFilter:
      card.blur && card.surface === 'glass' ? 'blur(18px) saturate(1.3)' : undefined,
  };

  /* -- motion helpers ----------------------------------------------------- */
  const rise = (delay: number, distance = motionProfile.from.y): Record<string, unknown> => {
    if (still) return { initial: false };
    return {
      initial: { opacity: 0, y: distance },
      animate: entered ? { opacity: 1, y: 0 } : { opacity: 0, y: distance },
      transition: {
        duration: motionProfile.duration,
        ease: motionProfile.ease,
        delay: entered ? delay : 0,
      },
    };
  };

  const avatarReveal: Record<string, unknown> = still
    ? { initial: false }
    : {
        initial: { opacity: 0, clipPath: 'circle(4% at 50% 50%)', scale: 0.94 },
        animate: entered
          ? { opacity: 1, clipPath: 'circle(78% at 50% 50%)', scale: 1 }
          : { opacity: 0, clipPath: 'circle(4% at 50% 50%)', scale: 0.94 },
        transition: {
          duration: Math.max(0.55, motionProfile.duration),
          ease: motionProfile.ease,
          delay: entered ? beats.avatar : 0,
        },
      };

  /* -- content ------------------------------------------------------------ */
  const statusText = personal.status || person.headline;
  const location = person.location.formatted ?? person.location.city ?? '';

  const metaItems: { id: PersonalCardMetadataItem; icon: ReactNode; text: string }[] = [];
  if (card.showViews && !personal.stats.hideViews) {
    metaItems.push({
      id: 'views',
      icon: <Eye size={12} strokeWidth={2} aria-hidden="true" />,
      text: `${personal.stats.views.toLocaleString('en-US')} views`,
    });
  }
  if (card.showLocation && location) {
    metaItems.push({
      id: 'location',
      icon: <MapPin size={12} strokeWidth={2} aria-hidden="true" />,
      text: location,
    });
  }
  if (card.showUid && personal.stats.uid) {
    metaItems.push({
      id: 'uid',
      icon: <Hash size={12} strokeWidth={2} aria-hidden="true" />,
      text: personal.stats.uid,
    });
  }

  // The owner can reorder the metadata; anything hidden is simply absent.
  const orderedMeta = card.metadataOrder
    .map((id) => metaItems.find((item) => item.id === id))
    .filter((item): item is (typeof metaItems)[number] => Boolean(item));

  const displayName = person.displayName || person.preferredName || 'Unnamed';

  /* -- effects ------------------------------------------------------------ */
  // The name's effect and its glow are two separate knobs, and the icon and
  // badge effects reach the page through the document root rather than
  // through props — see `EffectsProvider`.
  const effects = useEffects();
  const usernameText = `@${dto.meta.username}`;
  const usernameFx = effects
    ? usernameEffectProps(effects.username, effects.glow.username, usernameText.length)
    : { className: '', style: {} as CSSProperties };
  const avatarFx = effects
    ? avatarDecorationProps(effects.avatar.decoration, effects.avatar.color)
    : { className: '', style: {} as CSSProperties };

  return (
    <div
      className={`ov-card ov-card--${variant}${className ? ` ${className}` : ''}`}
      style={surfaceStyle}
      data-surface={card.surface}
      data-metadata-layout={card.metadataStyle}
      data-dividers={card.metadataDividers ? 'true' : 'false'}
    >
      {header ? <div className="ov-card-header">{header}</div> : null}

      <div className="ov-card-body">
        {card.showAvatar ? (
          <motion.div
            className={`ov-card-avatar${avatarFx.className ? ` ${avatarFx.className}` : ''}`}
            style={{
              borderRadius: variant === 'brutalist' ? 0 : '50%',
              ...avatarFx.style,
            }}
            {...avatarReveal}
          >
            <Avatar
              src={person.profilePhoto || undefined}
              alt={`${displayName} portrait`}
              initials={person.initials}
              size={card.avatarSize}
              radius={variant === 'brutalist' ? 0 : 50}
              tone={fg}
            />
          </motion.div>
        ) : null}

        <div className="ov-card-main">
          {card.showDisplayName ? (
            <motion.h1 className="ov-card-name" style={{ color: fg }} {...rise(beats.name)}>
              {displayName}
            </motion.h1>
          ) : null}

          <div className="ov-card-handle">
            {card.showUsername ? (
              <motion.p
                className={`ov-card-username${usernameFx.className ? ` ${usernameFx.className}` : ''}`}
                style={{ color: muted, ...usernameFx.style }}
                {...rise(beats.handle)}
              >
                {usernameText}
              </motion.p>
            ) : null}

            {card.showBadges && personal.badges.length ? (
              <motion.div className="ov-card-badges" {...rise(beats.handle + 0.04)}>
                <BadgeList
                  badges={personal.badges}
                  size={18}
                  gap={6}
                  variant={card.badgeStyle}
                  shape={variant === 'terminal' ? 'square' : 'pill'}
                />
              </motion.div>
            ) : null}
          </div>

          {card.showStatus && statusText ? (
            <motion.p className="ov-card-status" style={{ color: fg }} {...rise(beats.words)}>
              {statusText}
            </motion.p>
          ) : null}

          {card.showBio && person.bio ? (
            <motion.p className="ov-card-bio" style={{ color: muted }} {...rise(beats.words + 0.06)}>
              {person.bio}
            </motion.p>
          ) : null}
        </div>
      </div>

      {orderedMeta.length ? (
        <motion.div className="ov-card-meta" style={{ color: muted }} {...rise(beats.meta)}>
          {orderedMeta.map((item) => (
            <span className="ov-card-meta-item" key={item.id}>
              {item.icon}
              <span>{item.text}</span>
            </span>
          ))}
        </motion.div>
      ) : null}

      {card.showSocials && contact.socialLinks.length ? (
        <motion.div className="ov-card-socials" {...rise(beats.links)}>
          {contact.socialLinks.map((link) => (
            <a
              key={link.id}
              className="ov-card-link"
              href={link.url}
              target="_blank"
              rel="nofollow noopener noreferrer"
              style={{ color: muted }}
              title={link.username ?? link.platform}
            >
              <BrandIcon platform={link.platform} size={15} />
              <span>{link.username ?? link.platform}</span>
            </a>
          ))}
        </motion.div>
      ) : null}
    </div>
  );
}
