/**
 * Social links.
 *
 * Three presentations, one data source:
 *   - `icons`     — a centred row of monochrome marks. The 1.1× hover scale is
 *                   the only motion on the whole guns.lol page; the research
 *                   calls it the thing that makes a static row feel alive.
 *   - `inline`    — text links with an arrow, used by Afterhours.
 *   - `underlined`— underlined text links, used by Bare.
 *
 * `rel` is `nofollow noopener noreferrer`. The research explicitly says not to
 * copy guns.lol's `ugc` — OneVue is a first-party product.
 */

import { ArrowUpRight } from 'lucide-react';
import type { IPersonalSocialLink } from '../../shared/personal-profile-contract';
import { getSocialPlatform } from '../data/social-platforms';
import { BrandIcon } from './BrandIcon';

export type SocialLinksVariant = 'icons' | 'inline' | 'underlined';

export interface SocialLinksProps {
  links: IPersonalSocialLink[];
  variant?: SocialLinksVariant;
  /** Icon diameter in px. Only used by the `icons` variant. */
  size?: number;
  /** Gap between items in px. */
  gap?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function SocialLinks({
  links,
  variant = 'icons',
  size = 30,
  gap = 10,
  className,
  style,
}: SocialLinksProps) {
  if (!links.length) return null;

  if (variant === 'icons') {
    return (
      <ul
        className={className}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: `${gap}px`,
          listStyle: 'none',
          margin: 0,
          padding: 0,
          ...style,
        }}
      >
        {links.map((link) => {
          const platform = getSocialPlatform(link.platform);
          return (
            <li key={link.id}>
              <a
                href={link.url}
                target="_blank"
                rel="nofollow noopener noreferrer"
                title={platform?.label ?? link.platform}
                aria-label={platform?.label ?? link.platform}
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: `${size + 12}px`,
                  height: `${size + 12}px`,
                  borderRadius: '50%',
                  border: '1px solid rgb(255 255 255 / 0.12)',
                  background: 'rgb(255 255 255 / 0.03)',
                  color: 'inherit',
                  transition: 'border-color 160ms ease, background 160ms ease',
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.borderColor = 'rgb(255 255 255 / 0.32)';
                  event.currentTarget.style.background = 'rgb(255 255 255 / 0.08)';
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.borderColor = 'rgb(255 255 255 / 0.12)';
                  event.currentTarget.style.background = 'rgb(255 255 255 / 0.03)';
                }}
              >
                <span
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  onMouseEnter={(event) => {
                    event.currentTarget.style.transform = 'scale(1.1)';
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  <BrandIcon platform={link.platform} size={size} />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    );
  }

  const isInline = variant === 'inline';

  return (
    <ul
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: isInline ? '18px' : '22px',
        listStyle: 'none',
        margin: 0,
        padding: 0,
        ...style,
      }}
    >
      {links.map((link) => {
        const platform = getSocialPlatform(link.platform);
        const label = platform?.label ?? link.username ?? link.platform;
        return (
          <li key={link.id}>
            <a
              href={link.url}
              target="_blank"
              rel="nofollow noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: 'inherit',
                textDecoration: isInline ? 'none' : 'underline',
                textUnderlineOffset: isInline ? undefined : 4,
                textDecorationThickness: isInline ? undefined : 1,
                fontSize: isInline ? 15 : 14,
                opacity: 0.78,
                transition: 'opacity 160ms ease',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.opacity = '1';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.opacity = '0.78';
              }}
            >
              {label}
              {isInline ? (
                <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
