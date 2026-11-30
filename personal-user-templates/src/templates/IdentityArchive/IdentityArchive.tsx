/**
 * Template 01 — IDENTITY ARCHIVE
 *
 * An editorial catalogue of a person. The page is structured like a record:
 * a typographic masthead, an index column that says what the page holds,
 * grouped technology entries, and a numbered project archive whose layouts
 * deliberately vary — a wide lead entry, then alternating rows, then a
 * text-only entry.
 *
 * Motion is editorial: word-by-word reveals that arrive in a tight stagger,
 * rules that draw themselves, and images revealed from the bottom edge.
 */

import { Fragment, type ReactNode } from 'react';
import { Eye, MapPin } from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { IdentityCard } from '../../components/IdentityCard';
import { BadgeList } from '../../components/BadgeList';
import { BrandIcon } from '../../components/BrandIcon';
import { MusicControl } from '../../components/MusicControl';
import { SectionRenderer, type SectionVariant } from '../../components/SectionRenderer';
import { TECHNOLOGY_ICONS } from '../../data/technology-catalog';
import {
  Divider,
  MaskImage,
  Reveal,
  ScrollProgress,
  SplitText,
} from '../animations';
import {
  SECTION_KINDS,
  aboutHasContent,
  personalHasContent,
  projectsHaveContent,
  sectionHasContent,
  techHasContent,
} from '../../sections/registry';
import type { PersonalTemplateProps } from '../types';
import type {
  IPersonalAbout,
  IPersonalContent,
  IPersonalProject,
  IPersonalSections,
  IPersonalTechnology,
} from '../../../shared/personal-profile-contract';
import './identity-archive.css';

const MOTION = 'editorial' as const;

/** The look the generic sections take in this template. */
const SECTION_VARIANT: SectionVariant = 'editorial';

/** The sections the index column lists, in page order. */
function indexEntries(
  sections: IPersonalSections,
  about: IPersonalAbout,
  tech: IPersonalTechnology[],
  projects: IPersonalProject[],
  content: IPersonalContent,
): { id: string; label: string }[] {
  const visible = sections.visible;
  const entries: { id: string; label: string }[] = [];
  sections.order.forEach((id) => {
    if (id === 'about' && visible.about && aboutHasContent(about)) {
      entries.push({ id: 'about', label: 'About' });
    } else if (id === 'tech' && visible.tech && techHasContent(tech)) {
      entries.push({ id: 'technology', label: 'Technology' });
    } else if (id === 'projects' && visible.projects && projectsHaveContent(projects)) {
      entries.push({ id: 'projects', label: 'Projects' });
    } else if (id === 'personal' && visible.personal && personalHasContent(content)) {
      entries.push({ id: 'personal', label: 'Personal' });
    } else {
      const extra = sections.extra.find((entry) => entry.id === id);
      if (extra && sectionHasContent(extra)) {
        entries.push({
          id: extra.id,
          label: extra.title.trim() || SECTION_KINDS[extra.kind].label,
        });
      }
    }
  });
  return entries;
}

/** Group the technology list by category, keeping the first-seen order. */
function groupTechnology(tech: IPersonalTechnology[]): [string, IPersonalTechnology[]][] {
  const groups = new Map<string, IPersonalTechnology[]>();
  tech.forEach((item) => {
    const list = groups.get(item.category) ?? [];
    list.push(item);
    groups.set(item.category, list);
  });
  return Array.from(groups.entries());
}

/** The project archive varies its layout: a wide lead, alternating rows, and
 *  every third entry set as text only. */
function projectLayout(index: number, featured: boolean): string {
  if (featured) return 'ia-project ia-project--featured';
  if (index % 3 === 2) return 'ia-project ia-project--text';
  return index % 2 === 0
    ? 'ia-project ia-project--split'
    : 'ia-project ia-project--split';
}

