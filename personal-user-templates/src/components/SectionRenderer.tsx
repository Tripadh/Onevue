/**
 * The generic section renderer.
 *
 * The four sections that have always existed — About, Tech, Projects and the
 * personal bundle — keep their bespoke composition in each template, because
 * their character is part of what makes the templates different.
 *
 * Everything else a profile owner might want — Experience, Education,
 * Achievements, Interests, a Gallery, favourite music, games, films, a
 * Timeline, a block of their own prose — is drawn here, by one component,
 * in a way that takes the template's personality.
 *
 * The split is the same one the identity card uses: the *content* belongs to
 * the owner, the *treatment* belongs to the template. The renderer reads the
 * template's CSS variables and its own variant class, so a section added to
 * Brutalist looks brutalist and the same section added to Scrapbook looks
 * like it was pasted into a scrapbook.
 */

import type { ReactNode } from 'react';
import type {
  IPersonalSection,
  IPersonalSectionItem,
} from '../../shared/personal-profile-contract';
import { itemHasContent, sectionHasContent } from '../sections/registry';
import { validateSocialUrl } from '../utils/validation';
import './SectionRenderer.css';

export type SectionVariant =
  | 'editorial'
  | 'cinematic'
  | 'playful'
  | 'terminal'
  | 'scrapbook'
  | 'brutalist';

export interface SectionRendererProps {
  section: IPersonalSection;
  variant: SectionVariant;
  /** Rendered above the section's own heading. */
  header?: ReactNode;
}

function textItem(item: IPersonalSectionItem) {
  return <p className="ov-section-text">{item.body}</p>;
}

function imageItem(item: IPersonalSectionItem) {
  return (
    <figure className="ov-section-figure">
      {item.imageUrl ? <img src={item.imageUrl} alt={item.title || ''} loading="lazy" /> : null}
      {item.body ? <figcaption>{item.body}</figcaption> : null}
    </figure>
  );
}

function timelineItem(item: IPersonalSectionItem) {
  return (
    <div className="ov-section-entry">
      {item.period ? <span className="ov-section-period">{item.period}</span> : null}
      <div className="ov-section-entry-body">
        {item.title ? <h3 className="ov-section-entry-title">{item.title}</h3> : null}
        {item.subtitle ? <p className="ov-section-entry-sub">{item.subtitle}</p> : null}
        {item.body ? <p className="ov-section-text">{item.body}</p> : null}
      </div>
    </div>
  );
}

function roleItem(item: IPersonalSectionItem) {
  const link = item.url ? validateSocialUrl(item.url) : null;
  const titleNode =
    link && link.ok ? (
      <a
        href={link.href}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className="ov-section-link"
      >
        {item.title || link.href}
      </a>
    ) : (
      item.title
    );
  return (
    <div className="ov-section-entry">
      <div className="ov-section-entry-body">
        {item.title || (link && link.ok) ? (
          <h3 className="ov-section-entry-title">{titleNode}</h3>
        ) : null}
        {item.subtitle ? <p className="ov-section-entry-sub">{item.subtitle}</p> : null}
        {item.body ? <p className="ov-section-text">{item.body}</p> : null}
      </div>
      {item.period ? <span className="ov-section-period">{item.period}</span> : null}
    </div>
  );
}

function achievementItem(item: IPersonalSectionItem) {
  return (
    <div className="ov-section-entry">
      <div className="ov-section-entry-body">
        {item.title ? <h3 className="ov-section-entry-title">{item.title}</h3> : null}
        {item.subtitle ? <p className="ov-section-entry-sub">{item.subtitle}</p> : null}
        {item.body ? <p className="ov-section-text">{item.body}</p> : null}
      </div>
      {item.period ? <span className="ov-section-period">{item.period}</span> : null}
    </div>
  );
}

function interestItem(item: IPersonalSectionItem) {
  return (
    <div className="ov-section-chip">
      <span className="ov-section-chip-label">{item.title}</span>
      {item.subtitle || item.body ? (
        <span className="ov-section-chip-value">{item.subtitle || item.body}</span>
      ) : null}
    </div>
  );
}

function mediaItem(item: IPersonalSectionItem) {
  return (
    <div className="ov-section-entry">
      <div className="ov-section-entry-body">
        {item.title ? <h3 className="ov-section-entry-title">{item.title}</h3> : null}
        {item.subtitle ? <p className="ov-section-entry-sub">{item.subtitle}</p> : null}
        {item.body ? <p className="ov-section-text">{item.body}</p> : null}
      </div>
    </div>
  );
}

function renderItem(section: IPersonalSection, item: IPersonalSectionItem) {
  switch (section.kind) {
    case 'text':
      return textItem(item);
    case 'image':
    case 'gallery':
      return imageItem(item);
    case 'timeline':
      return timelineItem(item);
    case 'experience':
    case 'education':
      return roleItem(item);
    case 'achievement':
      return achievementItem(item);
    case 'interest':
      return interestItem(item);
    case 'media':
      return mediaItem(item);
    default:
      return textItem(item);
  }
}

/** The layout a kind's items are drawn in. */
const LAYOUT: Partial<Record<IPersonalSection['kind'], string>> = {
  text: 'stack',
  image: 'grid',
  gallery: 'grid',
  timeline: 'timeline',
  experience: 'stack',
  education: 'stack',
  achievement: 'stack',
  interest: 'chips',
  media: 'stack',
};

export function SectionRenderer({ section, variant, header }: SectionRendererProps) {
  // The empty-section rule, kept in one place.
  if (!sectionHasContent(section)) return null;

  const layout = LAYOUT[section.kind] ?? 'stack';

  return (
    <section
      id={section.id}
      className={`ov-section ov-section--${variant} ov-section--${layout}`}
      data-kind={section.kind}
    >
      {header}
      {section.title ? <h2 className="ov-section-title">{section.title}</h2> : null}
      <div className="ov-section-items">
        {section.items.filter(itemHasContent).map((item) => (
          <div className="ov-section-item" key={item.id}>
            {renderItem(section, item)}
          </div>
        ))}
      </div>
    </section>
  );
}
