/**
 * Template 05 — SCRAPBOOK
 *
 * Somebody's own corner of the internet. Warm paper, photographs at slight
 * angles, things torn out and pinned down, handwriting next to clean type.
 *
 * It is deliberately not a portfolio: nothing here is aligned to a grid it
 * did not choose, the images are the point, and the page is allowed to be a
 * little untidy. The restraint is in the type and the paper, not in the
 * arrangement — the composition is lively but always readable.
 *
 * Motion is organic. Things settle in with a small rotation rather than
 * sliding, photographs are uncovered from underneath, and nothing bounces.
 */

import { Fragment, type ReactNode } from 'react';
import { MusicControl } from '../../components/MusicControl';
import { IdentityCard } from '../../components/IdentityCard';
import { SectionRenderer, type SectionVariant } from '../../components/SectionRenderer';
import { TECHNOLOGY_ICONS } from '../../data/technology-catalog';
import { MaskImage, Reveal, ScrollProgress, SplitText } from '../animations';
import {
  aboutHasContent,
  personalHasContent,
  projectsHaveContent,
  techHasContent,
} from '../../sections/registry';
import type { PersonalTemplateProps } from '../types';
import type {
  IPersonalProject,
  IPersonalTechnology,
} from '../../../shared/personal-profile-contract';
import './scrapbook.css';

const MOTION = 'scrapbook' as const;

/** The look the generic sections take in this template. */
const SECTION_VARIANT: SectionVariant = 'scrapbook';

/** Group the technology list by category, keeping the first-seen order. */
function groupTechnology(
  tech: IPersonalTechnology[],
): [string, IPersonalTechnology[]][] {
  const groups = new Map<string, IPersonalTechnology[]>();
  tech.forEach((item) => {
    const list = groups.get(item.category) ?? [];
    list.push(item);
    groups.set(item.category, list);
  });
  return Array.from(groups.entries());
}

/** A stable small rotation, so a photo never lands square on the page. */
function tilt(index: number, spread = 2.4): number {
  const offsets = [1, -1.4, 0.7, -0.9, 1.6, -0.5];
  return offsets[index % offsets.length] * spread * 0.5;
}

