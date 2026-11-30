/**
 * Template 02 — NIGHT SHIFT
 *
 * Cinematic and immersive. A full-screen hero where the owner's media shows
 * through, oversized serif italics, a story told in long paragraphs, three
 * strips of technology that move at different speeds, and project films that
 * unfold as they are scrolled past.
 *
 * Motion is slow and atmospheric: things fade in from further away, images
 * resolve out of a blur, and the scroll carries a progress line.
 */

import { Fragment, type ReactNode } from 'react';
import { Eye, MapPin } from 'lucide-react';
import { Avatar } from '../../components/Avatar';
import { IdentityCard } from '../../components/IdentityCard';
import { BadgeList } from '../../components/BadgeList';
import { BrandIcon } from '../../components/BrandIcon';
import { MusicControl } from '../../components/MusicControl';
import { SectionRenderer, type SectionVariant } from '../../components/SectionRenderer';
import {
  aboutHasContent,
  personalHasContent,
  projectsHaveContent,
  techHasContent,
} from '../../sections/registry';
import { TECHNOLOGY_ICONS } from '../../data/technology-catalog';
import {
  MaskImage,
  Parallax,
  Reveal,
  ScrollProgress,
  SplitText,
} from '../animations';
import type {
  IPersonalProject,
  IPersonalTechnology,
} from '../../../shared/personal-profile-contract';
import type { PersonalTemplateProps } from '../types';
import './night-shift.css';

const MOTION = 'cinematic' as const;

/** The look the generic sections wear when they land in this template. */
const SECTION_VARIANT: SectionVariant = 'cinematic';

/** Split the technology list into three strips that move at different speeds. */
function strips(tech: IPersonalTechnology[]): IPersonalTechnology[][] {
  const rows: IPersonalTechnology[][] = [[], [], []];
  tech.forEach((item, index) => rows[index % rows.length].push(item));
  return rows.filter((row) => row.length > 0);
}

