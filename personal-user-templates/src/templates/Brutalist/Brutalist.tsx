/**
 * Template 06 — BRUTALIST
 *
 * Black on white, oversized type, thick rules and hard shadows. The page
 * does not decorate; it states. Every rule that is there is doing work, and
 * nothing is soft, round or translucent.
 *
 * The identity card is not a card in the usual sense. The handle is the
 * headline, the portrait is a block in the corner rather than a circle in a
 * row, and the metadata sits along the bottom rule where a caption would
 * sit. It is still the owner's identity, and it is still editable, but it is
 * native to the page rather than dropped onto it.
 *
 * Motion is restrained to the point of being nearly still: headings are
 * uncovered by a travelling edge, images are clipped open, and nothing
 * slides.
 */

import { Fragment, type ReactNode } from 'react';
import { MusicControl } from '../../components/MusicControl';
import { IdentityCard } from '../../components/IdentityCard';
import { SectionRenderer, type SectionVariant } from '../../components/SectionRenderer';
import { TECHNOLOGY_ICONS } from '../../data/technology-catalog';
import {
  SECTION_KINDS,
  aboutHasContent,
  personalHasContent,
  projectsHaveContent,
  sectionHasContent,
  techHasContent,
} from '../../sections/registry';
import { ClipReveal, MaskImage, Reveal, SplitText } from '../animations';
import type { PersonalTemplateProps } from '../types';
import type {
  IPersonalProject,
  IPersonalTechnology,
} from '../../../shared/personal-profile-contract';
import './brutalist.css';

const MOTION = 'brutalist' as const;

/** How the shared section renderer draws a generic section in this template. */
const SECTION_VARIANT: SectionVariant = 'brutalist';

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

