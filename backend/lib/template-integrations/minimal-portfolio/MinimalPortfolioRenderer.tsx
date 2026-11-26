"use client";

import type { NextJsDirectProfile } from "../nextjs-direct/profile";

export interface NextJsDirectRendererProps {
  profileData: NextJsDirectProfile;
  textOverrides?: Record<string, string>;
  imageOverrides?: Record<string, string>;
  onEdit?: (slotId: string) => void;
}

function Editable({ id, onEdit, children }: { id: string; onEdit?: (slotId: string) => void; children: React.ReactNode }) {
  return <span data-onevue-slot={id} onClick={() => onEdit?.(id)}>{children}</span>;
}

export default function MinimalPortfolioRenderer({ profileData, textOverrides = {}, imageOverrides = {}, onEdit }: NextJsDirectRendererProps) {
  const name = textOverrides.name || profileData.name || "Your Name";
  const title = textOverrides.title || profileData.title || "Developer";
  const bio = textOverrides.bio || profileData.bio;
  const avatar = imageOverrides.avatar || profileData.avatar;
  return (
    <main className="ov-nx-direct ov-nx-minimal">
      <nav className="ov-nx-minimal__nav"><a href="#top" className="ov-nx-minimal__brand">{name.split(" ")[0] || "Portfolio"}</a><div><a href="#projects">Projects</a><a href="#experience">Experience</a><a href="#contact">Contact</a></div></nav>
      <section id="top" className="ov-nx-minimal__hero">
        {avatar ? <img className="ov-nx-minimal__avatar" src={avatar} alt={`${name} profile`} data-onevue-slot="avatar" onClick={() => onEdit?.("avatar")} /> : <button className="ov-nx-minimal__avatar ov-nx-minimal__avatar--empty" data-onevue-slot="avatar" onClick={() => onEdit?.("avatar")} aria-label="Edit avatar">{name.slice(0, 1).toUpperCase()}</button>}
        <p className="ov-nx-minimal__eyebrow">Hello, I’m</p>
        <h1><Editable id="name" onEdit={onEdit}>{name}</Editable></h1>
        <h2><Editable id="title" onEdit={onEdit}>{title}</Editable></h2>
        <p className="ov-nx-minimal__bio"><Editable id="bio" onEdit={onEdit}>{bio || "I build thoughtful digital experiences."}</Editable></p>
        <div className="ov-nx-minimal__actions"><a href="#projects">Explore projects</a>{profileData.social.email && <a href={`mailto:${profileData.social.email}`}>Get in touch</a>}</div>
      </section>
      {profileData.skills.length > 0 && <section className="ov-nx-minimal__section" id="skills"><h2>Skills</h2><div className="ov-nx-minimal__chips">{profileData.skills.map((skill) => <span key={skill}>{skill}</span>)}</div></section>}
      {profileData.projects.length > 0 && <section className="ov-nx-minimal__section ov-nx-minimal__section--muted" id="projects"><h2>Selected projects</h2><div className="ov-nx-minimal__grid">{profileData.projects.map((project) => <article key={project.id} className="ov-nx-minimal__card">{project.image && <img src={project.image} alt="" />}{project.link ? <a href={project.link} target="_blank" rel="noreferrer">{project.title} ↗</a> : <h3>{project.title}</h3>}<p>{project.description}</p><div className="ov-nx-minimal__chips">{project.technologies.map((technology) => <span key={technology}>{technology}</span>)}</div></article>)}</div></section>}
      {profileData.experience.length > 0 && <section className="ov-nx-minimal__section" id="experience"><h2>Experience</h2><div className="ov-nx-minimal__timeline">{profileData.experience.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.organization}{item.duration ? ` · ${item.duration}` : ""}</p><p>{item.description}</p></article>)}</div></section>}
      {profileData.education.length > 0 && <section className="ov-nx-minimal__section ov-nx-minimal__section--muted" id="education"><h2>Education</h2><div className="ov-nx-minimal__grid">{profileData.education.map((item) => <article key={item.id} className="ov-nx-minimal__card"><h3>{item.title}</h3><p>{item.organization}{item.duration ? ` · ${item.duration}` : ""}</p><p>{item.description}</p></article>)}</div></section>}
      <footer className="ov-nx-minimal__footer" id="contact"><h2>Let’s connect</h2><div>{profileData.social.email && <a href={`mailto:${profileData.social.email}`}>Email</a>}{profileData.social.github && <a href={profileData.social.github} target="_blank" rel="noreferrer">GitHub</a>}{profileData.social.linkedin && <a href={profileData.social.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}{profileData.social.twitter && <a href={profileData.social.twitter} target="_blank" rel="noreferrer">Twitter</a>}</div></footer>
    </main>
  );
}
