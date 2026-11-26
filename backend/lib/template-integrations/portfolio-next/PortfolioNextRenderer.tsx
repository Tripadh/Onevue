"use client";

import type { NextJsDirectRendererProps } from "../minimal-portfolio/MinimalPortfolioRenderer";

function Editable({ id, onEdit, children }: { id: string; onEdit?: (slotId: string) => void; children: React.ReactNode }) {
  return <span data-onevue-slot={id} onClick={() => onEdit?.(id)}>{children}</span>;
}

export default function PortfolioNextRenderer({ profileData, textOverrides = {}, imageOverrides = {}, onEdit }: NextJsDirectRendererProps) {
  const name = textOverrides.name || profileData.name || "Your Name";
  const title = textOverrides.title || profileData.title || "Developer";
  const bio = textOverrides.bio || profileData.bio;
  const avatar = imageOverrides.avatar || profileData.avatar;
  return (
    <main className="ov-nx-direct ov-nx-portfolio">
      <aside className="ov-nx-portfolio__side">
        {avatar ? <img src={avatar} alt={`${name} profile`} data-onevue-slot="avatar" onClick={() => onEdit?.("avatar")} /> : <button data-onevue-slot="avatar" onClick={() => onEdit?.("avatar")} aria-label="Edit avatar">{name.slice(0, 1).toUpperCase()}</button>}
        <strong><Editable id="name" onEdit={onEdit}>{name}</Editable></strong>
        <nav><a href="#intro">Intro</a><a href="#expertise">Expertise</a><a href="#projects">Portfolio</a><a href="#contact">Contact</a></nav>
        <div>{profileData.social.github && <a href={profileData.social.github} target="_blank" rel="noreferrer">GitHub</a>}{profileData.social.linkedin && <a href={profileData.social.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}{profileData.social.email && <a href={`mailto:${profileData.social.email}`}>Email</a>}</div>
      </aside>
      <div className="ov-nx-portfolio__content">
        <section id="intro" className="ov-nx-portfolio__hero"><p>Portfolio</p><h1><Editable id="name" onEdit={onEdit}>{name}</Editable></h1><h2><Editable id="title" onEdit={onEdit}>{title}</Editable></h2><div><Editable id="bio" onEdit={onEdit}>{bio || "Welcome to my portfolio. Explore my work and experience."}</Editable></div><div className="ov-nx-portfolio__badges">{profileData.skills.slice(0, 5).map((skill) => <span key={skill}>{skill}</span>)}</div></section>
        {profileData.skills.length > 0 && <section id="expertise"><h2>My Expertise</h2><div className="ov-nx-portfolio__skills">{profileData.skills.map((skill) => <article key={skill}><span>✦</span>{skill}</article>)}</div></section>}
        {profileData.experience.length > 0 && <section><h2>Experience</h2><div className="ov-nx-portfolio__timeline">{profileData.experience.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.organization}{item.duration ? ` · ${item.duration}` : ""}</p><p>{item.description}</p></article>)}</div></section>}
        {profileData.education.length > 0 && <section><h2>Education</h2><div className="ov-nx-portfolio__skills">{profileData.education.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.organization}{item.duration ? ` · ${item.duration}` : ""}</p></article>)}</div></section>}
        {profileData.projects.length > 0 && <section id="projects"><h2>Portfolio</h2><div className="ov-nx-portfolio__projects">{profileData.projects.map((project) => <article key={project.id}>{project.image && <img src={project.image} alt="" />}<div><h3>{project.link ? <a href={project.link} target="_blank" rel="noreferrer">{project.title} ↗</a> : project.title}</h3><p>{project.description}</p><div className="ov-nx-portfolio__badges">{project.technologies.map((technology) => <span key={technology}>{technology}</span>)}</div></div></article>)}</div></section>}
        <footer id="contact"><h2>Let’s work together</h2>{profileData.social.email && <a href={`mailto:${profileData.social.email}`}>{profileData.social.email}</a>}</footer>
      </div>
    </main>
  );
}