export function Scrapbook({ dto, customization, theme, entered }: PersonalTemplateProps) {
  const { profile, personal, about, tech, projects, content } = dto;
  const { appearance, music, sections } = customization;
  const visibility = appearance.visibility;
  const card = customization.identityCard;

  // The built-in sections' flags, the order they are drawn in, and the
  // generic sections the owner added.
  const sectionVisibility = sections.visible;
  const sectionOrder = sections.order;
  const extraSections = sections.extra;

  const techGroups = groupTechnology(tech);
  const location = profile.location.formatted ?? profile.location.city ?? '';
  const textBlocks = about.blocks.filter((block) => block.kind === 'text');
  const imageBlocks = about.blocks.filter((block) => block.kind === 'image');

  /* ---- About ------------------------------------------------------- */
  const aboutSection = sectionVisibility.about && aboutHasContent(about) ? (
    <section className="sb-section" id="about">
      <div className="sb-section-head">
        <Reveal style={MOTION}>
          <span className="sb-label">about me</span>
        </Reveal>
        <SplitText
          as="h2"
          text={about.heading}
          style={MOTION}
          className="sb-section-title"
        />
      </div>

      <div className="sb-about">
        <Reveal style={MOTION}>
          <div className="sb-note sb-note--lead">
            <p>{about.description}</p>
          </div>
        </Reveal>

        <div className="sb-about-blocks">
          {textBlocks.map((block, index) => (
            <Reveal
              key={block.id}
              style={MOTION}
              delay={index * 0.07}
              className="sb-about-block"
            >
              <div
                className="sb-note"
                style={{ transform: `rotate(${tilt(index + 1)}deg)` }}
              >
                {block.heading ? (
                  <p className="sb-note-label">{block.heading}</p>
                ) : null}
                <p>{block.body}</p>
              </div>
            </Reveal>
          ))}

          {imageBlocks.map((block, index) => (
            <Reveal
              key={block.id}
              style={MOTION}
              delay={index * 0.08}
              className="sb-about-photo"
            >
              <figure
                className="sb-polaroid"
                style={{ transform: `rotate(${tilt(index + 2)}deg)` }}
              >
                <MaskImage
                  src={block.imageUrl ?? ''}
                  alt={block.alt ?? ''}
                  style={MOTION}
                  className="sb-polaroid-media"
                />
                {block.caption ? (
                  <figcaption className="sb-polaroid-caption">{block.caption}</figcaption>
                ) : null}
              </figure>
            </Reveal>
          ))}
        </div>

        {about.details.length ? (
          <Reveal style={MOTION} delay={0.1}>
            <ul className="sb-facts">
              {about.details.map((detail, index) => (
                <li
                  key={detail.id}
                  className="sb-fact"
                  style={{ transform: `rotate(${tilt(index + 3, 1.4)}deg)` }}
                >
                  <span className="sb-fact-label">{detail.label}</span>
                  <span className="sb-fact-value">{detail.value}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}
      </div>
    </section>
  ) : null;

  /* ---- Technology -------------------------------------------------- */
  const techSection = sectionVisibility.tech && techHasContent(tech) ? (
    <section className="sb-section" id="technology">
      <div className="sb-section-head">
        <Reveal style={MOTION}>
          <span className="sb-label">what i work with</span>
        </Reveal>
        <SplitText as="h2" text="Things I reach for" style={MOTION} className="sb-section-title" />
      </div>

      <div className="sb-tech">
        {techGroups.map(([category, items], groupIndex) => (
          <Reveal
            key={category}
            style={MOTION}
            delay={groupIndex * 0.06}
            className="sb-tech-cluster"
          >
            <p className="sb-tech-category">{category}</p>
            <ul className="sb-stickers">
              {items.map((item, index) => {
                const Icon = TECHNOLOGY_ICONS[item.icon];
                return (
                  <li
                    key={item.id}
                    className="sb-sticker"
                    style={{
                      transform: `rotate(${tilt(index + groupIndex, 3.2)}deg)`,
                    }}
                  >
                    {Icon ? <Icon size={13} strokeWidth={2} aria-hidden="true" /> : null}
                    <span>{item.name}</span>
                    {item.proficiency ? (
                      <span className="sb-sticker-label">{item.proficiency}</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Reveal>
        ))}
      </div>
    </section>
  ) : null;

  /* ---- Projects ---------------------------------------------------- */
  const projectsSection = sectionVisibility.projects && projectsHaveContent(projects) ? (
    <section className="sb-section" id="projects">
      <div className="sb-section-head">
        <Reveal style={MOTION}>
          <span className="sb-label">things i made</span>
        </Reveal>
        <SplitText as="h2" text="A few pages I filled in" style={MOTION} className="sb-section-title" />
      </div>

      <div className="sb-projects">
        {projects.map((project, index) => (
          <ScrapbookProject key={project.id} project={project} index={index} />
        ))}
      </div>
    </section>
  ) : null;

  /* ---- Personal ---------------------------------------------------- */
  const personalSection = sectionVisibility.personal && personalHasContent(content) ? (
    <section className="sb-section" id="personal">
      <div className="sb-section-head">
        <Reveal style={MOTION}>
          <span className="sb-label">off the clock</span>
        </Reveal>
        <SplitText as="h2" text="Small things" style={MOTION} className="sb-section-title" />
      </div>

      <div className="sb-personal">
        {content.hobbies.length ? (
          <Reveal style={MOTION} className="sb-personal-card">
            <p className="sb-personal-label">hobbies</p>
            <ul className="sb-plain-list">
              {content.hobbies.map((hobby) => {
                const Icon = TECHNOLOGY_ICONS[hobby.icon ?? ''];
                return (
                  <li key={hobby.id}>
                    {Icon ? <Icon size={14} strokeWidth={1.9} aria-hidden="true" /> : null}
                    {hobby.label}
                  </li>
                );
              })}
            </ul>
          </Reveal>
        ) : null}

        {content.favouriteMusic.length ? (
          <Reveal style={MOTION} delay={0.06} className="sb-personal-card">
            <p className="sb-personal-label">on repeat</p>
            <ul className="sb-plain-list">
              {content.favouriteMusic.map((track) => (
                <li key={track.id}>
                  <span className="sb-track-title">{track.title}</span>
                  <span className="sb-track-artist">{track.artist}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}

        {content.favourites.length ? (
          <Reveal style={MOTION} delay={0.12} className="sb-personal-card">
            <p className="sb-personal-label">favourites</p>
            <ul className="sb-plain-list">
              {content.favourites.map((favourite) => (
                <li key={favourite.id}>
                  {favourite.label}
                  {favourite.detail ? (
                    <span className="sb-fav-detail"> — {favourite.detail}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}

        {content.facts.length ? (
          <Reveal style={MOTION} delay={0.18} className="sb-personal-card">
            <p className="sb-personal-label">true things</p>
            <ul className="sb-plain-list">
              {content.facts.map((fact) => (
                <li key={fact.id}>{fact.text}</li>
              ))}
            </ul>
          </Reveal>
        ) : null}
      </div>

      {content.quotes.length ? (
        <div className="sb-quotes">
          {content.quotes.map((quote, index) => (
            <Reveal
              key={quote.id}
              style={MOTION}
              delay={index * 0.07}
              className="sb-quote-wrap"
            >
              <blockquote
                className="sb-quote"
                style={{ transform: `rotate(${tilt(index + 2, 1.8)}deg)` }}
              >
                <p>{quote.text}</p>
                {quote.source ? <cite>{quote.source}</cite> : null}
              </blockquote>
            </Reveal>
          ))}
        </div>
      ) : null}

      {content.gallery.length ? (
        <div className="sb-gallery">
          {content.gallery.map((item, index) => (
            <Reveal
              key={item.id}
              style={MOTION}
              delay={index * 0.06}
              className={`sb-gallery-item${index % 3 === 1 ? ' sb-gallery-item--tall' : ''}`}
            >
              <figure
                className="sb-polaroid"
                style={{ transform: `rotate(${tilt(index + 1, 3)}deg)` }}
              >
                <MaskImage
                  src={item.imageUrl}
                  alt={item.alt}
                  style={MOTION}
                  className="sb-polaroid-media"
                />
                {item.caption ? (
                  <figcaption className="sb-polaroid-caption">{item.caption}</figcaption>
                ) : null}
              </figure>
            </Reveal>
          ))}
        </div>
      ) : null}
    </section>
  ) : null;

  const builtInSections: Record<string, ReactNode> = {
    about: aboutSection,
    tech: techSection,
    projects: projectsSection,
    personal: personalSection,
  };

  return (
    <div className="sb-root" style={theme.vars}>
      <div className="sb-paper" aria-hidden="true" />
      <ScrollProgress className="sb-progress" />

      <div className="sb-shell">
        {/* ---- Hero -------------------------------------------------------- */}
        <header className="sb-hero">
          <div className="sb-hero-scrap" aria-hidden="true">
            <span className="sb-scrap sb-scrap--1">keep</span>
            <span className="sb-scrap sb-scrap--2">this</span>
          </div>

          {card.enabled ? (
            <div className="sb-card-wrap">
              <IdentityCard
                dto={dto}
                card={card}
                variant="scrapbook"
                theme={theme}
                entered={entered !== false}
              />
            </div>
          ) : (
            <div className="sb-legacy">
              {visibility.displayName ? (
                <SplitText
                  as="h1"
                  text={profile.displayName || profile.preferredName || 'Unnamed'}
                  style={MOTION}
                  immediate
                  className="sb-legacy-name"
                />
              ) : null}
              {visibility.username ? (
                <Reveal style={MOTION} delay={0.12}>
                  <p className="sb-legacy-handle">@{dto.meta.username}</p>
                </Reveal>
              ) : null}
              {visibility.status && (personal.status || profile.headline) ? (
                <Reveal style={MOTION} delay={0.2}>
                  <p className="sb-legacy-status">
                    {personal.status || profile.headline}
                  </p>
                </Reveal>
              ) : null}
              {visibility.bio && profile.bio ? (
                <Reveal style={MOTION} delay={0.26}>
                  <p className="sb-legacy-bio">{profile.bio}</p>
                </Reveal>
              ) : null}
            </div>
          )}
        </header>

        {/* ---- Sections, in the owner's order ---------------------------- */}
        {sectionOrder.map((id) => {
          const extra = extraSections.find((entry) => entry.id === id);
          if (extra) {
            return <SectionRenderer key={id} section={extra} variant={SECTION_VARIANT} />;
          }
          const node = builtInSections[id];
          return node ? <Fragment key={id}>{node}</Fragment> : null;
        })}

        {/* ---- Custom sections --------------------------------------------- */}
        {content.sections
          .filter((section) => section.visible)
          .map((section, index) => (
            <section className="sb-section" key={section.id}>
              <div className="sb-section-head">
                <Reveal style={MOTION}>
                  <span className="sb-label">a note</span>
                </Reveal>
                <SplitText as="h2" text={section.heading} style={MOTION} className="sb-section-title" />
              </div>

              <Reveal style={MOTION}>
                <div
                  className="sb-note sb-note--wide"
                  style={{ transform: `rotate(${tilt(index, 1.2)}deg)` }}
                >
                  <p>{section.body}</p>
                </div>
              </Reveal>

              {section.imageUrl ? (
                <Reveal style={MOTION} delay={0.08}>
                  <figure
                    className="sb-polaroid sb-polaroid--wide"
                    style={{ transform: `rotate(${tilt(index + 1)}deg)` }}
                  >
                    <MaskImage
                      src={section.imageUrl}
                      alt=""
                      style={MOTION}
                      className="sb-polaroid-media"
                    />
                  </figure>
                </Reveal>
              ) : null}
            </section>
          ))}

        {/* ---- Footer ------------------------------------------------------ */}
        <footer className="sb-footer">
          <span>
            {profile.displayName || profile.preferredName} — @{dto.meta.username}
          </span>
          {location ? <span>{location}</span> : null}
        </footer>
      </div>

      {visibility.music && music.enabled && music.trackUrl ? (
        <div className="sb-music">
          <MusicControl variant="row" title={music.title} artist={music.artist} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * One project, as a page torn out of a notebook
 * ---------------------------------------------------------------------- */
function ScrapbookProject({ project, index }: { project: IPersonalProject; index: number }) {
  const featured = project.featured;
  const wide = featured || index % 3 === 0;

  return (
    <Reveal style={MOTION} delay={index * 0.06} className="sb-project-wrap">
      <article
        className={`sb-project${featured ? ' sb-project--featured' : ''}${wide ? ' sb-project--wide' : ''}`}
        style={{ transform: `rotate(${tilt(index + 1, 1.6)}deg)` }}
      >
        {project.coverImage ? (
          <figure className="sb-project-media">
            <MaskImage
              src={project.coverImage}
              alt={`${project.title} cover`}
              style={MOTION}
              className="sb-polaroid-media"
            />
          </figure>
        ) : null}

        <div className="sb-project-body">
          <p className="sb-project-label">
            {featured ? 'one I keep showing people' : `no. ${String(index + 1).padStart(2, '0')}`}
          </p>
          <h3 className="sb-project-title">{project.title}</h3>
          <p className="sb-project-summary">{project.summary}</p>

          {project.description ? (
            <p className="sb-project-desc">{project.description}</p>
          ) : null}

          {project.tech.length ? (
            <p className="sb-project-tech">
              {project.tech.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </p>
          ) : null}

          {project.repoUrl || project.liveUrl ? (
            <p className="sb-project-links">
              {project.repoUrl ? (
                <a href={project.repoUrl} target="_blank" rel="nofollow noopener noreferrer">
                  source
                </a>
              ) : null}
              {project.liveUrl ? (
                <a href={project.liveUrl} target="_blank" rel="nofollow noopener noreferrer">
                  have a look
                </a>
              ) : null}
            </p>
          ) : null}
        </div>
      </article>
    </Reveal>
  );
}