export function IdentityArchive({ dto, customization, theme, entered }: PersonalTemplateProps) {
  const { profile, personal, contact, about, tech, projects, content } = dto;
  const { appearance, music, sections } = customization;
  const card = customization.identityCard;
  const visibility = appearance.visibility;
  const sectionVisibility = sections.visible;
  const sectionOrder = sections.order;
  const extraSections = sections.extra;

  const entries = indexEntries(sections, about, tech, projects, content);
  const techGroups = groupTechnology(tech);
  const location = profile.location.formatted ?? profile.location.city ?? '';

  /* ---- About ----------------------------------------------------------- */
  const aboutSection = sectionVisibility.about && aboutHasContent(about) ? (
    <section className="ia-section" id="about">
      <div className="ia-section-head">
        <SplitText as="h2" text={about.heading} style={MOTION} className="ia-section-title" />
        <Reveal style={MOTION}>
          <p className="ia-section-lede">{about.description}</p>
        </Reveal>
      </div>

      <Divider style={MOTION} className="ia-rule" />

      <div className="ia-blocks" style={{ marginTop: 'clamp(34px, 5vh, 58px)' }}>
        <div className="ia-block-column">
          {about.blocks
            .filter((block) => block.kind === 'text')
            .map((block, index) => (
              <Reveal key={block.id} style={MOTION} delay={index * 0.06}>
                <div className="ia-block-text">
                  {block.heading ? (
                    <h3 className="ia-block-heading">{block.heading}</h3>
                  ) : null}
                  <p className="ia-block-body">{block.body}</p>
                </div>
              </Reveal>
            ))}
        </div>

        <div className="ia-block-column">
          {about.blocks
            .filter((block) => block.kind === 'image')
            .map((block, index) => (
              <Reveal key={block.id} style={MOTION} delay={index * 0.08}>
                <figure className="ia-figure">
                  <img
                    src={block.imageUrl ?? ''}
                    alt={block.alt ?? ''}
                    loading="lazy"
                  />
                  {block.caption ? (
                    <figcaption>{block.caption}</figcaption>
                  ) : null}
                </figure>
              </Reveal>
            ))}
        </div>
      </div>

      {about.details.length ? (
        <dl className="ia-details">
          {about.details.map((detail) => (
            <Reveal key={detail.id} style={MOTION} className="ia-detail">
              <dt>{detail.label}</dt>
              <dd>{detail.value}</dd>
            </Reveal>
          ))}
        </dl>
      ) : null}
    </section>
  ) : null;

  /* ---- Technology ------------------------------------------------------ */
  const techSection = sectionVisibility.tech && techHasContent(tech) ? (
    <section className="ia-section" id="technology">
      <div className="ia-section-head">
        <SplitText
          as="h2"
          text="What I work with"
          style={MOTION}
          className="ia-section-title"
        />
        <Reveal style={MOTION}>
          <p className="ia-section-lede">
            Grouped by what the tool is for, not by how new it is.
          </p>
        </Reveal>
      </div>

      {techGroups.map(([category, items]) => (
        <Reveal key={category} style={MOTION} className="ia-tech-group">
          <p className="ia-tech-category">{category}</p>
          <ul className="ia-tech-items">
            {items.map((item) => {
              const Icon = TECHNOLOGY_ICONS[item.icon];
              return (
                <li className="ia-tech-item" key={item.id}>
                  {Icon ? <Icon size={15} strokeWidth={1.8} aria-hidden="true" /> : null}
                  {item.name}
                  {item.proficiency ? (
                    <span className="ia-tech-level">{item.proficiency}</span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Reveal>
      ))}
    </section>
  ) : null;

  /* ---- Projects -------------------------------------------------------- */
  const projectsSection = sectionVisibility.projects && projectsHaveContent(projects) ? (
    <section className="ia-section" id="projects">
      <div className="ia-section-head">
        <SplitText
          as="h2"
          text="Selected work"
          style={MOTION}
          className="ia-section-title"
        />
        <Reveal style={MOTION}>
          <p className="ia-section-lede">
            A short record of things that exist and are still working.
          </p>
        </Reveal>
      </div>

      {projects.map((project, index) => (
        <ProjectEntry
          key={project.id}
          project={project}
          index={index}
          style={MOTION}
        />
      ))}
    </section>
  ) : null;

  /* ---- Personal -------------------------------------------------------- */
  const personalSection = sectionVisibility.personal && personalHasContent(content) ? (
    <section className="ia-section" id="personal">
      <div className="ia-section-head">
        <SplitText
          as="h2"
          text="Off the clock"
          style={MOTION}
          className="ia-section-title"
        />
        <Reveal style={MOTION}>
          <p className="ia-section-lede">
            The parts of a person that do not fit on a résumé.
          </p>
        </Reveal>
      </div>

      <div className="ia-personal-grid">
        <Reveal style={MOTION} className="ia-panel">
          <p className="ia-panel-title">Quotes</p>
          {content.quotes.map((quote) => (
            <div key={quote.id}>
              <p className="ia-quote">{quote.text}</p>
              {quote.source ? (
                <p className="ia-quote-source">— {quote.source}</p>
              ) : null}
            </div>
          ))}
        </Reveal>

        <Reveal style={MOTION} className="ia-panel" delay={0.06}>
          <p className="ia-panel-title">Hobbies</p>
          <ul className="ia-plain-list">
            {content.hobbies.map((hobby) => (
              <li key={hobby.id}>{hobby.label}</li>
            ))}
          </ul>
        </Reveal>

        <Reveal style={MOTION} className="ia-panel" delay={0.12}>
          <p className="ia-panel-title">Listening to</p>
          <p className="ia-track" style={{ borderBottom: '1px solid var(--ov-border)' }}>
            <span>{content.currentlyListening.title}</span>
            <span>{content.currentlyListening.artist}</span>
          </p>
          <div className="ia-track-list" style={{ marginTop: 12 }}>
            {content.favouriteMusic.map((track) => (
              <p className="ia-track" key={track.id}>
                <span>{track.title}</span>
                <span>{track.artist}</span>
              </p>
            ))}
          </div>
        </Reveal>

        <Reveal style={MOTION} className="ia-panel" delay={0.18}>
          <p className="ia-panel-title">Facts</p>
          <ul className="ia-plain-list">
            {content.facts.map((fact) => (
              <li key={fact.id}>{fact.text}</li>
            ))}
          </ul>
        </Reveal>

        <Reveal style={MOTION} className="ia-panel" delay={0.24}>
          <p className="ia-panel-title">Favourites</p>
          <ul className="ia-plain-list">
            {content.favourites.map((favourite) => (
              <li key={favourite.id}>
                {favourite.label}
                {favourite.detail ? (
                  <span style={{ color: 'var(--ov-faint)', marginLeft: 8, fontSize: 12 }}>
                    {favourite.detail}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </Reveal>

        {content.gallery.length ? (
          <Reveal style={MOTION} className="ia-panel ia-panel--wide" delay={0.3}>
            <p className="ia-panel-title">Photographs</p>
            <div className="ia-gallery">
              {content.gallery.map((item) => (
                <figure key={item.id}>
                  <img src={item.imageUrl} alt={item.alt} loading="lazy" />
                  {item.caption ? (
                    <figcaption>{item.caption}</figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          </Reveal>
        ) : null}
      </div>

      {content.sections
        .filter((section) => section.visible)
        .map((section) => (
          <Reveal key={section.id} style={MOTION} className="ia-custom-section">
            <h3 className="ia-custom-title">{section.heading}</h3>
            <p className="ia-custom-body">{section.body}</p>
          </Reveal>
        ))}
    </section>
  ) : null;

  /** The built-in sections, keyed by the id the owner orders them under. */
  const builtInSections: Record<string, ReactNode> = {
    about: aboutSection,
    tech: techSection,
    projects: projectsSection,
    personal: personalSection,
  };

  return (
    <div className="ia-root" style={theme.vars}>
      <ScrollProgress className="ia-progress" />

      <div className="ia-content">
        <div className="ia-shell">
        {/* ---- Hero -------------------------------------------------------- */}
                <header className={`ia-hero${card.enabled ? ' ia-hero--card' : ''}`}>
          {card.enabled ? (
            <>
              <div className="ia-hero-main">
                <Reveal style={MOTION} y={8}>
                  <p className="ia-hero-index">Index 001 — Profile</p>
                </Reveal>
                <IdentityCard
                  dto={dto}
                  card={card}
                  variant="editorial"
                  theme={theme}
                  entered={entered !== false}
                />
              </div>

              <aside className="ia-hero-side">
                <nav className="ia-index" aria-label="Sections">
                  {entries.map((entry, index) => (
                    <a className="ia-index-row" key={entry.id} href={`#${entry.id}`}>
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <span>{entry.label}</span>
                    </a>
                  ))}
                </nav>
              </aside>
            </>
          ) : (
            <>
            <div className="ia-hero-main">
              <Reveal style={MOTION} y={8}>
                <p className="ia-hero-index">Index 001 — Profile</p>
              </Reveal>

              {visibility.displayName ? (
                <SplitText
                  as="h1"
                  text={profile.displayName || profile.preferredName || 'Unnamed'}
                  style={MOTION}
                  immediate
                  className="ia-hero-name"
                />
              ) : null}

              {visibility.badges && personal.badges.length ? (
                <Reveal style={MOTION} className="ia-hero-badges" delay={0.18}>
                  <BadgeList badges={personal.badges} size={20} gap={7} />
                </Reveal>
              ) : null}

              {visibility.status && (personal.status || profile.headline) ? (
                <Reveal style={MOTION} delay={0.24}>
                  <p className="ia-hero-status">
                    {personal.status || profile.headline}
                  </p>
                </Reveal>
              ) : null}

              {visibility.location || visibility.views || visibility.uid ? (
                <Reveal style={MOTION} delay={0.3}>
                  <p className="ia-hero-meta">
                    {visibility.location && location ? (
                      <span className="ia-meta-item">
                        <MapPin size={12} strokeWidth={2} aria-hidden="true" />
                        {location}
                      </span>
                    ) : null}
                    {visibility.views && !personal.stats.hideViews ? (
                      <span className="ia-meta-item">
                        <Eye size={12} strokeWidth={2} aria-hidden="true" />
                        {personal.stats.views.toLocaleString('en-US')} views
                      </span>
                    ) : null}
                    {visibility.uid && personal.stats.uid ? (
                      <span className="ia-meta-item">UID {personal.stats.uid}</span>
                    ) : null}
                  </p>
                </Reveal>
              ) : null}
            </div>

            <aside className="ia-hero-side">
              {visibility.avatar ? (
                <Reveal style={MOTION} className="ia-portrait" delay={0.12}>
                  <Avatar
                    src={profile.profilePhoto || undefined}
                    alt={`${profile.displayName} portrait`}
                    initials={profile.initials}
                    size={Math.min(appearance.avatarSize, 108)}
                    radius={appearance.avatarRadius}
                    tone={theme.vars['--ov-fg'] as string}
                  />
                </Reveal>
              ) : null}

              <nav className="ia-index" aria-label="Sections">
                {entries.map((entry, index) => (
                  <a className="ia-index-row" key={entry.id} href={`#${entry.id}`}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <span>{entry.label}</span>
                  </a>
                ))}
              </nav>

              {visibility.socials && contact.socialLinks.length ? (
                <Reveal style={MOTION} className="ia-hero-socials" delay={0.36}>
                  <ul
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '14px',
                      listStyle: 'none',
                      margin: 0,
                      padding: 0,
                    }}
                  >
                    {contact.socialLinks.map((link) => (
                      <li key={link.id}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            color: 'var(--ov-muted)',
                            fontSize: 13,
                            textDecoration: 'none',
                          }}
                        >
                          <BrandIcon platform={link.platform} size={15} />
                          {link.username ?? link.platform}
                        </a>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ) : null}
            </aside>
        
            </>
          )}
        </header>

        {/* ---- Sections ---------------------------------------------------- */}
        {sectionOrder.map((id) => {
          const extra = extraSections.find((entry) => entry.id === id);
          if (extra) {
            return <SectionRenderer key={id} section={extra} variant={SECTION_VARIANT} />;
          }
          const node = builtInSections[id];
          return node ? <Fragment key={id}>{node}</Fragment> : null;
        })}

        {/* ---- Footer ------------------------------------------------------ */}
        <footer className="ia-footer">
          <span>
            {profile.displayName || profile.preferredName} — @{dto.meta.username}
          </span>
          <span>
            {personal.stats.uid ? `UID ${personal.stats.uid}` : 'OneVue Personal User'}
          </span>
        </footer>
        </div>
      </div>

      {visibility.music && music.enabled && music.trackUrl ? (
        <div className="ia-music">
          <MusicControl variant="pill" title={music.title} artist={music.artist} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * One entry in the project archive
 * ---------------------------------------------------------------------- */

function ProjectEntry({
  project,
  index,
  style,
}: {
  project: IPersonalProject;
  index: number;
  style: 'editorial';
}) {
  const figure = project.coverImage ? (
    <MaskImage
      src={project.coverImage}
      alt={`${project.title} cover`}
      style={style}
      className="ia-project-figure"
    />
  ) : null;

  const body = (
    <div>
      <p className="ia-project-index">
        {String(index + 1).padStart(2, '0')} — {project.featured ? 'Lead entry' : 'Entry'}
      </p>
      <h3 className="ia-project-title">{project.title}</h3>
      <p className="ia-project-summary">{project.summary}</p>
      {project.description ? (
        <p className="ia-project-desc">{project.description}</p>
      ) : null}
      {project.tech.length ? (
        <p className="ia-project-tags">
          {project.tech.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </p>
      ) : null}
      {project.repoUrl || project.liveUrl ? (
        <p className="ia-project-links">
          {project.repoUrl ? (
            <a href={project.repoUrl} target="_blank" rel="nofollow noopener noreferrer">
              Source
            </a>
          ) : null}
          {project.liveUrl ? (
            <a href={project.liveUrl} target="_blank" rel="nofollow noopener noreferrer">
              Visit
            </a>
          ) : null}
        </p>
      ) : null}
    </div>
  );

  return (
    <Reveal style={style} className={projectLayout(index, project.featured)}>
      {figure}
      {body}
    </Reveal>
  );
}