export function Brutalist({ dto, customization, theme, entered }: PersonalTemplateProps) {
  const { profile, personal, about, tech, projects, content } = dto;
  const { appearance, music, sections } = customization;
  const sectionVisibility = sections.visible;
  const sectionOrder = sections.order;
  const extraSections = sections.extra;
  const visibility = appearance.visibility;
  const card = customization.identityCard;

  const techGroups = groupTechnology(tech);
  const location = profile.location.formatted ?? profile.location.city ?? '';
  const textBlocks = about.blocks.filter((block) => block.kind === 'text');
  const imageBlocks = about.blocks.filter((block) => block.kind === 'image');

  /* A section the owner switched on but never filled in is not drawn at all:
     no heading, no rule, no empty grid. */
  const showAbout = sectionVisibility.about && aboutHasContent(about);
  const showTech = sectionVisibility.tech && techHasContent(tech);
  const showProjects = sectionVisibility.projects && projectsHaveContent(projects);
  const showPersonal = sectionVisibility.personal && personalHasContent(content);

  /* The rail and the section numbers come from one list, so hiding a
     section never leaves the numbering out of step. */
  const customSections = content.sections.filter((section) => section.visible);
  const rail = [
    ...sectionOrder
      .map((id) => {
        if (id === 'about' && showAbout) return { id: 'about', label: 'About' };
        if (id === 'tech' && showTech) return { id: 'technology', label: 'Toolkit' };
        if (id === 'projects' && showProjects) return { id: 'projects', label: 'Work' };
        if (id === 'personal' && showPersonal) return { id: 'personal', label: 'Elsewhere' };
        const extra = extraSections.find((entry) => entry.id === id);
        if (extra && sectionHasContent(extra)) {
          return {
            id: extra.id,
            label: extra.title.trim() || SECTION_KINDS[extra.kind].label,
          };
        }
        return null;
      })
      .filter((entry): entry is { id: string; label: string } => entry !== null),
    ...customSections.map((section) => ({ id: section.id, label: section.heading })),
  ].map((entry, index) => ({ ...entry, num: index + 1 }));

  const numFor = (id: string) => rail.find((entry) => entry.id === id)?.num ?? 0;

  const aboutSection = showAbout ? (
    <section className="br-section" id="about">
      <div className="br-section-head">
        <span className="br-num">{String(numFor('about')).padStart(2, '0')}</span>
        <ClipReveal style={MOTION} className="br-head-clip">
          <SplitText
            as="h2"
            text={about.heading}
            style={MOTION}
            className="br-section-title"
          />
        </ClipReveal>
      </div>

      <div className="br-rule" />

      <div className="br-about">
        <Reveal style={MOTION}>
          <p className="br-statement">{about.description}</p>
        </Reveal>

        <div className="br-about-blocks">
          {textBlocks.map((block, index) => (
            <Reveal key={block.id} style={MOTION} delay={index * 0.05}>
              <div className="br-block">
                {block.heading ? (
                  <p className="br-block-head">{block.heading}</p>
                ) : null}
                <p className="br-block-body">{block.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {imageBlocks.length ? (
        <Reveal style={MOTION} delay={0.08}>
          <figure className="br-figure">
            <MaskImage
              src={imageBlocks[0].imageUrl ?? ''}
              alt={imageBlocks[0].alt ?? ''}
              style={MOTION}
              className="br-figure-media"
            />
            {imageBlocks[0].caption ? (
              <figcaption className="br-caption">
                {imageBlocks[0].caption}
              </figcaption>
            ) : null}
          </figure>
        </Reveal>
      ) : null}

      {about.details.length ? (
        <Reveal style={MOTION} delay={0.1}>
          <dl className="br-details">
            {about.details.map((detail) => (
              <div className="br-detail" key={detail.id}>
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      ) : null}
    </section>
  ) : null;

  const techSection = showTech ? (
    <section className="br-section" id="technology">
      <div className="br-section-head">
        <span className="br-num">{String(numFor('technology')).padStart(2, '0')}</span>
        <ClipReveal style={MOTION} className="br-head-clip">
          <SplitText as="h2" text="Toolkit" style={MOTION} immediate className="br-section-title" />
        </ClipReveal>
      </div>

      <div className="br-rule" />

      <div className="br-tech">
        {techGroups.map(([category, items], groupIndex) => (
          <Reveal key={category} style={MOTION} delay={groupIndex * 0.05} className="br-tech-group">
            <p className="br-tech-category">{category}</p>
            <ul className="br-tech-list">
              {items.map((item) => {
                const Icon = TECHNOLOGY_ICONS[item.icon];
                return (
                  <li className="br-tech-item" key={item.id}>
                    {Icon ? <Icon size={15} strokeWidth={2.2} aria-hidden="true" /> : null}
                    <span className="br-tech-name">{item.name}</span>
                    {item.proficiency ? (
                      <span className="br-tech-label">{item.proficiency}</span>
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

  const projectsSection = showProjects ? (
    <section className="br-section" id="projects">
      <div className="br-section-head">
        <span className="br-num">{String(numFor('projects')).padStart(2, '0')}</span>
        <ClipReveal style={MOTION} className="br-head-clip">
          <SplitText as="h2" text="Work" style={MOTION} immediate className="br-section-title" />
        </ClipReveal>
      </div>

      <div className="br-rule" />

      <div className="br-projects">
        {projects.map((project, index) => (
          <BrutalProject key={project.id} project={project} index={index} />
        ))}
      </div>
    </section>
  ) : null;

  const personalSection = showPersonal ? (
    <section className="br-section" id="personal">
      <div className="br-section-head">
        <span className="br-num">{String(numFor('personal')).padStart(2, '0')}</span>
        <ClipReveal style={MOTION} className="br-head-clip">
          <SplitText as="h2" text="Elsewhere" style={MOTION} immediate className="br-section-title" />
        </ClipReveal>
      </div>

      <div className="br-rule" />

      <div className="br-personal">
        {content.hobbies.length ? (
          <Reveal style={MOTION} className="br-personal-block">
            <p className="br-personal-label">Hobbies</p>
            <ul className="br-list">
              {content.hobbies.map((hobby, index) => (
                <li key={hobby.id}>
                  <span className="br-list-num">{String(index + 1).padStart(2, '0')}</span>
                  {hobby.label}
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}

        {content.favourites.length ? (
          <Reveal style={MOTION} delay={0.06} className="br-personal-block">
            <p className="br-personal-label">Favourites</p>
            <ul className="br-list">
              {content.favourites.map((favourite, index) => (
                <li key={favourite.id}>
                  <span className="br-list-num">{String(index + 1).padStart(2, '0')}</span>
                  <span className="br-list-strong">{favourite.label}</span>
                  {favourite.detail ? (
                    <span className="br-list-note">{favourite.detail}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}

        {content.favouriteMusic.length ? (
          <Reveal style={MOTION} delay={0.12} className="br-personal-block">
            <p className="br-personal-label">Listening</p>
            <ul className="br-list">
              {content.favouriteMusic.map((track) => (
                <li key={track.id}>
                  <span className="br-list-strong">{track.title}</span>
                  <span className="br-list-note">{track.artist}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}

        {content.facts.length ? (
          <Reveal style={MOTION} delay={0.18} className="br-personal-block">
            <p className="br-personal-label">Facts</p>
            <ul className="br-list">
              {content.facts.map((fact) => (
                <li key={fact.id}>{fact.text}</li>
              ))}
            </ul>
          </Reveal>
        ) : null}
      </div>

      {content.quotes.length ? (
        <div className="br-quotes">
          {content.quotes.map((quote, index) => (
            <Reveal key={quote.id} style={MOTION} delay={index * 0.05}>
              <blockquote className="br-quote">
                <p>{quote.text}</p>
                {quote.source ? <cite>— {quote.source}</cite> : null}
              </blockquote>
            </Reveal>
          ))}
        </div>
      ) : null}

      {content.gallery.length ? (
        <div className="br-gallery">
          {content.gallery.map((item, index) => (
            <Reveal key={item.id} style={MOTION} delay={index * 0.04} className="br-gallery-item">
              <figure className="br-figure">
                <MaskImage
                  src={item.imageUrl}
                  alt={item.alt}
                  style={MOTION}
                  className="br-figure-media"
                />
                {item.caption ? (
                  <figcaption className="br-caption">{item.caption}</figcaption>
                ) : null}
              </figure>
            </Reveal>
          ))}
        </div>
      ) : null}
    </section>
  ) : null;

  /* The four sections with a bespoke composition, keyed by their section id. */
  const builtInSections: Record<string, ReactNode> = {
    about: aboutSection,
    tech: techSection,
    projects: projectsSection,
    personal: personalSection,
  };

  return (
    <div className="br-root" style={theme.vars}>
      <div className="br-shell">
      {/* ---- Rail: what this page holds, and where ------------------------- */}
      {rail.length ? (
        <nav className="br-rail" aria-label="Sections">
          {rail.map((entry) => (
            <a className="br-rail-row" key={entry.id} href={`#${entry.id}`}>
              <span className="br-rail-num">{String(entry.num).padStart(2, '0')}</span>
              <span className="br-rail-label">{entry.label}</span>
            </a>
          ))}
        </nav>
      ) : null}

      {/* ---- Hero -------------------------------------------------------- */}
        <header className="br-hero">
          {card.enabled ? (
            <IdentityCard
              dto={dto}
              card={card}
              variant="brutalist"
              theme={theme}
              entered={entered !== false}
            />
          ) : (
            <div className="br-legacy">
              {visibility.username ? (
                <Reveal style={MOTION}>
                  <p className="br-legacy-handle">@{dto.meta.username}</p>
                </Reveal>
              ) : null}
              {visibility.displayName ? (
                <SplitText
                  as="h1"
                  text={profile.displayName || profile.preferredName || 'Unnamed'}
                  style={MOTION}
                  className="br-legacy-name"
                />
              ) : null}
              {visibility.status && (personal.status || profile.headline) ? (
                <Reveal style={MOTION} delay={0.14}>
                  <p className="br-legacy-status">
                    {personal.status || profile.headline}
                  </p>
                </Reveal>
              ) : null}
              {visibility.bio && profile.bio ? (
                <Reveal style={MOTION} delay={0.2}>
                  <p className="br-legacy-bio">{profile.bio}</p>
                </Reveal>
              ) : null}
            </div>
          )}
        </header>

        {/* ---- Sections, in the owner's order ------------------------------ */}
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
          .map((section) => (
            <section className="br-section" id={section.id} key={section.id}>
              <div className="br-section-head">
                <span className="br-num">{String(numFor(section.id)).padStart(2, '0')}</span>
                <ClipReveal style={MOTION} className="br-head-clip">
                  <SplitText as="h2" text={section.heading} style={MOTION} immediate className="br-section-title" />
                </ClipReveal>
              </div>

              <div className="br-rule" />

              <Reveal style={MOTION}>
                <p className="br-block-body br-block-body--wide">{section.body}</p>
              </Reveal>

              {section.imageUrl ? (
                <Reveal style={MOTION} delay={0.06}>
                  <figure className="br-figure">
                    <MaskImage
                      src={section.imageUrl}
                      alt=""
                      style={MOTION}
                      className="br-figure-media"
                    />
                  </figure>
                </Reveal>
              ) : null}
            </section>
          ))}

        {/* ---- Footer ------------------------------------------------------ */}
        <footer className="br-footer">
          <span className="br-footer-strong">
            {profile.displayName || profile.preferredName}
          </span>
          <span>@{dto.meta.username}</span>
          {location ? <span>{location}</span> : null}
        </footer>
      </div>

      {visibility.music && music.enabled && music.trackUrl ? (
        <div className="br-music">
          <MusicControl variant="row" title={music.title} artist={music.artist} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * One project
 * ---------------------------------------------------------------------- */
function BrutalProject({ project, index }: { project: IPersonalProject; index: number }) {
  const flip = index % 2 === 1;

  return (
    <article className={`br-project${flip ? ' br-project--flip' : ''}`}>
      {project.coverImage ? (
        <figure className="br-project-media">
          <MaskImage
            src={project.coverImage}
            alt={`${project.title} cover`}
            style={MOTION}
            className="br-figure-media"
          />
        </figure>
      ) : null}

      <div className="br-project-body">
        <p className="br-project-num">{String(index + 1).padStart(2, '0')}</p>
        <h3 className="br-project-title">{project.title}</h3>
        <p className="br-project-summary">{project.summary}</p>

        {project.description ? (
          <p className="br-project-desc">{project.description}</p>
        ) : null}

        {project.tech.length ? (
          <p className="br-project-tech">
            {project.tech.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </p>
        ) : null}

        {project.repoUrl || project.liveUrl ? (
          <p className="br-project-links">
            {project.repoUrl ? (
              <a href={project.repoUrl} target="_blank" rel="nofollow noopener noreferrer">
                Source
              </a>
            ) : null}
            {project.liveUrl ? (
              <a href={project.liveUrl} target="_blank" rel="nofollow noopener noreferrer">
                Live
              </a>
            ) : null}
          </p>
        ) : null}
      </div>
    </article>
  );
}
