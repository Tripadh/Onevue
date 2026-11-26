"use client";

import type { NextJsDirectProfile } from "../nextjs-direct/profile";
import type { NextJsDirectRendererProps } from "../minimal-portfolio/MinimalPortfolioRenderer";

function Editable({ id, onEdit, children }: { id: string; onEdit?: (slotId: string) => void; children: React.ReactNode }) {
  return <span data-onevue-slot={id} onClick={() => onEdit?.(id)}>{children}</span>;
}

export default function MyWebsiteRenderer({ profileData, textOverrides = {}, imageOverrides = {}, onEdit }: NextJsDirectRendererProps) {
  const profile: NextJsDirectProfile = profileData;
  const name = textOverrides.name || profile.name || "Your Name";
  const title = textOverrides.title || profile.title || "Developer";
  const bio = textOverrides.bio || profile.bio;
  const avatar = imageOverrides.avatar || profile.avatar;
  return (
    <main className="ov-nx-direct ov-nx-website">
      <header className="ov-nx-website__nav"><a href="#top" className="ov-nx-website__mark">{name.slice(0, 1).toUpperCase()}</a><nav><a href="#about">About</a><a href="#experience">Experience</a><a href="#work">Work</a><a href="#contact">Contact</a></nav></header>
      <section className="ov-nx-website__hero" id="top">
        <p className="ov-nx-website__accent">Hi, my name is</p><h1><Editable id="name" onEdit={onEdit}>{name}</Editable></h1><h2><Editable id="title" onEdit={onEdit}>{title}</Editable></h2><p className="ov-nx-website__intro"><Editable id="bio" onEdit={onEdit}>{bio || "I create clear, reliable software for people and teams."}</Editable></p>
        <div className="ov-nx-website__hero-actions"><a href="#work">Check out my work</a>{profile.social.email && <a href={`mailto:${profile.social.email}`}>Say hello</a>}</div>
        {avatar && <img className="ov-nx-website__avatar" src={avatar} alt={`${name} profile`} data-onevue-slot="avatar" onClick={() => onEdit?.("avatar")} />}
      </section>
      <section className="ov-nx-website__section" id="about"><h2><span>01.</span> About Me</h2><div className="ov-nx-website__about"><p>{bio || "Add a short introduction to tell visitors what you do and what you care about."}</p>{profile.skills.length > 0 && <ul>{profile.skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>}</div></section>
      {profile.experience.length > 0 && <section className="ov-nx-website__section" id="experience"><h2><span>02.</span> Where I’ve Worked</h2><div className="ov-nx-website__timeline">{profile.experience.map((item) => <article key={item.id}><h3>{item.title} <span>@ {item.organization}</span></h3><small>{item.duration}</small><p>{item.description}</p></article>)}</div></section>}
      {profile.projects.length > 0 && <section className="ov-nx-website__section" id="work"><h2><span>03.</span> Some Things I’ve Built</h2><div className="ov-nx-website__projects">{profile.projects.map((project) => <article key={project.id}>{project.image && <img src={project.image} alt="" />}<div><p className="ov-nx-website__accent">Featured project</p><h3>{project.link ? <a href={project.link} target="_blank" rel="noreferrer">{project.title} ↗</a> : project.title}</h3><p>{project.description}</p><div className="ov-nx-website__tags">{project.technologies.map((technology) => <span key={technology}>{technology}</span>)}</div></div></article>)}</div></section>}
      {profile.education.length > 0 && <section className="ov-nx-website__section"><h2><span>04.</span> Education</h2><div className="ov-nx-website__timeline">{profile.education.map((item) => <article key={item.id}><h3>{item.title}</h3><small>{item.organization}{item.duration ? ` · ${item.duration}` : ""}</small><p>{item.description}</p></article>)}</div></section>}
      <footer className="ov-nx-website__contact" id="contact"><p className="ov-nx-website__accent">04. What’s Next?</p><h2>Get In Touch</h2><p>I’m open to new opportunities and conversations.</p><div>{profile.social.email && <a href={`mailto:${profile.social.email}`}>Say hello</a>}{profile.social.github && <a href={profile.social.github} target="_blank" rel="noreferrer">GitHub</a>}{profile.social.linkedin && <a href={profile.social.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}{profile.social.twitter && <a href={profile.social.twitter} target="_blank" rel="noreferrer">Twitter</a>}</div></footer>
    </main>
  );
}
