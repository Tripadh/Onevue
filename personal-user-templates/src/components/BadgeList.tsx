/**
 * Badge strip.
 *
 * Two kinds, matching the research:
 *   - `custom`  — an owner-supplied image, rendered at its intrinsic ratio.
 *   - `platform`— a self-declared chip, drawn from the local catalogue.
 *
 * Both surface their label through the ported tooltip.
 *
 * There is deliberately no "verified" badge. A badge here is something the
 * owner chose to say about themselves, not an authenticated signal.
 */

import type { IPersonalBadge } from '../../shared/personal-profile-contract';
import { getBadgeOption } from '../data/badge-catalog';
import { Tooltip } from './Tooltip';

export type BadgeVariant = 'solid' | 'soft' | 'outline';
export type BadgeShape = 'pill' | 'square';

export interface BadgeListProps {
  badges: IPersonalBadge[];
  /** Chip size in px. */
  size?: number;
  /** How the badges sit in the row. */
  gap?: number;
  className?: string;
  /** How the chip is filled. `soft` is the house default. */
  variant?: BadgeVariant;
  /** The chip's outline. `pill` is the house default. */
  shape?: BadgeShape;
}

export function BadgeList({
  badges,
  size = 22,
  gap = 8,
  className,
  variant = 'soft',
  shape = 'pill',
}: BadgeListProps) {
  if (!badges.length) return null;

  const chip = (tone: string): React.CSSProperties => {
    if (variant === 'solid') {
      return { border: `1px solid ${tone}`, background: tone, color: '#0a0a0a' };
    }
    if (variant === 'outline') {
      return { border: `1px solid ${tone}99`, background: 'transparent', color: tone };
    }
    return { border: `1px solid ${tone}55`, background: `${tone}14`, color: tone };
  };

  return (
    <ul
      className={className ? `ov-fx-badges ${className}` : 'ov-fx-badges'}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: `${gap}px`,
        listStyle: 'none',
        margin: 0,
        padding: 0,
      }}
    >
      {badges.map((badge) => {
        const option = getBadgeOption(badge.id);
        const tone = badge.tone ?? option?.tone ?? '#fafafa';

        if (badge.kind === 'custom' && badge.imageUrl) {
          return (
            <li key={badge.id}>
              <Tooltip label={badge.label}>
                <img
                  src={badge.imageUrl}
                  alt={badge.label}
                  style={{
                    display: 'block',
                    height: `${size}px`,
                    width: 'auto',
                    maxWidth: '96px',
                    objectFit: 'contain',
                  }}
                />
              </Tooltip>
            </li>
          );
        }

        const Icon = option?.icon;
        return (
          <li key={badge.id}>
            <Tooltip label={badge.label}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  height: `${size}px`,
                  padding: '0 8px',
                  borderRadius: shape === 'square' ? 3 : 999,
                  ...chip(tone),
                  fontSize: `${Math.round(size * 0.46)}px`,
                  fontWeight: 600,
                  letterSpacing: '0.01em',
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {Icon ? <Icon size={Math.round(size * 0.5)} strokeWidth={2} aria-hidden="true" /> : null}
                {option ? null : badge.label}
              </span>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  );
}