export function NightShift({ dto, customization, theme, entered }: PersonalTemplateProps) {
  const { profile, personal, contact, about, tech, projects, content } = dto;
  const { appearance, music, sections } = customization;
  const card = customization.identityCard;
  const visibility = appearance.visibility;
  const sectionVisibility = sections.visible;
  const sectionOrder = sections.order;
  const extraSections = sections.extra;

  const location = profile.location.formatted ?? profile.location.city ?? '';
  const techStrips = strips(tech);

  /* ---- About -------------------------------------------------------- */
  const aboutSection = sectionVisibility.about && aboutHasContent(about) ? (
    <section className="ns-section" id="about">
      <div className="ns-section-head">
        <SplitText as="h2" text={about.heading} style={MOTION} className="ns-section-title" />
        <Reveal style={MOTION} delay={0.1}>
          <p className="ns-section-note">
            Long-form, because some things do not fit in a sentence.
          </p>
        </Reveal>
      </div>

      <div className="ns-about">
        <div className="ns-prose">
          <Reveal style={MOTION}>
            <p className="ns-prose-lead">{about.description}</p>
          </Reveal>

          {about.blocks
            .filter((block) => block.kind === 'text')
            .map((block, index) => (
              <Reveal key={block.id} style={MOTION} delay={index * 0.12}>
                <p className={block.heading ? '' : undefined}>
                  {block.heading ? (
                    <strong
                      style={{ color: 'var(--ov-fg)', fontWeight: 500 }}
                    >
                      {block.heading}.{' '}
                    </strong>
                  ) : null}
                  {block.body}
                </p>
              </Reveal>
            ))}
        </div>

        <div>
          {about.blocks
            .filter((block) => block.kind === 'image')
            .map((block) => (
              <Reveal key={block.id} style={MOTION}>
                <Parallax distance={0.07}>
                  <figure className="ns-about-figure">
                    <img
                      src={block.imageUrl ?? ''}
                      alt={block.alt ?? ''}
                      loading="lazy"
                      style={{ width: '100%', height: 'auto' }}
                    />
                    {block.caption ? (
                      <figcaption>{block.caption}</figcaption>
                    ) : null}
                  </figure>
                </Parallax>
              </Reveal>
            ))}

          {about.details.length ? (
            <dl className="ns-details" style={{ marginTop: 28 }}>
              {about.details.map((detail) => (
                <div className="ns-detail" key={detail.id}>
                  <dt>{detail.label}</dt>
                  <dd>{detail.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  ) : null;

  /* ---- Technology ---------------------------------------------------- */
  const techSection = sectionVisibility.tech && techHasContent(tech) ? (
    <section className="ns-section" id="technology">
      <div className="ns-section-head">
        <SplitText
          as="h2"
          text="What I reach for"
          style={MOTION}
          className="ns-section-title"
        />
        <Reveal style={MOTION} delay={0.1}>
          <p className="ns-section-note">
            Everything here is on the machine right now.
          </p>
        </Reveal>
      </div>

      <div className="ns-strips">
        {techStrips.map((row, rowIndex) => (
          <div
            className={`ns-strip${rowIndex % 2 === 1 ? ' ns-strip--reverse' : ''}`}
            key={`strip-${rowIndex}`}
            style={
              {
                '--strip-duration': `${34 + rowIndex * 13}s`,
              } as React.CSSProperties
            }
          >
            <div className="ns-strip-track">
              {[0, 1].map((copy) => (
                <div
                  className={copy === 1 ? 'ns-strip-dupe' : undefined}
                  key={`copy-${copy}`}
                  style={{ display: 'contents' }}
                >
                  {row.map((item) => {
                    const Icon = TECHNOLOGY_ICONS[item.icon];
                    return (
                      <span className="ns-strip-item" key={`${copy}-${item.id}`}>
                        {Icon ? (
                          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                        ) : null}
                        {item.name}
                        {item.proficiency ? (
                          <span>{item.proficiency}</span>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <ul className="ns-tech-list">
        {tech.map((item) => {
          const Icon = TECHNOLOGY_ICONS[item.icon];
          return (
            <li className="ns-tech-item" key={item.id}>
              {Icon ? <Icon size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
              {item.name}
            </li>
          );
        })}
      </ul>
    </section>
  ) : null;

  /* ---- Projects ------------------------------------------------------ */
  const projectsSection =
    sectionVisibility.projects && projectsHaveContent(projects) ? (
      <section className="ns-section" id="projects">
        <div className="ns-section-head">
          <SplitText
            as="h2"
            text="Things I made"
            style={MOTION}
            className="ns-section-title"
          />
          <Reveal style={MOTION} delay={0.1}>
            <p className="ns-section-note">
              Each one is still running, which is the only qualification
              I trust.
            </p>
          </Reveal>
        </div>

        {projects.map((project, index) => (
          <NightProject key={project.id} project={project} index={index} />
        ))}
      </section>
    ) : null;

  /* ---- Personal ------------------------------------------------------ */
  const personalSection = sectionVisibility.personal && personalHasContent(content) ? (
    <section className="ns-section" id="personal">
      <div className="ns-section-head">
        <SplitText
          as="h2"
          text="After hours"
          style={MOTION}
          className="ns-section-title"
        />
        <Reveal style={MOTION} delay={0.1}>
          <p className="ns-section-note">
            The hours that do not belong to work.
          </p>
        </Reveal>
      </div>

      <div className="ns-personal">
        <div>
          <Reveal style={MOTION}>
            <div className="ns-listening">
              <p className="ns-listening-label">Currently listening</p>
              <p className="ns-listening-title">
                {content.currentlyListening.title}
              </p>
              <p className="ns-listening-artist">
                {content.currentlyListening.artist}
              </p>
            </div>
          </Reveal>

          <Reveal style={MOTION} delay={0.1}>
            <div className="ns-track-list">
              {content.favouriteMusic.map((track) => (
                <p className="ns-track" key={track.id}>
                  <span>{track.title}</span>
                  <span>{track.artist}</span>
                </p>
              ))}
            </div>
          </Reveal>

          <Reveal style={MOTION} delay={0.16}>
            <div className="ns-hobbies">
              {content.hobbies.map((hobby) => {
                const Icon = TECHNOLOGY_ICONS[hobby.icon ?? ''];
                return (
                  <span className="ns-hobby" key={hobby.id}>
                    {Icon ? (
                      <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
                    ) : null}
                    {hobby.label}
                  </span>
                );
              })}
            </div>
          </Reveal>

          {content.gallery.length ? (
            <Reveal style={MOTION} delay={0.22}>
              <div className="ns-gallery">
                {content.gallery.map((item) => (
                  <figure key={item.id}>
                    <img
                      src={item.imageUrl}
                      alt={item.alt}
                      loading="lazy"
                    />
                    {item.caption ? (
                      <figcaption>{item.caption}</figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            </Reveal>
          ) : null}
        </div>

        <div>
          <div className="ns-quotes">
            {content.quotes.map((quote, index) => (
              <Reveal key={quote.id} style={MOTION} delay={index * 0.14}>
                <p className="ns-quote">{quote.text}</p>
                {quote.source ? (
                  <p className="ns-quote-source">— {quote.source}</p>
                ) : null}
              </Reveal>
            ))}
          </div>

          <Reveal style={MOTION} delay={0.2}>
            <div className="ns-facts">
              {content.facts.map((fact) => (
                <p className="ns-fact" key={fact.id}>
                  {fact.text}
                </p>
              ))}
            </div>
          </Reveal>

          {content.favourites.length ? (
            <Reveal style={MOTION} delay={0.26}>
              <div className="ns-track-list" style={{ marginTop: 34 }}>
                {content.favourites.map((favourite) => (
                  <p className="ns-track" key={favourite.id}>
                    <span>{favourite.label}</span>
                    <span>{favourite.detail}</span>
                  </p>
                ))}
              </div>
            </Reveal>
          ) : null}
        </div>
      </div>

      {content.sections
        .filter((section) => section.visible)
        .map((section) => (
          <Reveal key={section.id} style={MOTION} className="ns-custom-section">
            <h3 className="ns-custom-title">{section.heading}</h3>
            <p className="ns-custom-body">{section.body}</p>
          </Reveal>
        ))}
    </section>
  ) : null;

  /** The four built-in sections, keyed by the ids the order list uses. */
  const builtInSections: Record<string, ReactNode> = {
    about: aboutSection,
    tech: techSection,
    projects: projectsSection,
    personal: personalSection,
  };

  return (
    <div className="ns-root" style={theme.vars}>
      <div className="ns-beam" aria-hidden="true" />
      <div className="ns-vignette" aria-hidden="true" />
      <ScrollProgress className="ns-progress" />

      <div className="ns-content">
        <div className="ns-shell">
          {/* ---- Hero ---------------------------------------------------- */}
                  <header className={`ns-hero${card.enabled ? ' ns-hero--card' : ''}`}>
          {card.enabled ? (
            <div className="ns-hero-card">
              <IdentityCard
                  dto={dto}
                  card={card}
                  variant="cinematic"
                  theme={theme}
                  entered={entered !== false}
                />
            </div>
          ) : (
            <>
              <div className="ns-hero-top">
                {visibility.username ? (
                  <span className="ns-hero-handle">@{dto.meta.username}</span>
                ) : (
                  <span />
                )}
                <span style={{ display: 'flex', gap: 22, flexWrap: 'wrap' }}>
                  {visibility.location && location ? (
                    <span className="ns-hero-item">
                      <MapPin size={11} strokeWidth={2} aria-hidden="true" />
                      {location}
                    </span>
                  ) : null}
                  {visibility.views && !personal.stats.hideViews ? (
                    <span className="ns-hero-item">
                      <Eye size={11} strokeWidth={2} aria-hidden="true" />
                      {personal.stats.views.toLocaleString('en-US')} views
                    </span>
                  ) : null}
                </span>
              </div>

              <div className="ns-hero-bottom">
                <div>
                  {visibility.displayName ? (
                    <SplitText
                      as="h1"
                      text={profile.displayName || profile.preferredName || 'Unnamed'}
                      style={MOTION}
                      immediate
                      className="ns-hero-name"
                    />
                  ) : null}

                  {visibility.badges && personal.badges.length ? (
                    <Reveal style={MOTION} delay={0.3} className="ns-hero-badges">
                      <BadgeList badges={personal.badges} size={19} gap={7} />
                    </Reveal>
                  ) : null}
                </div>

                <div className="ns-hero-side">
                  {visibility.avatar ? (
                    <Reveal style={MOTION} delay={0.2}>
                      <Avatar
                        src={profile.profilePhoto || undefined}
                        alt={`${profile.displayName} portrait`}
                        initials={profile.initials}
                        size={Math.min(appearance.avatarSize, 96)}
                        radius={appearance.avatarRadius}
                        tone={theme.vars['--ov-fg'] as string}
                      />
                    </Reveal>
                  ) : null}

                  {visibility.status && (personal.status || profile.headline) ? (
                    <Reveal style={MOTION} delay={0.26}>
                      <p className="ns-hero-status">
                        {personal.status || profile.headline}
                      </p>
                    </Reveal>
                  ) : null}

                  {visibility.socials && contact.socialLinks.length ? (
                    <Reveal style={MOTION} delay={0.32}>
                      <ul
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '16px',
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
                              <BrandIcon platform={link.platform} size={14} />
                              {link.username ?? link.platform}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </Reveal>
                  ) : null}
                </div>
              </div>

            
            </>
          )}

          <span className="ns-hero-cue" aria-hidden="true">
            Scroll
          </span>
        </header>

          {/* ---- Sections, in the order the owner chose --------------- */}
          {sectionOrder.map((id) => {
            const extra = extraSections.find((entry) => entry.id === id);
            if (extra) {
              return (
                <SectionRenderer key={id} section={extra} variant={SECTION_VARIANT} />
              );
            }
            const node = builtInSections[id];
            return node ? <Fragment key={id}>{node}</Fragment> : null;
          })}

          {/* ---- Footer ----------------------------------------------------- */}
          <footer className="ns-footer">
            <span>
              {profile.displayName || profile.preferredName} — @{dto.meta.username}
            </span>
            <span>OneVue Personal User</span>
          </footer>
        </div>
      </div>

      {visibility.music && music.enabled && music.trackUrl ? (
        <div className="ns-music">
          <MusicControl variant="capsule" title={music.title} artist={music.artist} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * One project, treated as a short film
 * ---------------------------------------------------------------------- */

function NightProject({ project, index }: { project: IPersonalProject; index: number }) {
  return (
    <Reveal style={MOTION} className="ns-project">
      {project.coverImage ? (
        <MaskImage
          src={project.coverImage}
          alt={`${project.title} cover`}
          style={MOTION}
          className="ns-project-figure"
        />
      ) : null}

      <div className="ns-project-caption">
        <div>
          <p className="ns-project-index">
            {String(index + 1).padStart(2, '0')}
          </p>
          <h3 className="ns-project-title">{project.title}</h3>
          <p className="ns-project-summary">{project.summary}</p>
        </div>

        <div>
          {project.description ? (
            <p className="ns-project-desc">{project.description}</p>
          ) : null}
          {project.tech.length ? (
            <p className="ns-project-tags">
              {project.tech.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </p>
          ) : null}
          {project.repoUrl || project.liveUrl ? (
            <p className="ns-project-links">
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
      </div>
    </Reveal>
  );
}
