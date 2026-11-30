/**
 * Template 03 — OPEN CANVAS
 *
 * Light, loose and playful. A paper page with a soft wash of colour behind
 * it, a portrait card pinned at an angle, a technology cluster, a project
 * collage whose tiles are deliberately different sizes, and a gallery of
 * photographs at slight angles.
 *
 * Motion is bouncy: things arrive with a small rotation and a spring, and
 * the tiles lift when you point at them.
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
import { MaskImage, Reveal, SplitText } from '../animations';
import {
  aboutHasContent,
  personalHasContent,
  projectsHaveContent,
  techHasContent,
} from '../../sections/registry';
import type { IPersonalProject } from '../../../shared/personal-profile-contract';
import type { PersonalTemplateProps } from '../types';
import './open-canvas.css';

const MOTION = 'playful' as const;

/** The generic sections are drawn by the shared renderer, in this template's look. */
const SECTION_VARIANT: SectionVariant = 'playful';

/** The collage deliberately mixes tile widths — wide, tall, then square. */
function projectSize(index: number): string {
  if (index % 3 === 0) return 'oc-project oc-project--wide';
  if (index % 3 === 1) return 'oc-project oc-project--tall';
  return 'oc-project oc-project--square';
}

export function OpenCanvas({ dto, customization, theme, entered }: PersonalTemplateProps) {
  const { profile, personal, contact, about, tech, projects, content } = dto;
  const { appearance, music, sections } = customization;
  const { visible: sectionVisibility, order: sectionOrder, extra: extraSections } = sections;
  const card = customization.identityCard;
  const visibility = appearance.visibility;

  const location = profile.location.formatted ?? profile.location.city ?? '';
  const textBlocks = about.blocks.filter((block) => block.kind === 'text');
  const imageBlocks = about.blocks.filter((block) => block.kind === 'image');

  /* ---- About ----------------------------------------------------------- */
  const aboutSection = sectionVisibility.about && aboutHasContent(about) ? (
    <section className="oc-section" id="about">
      <div className="oc-section-head">
        <SplitText as="h2" text={about.heading} style={MOTION} className="oc-section-title" />
        <Reveal style={MOTION} delay={0.08}>
          <p className="oc-section-note">
            Written for people who will actually read it.
          </p>
        </Reveal>
      </div>

      <div className="oc-about">
        <div className="oc-about-text">
          <Reveal style={MOTION}>
            <p className="oc-about-lead">{about.description}</p>
          </Reveal>

          {textBlocks.map((block, index) => (
            <Reveal key={block.id} style={MOTION} delay={index * 0.08}>
              <p className="oc-about-body">
                {block.heading ? (
                  <strong
                    style={{
                      color: 'var(--ov-fg)',
                      fontWeight: 600,
                      marginRight: 8,
                    }}
                  >
                    {block.heading}
                  </strong>
                ) : null}
                {block.body}
              </p>
            </Reveal>
          ))}
        </div>

        <div className="oc-about-media">
          {imageBlocks.map((block, index) => (
            <Reveal key={block.id} style={MOTION} delay={index * 0.1}>
              <figure>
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
        <dl className="oc-details">
          {about.details.map((detail) => (
            <Reveal key={detail.id} style={MOTION} className="oc-detail">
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
    <section className="oc-section" id="technology">
      <div className="oc-section-head">
        <SplitText
          as="h2"
          text="My toolkit"
          style={MOTION}
          className="oc-section-title"
        />
        <Reveal style={MOTION} delay={0.08}>
          <p className="oc-section-note">
            Gathered over years, used every week.
          </p>
        </Reveal>
      </div>

      <div className="oc-tech">
        {tech.map((item, index) => {
          const Icon = TECHNOLOGY_ICONS[item.icon];
          return (
            <Reveal
              key={item.id}
              style={MOTION}
              delay={index * 0.035}
              className={
                item.proficiency
                  ? 'oc-tech-tile oc-tech-tile--wide'
                  : 'oc-tech-tile'
              }
            >
              {Icon ? (
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              ) : null}
              <span className="oc-tech-name">{item.name}</span>
              {item.proficiency ? (
                <span className="oc-tech-level">{item.proficiency}</span>
              ) : null}
            </Reveal>
          );
        })}
      </div>
    </section>
  ) : null;

  /* ---- Projects -------------------------------------------------------- */
  const projectsSection = sectionVisibility.projects && projectsHaveContent(projects) ? (
    <section className="oc-section" id="projects">
      <div className="oc-section-head">
        <SplitText
          as="h2"
          text="Things I made"
          style={MOTION}
          className="oc-section-title"
        />
        <Reveal style={MOTION} delay={0.08}>
          <p className="oc-section-note">
            Laid out the way I would pin them to a wall.
          </p>
        </Reveal>
      </div>

      <div className="oc-projects">
        {projects.map((project, index) => (
          <CanvasProject key={project.id} project={project} index={index} />
        ))}
      </div>
    </section>
  ) : null;

  /* ---- Personal -------------------------------------------------------- */
  const personalSection = sectionVisibility.personal && personalHasContent(content) ? (
    <section className="oc-section" id="personal">
      <div className="oc-section-head">
        <SplitText
          as="h2"
          text="Elsewhere"
          style={MOTION}
          className="oc-section-title"
        />
        <Reveal style={MOTION} delay={0.08}>
          <p className="oc-section-note">
            Hobbies, records, opinions and a few photographs.
          </p>
        </Reveal>
      </div>

      <div className="oc-personal">
        <div className="oc-collage">
          {content.gallery.map((item, index) => (
            <Reveal key={item.id} style={MOTION} delay={index * 0.07}>
              <figure>
                <img src={item.imageUrl} alt={item.alt} loading="lazy" />
                {item.caption ? (
                  <figcaption>{item.caption}</figcaption>
                ) : null}
              </figure>
            </Reveal>
          ))}
        </div>

        <div className="oc-panels">
          <Reveal style={MOTION} className="oc-panel">
            <h3 className="oc-panel-title">Quotes</h3>
            {content.quotes.map((quote) => (
              <div key={quote.id}>
                <p className="oc-quote">{quote.text}</p>
                {quote.source ? (
                  <p className="oc-quote-source">— {quote.source}</p>
                ) : null}
              </div>
            ))}
          </Reveal>

          <Reveal style={MOTION} delay={0.08} className="oc-panel">
            <h3 className="oc-panel-title">Listening to</h3>
            <div className="oc-track-list">
              <p className="oc-track">
                <span>{content.currentlyListening.title}</span>
                <span>{content.currentlyListening.artist}</span>
              </p>
              {content.favouriteMusic.map((track) => (
                <p className="oc-track" key={track.id}>
                  <span>{track.title}</span>
                  <span>{track.artist}</span>
                </p>
              ))}
            </div>
          </Reveal>

          <Reveal style={MOTION} delay={0.16} className="oc-panel">
            <h3 className="oc-panel-title">Hobbies and facts</h3>
            <div className="oc-hobbies">
              {content.hobbies.map((hobby) => {
                const Icon = TECHNOLOGY_ICONS[hobby.icon ?? ''];
                return (
                  <span className="oc-hobby" key={hobby.id}>
                    {Icon ? (
                      <Icon size={13} strokeWidth={1.9} aria-hidden="true" />
                    ) : null}
                    {hobby.label}
                  </span>
                );
              })}
            </div>
            <ul className="oc-panel-list">
              {content.facts.map((fact) => (
                <li key={fact.id}>{fact.text}</li>
              ))}
            </ul>
          </Reveal>

          {content.favourites.length ? (
            <Reveal style={MOTION} delay={0.24} className="oc-panel">
              <h3 className="oc-panel-title">Favourites</h3>
              <ul className="oc-panel-list">
                {content.favourites.map((favourite) => (
                  <li key={favourite.id}>
                    {favourite.label}
                    {favourite.detail ? (
                      <span style={{ color: 'var(--ov-faint)' }}>
                        {' '}
                        — {favourite.detail}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}
        </div>
      </div>

      {content.sections
        .filter((section) => section.visible)
        .map((section) => (
          <Reveal key={section.id} style={MOTION} className="oc-custom-section">
            <h3 className="oc-custom-title">{section.heading}</h3>
            <p className="oc-custom-body">{section.body}</p>
          </Reveal>
        ))}
    </section>
  ) : null;

  /** The four built-in sections, keyed by the ids the owner orders them with. */
  const builtInSections: Record<string, ReactNode> = {
    about: aboutSection,
    tech: techSection,
    projects: projectsSection,
    personal: personalSection,
  };

  return (
    <div className="oc-root" style={theme.vars}>
      <div className="oc-wash" aria-hidden="true" />

      <div className="oc-content">
        <div className="oc-shell">
          {/* ---- Hero ---------------------------------------------------- */}
                  <header className={`oc-hero${card.enabled ? ' oc-hero--card' : ''}`}>
          {card.enabled ? (
            <div className="oc-hero-card">
              <IdentityCard
                  dto={dto}
                  card={card}
                  variant="playful"
                  theme={theme}
                  entered={entered !== false}
                />
            </div>
          ) : (
            <>
              <div className="oc-hero-main">
                {visibility.username ? (
                  <Reveal style={MOTION} y={6}>
                    <p className="oc-hero-meta" style={{ marginTop: 0 }}>
                      <span className="oc-hero-item">@{dto.meta.username}</span>
                    </p>
                  </Reveal>
                ) : null}

                {visibility.displayName ? (
                  <SplitText
                    as="h1"
                    text={profile.displayName || profile.preferredName || 'Unnamed'}
                    style={MOTION}
                    immediate
                    className="oc-hero-name"
                  />
                ) : null}

                {visibility.status && (personal.status || profile.headline) ? (
                  <Reveal style={MOTION} delay={0.16}>
                    <p className="oc-hero-status">
                      {personal.status || profile.headline}
                    </p>
                  </Reveal>
                ) : null}

                {visibility.badges && personal.badges.length ? (
                  <Reveal style={MOTION} delay={0.22} className="oc-hero-badges">
                    <BadgeList badges={personal.badges} size={19} gap={7} />
                  </Reveal>
                ) : null}

                {visibility.location || visibility.views || visibility.uid ? (
                  <Reveal style={MOTION} delay={0.28}>
                    <p className="oc-hero-meta">
                      {visibility.location && location ? (
                        <span className="oc-hero-item">
                          <MapPin size={12} strokeWidth={2} aria-hidden="true" />
                          {location}
                        </span>
                      ) : null}
                      {visibility.views && !personal.stats.hideViews ? (
                        <span className="oc-hero-item">
                          <Eye size={12} strokeWidth={2} aria-hidden="true" />
                          {personal.stats.views.toLocaleString('en-US')} views
                        </span>
                      ) : null}
                      {visibility.uid && personal.stats.uid ? (
                        <span className="oc-hero-item">UID {personal.stats.uid}</span>
                      ) : null}
                    </p>
                  </Reveal>
                ) : null}

                {visibility.socials && contact.socialLinks.length ? (
                  <Reveal style={MOTION} delay={0.34} className="oc-hero-socials">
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
                              color: 'var(--ov-fg)',
                              fontSize: 13.5,
                              fontWeight: 500,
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
              </div>

              {visibility.avatar ? (
                <Reveal style={MOTION} delay={0.12}>
                  <figure className="oc-portrait">
                    <Avatar
                      src={profile.profilePhoto || undefined}
                      alt={`${profile.displayName} portrait`}
                      initials={profile.initials}
                      fill
                      initialsSize="24cqw"
                      radius={0}
                      tone={theme.vars['--ov-fg'] as string}
                    />
                    {profile.bio ? (
                      <figcaption className="oc-portrait-tag">{profile.bio}</figcaption>
                    ) : null}
                  </figure>
                </Reveal>
              ) : null}
          
            </>
          )}
        </header>

          {/* ---- Sections, in the owner's order --------------------------- */}
          {sectionOrder.map((id) => {
            const extra = extraSections.find((entry) => entry.id === id);
            if (extra) {
              return <SectionRenderer key={id} section={extra} variant={SECTION_VARIANT} />;
            }
            const node = builtInSections[id];
            return node ? <Fragment key={id}>{node}</Fragment> : null;
          })}

          <footer className="oc-footer">
            <span>
              {profile.displayName || profile.preferredName} — @{dto.meta.username}
            </span>
            <span>OneVue Personal User</span>
          </footer>
        </div>
      </div>

      {visibility.music && music.enabled && music.trackUrl ? (
        <div className="oc-music">
          <MusicControl variant="row" title={music.title} artist={music.artist} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * One project, as a pinned tile
 * ---------------------------------------------------------------------- */

function CanvasProject({ project, index }: { project: IPersonalProject; index: number }) {
  return (
    <Reveal style={MOTION} className={projectSize(index)}>
      {project.coverImage ? (
        <MaskImage
          src={project.coverImage}
          alt={`${project.title} cover`}
          style={MOTION}
          className="oc-project-media"
        />
      ) : null}
      <div className="oc-project-body">
        <p className="oc-project-index">
          {String(index + 1).padStart(2, '0')}
          {project.featured ? ' · featured' : ''}
        </p>
        <h3 className="oc-project-title">{project.title}</h3>
        <p className="oc-project-summary">{project.summary}</p>
        {project.tech.length ? (
          <p className="oc-project-tags">
            {project.tech.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </p>
        ) : null}
        {project.repoUrl || project.liveUrl ? (
          <p className="oc-project-links">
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
    </Reveal>
  );
}
