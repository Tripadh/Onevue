/**
 * Template 04 — TERMINAL
 *
 * A personal environment, not a portfolio. The page behaves like a machine
 * someone actually uses: a status strip across the top, an identity panel
 * that reads as a profile record, technology listed as installed modules,
 * projects filed under `~/repos`, and a personal log at the end.
 *
 * The restraint is the point. Restrained lime on near-black, one accent, a
 * faint grid, and monospaced type everywhere. Nothing glows for decoration
 * and nothing types itself out character by character — the page is usable
 * the instant it appears.
 *
 * Motion is technical: things arrive in sequence, the way a command's output
 * does, and one cursor blinks at the end of the handle.
 */

import { Fragment, type ReactNode } from 'react';
import { MusicControl } from '../../components/MusicControl';
import { IdentityCard } from '../../components/IdentityCard';
import { SectionRenderer } from '../../components/SectionRenderer';
import { TECHNOLOGY_ICONS } from '../../data/technology-catalog';
import {
  aboutHasContent,
  personalHasContent,
  projectsHaveContent,
  techHasContent,
} from '../../sections/registry';
import {
  Blink,
  Divider,
  MaskImage,
  Reveal,
  ScrollProgress,
  SplitText,
} from '../animations';
import type { PersonalTemplateProps } from '../types';
import type {
  IPersonalProject,
  IPersonalTechnology,
} from '../../../shared/personal-profile-contract';
import './terminal.css';

const MOTION = 'terminal' as const;

/** A filesystem-ish path for a project: `Atlas` becomes `atlas`. */
function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project'
  );
}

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

/** A fixed clock for the log lines. Real time would make the page twitch. */
function stamp(index: number): string {
  const minutes = (index * 17 + 41) % 60;
  const hours = 23 - (index % 6);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function Terminal({ dto, customization, theme, entered }: PersonalTemplateProps) {
  const { profile, personal, about, tech, projects, content } = dto;
  const { appearance, music, sections } = customization;
  const sectionVisibility = sections.visible;
  const sectionOrder = sections.order;
  const extraSections = sections.extra;
  const visibility = appearance.visibility;
  const card = customization.identityCard;

  const techGroups = groupTechnology(tech);
  const location = profile.location.formatted ?? profile.location.city ?? '';

  const aboutSection = sectionVisibility.about && aboutHasContent(about) ? (
    <section className="tm-section" id="about">
      <div className="tm-section-head">
        <p className="tm-path">
          <span className="tm-path-tilde">~/</span>about
          <span className="tm-path-file">.md</span>
        </p>
        <SplitText
          as="h2"
          text={about.heading}
          style={MOTION}
          className="tm-section-title"
        />
      </div>

      <Divider style={MOTION} className="tm-rule" />

      <div className="tm-prose">
        <Reveal style={MOTION}>
          <p className="tm-prose-lead">{about.description}</p>
        </Reveal>

        {about.blocks
          .filter((block) => block.kind === 'text')
          .map((block, index) => (
            <Reveal key={block.id} style={MOTION} delay={index * 0.08}>
              <div className="tm-block">
                {block.heading ? <p className="tm-block-head">{block.heading}</p> : null}
                <p className="tm-block-body">{block.body}</p>
              </div>
            </Reveal>
          ))}
      </div>

      {about.blocks.some((block) => block.kind === 'image') ? (
        <div className="tm-about-media">
          {about.blocks
            .filter((block) => block.kind === 'image')
            .map((block, index) => (
              <Reveal key={block.id} style={MOTION} delay={index * 0.1}>
                <figure className="tm-figure">
                  <MaskImage
                    src={block.imageUrl ?? ''}
                    alt={block.alt ?? ''}
                    style={MOTION}
                    className="tm-figure-media"
                  />
                  {block.caption ? (
                    <figcaption className="tm-caption"># {block.caption}</figcaption>
                  ) : null}
                </figure>
              </Reveal>
            ))}
        </div>
      ) : null}

      {about.details.length ? (
        <Reveal style={MOTION} delay={0.1}>
          <dl className="tm-details">
            {about.details.map((detail) => (
              <div className="tm-detail" key={detail.id}>
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      ) : null}
    </section>
  ) : null;

  const techSection = sectionVisibility.tech && techHasContent(tech) ? (
    <section className="tm-section" id="technology">
      <div className="tm-section-head">
        <p className="tm-path">
          <span className="tm-path-tilde">~/</span>stack
          <span className="tm-path-file">.modules</span>
        </p>
        <SplitText as="h2" text="What runs on it" style={MOTION} className="tm-section-title" />
      </div>

      <Divider style={MOTION} className="tm-rule" />

      <div className="tm-modules">
        {techGroups.map(([category, items], groupIndex) => (
          <Reveal
            key={category}
            style={MOTION}
            delay={groupIndex * 0.06}
            className="tm-module-group"
          >
            <p className="tm-module-cat">{category}</p>
            <ul className="tm-module-list">
              {items.map((item) => {
                const Icon = TECHNOLOGY_ICONS[item.icon];
                return (
                  <li className="tm-module" key={item.id}>
                    {Icon ? (
                      <Icon size={13} strokeWidth={2} aria-hidden="true" />
                    ) : null}
                    <span className="tm-module-name">{item.name}</span>
                    {item.proficiency ? (
                      <span className="tm-module-label">{item.proficiency}</span>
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

  const projectsSection = sectionVisibility.projects && projectsHaveContent(projects) ? (
    <section className="tm-section" id="projects">
      <div className="tm-section-head">
        <p className="tm-path">
          <span className="tm-path-tilde">~/</span>repos
          <span className="tm-path-file">/</span>
        </p>
        <SplitText as="h2" text="Repositories" style={MOTION} className="tm-section-title" />
      </div>

      <Divider style={MOTION} className="tm-rule" />

      <div className="tm-repos">
        {projects.map((project, index) => (
          <TerminalRepo key={project.id} project={project} index={index} />
        ))}
      </div>
    </section>
  ) : null;

  const personalSection = sectionVisibility.personal && personalHasContent(content) ? (
    <section className="tm-section" id="personal">
      <div className="tm-section-head">
        <p className="tm-path">
          <span className="tm-path-tilde">~/</span>logs
          <span className="tm-path-file">.out</span>
        </p>
        <SplitText as="h2" text="Off the clock" style={MOTION} className="tm-section-title" />
      </div>

      <Divider style={MOTION} className="tm-rule" />

      <div className="tm-log">
        {content.currentlyListening.title ? (
          <Reveal style={MOTION} className="tm-log-row">
            <span className="tm-log-time">{stamp(0)}</span>
            <span className="tm-log-key">now playing</span>
            <span className="tm-log-value">
              {content.currentlyListening.title} — {content.currentlyListening.artist}
            </span>
          </Reveal>
        ) : null}

        {content.hobbies.map((hobby, index) => {
          const Icon = TECHNOLOGY_ICONS[hobby.icon ?? ''];
          return (
            <Reveal
              key={hobby.id}
              style={MOTION}
              delay={index * 0.05}
              className="tm-log-row"
            >
              <span className="tm-log-time">{stamp(index + 1)}</span>
              <span className="tm-log-key">hobby</span>
              <span className="tm-log-value tm-log-value--icon">
                {Icon ? <Icon size={12} strokeWidth={2} aria-hidden="true" /> : null}
                {hobby.label}
              </span>
            </Reveal>
          );
        })}

        {content.favourites.map((favourite, index) => (
          <Reveal
            key={favourite.id}
            style={MOTION}
            delay={index * 0.05}
            className="tm-log-row"
          >
            <span className="tm-log-time">{stamp(index + 3)}</span>
            <span className="tm-log-key">favourite</span>
            <span className="tm-log-value">
              {favourite.label}
              {favourite.detail ? ` (${favourite.detail})` : ''}
            </span>
          </Reveal>
        ))}

        {content.facts.map((fact, index) => (
          <Reveal
            key={fact.id}
            style={MOTION}
            delay={index * 0.05}
            className="tm-log-row"
          >
            <span className="tm-log-time">{stamp(index + 7)}</span>
            <span className="tm-log-key">note</span>
            <span className="tm-log-value">{fact.text}</span>
          </Reveal>
        ))}
      </div>

      {content.favouriteMusic.length ? (
        <Reveal style={MOTION} delay={0.1}>
          <div className="tm-records">
            <p className="tm-records-title">records</p>
            <ul className="tm-records-list">
              {content.favouriteMusic.map((track) => (
                <li key={track.id}>
                  <span className="tm-record-title">{track.title}</span>
                  <span className="tm-record-artist">{track.artist}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      ) : null}

      {content.quotes.length ? (
        <Reveal style={MOTION} delay={0.12}>
          <div className="tm-quotes">
            {content.quotes.map((quote) => (
              <blockquote className="tm-quote" key={quote.id}>
                <p>{quote.text}</p>
                {quote.source ? <cite>— {quote.source}</cite> : null}
              </blockquote>
            ))}
          </div>
        </Reveal>
      ) : null}

      {content.gallery.length ? (
        <Reveal style={MOTION} delay={0.14}>
          <div className="tm-gallery">
            <p className="tm-gallery-title">frames</p>
            <div className="tm-gallery-grid">
              {content.gallery.map((item) => (
                <figure className="tm-gallery-item" key={item.id}>
                  <MaskImage
                    src={item.imageUrl}
                    alt={item.alt}
                    style={MOTION}
                    className="tm-figure-media"
                  />
                  {item.caption ? (
                    <figcaption className="tm-caption"># {item.caption}</figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          </div>
        </Reveal>
      ) : null}
    </section>
  ) : null;

  /** The built-in sections, keyed by the ids the owner orders them by. */
  const builtInSections: Record<string, ReactNode> = {
    about: aboutSection,
    tech: techSection,
    projects: projectsSection,
    personal: personalSection,
  };

  return (
    <div className="tm-root" style={theme.vars}>
      <div className="tm-grid" aria-hidden="true" />
      <div className="tm-scan" aria-hidden="true" />
      <ScrollProgress className="tm-progress" />

      <div className="tm-shell">
        {/* ---- Hero -------------------------------------------------------- */}
        <header className="tm-hero">
          <div className="tm-strip">
            <span className="tm-strip-live">
              <span className="tm-dot" aria-hidden="true" />
              online
            </span>
            <span className="tm-strip-sep" aria-hidden="true">
              ·
            </span>
            <span>~/profiles/{dto.meta.username}</span>
            <span className="tm-strip-sep" aria-hidden="true">
              ·
            </span>
            <span>node: {location ? location.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'local'}</span>
          </div>

          {card.enabled ? (
            <div className="tm-card">
              <IdentityCard
                dto={dto}
                card={card}
                variant="terminal"
                theme={theme}
                entered={entered !== false}
                header={
                  <span className="tm-prompt" aria-hidden="true">
                    <span className="tm-prompt-user">guest</span>
                    <span className="tm-prompt-at">@</span>
                    <span className="tm-prompt-host">profile</span>
                    <span className="tm-prompt-path">~/identity</span>
                    <span className="tm-prompt-sign">$</span>
                    <Blink className="tm-prompt-cursor" />
                  </span>
                }
              />
            </div>
          ) : (
            <>
              <div className="tm-legacy">
                <Reveal style={MOTION} y={6}>
                  <p className="tm-legacy-handle">@{dto.meta.username}</p>
                </Reveal>
                {visibility.displayName ? (
                  <SplitText
                    as="h1"
                    text={profile.displayName || profile.preferredName || 'Unnamed'}
                    style={MOTION}
                    immediate
                    className="tm-legacy-name"
                  />
                ) : null}
                {visibility.status && (personal.status || profile.headline) ? (
                  <Reveal style={MOTION} delay={0.16}>
                    <p className="tm-legacy-status">
                      {personal.status || profile.headline}
                    </p>
                  </Reveal>
                ) : null}
              </div>
            </>
          )}
        </header>

        {/* ---- Sections --------------------------------------------------- */}
        {sectionOrder.map((id) => {
          const extra = extraSections.find((entry) => entry.id === id);
          if (extra) {
            return <SectionRenderer key={id} section={extra} variant="terminal" />;
          }
          const node = builtInSections[id];
          return node ? <Fragment key={id}>{node}</Fragment> : null;
        })}

        {/* ---- Custom sections --------------------------------------------- */}
        {content.sections
          .filter((section) => section.visible)
          .map((section, index) => (
            <section className="tm-section" key={section.id}>
              <div className="tm-section-head">
                <p className="tm-path">
                  <span className="tm-path-tilde">~/</span>notes
                  <span className="tm-path-file">/{String(index + 1).padStart(2, '0')}</span>
                </p>
                <SplitText
                  as="h2"
                  text={section.heading}
                  style={MOTION}
                  className="tm-section-title"
                />
              </div>

              <Divider style={MOTION} className="tm-rule" />

              <Reveal style={MOTION}>
                <p className="tm-prose-lead">{section.body}</p>
              </Reveal>

              {section.imageUrl ? (
                <Reveal style={MOTION} delay={0.08}>
                  <figure className="tm-figure">
                    <MaskImage
                      src={section.imageUrl}
                      alt=""
                      style={MOTION}
                      className="tm-figure-media"
                    />
                  </figure>
                </Reveal>
              ) : null}
            </section>
          ))}

        {/* ---- Footer ------------------------------------------------------ */}
        <footer className="tm-footer">
          <span>
            {profile.displayName || profile.preferredName} — @{dto.meta.username}
          </span>
          <span>end of session</span>
        </footer>
      </div>

      {visibility.music && music.enabled && music.trackUrl ? (
        <div className="tm-music">
          <MusicControl variant="pill" title={music.title} artist={music.artist} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------
 * One repository
 * ---------------------------------------------------------------------- */
function TerminalRepo({ project, index }: { project: IPersonalProject; index: number }) {
  return (
    <Reveal style={MOTION} delay={index * 0.05} className="tm-repo">
      <div className="tm-repo-head">
        <p className="tm-repo-path">
          <span className="tm-path-tilde">~/</span>repos/{slug(project.title)}
        </p>
        {project.featured ? <span className="tm-repo-flag">lead</span> : null}
        <span className="tm-repo-index">{String(index + 1).padStart(2, '0')}</span>
      </div>

      <h3 className="tm-repo-title">{project.title}</h3>
      <p className="tm-repo-summary">{project.summary}</p>

      {project.coverImage ? (
        <figure className="tm-figure tm-figure--repo">
          <MaskImage
            src={project.coverImage}
            alt={`${project.title} cover`}
            style={MOTION}
            className="tm-figure-media"
          />
        </figure>
      ) : null}

      {project.description ? (
        <p className="tm-repo-desc">{project.description}</p>
      ) : null}

      {project.tech.length ? (
        <p className="tm-repo-tech">
          {project.tech.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </p>
      ) : null}

      {project.repoUrl || project.liveUrl ? (
        <p className="tm-repo-links">
          {project.repoUrl ? (
            <a href={project.repoUrl} target="_blank" rel="nofollow noopener noreferrer">
              clone
            </a>
          ) : null}
          {project.liveUrl ? (
            <a href={project.liveUrl} target="_blank" rel="nofollow noopener noreferrer">
              open
            </a>
          ) : null}
        </p>
      ) : null}
    </Reveal>
  );
}
