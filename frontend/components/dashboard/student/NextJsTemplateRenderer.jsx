const { useState: nxUseState, useEffect: nxUseEffect, useRef: nxUseRef, useMemo: nxUseMemo } = React;

const nextJsSafeUrl = (value) => {
  const url = String(value || '').trim();
  return /^(https?:\/\/|mailto:)/i.test(url) ? url : '';
};

const nextJsEditableProps = (slotId, onEdit) => ({
  'data-onevue-slot': slotId,
  onClick: (event) => {
    event.stopPropagation();
    onEdit?.(slotId);
  },
});

const nxScrollTo = (id) => (event) => {
  event.preventDefault();
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

const nxExpandSkills = (rawSkills) => {
  const seen = new Set();
  const out = [];
  (Array.isArray(rawSkills) ? rawSkills : []).forEach((item) => {
    String(item || '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((skill) => {
        const key = skill.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(skill);
        }
      });
  });
  return out;
};

const nxSkillPercent = (index, total) => {
  const base = 94 - ((index * 7) % 22);
  return Math.max(68, Math.min(96, total <= 3 ? 92 - index * 4 : base));
};

/* ---------------- Shared Inline SVG Icons ---------------- */
const NxIcons = {
  github: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  ),
  linkedin: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  ),
  twitter: (p) => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  ),
  mail: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  external: (p) => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  ),
  code: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  ),
  briefcase: (p) => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  ),
  graduation: (p) => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  ),
  sparkles: (p) => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </svg>
  ),
  layers: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  ),
  folder: (p) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  ),
  terminal: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  ),
};

/* ---------------- Shared Interactive Effect Primitives ---------------- */
function NxTypewriter({ strings = [], className = '' }) {
  const list = nxUseMemo(
    () => (Array.isArray(strings) && strings.length ? strings.filter(Boolean) : ['Full Stack Developer', 'Problem Solver']),
    [strings]
  );
  const [idx, setIdx] = nxUseState(0);
  const [sub, setSub] = nxUseState(0);
  const [deleting, setDeleting] = nxUseState(false);

  nxUseEffect(() => {
    const word = list[idx % list.length] || '';
    if (!deleting && sub === word.length) {
      const pause = setTimeout(() => setDeleting(true), 1400);
      return () => clearTimeout(pause);
    }
    if (deleting && sub === 0) {
      setDeleting(false);
      setIdx((v) => (v + 1) % list.length);
      return undefined;
    }
    const timer = setTimeout(() => {
      setSub((v) => v + (deleting ? -1 : 1));
    }, deleting ? 36 : 68);
    return () => clearTimeout(timer);
  }, [sub, deleting, idx, list]);

  const current = (list[idx % list.length] || '').slice(0, sub);
  return (
    <span className={`ov-nx-typewriter ${className}`}>
      <span>{current}</span>
      <span className="ov-nx-typewriter__cursor" aria-hidden="true">|</span>
    </span>
  );
}

function NxParticleCanvas({ color = '#cd5ff8', accent = '#00d2df', count = 58 }) {
  const canvasRef = nxUseRef(null);

  nxUseEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    const mouse = { x: -9999, y: -9999 };
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
      canvas.height = Math.max(320, Math.floor(rect?.height || window.innerHeight));
    };
    resize();

    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 1.8 + 0.7,
      c: i % 5 === 0 ? accent : i % 3 === 0 ? color : '#ffffff',
      alpha: Math.random() * 0.55 + 0.35,
    }));

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    const parent = canvas.parentElement;
    parent?.addEventListener('mousemove', onMove);
    parent?.addEventListener('mouseleave', onLeave);
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = p.alpha;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = color;
            ctx.globalAlpha = (1 - dist / 110) * 0.22;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }

        const mdx = p.x - mouse.x;
        const mdy = p.y - mouse.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < 140) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = accent;
          ctx.globalAlpha = (1 - mdist / 140) * 0.42;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      parent?.removeEventListener('mousemove', onMove);
      parent?.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('resize', resize);
    };
  }, [color, accent, count]);

  return <canvas ref={canvasRef} className="ov-nx-particle-canvas" aria-hidden="true" />;
}

function NxTiltCard({ children, className = '' }) {
  const ref = nxUseRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 10;
    const ry = (px - 0.5) * 10;
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  return (
    <div ref={ref} className={`ov-nx-tilt-card ${className}`} onMouseMove={onMove} onMouseLeave={onLeave}>
      {children}
    </div>
  );
}

function NxGlowCard({ children, className = '' }) {
  const ref = nxUseRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let angle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    el.style.setProperty('--start', `${(angle + 90).toFixed(1)}`);
    el.style.setProperty('--active', '1');
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--active', '0.25');
  };

  return (
    <article ref={ref} className={`ov-nx-glow-card ${className}`} onMouseMove={onMove} onMouseLeave={onLeave}>
      <div className="ov-nx-glow-card__border" aria-hidden="true" />
      <div className="ov-nx-glow-card__inner">{children}</div>
    </article>
  );
}

function NxSpotlightCard({ children, className = '', beam = false }) {
  const ref = nxUseRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--sx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--sy', `${e.clientY - rect.top}px`);
    el.style.setProperty('--spot-op', '1');
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--spot-op', '0');
  };

  return (
    <div ref={ref} className={`ov-nx-spotlight-card ${beam ? 'ov-nx-spotlight-card--beam' : ''} ${className}`} onMouseMove={onMove} onMouseLeave={onLeave}>
      {beam && <div className="ov-nx-border-beam" aria-hidden="true" />}
      <div className="ov-nx-spotlight-card__glow" aria-hidden="true" />
      <div className="ov-nx-spotlight-card__body">{children}</div>
    </div>
  );
}

/* ---------------- 1. Minimal Portfolio (Naman Barkiya AI/Tech Style) ---------------- */
function MinimalPortfolioDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Developer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  return (
    <main className="ov-nx-direct ov-nx-minimal">
      <div className="ov-nx-minimal__grid-bg" aria-hidden="true" />
      <nav className="ov-nx-minimal__nav">
        <a href="#ov-nx-top" onClick={nxScrollTo('ov-nx-top')} className="ov-nx-minimal__brand">
          <span className="ov-nx-minimal__brand-dot" />
          {(name && name.split(' ')[0]) || 'Portfolio'}
        </a>
        <div className="ov-nx-minimal__nav-links">
          {skills.length > 0 && <a href="#ov-nx-skills" onClick={nxScrollTo('ov-nx-skills')}>Skills</a>}
          {projects.length > 0 && <a href="#ov-nx-projects" onClick={nxScrollTo('ov-nx-projects')}>Projects</a>}
          {experience.length > 0 && <a href="#ov-nx-experience" onClick={nxScrollTo('ov-nx-experience')}>Experience</a>}
          <a href="#ov-nx-contact" onClick={nxScrollTo('ov-nx-contact')}>Contact</a>
        </div>
      </nav>

      <section id="ov-nx-top" className="ov-nx-minimal__hero">
        <div className="ov-nx-minimal__avatar-wrap">
          {avatar ? (
            <img className="ov-nx-minimal__avatar" src={avatar} alt={`${name} profile`} {...nextJsEditableProps('avatar', onEdit)} />
          ) : (
            <button type="button" className="ov-nx-minimal__avatar ov-nx-minimal__avatar--empty" {...nextJsEditableProps('avatar', onEdit)} aria-label="Edit avatar">
              {(name || 'P').slice(0, 1).toUpperCase()}
            </button>
          )}
        </div>
        <span className="ov-nx-minimal__pill">
          <NxIcons.sparkles /> Available for opportunities
        </span>
        <h1 {...nextJsEditableProps('name', onEdit)}>{name}</h1>
        <h2 {...nextJsEditableProps('title', onEdit)}>{title}</h2>
        <p className="ov-nx-minimal__bio" {...nextJsEditableProps('bio', onEdit)}>
          {bio || 'Software engineer focused on building thoughtful, scalable digital products and clean user interfaces.'}
        </p>
        <div className="ov-nx-minimal__actions">
          {projects.length > 0 ? (
            <a href="#ov-nx-projects" onClick={nxScrollTo('ov-nx-projects')} className="ov-nx-minimal__btn-primary">
              Explore Projects <NxIcons.external />
            </a>
          ) : (
            <a href="#ov-nx-skills" onClick={nxScrollTo('ov-nx-skills')} className="ov-nx-minimal__btn-primary">
              View Expertise <NxIcons.external />
            </a>
          )}
          {social.email && (
            <a href={`mailto:${social.email}`} className="ov-nx-minimal__btn-secondary">
              <NxIcons.mail /> Contact Me
            </a>
          )}
        </div>
      </section>

      {skills.length > 0 && (
        <section className="ov-nx-minimal__section" id="ov-nx-skills">
          <div className="ov-nx-minimal__sec-head">
            <span>Core Stack</span>
            <h2>Skills & Technologies</h2>
          </div>
          <div className="ov-nx-minimal__skills-grid">
            {skills.map((skill) => (
              <div key={skill} className="ov-nx-minimal__skill-card">
                <span className="ov-nx-minimal__skill-icon"><NxIcons.code /></span>
                <span>{skill}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="ov-nx-minimal__section ov-nx-minimal__section--muted" id="ov-nx-projects">
          <div className="ov-nx-minimal__sec-inner">
            <div className="ov-nx-minimal__sec-head">
              <span>Showcase</span>
              <h2>Selected Projects</h2>
            </div>
            <div className="ov-nx-minimal__grid">
              {projects.map((project, idx) => (
                <article key={project.id || idx} className="ov-nx-minimal__card">
                  {project.image ? (
                    <div className="ov-nx-minimal__card-media">
                      <img src={project.image} alt={project.title} />
                    </div>
                  ) : (
                    <div className="ov-nx-minimal__card-banner">
                      <NxIcons.folder />
                      <span>0{idx + 1}</span>
                    </div>
                  )}
                  <div className="ov-nx-minimal__card-body">
                    <div className="ov-nx-minimal__card-top">
                      <h3>{project.title}</h3>
                      {nextJsSafeUrl(project.link) && (
                        <a href={nextJsSafeUrl(project.link)} target="_blank" rel="noreferrer" aria-label={`Open ${project.title}`}>
                          <NxIcons.external />
                        </a>
                      )}
                    </div>
                    {project.description && <p>{project.description}</p>}
                    {Array.isArray(project.technologies) && project.technologies.length > 0 && (
                      <div className="ov-nx-minimal__chips">
                        {project.technologies.map((technology) => <span key={technology}>{technology}</span>)}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <section className="ov-nx-minimal__section" id="ov-nx-experience">
          <div className="ov-nx-minimal__sec-head">
            <span>Career</span>
            <h2>Experience</h2>
          </div>
          <div className="ov-nx-minimal__timeline">
            {experience.map((item, idx) => (
              <article key={item.id || idx} className="ov-nx-minimal__timeline-card">
                <div className="ov-nx-minimal__timeline-dot" />
                <div className="ov-nx-minimal__timeline-head">
                  <div>
                    <h3>{item.title}</h3>
                    {item.organization && <p className="ov-nx-minimal__org">{item.organization}</p>}
                  </div>
                  {item.duration && <span className="ov-nx-minimal__date">{item.duration}</span>}
                </div>
                {item.description && <p className="ov-nx-minimal__desc">{item.description}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="ov-nx-minimal__section ov-nx-minimal__section--muted" id="ov-nx-education">
          <div className="ov-nx-minimal__sec-inner">
            <div className="ov-nx-minimal__sec-head">
              <span>Academics</span>
              <h2>Education</h2>
            </div>
            <div className="ov-nx-minimal__grid">
              {education.map((item, idx) => (
                <article key={item.id || idx} className="ov-nx-minimal__card ov-nx-minimal__card--pad">
                  <div className="ov-nx-minimal__edu-icon"><NxIcons.graduation /></div>
                  <h3>{item.title}</h3>
                  <p className="ov-nx-minimal__org">{item.organization}{item.duration ? ` · ${item.duration}` : ''}</p>
                  {item.description && <p>{item.description}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className="ov-nx-minimal__footer" id="ov-nx-contact">
        <h2>Let’s build something great</h2>
        <p>Always open to interesting conversations, collaborations, and engineering challenges.</p>
        <div className="ov-nx-minimal__social-bar">
          {social.email && <a href={`mailto:${social.email}`}><NxIcons.mail /> Email</a>}
          {social.github && nextJsSafeUrl(social.github) && <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer"><NxIcons.github /> GitHub</a>}
          {social.linkedin && nextJsSafeUrl(social.linkedin) && <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer"><NxIcons.linkedin /> LinkedIn</a>}
          {social.twitter && nextJsSafeUrl(social.twitter) && <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer"><NxIcons.twitter /> Twitter</a>}
        </div>
      </footer>
    </main>
  );
}

/* ---------------- 2. My Website (Brittany Chiang Navy & Mint Style) ---------------- */
function MyWebsiteDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Developer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  return (
    <main className="ov-nx-direct ov-nx-website">
      <div className="ov-nx-website__ambient" aria-hidden="true" />
      <header className="ov-nx-website__nav">
        <a href="#ov-nx-web-top" onClick={nxScrollTo('ov-nx-web-top')} className="ov-nx-website__mark">
          {(name || 'W').slice(0, 1).toUpperCase()}
        </a>
        <nav>
          <a href="#ov-nx-about" onClick={nxScrollTo('ov-nx-about')}><span>01.</span> About</a>
          {experience.length > 0 && <a href="#ov-nx-web-experience" onClick={nxScrollTo('ov-nx-web-experience')}><span>02.</span> Experience</a>}
          {projects.length > 0 && <a href="#ov-nx-work" onClick={nxScrollTo('ov-nx-work')}><span>03.</span> Work</a>}
          <a href="#ov-nx-web-contact" onClick={nxScrollTo('ov-nx-web-contact')}><span>04.</span> Contact</a>
        </nav>
      </header>

      <section className="ov-nx-website__hero" id="ov-nx-web-top">
        <div className="ov-nx-website__hero-copy">
          <p className="ov-nx-website__accent">Hi, my name is</p>
          <h1 {...nextJsEditableProps('name', onEdit)}>{name}.</h1>
          <h2 {...nextJsEditableProps('title', onEdit)}>{title}</h2>
          <p className="ov-nx-website__intro" {...nextJsEditableProps('bio', onEdit)}>
            {bio || 'I design and build reliable, human-centered web experiences with clean architecture and thoughtful details.'}
          </p>
          <div className="ov-nx-website__hero-actions">
            <a href="#ov-nx-work" onClick={nxScrollTo(projects.length > 0 ? 'ov-nx-work' : 'ov-nx-about')} className="ov-nx-website__cta">
              Check out my work
            </a>
            {social.email && <a href={`mailto:${social.email}`} className="ov-nx-website__cta ov-nx-website__cta--ghost">Say hello</a>}
          </div>
        </div>
        <div className="ov-nx-website__avatar-frame">
          {avatar ? (
            <img className="ov-nx-website__avatar" src={avatar} alt={`${name} profile`} {...nextJsEditableProps('avatar', onEdit)} />
          ) : (
            <button type="button" className="ov-nx-website__avatar ov-nx-website__avatar--empty" {...nextJsEditableProps('avatar', onEdit)}>
              {(name || 'W').slice(0, 1).toUpperCase()}
            </button>
          )}
        </div>
      </section>

      <section className="ov-nx-website__section" id="ov-nx-about">
        <h2 className="ov-nx-website__heading"><span>01.</span> About Me</h2>
        <div className="ov-nx-website__about">
          <div>
            <p>{bio || 'Add a short introduction to tell visitors what you build, how you think, and what technologies you enjoy working with.'}</p>
            {skills.length > 0 && (
              <>
                <p className="ov-nx-website__skills-label">Technologies I work with:</p>
                <ul>{skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
              </>
            )}
          </div>
          <div className="ov-nx-website__stats-card">
            <div><strong>{skills.length}</strong><span>Technologies</span></div>
            <div><strong>{projects.length}</strong><span>Projects</span></div>
            <div><strong>{experience.length}</strong><span>Roles</span></div>
          </div>
        </div>
      </section>

      {experience.length > 0 && (
        <section className="ov-nx-website__section" id="ov-nx-web-experience">
          <h2 className="ov-nx-website__heading"><span>02.</span> Where I’ve Worked</h2>
          <div className="ov-nx-website__timeline">
            {experience.map((item, idx) => (
              <article key={item.id || idx} className="ov-nx-website__exp-card">
                <div className="ov-nx-website__exp-top">
                  <h3>{item.title} {item.organization && <span>@ {item.organization}</span>}</h3>
                  {item.duration && <small>{item.duration}</small>}
                </div>
                {item.description && <p>{item.description}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="ov-nx-website__section" id="ov-nx-work">
          <h2 className="ov-nx-website__heading"><span>03.</span> Some Things I’ve Built</h2>
          <div className="ov-nx-website__projects">
            {projects.map((project, idx) => (
              <article key={project.id || idx} className="ov-nx-website__proj-row">
                <div className="ov-nx-website__proj-media">
                  {project.image ? (
                    <img src={project.image} alt={project.title} />
                  ) : (
                    <div className="ov-nx-website__proj-placeholder">
                      <NxIcons.code />
                      <span>{project.title}</span>
                    </div>
                  )}
                </div>
                <div className="ov-nx-website__proj-card">
                  <p className="ov-nx-website__accent">Featured Project</p>
                  <h3>
                    {nextJsSafeUrl(project.link) ? (
                      <a href={nextJsSafeUrl(project.link)} target="_blank" rel="noreferrer">{project.title} <NxIcons.external /></a>
                    ) : project.title}
                  </h3>
                  {project.description && <p className="ov-nx-website__proj-desc">{project.description}</p>}
                  {Array.isArray(project.technologies) && project.technologies.length > 0 && (
                    <div className="ov-nx-website__tags">
                      {project.technologies.map((technology) => <span key={technology}>{technology}</span>)}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="ov-nx-website__section">
          <h2 className="ov-nx-website__heading"><span>04.</span> Education</h2>
          <div className="ov-nx-website__timeline">
            {education.map((item, idx) => (
              <article key={item.id || idx} className="ov-nx-website__exp-card">
                <div className="ov-nx-website__exp-top">
                  <h3>{item.title} {item.organization && <span>· {item.organization}</span>}</h3>
                  {item.duration && <small>{item.duration}</small>}
                </div>
                {item.description && <p>{item.description}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      <footer className="ov-nx-website__contact" id="ov-nx-web-contact">
        <p className="ov-nx-website__accent">05. What’s Next?</p>
        <h2>Get In Touch</h2>
        <p>My inbox is always open. Whether you have a question, opportunity, or just want to say hi, I’ll get back to you.</p>
        <div className="ov-nx-website__contact-links">
          {social.email && <a href={`mailto:${social.email}`} className="ov-nx-website__cta"><NxIcons.mail /> Say Hello</a>}
          {social.github && nextJsSafeUrl(social.github) && <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" className="ov-nx-website__icon-link" aria-label="GitHub"><NxIcons.github /></a>}
          {social.linkedin && nextJsSafeUrl(social.linkedin) && <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" className="ov-nx-website__icon-link" aria-label="LinkedIn"><NxIcons.linkedin /></a>}
          {social.twitter && nextJsSafeUrl(social.twitter) && <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer" className="ov-nx-website__icon-link" aria-label="Twitter"><NxIcons.twitter /></a>}
        </div>
      </footer>
    </main>
  );
}

/* ---------------- 3. Portfolio Next (Osama Javaid Dark Emerald Sidebar Layout) ---------------- */
function PortfolioNextDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Full Stack Developer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  const typingStrings = nxUseMemo(() => {
    const items = [title];
    if (skills.length > 0) items.push(`${skills.slice(0, 3).join(' · ')} Developer`);
    items.push('Software Builder');
    return [...new Set(items.filter(Boolean))];
  }, [title, skills]);

  return (
    <main className="ov-nx-direct ov-nx-portfolio">
      <aside className="ov-nx-portfolio__side">
        <div className="ov-nx-portfolio__side-header">
          <div className="ov-nx-portfolio__avatar-ring">
            {avatar ? (
              <img src={avatar} alt={`${name} profile`} {...nextJsEditableProps('avatar', onEdit)} />
            ) : (
              <button type="button" {...nextJsEditableProps('avatar', onEdit)} aria-label="Edit avatar">
                {(name || 'P').slice(0, 1).toUpperCase()}
              </button>
            )}
            <span className="ov-nx-portfolio__online-dot" title="Available" />
          </div>
          <strong {...nextJsEditableProps('name', onEdit)}>{name}</strong>
          <span className="ov-nx-portfolio__side-role" {...nextJsEditableProps('title', onEdit)}>{title}</span>
        </div>

        <nav className="ov-nx-portfolio__nav">
          <a href="#ov-nx-port-intro" onClick={nxScrollTo('ov-nx-port-intro')}><NxIcons.sparkles /> Intro</a>
          {skills.length > 0 && <a href="#ov-nx-port-expertise" onClick={nxScrollTo('ov-nx-port-expertise')}><NxIcons.code /> Expertise</a>}
          {experience.length > 0 && <a href="#ov-nx-port-experience" onClick={nxScrollTo('ov-nx-port-experience')}><NxIcons.briefcase /> Background</a>}
          {projects.length > 0 && <a href="#ov-nx-port-projects" onClick={nxScrollTo('ov-nx-port-projects')}><NxIcons.layers /> Portfolio</a>}
          <a href="#ov-nx-port-contact" onClick={nxScrollTo('ov-nx-port-contact')}><NxIcons.mail /> Contact</a>
        </nav>

        {skills.length > 0 && (
          <div className="ov-nx-portfolio__side-skills">
            <span className="ov-nx-portfolio__side-label">Core Competencies</span>
            {skills.slice(0, 5).map((skill, idx) => {
              const pct = nxSkillPercent(idx, skills.length);
              return (
                <div key={skill} className="ov-nx-portfolio__bar-item">
                  <div className="ov-nx-portfolio__bar-meta">
                    <span>{skill}</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="ov-nx-portfolio__bar-track">
                    <div className="ov-nx-portfolio__bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="ov-nx-portfolio__side-social">
          {social.github && nextJsSafeUrl(social.github) && (
            <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" aria-label="GitHub"><NxIcons.github /></a>
          )}
          {social.linkedin && nextJsSafeUrl(social.linkedin) && (
            <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" aria-label="LinkedIn"><NxIcons.linkedin /></a>
          )}
          {social.twitter && nextJsSafeUrl(social.twitter) && (
            <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer" aria-label="Twitter"><NxIcons.twitter /></a>
          )}
          {social.email && (
            <a href={`mailto:${social.email}`} aria-label="Email"><NxIcons.mail /></a>
          )}
        </div>
      </aside>

      <div className="ov-nx-portfolio__content">
        <section id="ov-nx-port-intro" className="ov-nx-portfolio__hero-section">
          <div className="ov-nx-portfolio__banner">
            <div className="ov-nx-portfolio__banner-grid" aria-hidden="true" />
            <div className="ov-nx-portfolio__banner-glow" aria-hidden="true" />
            <div className="ov-nx-portfolio__banner-inner">
              <div className="ov-nx-portfolio__banner-copy">
                <span className="ov-nx-portfolio__eyebrow">Portfolio Showcase</span>
                <h1 {...nextJsEditableProps('name', onEdit)}>{name}</h1>
                <div className="ov-nx-portfolio__code-line">
                  <span>&lt;</span><span className="ov-nx-portfolio__green">div</span><span>&gt;</span>{' '}
                  <span className="ov-nx-portfolio__code-prefix">I am </span>
                  <NxTypewriter strings={typingStrings} className="ov-nx-portfolio__typing" />{' '}
                  <span>&lt;/</span><span className="ov-nx-portfolio__green">div</span><span>&gt;</span>
                </div>
                <p className="ov-nx-portfolio__bio" {...nextJsEditableProps('bio', onEdit)}>
                  {bio || 'Crafting clean, performant, and thoughtfully engineered digital products.'}
                </p>
                <div className="ov-nx-portfolio__banner-actions">
                  <a
                    href="#ov-nx-port-expertise"
                    onClick={nxScrollTo(projects.length > 0 ? 'ov-nx-port-projects' : 'ov-nx-port-expertise')}
                    className="ov-nx-portfolio__cta"
                  >
                    Explore <NxIcons.external />
                  </a>
                  {social.email && (
                    <a href={`mailto:${social.email}`} className="ov-nx-portfolio__cta-ghost">
                      <NxIcons.mail /> Contact
                    </a>
                  )}
                </div>
              </div>
              <div className="ov-nx-portfolio__banner-visual" aria-hidden="true">
                <div className="ov-nx-portfolio__orb">
                  <div className="ov-nx-portfolio__orb-ring" />
                  <div className="ov-nx-portfolio__orb-core">
                    <NxIcons.terminal />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="ov-nx-portfolio__stats">
            <div className="ov-nx-portfolio__stat">
              <strong>{skills.length}+</strong>
              <span>Core Skills</span>
            </div>
            <div className="ov-nx-portfolio__stat">
              <strong>{projects.length || 1}+</strong>
              <span>Featured Projects</span>
            </div>
            <div className="ov-nx-portfolio__stat">
              <strong>{experience.length}+</strong>
              <span>Experience Roles</span>
            </div>
            <div className="ov-nx-portfolio__stat">
              <strong>{education.length}+</strong>
              <span>Credentials</span>
            </div>
          </div>
        </section>

        {skills.length > 0 && (
          <section id="ov-nx-port-expertise" className="ov-nx-portfolio__sec">
            <div className="ov-nx-portfolio__sec-head">
              <h2>My Expertise</h2>
              <span>Technologies & engineering capabilities</span>
            </div>
            <div className="ov-nx-portfolio__skills">
              {skills.map((skill, idx) => {
                const pct = nxSkillPercent(idx, skills.length);
                return (
                  <article key={skill} className="ov-nx-portfolio__expertise-card">
                    <div className="ov-nx-portfolio__expertise-top">
                      <span className="ov-nx-portfolio__expertise-icon"><NxIcons.code /></span>
                      <span className="ov-nx-portfolio__expertise-pct">{pct}%</span>
                    </div>
                    <h3>{skill}</h3>
                    <div className="ov-nx-portfolio__bar-track">
                      <div className="ov-nx-portfolio__bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {experience.length > 0 && (
          <section id="ov-nx-port-experience" className="ov-nx-portfolio__sec">
            <div className="ov-nx-portfolio__sec-head">
              <h2>Experience</h2>
              <span>Work & practical engineering history</span>
            </div>
            <div className="ov-nx-portfolio__cards-grid">
              {experience.map((item, idx) => (
                <article key={item.id || idx} className="ov-nx-portfolio__exp-card">
                  <div className="ov-nx-portfolio__exp-header">
                    <div className="ov-nx-portfolio__exp-icon"><NxIcons.briefcase /></div>
                    {item.duration && <span className="ov-nx-portfolio__duration">{item.duration}</span>}
                  </div>
                  <h3>{item.title}</h3>
                  {item.organization && <p className="ov-nx-portfolio__org">{item.organization}</p>}
                  {item.description && <p className="ov-nx-portfolio__desc">{item.description}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        {education.length > 0 && (
          <section id="ov-nx-port-education" className="ov-nx-portfolio__sec">
            <div className="ov-nx-portfolio__sec-head">
              <h2>Education</h2>
              <span>Academic foundation</span>
            </div>
            <div className="ov-nx-portfolio__cards-grid">
              {education.map((item, idx) => (
                <article key={item.id || idx} className="ov-nx-portfolio__exp-card">
                  <div className="ov-nx-portfolio__exp-header">
                    <div className="ov-nx-portfolio__exp-icon"><NxIcons.graduation /></div>
                    {item.duration && <span className="ov-nx-portfolio__duration">{item.duration}</span>}
                  </div>
                  <h3>{item.title}</h3>
                  {item.organization && <p className="ov-nx-portfolio__org">{item.organization}</p>}
                  {item.description && <p className="ov-nx-portfolio__desc">{item.description}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        {projects.length > 0 && (
          <section id="ov-nx-port-projects" className="ov-nx-portfolio__sec">
            <div className="ov-nx-portfolio__sec-head">
              <h2>Portfolio</h2>
              <span>Selected builds & case studies</span>
            </div>
            <div className="ov-nx-portfolio__projects">
              {projects.map((project, idx) => (
                <article key={project.id || idx} className="ov-nx-portfolio__proj-card">
                  {project.image ? (
                    <div className="ov-nx-portfolio__proj-img">
                      <img src={project.image} alt={project.title} />
                    </div>
                  ) : (
                    <div className="ov-nx-portfolio__proj-cover">
                      <NxIcons.layers />
                      <span>Project 0{idx + 1}</span>
                    </div>
                  )}
                  <div className="ov-nx-portfolio__proj-body">
                    <div className="ov-nx-portfolio__proj-top">
                      <h3>{project.title}</h3>
                      {nextJsSafeUrl(project.link) && (
                        <a href={nextJsSafeUrl(project.link)} target="_blank" rel="noreferrer" aria-label={`Open ${project.title}`}>
                          <NxIcons.external />
                        </a>
                      )}
                    </div>
                    {project.description && <p>{project.description}</p>}
                    {Array.isArray(project.technologies) && project.technologies.length > 0 && (
                      <div className="ov-nx-portfolio__badges">
                        {project.technologies.map((tech) => <span key={tech}>{tech}</span>)}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <footer id="ov-nx-port-contact" className="ov-nx-portfolio__footer">
          <div>
            <h2>Let’s work together</h2>
            <p>Have an exciting project or opportunity? Reach out anytime.</p>
          </div>
          <div className="ov-nx-portfolio__footer-actions">
            {social.email && (
              <a href={`mailto:${social.email}`} className="ov-nx-portfolio__cta">
                <NxIcons.mail /> {social.email}
              </a>
            )}
            {social.github && nextJsSafeUrl(social.github) && (
              <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" className="ov-nx-portfolio__cta-ghost">
                <NxIcons.github /> GitHub
              </a>
            )}
          </div>
        </footer>
      </div>
    </main>
  );
}

/* ---------------- 4. Said Dev (Abu Said Developer Portfolio Next) ---------------- */
function SaidDevDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Software Developer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;
  const marqueeSkills = skills.length > 0 ? [...skills, ...skills] : [];

  return (
    <main className="ov-nx-direct ov-nx-said">
      <div className="ov-nx-said__grid-bg" aria-hidden="true" />
      <header className="ov-nx-said__nav">
        <a href="#ov-nx-said-hero" onClick={nxScrollTo('ov-nx-said-hero')} className="ov-nx-said__logo">
          {name.toUpperCase()}
        </a>
        <nav>
          <a href="#ov-nx-said-about" onClick={nxScrollTo('ov-nx-said-about')}>ABOUT</a>
          {experience.length > 0 && <a href="#ov-nx-said-experience" onClick={nxScrollTo('ov-nx-said-experience')}>EXPERIENCE</a>}
          {skills.length > 0 && <a href="#ov-nx-said-skills" onClick={nxScrollTo('ov-nx-said-skills')}>SKILLS</a>}
          {projects.length > 0 && <a href="#ov-nx-said-projects" onClick={nxScrollTo('ov-nx-said-projects')}>PROJECTS</a>}
          {education.length > 0 && <a href="#ov-nx-said-education" onClick={nxScrollTo('ov-nx-said-education')}>EDUCATION</a>}
          <a href="#ov-nx-said-contact" onClick={nxScrollTo('ov-nx-said-contact')}>CONTACT</a>
        </nav>
      </header>

      <section id="ov-nx-said-hero" className="ov-nx-said__hero">
        <div className="ov-nx-said__hero-left">
          <h1>
            Hello, <br />
            This is <span className="ov-nx-said__pink" {...nextJsEditableProps('name', onEdit)}>{name}</span>
            {`, I’m a Professional `}
            <span className="ov-nx-said__mint" {...nextJsEditableProps('title', onEdit)}>{title}</span>.
          </h1>
          <div className="ov-nx-said__social-row">
            {social.github && nextJsSafeUrl(social.github) && (
              <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" aria-label="GitHub"><NxIcons.github /></a>
            )}
            {social.linkedin && nextJsSafeUrl(social.linkedin) && (
              <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" aria-label="LinkedIn"><NxIcons.linkedin /></a>
            )}
            {social.twitter && nextJsSafeUrl(social.twitter) && (
              <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer" aria-label="Twitter"><NxIcons.twitter /></a>
            )}
            {social.email && (
              <a href={`mailto:${social.email}`} aria-label="Email"><NxIcons.mail /></a>
            )}
          </div>
          <div className="ov-nx-said__cta-row">
            <a href="#ov-nx-said-contact" onClick={nxScrollTo('ov-nx-said-contact')} className="ov-nx-said__btn-outline-wrap">
              <span className="ov-nx-said__btn-outline">CONTACT ME <NxIcons.mail /></span>
            </a>
            <a href="#ov-nx-said-projects" onClick={nxScrollTo(projects.length ? 'ov-nx-said-projects' : 'ov-nx-said-skills')} className="ov-nx-said__btn-primary">
              VIEW WORK <NxIcons.external />
            </a>
          </div>
        </div>

        <div className="ov-nx-said__code-card">
          <div className="ov-nx-said__top-hairline" />
          <div className="ov-nx-said__window-bar">
            <div className="ov-nx-said__dots">
              <span className="dot dot--red" />
              <span className="dot dot--yellow" />
              <span className="dot dot--green" />
            </div>
            <span className="ov-nx-said__tab">coder.js</span>
          </div>
          <pre className="ov-nx-said__code-body">
            <code>
              <span className="c-key">const</span> <span className="c-var">coder</span> = &#123;{'\n'}
              {'  '}<span className="c-prop">name</span>: <span className="c-str">'{name}'</span>,{'\n'}
              {'  '}<span className="c-prop">role</span>: <span className="c-str">'{title}'</span>,{'\n'}
              {'  '}<span className="c-prop">skills</span>: [{(skills.length ? skills : ['JavaScript', 'React']).slice(0, 5).map(s => `'${s}'`).join(', ')}],{'\n'}
              {'  '}<span className="c-prop">hardWorker</span>: <span className="c-bool">true</span>,{'\n'}
              {'  '}<span className="c-prop">quickLearner</span>: <span className="c-bool">true</span>,{'\n'}
              {'  '}<span className="c-prop">problemSolver</span>: <span className="c-bool">true</span>,{'\n'}
              {'  '}<span className="c-func">hireable</span>: <span className="c-key">function</span>() &#123;{'\n'}
              {'    '}<span className="c-key">return</span> <span className="c-bool">true</span>;{'\n'}
              {'  '}&#125;{'\n'}
              &#125;;<span className="ov-nx-said__blink">_</span>
            </code>
          </pre>
        </div>
      </section>

      <section id="ov-nx-said-about" className="ov-nx-said__section">
        <div className="ov-nx-said__sec-header">
          <span className="ov-nx-said__line" />
          <div className="ov-nx-said__pill">ABOUT ME</div>
          <span className="ov-nx-said__line" />
        </div>
        <div className="ov-nx-said__about-grid">
          <div className="ov-nx-said__about-text">
            <span className="ov-nx-said__who">WHO I AM?</span>
            <p {...nextJsEditableProps('bio', onEdit)}>
              {bio || 'I am a passionate software developer dedicated to crafting scalable, high-performance applications and learning emerging technologies.'}
            </p>
          </div>
          <div className="ov-nx-said__about-photo">
            {avatar ? (
              <img src={avatar} alt={`${name} avatar`} className="ov-nx-said__avatar" {...nextJsEditableProps('avatar', onEdit)} />
            ) : (
              <button type="button" className="ov-nx-said__avatar ov-nx-said__avatar--empty" {...nextJsEditableProps('avatar', onEdit)}>
                {(name || 'D').slice(0, 1).toUpperCase()}
              </button>
            )}
          </div>
        </div>
      </section>

      {experience.length > 0 && (
        <section id="ov-nx-said-experience" className="ov-nx-said__section">
          <div className="ov-nx-said__top-divider" />
          <div className="ov-nx-said__sec-header">
            <span className="ov-nx-said__line" />
            <div className="ov-nx-said__pill">EXPERIENCES</div>
            <span className="ov-nx-said__line" />
          </div>
          <div className="ov-nx-said__timeline">
            {experience.map((item, idx) => (
              <NxGlowCard key={item.id || idx}>
                <div className="ov-nx-said__glow-content">
                  <div className="ov-nx-said__glow-date">{item.duration || 'Experience'}</div>
                  <div className="ov-nx-said__glow-row">
                    <div className="ov-nx-said__glow-icon"><NxIcons.briefcase /></div>
                    <div>
                      <h3>{item.title}</h3>
                      {item.organization && <p className="ov-nx-said__org">{item.organization}</p>}
                      {item.description && <p className="ov-nx-said__desc">{item.description}</p>}
                    </div>
                  </div>
                </div>
              </NxGlowCard>
            ))}
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <section id="ov-nx-said-skills" className="ov-nx-said__section">
          <div className="ov-nx-said__top-divider" />
          <div className="ov-nx-said__sec-header">
            <span className="ov-nx-said__line" />
            <div className="ov-nx-said__pill">SKILLS</div>
            <span className="ov-nx-said__line" />
          </div>
          <div className="ov-nx-said__marquee-wrap">
            <div className="ov-nx-said__marquee-track">
              {marqueeSkills.map((skill, idx) => (
                <div key={`${skill}-${idx}`} className="ov-nx-said__skill-card">
                  <div className="ov-nx-said__skill-line" />
                  <span className="ov-nx-said__skill-ico"><NxIcons.code /></span>
                  <p>{skill}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section id="ov-nx-said-projects" className="ov-nx-said__section">
          <div className="ov-nx-said__top-divider" />
          <div className="ov-nx-said__sec-header">
            <span className="ov-nx-said__line" />
            <div className="ov-nx-said__pill">PROJECTS</div>
            <span className="ov-nx-said__line" />
          </div>
          <div className="ov-nx-said__projects-grid">
            {projects.map((proj, idx) => (
              <article key={proj.id || idx} className="ov-nx-said__proj-card">
                <div className="ov-nx-said__top-hairline" />
                <div className="ov-nx-said__proj-winbar">
                  <div className="ov-nx-said__dots">
                    <span className="dot dot--red" />
                    <span className="dot dot--yellow" />
                    <span className="dot dot--green" />
                  </div>
                  <span className="ov-nx-said__proj-title">{proj.title}</span>
                  {nextJsSafeUrl(proj.link) && (
                    <a href={nextJsSafeUrl(proj.link)} target="_blank" rel="noreferrer" aria-label={`Open ${proj.title}`}>
                      <NxIcons.external />
                    </a>
                  )}
                </div>
                {proj.image && <img src={proj.image} alt={proj.title} />}
                <div className="ov-nx-said__proj-body">
                  <p>{proj.description}</p>
                  {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                    <div className="ov-nx-said__tags">
                      {proj.technologies.map(t => <span key={t}>#{t}</span>)}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section id="ov-nx-said-education" className="ov-nx-said__section">
          <div className="ov-nx-said__top-divider" />
          <div className="ov-nx-said__sec-header">
            <span className="ov-nx-said__line" />
            <div className="ov-nx-said__pill">EDUCATION</div>
            <span className="ov-nx-said__line" />
          </div>
          <div className="ov-nx-said__timeline">
            {education.map((item, idx) => (
              <NxGlowCard key={item.id || idx}>
                <div className="ov-nx-said__glow-content">
                  <div className="ov-nx-said__glow-date">{item.duration || 'Education'}</div>
                  <div className="ov-nx-said__glow-row">
                    <div className="ov-nx-said__glow-icon"><NxIcons.graduation /></div>
                    <div>
                      <h3>{item.title}</h3>
                      {item.organization && <p className="ov-nx-said__org">{item.organization}</p>}
                      {item.description && <p className="ov-nx-said__desc">{item.description}</p>}
                    </div>
                  </div>
                </div>
              </NxGlowCard>
            ))}
          </div>
        </section>
      )}

      <footer id="ov-nx-said-contact" className="ov-nx-said__footer">
        <h2>CONNECT WITH ME</h2>
        <p>If you have any questions or want to collaborate on a project, feel free to reach out!</p>
        <div className="ov-nx-said__footer-actions">
          {social.email && (
            <a href={`mailto:${social.email}`} className="ov-nx-said__btn-primary">
              <NxIcons.mail /> {social.email}
            </a>
          )}
        </div>
      </footer>
    </main>
  );
}

/* ---------------- 5. Magic UI Core (RetroGrid, Meteors, OrbitingCircles, Bento & Dock) ---------------- */
function NxMeteors({ count = 16 }) {
  const meteors = nxUseMemo(
    () =>
      Array.from({ length: count }, (_, idx) => ({
        left: `${(idx * 6.5 + 3) % 96}%`,
        delay: `${((idx * 0.43) % 4.5).toFixed(2)}s`,
        duration: `${(2.4 + (idx % 4) * 0.85).toFixed(2)}s`,
      })),
    [count]
  );

  return (
    <div className="ov-nx-meteors" aria-hidden="true">
      {meteors.map((m, idx) => (
        <span
          key={idx}
          className="ov-nx-meteor"
          style={{ left: m.left, animationDelay: m.delay, animationDuration: m.duration }}
        />
      ))}
    </div>
  );
}

function MagicUiCoreDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Creator & Engineer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  const orbitItems = (skills.length ? skills : ['React', 'TypeScript', 'Node.js', 'Next.js']).slice(0, 6);

  return (
    <main className="ov-nx-direct ov-nx-magicui">
      <div className="ov-nx-magicui__hero-wrap">
        <NxMeteors count={16} />
        <div className="ov-nx-magicui__retro-grid" aria-hidden="true">
          <div className="ov-nx-magicui__retro-plane" />
        </div>
        <div className="ov-nx-magicui__aurora" aria-hidden="true" />

        <nav className="ov-nx-magicui__nav">
          <a href="#ov-nx-magic-top" onClick={nxScrollTo('ov-nx-magic-top')} className="ov-nx-magicui__nav-brand">
            <span className="ov-nx-magicui__nav-dot" />
            {(name && name.split(' ')[0]) || 'MagicUI'}
          </a>
          <div className="ov-nx-magicui__nav-links">
            <a href="#ov-nx-magic-bento" onClick={nxScrollTo('ov-nx-magic-bento')}>Overview</a>
            {projects.length > 0 && <a href="#ov-nx-magic-projects" onClick={nxScrollTo('ov-nx-magic-projects')}>Projects</a>}
            {experience.length > 0 && <a href="#ov-nx-magic-experience" onClick={nxScrollTo('ov-nx-magic-experience')}>Experience</a>}
            {education.length > 0 && <a href="#ov-nx-magic-education" onClick={nxScrollTo('ov-nx-magic-education')}>Education</a>}
          </div>
        </nav>

        <section id="ov-nx-magic-top" className="ov-nx-magicui__hero">
          <div className="ov-nx-magicui__badge">
            <span className="ov-nx-magicui__shimmer" aria-hidden="true" />
            <NxIcons.sparkles /> Magic UI Design System
          </div>

          <div className="ov-nx-magicui__avatar-halo">
            {avatar ? (
              <img src={avatar} alt={`${name} avatar`} className="ov-nx-magicui__avatar" {...nextJsEditableProps('avatar', onEdit)} />
            ) : (
              <button type="button" className="ov-nx-magicui__avatar ov-nx-magicui__avatar--empty" {...nextJsEditableProps('avatar', onEdit)}>
                {(name || 'M').slice(0, 1).toUpperCase()}
              </button>
            )}
          </div>

          <h1 {...nextJsEditableProps('name', onEdit)}>{name}</h1>
          <h2 className="ov-nx-magicui__aurora-text" {...nextJsEditableProps('title', onEdit)}>{title}</h2>
          <p className="ov-nx-magicui__bio" {...nextJsEditableProps('bio', onEdit)}>
            {bio || 'Designing and engineering high-impact digital products with fluid motion, sharp typography, and modern architecture.'}
          </p>

          <div className="ov-nx-magicui__hero-cta">
            <a
              href="#ov-nx-magic-projects"
              onClick={nxScrollTo(projects.length > 0 ? 'ov-nx-magic-projects' : 'ov-nx-magic-bento')}
              className="ov-nx-magicui__btn-glow"
            >
              <span>Explore Showcase</span>
              <NxIcons.external />
            </a>
            {social.email && (
              <a href={`mailto:${social.email}`} className="ov-nx-magicui__btn-ghost">
                <NxIcons.mail /> Get in Touch
              </a>
            )}
          </div>
        </section>
      </div>

      {/* Section 1: Signature Magic UI Bento Overview */}
      <section id="ov-nx-magic-bento" className="ov-nx-magicui__section">
        <div className="ov-nx-magicui__sec-head">
          <span className="bento-badge">Core Capabilities</span>
          <h3>Tech Orbit & Live Signal</h3>
        </div>

        <div className="ov-nx-magicui__bento-top">
          <NxSpotlightCard className="ov-nx-magicui__bento-wide" beam>
            <div className="ov-nx-magicui__orbit-layout">
              <div className="ov-nx-magicui__orbit-info">
                <span className="bento-badge">Tech Stack</span>
                <h4>Skills & Technologies</h4>
                <p>Interactive ecosystem of tools, languages, and frameworks powering my builds.</p>
                <div className="ov-nx-magicui__chips">
                  {(skills.length ? skills : ['JavaScript', 'React', 'System Design']).map((s) => (
                    <span key={s} className="magic-chip">{s}</span>
                  ))}
                </div>
              </div>
              <div className="ov-nx-magicui__orbit-stage" aria-hidden="true">
                <div className="ov-nx-magicui__orbit-ring ov-nx-magicui__orbit-ring--outer">
                  {orbitItems.slice(0, 4).map((skill, idx) => (
                    <span
                      key={skill}
                      className="ov-nx-magicui__orbit-node"
                      style={{ '--orbit-angle': `${idx * 90}deg` }}
                    >
                      {skill.slice(0, 6)}
                    </span>
                  ))}
                </div>
                <div className="ov-nx-magicui__orbit-ring ov-nx-magicui__orbit-ring--inner" />
                <div className="ov-nx-magicui__orbit-core">
                  <NxIcons.code />
                </div>
              </div>
            </div>
          </NxSpotlightCard>

          <NxSpotlightCard className="ov-nx-magicui__bento-side">
            <div className="ov-nx-magicui__card-head">
              <span className="bento-badge">Live Signal</span>
              <span className="ov-nx-magicui__ping-wrap"><span className="ov-nx-magicui__ping" /><span className="ov-nx-magicui__ping-dot" /></span>
            </div>
            <h4>Open to Collaborate</h4>
            <p className="magic-status">Available for new projects</p>

            {/* Animated SVG Beam */}
            <div className="ov-nx-magicui__beam-box" aria-hidden="true">
              <div className="ov-nx-magicui__beam-node"><NxIcons.terminal /></div>
              <svg className="ov-nx-magicui__beam-svg" viewBox="0 0 160 28" preserveAspectRatio="none">
                <path d="M 8 14 Q 80 2 152 14" stroke="rgba(139,92,246,0.28)" strokeWidth="2" fill="none" />
                <path className="ov-nx-magicui__beam-flow" d="M 8 14 Q 80 2 152 14" stroke="url(#ovNxBeamGrad)" strokeWidth="2.5" fill="none" />
                <defs>
                  <linearGradient id="ovNxBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="50%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="ov-nx-magicui__beam-node ov-nx-magicui__beam-node--accent"><NxIcons.sparkles /></div>
            </div>

            <div className="ov-nx-magicui__mini-stats">
              <div><strong>{experience.length}</strong><span>Experience</span></div>
              <div><strong>{projects.length}</strong><span>Projects</span></div>
              <div><strong>{skills.length}</strong><span>Skills</span></div>
            </div>
          </NxSpotlightCard>
        </div>
      </section>

      {/* Section 2: Featured Projects */}
      {projects.length > 0 && (
        <section id="ov-nx-magic-projects" className="ov-nx-magicui__section">
          <div className="ov-nx-magicui__sec-head">
            <span className="bento-badge">Featured Work</span>
            <h3>Projects Showcase</h3>
          </div>
          <div className="ov-nx-magicui__grid-2">
            {projects.map((proj, idx) => (
              <NxSpotlightCard key={proj.id || idx} className="ov-nx-magicui__proj-card" beam={idx === 0}>
                {proj.image ? (
                  <div className="ov-nx-magicui__proj-media">
                    <img src={proj.image} alt={proj.title} className="ov-nx-magicui__proj-img" />
                  </div>
                ) : (
                  <div className="ov-nx-magicui__proj-visual">
                    <div className="ov-nx-magicui__proj-grid-mini" aria-hidden="true" />
                    <span className="ov-nx-magicui__proj-icon"><NxIcons.layers /></span>
                    <span className="ov-nx-magicui__proj-index">0{idx + 1}</span>
                  </div>
                )}
                <div className="ov-nx-magicui__proj-content">
                  <div className="ov-nx-magicui__card-head">
                    <h4>{proj.title}</h4>
                    {nextJsSafeUrl(proj.link) && (
                      <a href={nextJsSafeUrl(proj.link)} target="_blank" rel="noreferrer" className="ov-nx-magicui__proj-link" aria-label={`Open ${proj.title}`}>
                        Visit <NxIcons.external />
                      </a>
                    )}
                  </div>
                  {proj.description && <p className="magic-desc">{proj.description}</p>}
                  {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                    <div className="ov-nx-magicui__chips">
                      {proj.technologies.slice(0, 6).map((t) => (
                        <span key={t} className="magic-chip magic-chip--sm">{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              </NxSpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* Section 3: Experience */}
      {experience.length > 0 && (
        <section id="ov-nx-magic-experience" className="ov-nx-magicui__section">
          <div className="ov-nx-magicui__sec-head">
            <span className="bento-badge">Career Path</span>
            <h3>Experience</h3>
          </div>
          <div className="ov-nx-magicui__grid-2">
            {experience.map((exp, idx) => (
              <NxSpotlightCard key={exp.id || idx} className="ov-nx-magicui__record-card">
                <div className="ov-nx-magicui__card-head">
                  <span className="ov-nx-magicui__record-icon"><NxIcons.briefcase /></span>
                  {exp.duration && <span className="magic-date">{exp.duration}</span>}
                </div>
                <h4>{exp.title}</h4>
                {exp.organization && <p className="magic-sub">{exp.organization}</p>}
                {exp.description && <p className="magic-desc">{exp.description}</p>}
              </NxSpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* Section 4: Education */}
      {education.length > 0 && (
        <section id="ov-nx-magic-education" className="ov-nx-magicui__section">
          <div className="ov-nx-magicui__sec-head">
            <span className="bento-badge">Academics</span>
            <h3>Education</h3>
          </div>
          <div className="ov-nx-magicui__grid-2">
            {education.map((edu, idx) => (
              <NxSpotlightCard key={edu.id || idx} className="ov-nx-magicui__record-card">
                <div className="ov-nx-magicui__card-head">
                  <span className="ov-nx-magicui__record-icon"><NxIcons.graduation /></span>
                  {edu.duration && <span className="magic-date">{edu.duration}</span>}
                </div>
                <h4>{edu.title}</h4>
                {edu.organization && <p className="magic-sub">{edu.organization}</p>}
                {edu.description && <p className="magic-desc">{edu.description}</p>}
              </NxSpotlightCard>
            ))}
          </div>
        </section>
      )}

      <footer className="ov-nx-magicui__dock">
        {social.github && nextJsSafeUrl(social.github) && (
          <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" title="GitHub"><NxIcons.github /><span>GitHub</span></a>
        )}
        {social.linkedin && nextJsSafeUrl(social.linkedin) && (
          <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" title="LinkedIn"><NxIcons.linkedin /><span>LinkedIn</span></a>
        )}
        {social.twitter && nextJsSafeUrl(social.twitter) && (
          <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer" title="Twitter"><NxIcons.twitter /><span>Twitter</span></a>
        )}
        {social.email && (
          <a href={`mailto:${social.email}`} title="Email"><NxIcons.mail /><span>Email</span></a>
        )}
        {!social.github && !social.linkedin && !social.twitter && !social.email && (
          <span className="ov-nx-magicui__dock-empty"><NxIcons.sparkles /> Magic UI Bento</span>
        )}
      </footer>
    </main>
  );
}

/* ---------------- 6. Yuji MUI (Material Gradient Hero & Vertical Timeline) ---------------- */
function YujiMuiDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Software Engineer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  return (
    <main className="ov-nx-direct ov-nx-yuji">
      <nav className="ov-nx-yuji__appbar">
        <span className="ov-nx-yuji__brand">{name.split(' ')[0] || 'Portfolio'}</span>
        <div className="ov-nx-yuji__nav-links">
          <a href="#ov-nx-yuji-expertise" onClick={nxScrollTo('ov-nx-yuji-expertise')}>Expertise</a>
          {experience.length > 0 && <a href="#ov-nx-yuji-history" onClick={nxScrollTo('ov-nx-yuji-history')}>History</a>}
          {projects.length > 0 && <a href="#ov-nx-yuji-projects" onClick={nxScrollTo('ov-nx-yuji-projects')}>Projects</a>}
          <a href="#ov-nx-yuji-contact" onClick={nxScrollTo('ov-nx-yuji-contact')}>Contact</a>
        </div>
      </nav>

      <header className="ov-nx-yuji__header">
        <div className="ov-nx-yuji__hero-bg" aria-hidden="true" />
        <div className="ov-nx-yuji__hero-inner">
          <div className="ov-nx-yuji__avatar-wrap">
            {avatar ? (
              <img src={avatar} alt={`${name} avatar`} className="ov-nx-yuji__avatar" {...nextJsEditableProps('avatar', onEdit)} />
            ) : (
              <button type="button" className="ov-nx-yuji__avatar ov-nx-yuji__avatar--empty" {...nextJsEditableProps('avatar', onEdit)}>
                {(name || 'Y').slice(0, 1).toUpperCase()}
              </button>
            )}
          </div>
          <div className="ov-nx-yuji__hero-text">
            <div className="ov-nx-yuji__social">
              {social.github && nextJsSafeUrl(social.github) && <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" aria-label="GitHub"><NxIcons.github /></a>}
              {social.linkedin && nextJsSafeUrl(social.linkedin) && <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" aria-label="LinkedIn"><NxIcons.linkedin /></a>}
              {social.email && <a href={`mailto:${social.email}`} aria-label="Email"><NxIcons.mail /></a>}
            </div>
            <h1 {...nextJsEditableProps('name', onEdit)}>{name}</h1>
            <h2 {...nextJsEditableProps('title', onEdit)}>{title}</h2>
            <p className="ov-nx-yuji__bio" {...nextJsEditableProps('bio', onEdit)}>
              {bio || 'Experienced software engineer focused on scalable web platforms, crisp architecture, and impactful product delivery.'}
            </p>
          </div>
        </div>
      </header>

      {skills.length > 0 && (
        <section id="ov-nx-yuji-expertise" className="ov-nx-yuji__section">
          <h3>Expertise</h3>
          <div className="ov-nx-yuji__expertise-grid">
            <article className="ov-nx-yuji__mui-card">
              <div className="ov-nx-yuji__card-icon"><NxIcons.code /></div>
              <h4>Technical Stack & Core Skills</h4>
              <p>Technologies and tools used across production builds and experiments.</p>
              <div className="ov-nx-yuji__chips">
                {skills.map(s => <span key={s} className="yuji-chip">{s}</span>)}
              </div>
            </article>
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <section id="ov-nx-yuji-history" className="ov-nx-yuji__section">
          <h3>Career History</h3>
          <div className="ov-nx-yuji__timeline">
            {experience.map((item, idx) => (
              <div key={item.id || idx} className="ov-nx-yuji__timeline-item">
                <div className="timeline-marker"><NxIcons.briefcase /></div>
                <div className="timeline-card">
                  <span className="timeline-date">{item.duration || 'Current'}</span>
                  <h4>{item.title}</h4>
                  {item.organization && <p className="timeline-org">{item.organization}</p>}
                  {item.description && <p className="timeline-desc">{item.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section id="ov-nx-yuji-projects" className="ov-nx-yuji__section">
          <h3>Projects</h3>
          <div className="ov-nx-yuji__grid">
            {projects.map((proj, idx) => (
              <article key={proj.id || idx} className="ov-nx-yuji__project-card">
                {proj.image ? (
                  <div className="ov-nx-yuji__proj-img"><img src={proj.image} alt={proj.title} /></div>
                ) : (
                  <div className="ov-nx-yuji__proj-cover"><NxIcons.layers /></div>
                )}
                <div className="ov-nx-yuji__proj-body">
                  <h4>
                    {nextJsSafeUrl(proj.link) ? (
                      <a href={nextJsSafeUrl(proj.link)} target="_blank" rel="noreferrer">{proj.title} <NxIcons.external /></a>
                    ) : proj.title}
                  </h4>
                  {proj.description && <p>{proj.description}</p>}
                  {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                    <div className="ov-nx-yuji__chips">
                      {proj.technologies.map(t => <span key={t} className="yuji-chip yuji-chip--sm">{t}</span>)}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="ov-nx-yuji__section">
          <h3>Education</h3>
          <div className="ov-nx-yuji__timeline">
            {education.map((edu, idx) => (
              <div key={edu.id || idx} className="ov-nx-yuji__timeline-item">
                <div className="timeline-marker"><NxIcons.graduation /></div>
                <div className="timeline-card">
                  {edu.duration && <span className="timeline-date">{edu.duration}</span>}
                  <h4>{edu.title}</h4>
                  {edu.organization && <p className="timeline-org">{edu.organization}</p>}
                  {edu.description && <p className="timeline-desc">{edu.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer id="ov-nx-yuji-contact" className="ov-nx-yuji__footer">
        <h3>Collaborate</h3>
        <p>Ready to build and ship? Let’s connect.</p>
        {social.email && <a href={`mailto:${social.email}`} className="yuji-contact-btn"><NxIcons.mail /> {social.email}</a>}
      </footer>
    </main>
  );
}

/* ---------------- 7. Soumya Particle (Live Constellation Canvas & 3D Tilt) ---------------- */
function SoumyaParticleDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Full Stack Developer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  const typingRoles = nxUseMemo(() => {
    const items = [title];
    if (skills.length > 0) items.push(`${skills[0]} Engineer`);
    items.push('Open Source Contributor');
    return [...new Set(items.filter(Boolean))];
  }, [title, skills]);

  return (
    <main className="ov-nx-direct ov-nx-soumya">
      <NxParticleCanvas color="#cd5ff8" accent="#00d2df" count={62} />
      <nav className="ov-nx-soumya__nav">
        <a href="#ov-nx-soumya-home" onClick={nxScrollTo('ov-nx-soumya-home')} className="ov-nx-soumya__brand">
          {(name || 'S').slice(0, 2).toUpperCase()}.
        </a>
        <div className="ov-nx-soumya__nav-links">
          <a href="#ov-nx-soumya-home" onClick={nxScrollTo('ov-nx-soumya-home')}>Home</a>
          <a href="#ov-nx-soumya-about" onClick={nxScrollTo('ov-nx-soumya-about')}>About</a>
          {projects.length > 0 && <a href="#ov-nx-soumya-projects" onClick={nxScrollTo('ov-nx-soumya-projects')}>Projects</a>}
          {(experience.length > 0 || education.length > 0) && <a href="#ov-nx-soumya-resume" onClick={nxScrollTo('ov-nx-soumya-resume')}>Resume</a>}
        </div>
      </nav>

      <section id="ov-nx-soumya-home" className="ov-nx-soumya__hero">
        <div className="ov-nx-soumya__hero-text">
          <p className="ov-nx-soumya__greet">Hi There! <span className="wave">👋🏻</span></p>
          <h1 {...nextJsEditableProps('name', onEdit)}>I’M <span className="purple-text">{name.toUpperCase()}</span></h1>
          <div className="ov-nx-soumya__type-row" {...nextJsEditableProps('title', onEdit)}>
            <NxTypewriter strings={typingRoles} className="purple-text" />
          </div>
        </div>
        <div className="ov-nx-soumya__hero-avatar">
          <NxTiltCard className="ov-nx-soumya__avatar-tilt">
            <div className="ov-nx-soumya__orb-ring" aria-hidden="true" />
            {avatar ? (
              <img src={avatar} alt={`${name} avatar`} className="soumya-avatar" {...nextJsEditableProps('avatar', onEdit)} />
            ) : (
              <button type="button" className="soumya-avatar soumya-avatar--empty" {...nextJsEditableProps('avatar', onEdit)}>
                {(name || 'S').slice(0, 1).toUpperCase()}
              </button>
            )}
          </NxTiltCard>
        </div>
      </section>

      <section id="ov-nx-soumya-about" className="ov-nx-soumya__section">
        <h2>LET ME <span className="purple-text">INTRODUCE</span> MYSELF</h2>
        <p className="ov-nx-soumya__bio" {...nextJsEditableProps('bio', onEdit)}>
          {bio || 'I fell in love with programming and love turning complex ideas into fast, resilient web products.'}
        </p>
        {skills.length > 0 && (
          <>
            <h3 className="section-heading">Professional <span className="purple-text">Skillset</span></h3>
            <div className="ov-nx-soumya__tech-icons">
              {skills.map(s => (
                <NxTiltCard key={s} className="tech-icon-card">
                  <span className="tech-icon-card__spark"><NxIcons.code /></span>
                  <p>{s}</p>
                </NxTiltCard>
              ))}
            </div>
          </>
        )}
      </section>

      {projects.length > 0 && (
        <section id="ov-nx-soumya-projects" className="ov-nx-soumya__section">
          <h2>My Recent <span className="purple-text">Works</span></h2>
          <p className="section-sub">Here are a few projects I have worked on recently.</p>
          <div className="ov-nx-soumya__projects-grid">
            {projects.map((proj, idx) => (
              <NxTiltCard key={proj.id || idx} className="soumya-proj-card">
                {proj.image ? (
                  <img src={proj.image} alt={proj.title} />
                ) : (
                  <div className="soumya-proj-cover"><NxIcons.layers /></div>
                )}
                <h3>{proj.title}</h3>
                {proj.description && <p>{proj.description}</p>}
                {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                  <div className="soumya-chips">
                    {proj.technologies.map(t => <span key={t}>{t}</span>)}
                  </div>
                )}
                {nextJsSafeUrl(proj.link) && (
                  <a href={nextJsSafeUrl(proj.link)} target="_blank" rel="noreferrer" className="soumya-btn">
                    View Demo <NxIcons.external />
                  </a>
                )}
              </NxTiltCard>
            ))}
          </div>
        </section>
      )}

      {(experience.length > 0 || education.length > 0) && (
        <section id="ov-nx-soumya-resume" className="ov-nx-soumya__section">
          <h2>Career & <span className="purple-text">Education</span></h2>
          <div className="ov-nx-soumya__timeline-grid">
            {experience.map((exp, idx) => (
              <NxTiltCard key={exp.id || idx} className="soumya-resume-card">
                <span className="card-badge">Experience</span>
                <h3>{exp.title}</h3>
                {exp.organization && <p className="purple-text">{exp.organization} {exp.duration ? `· ${exp.duration}` : ''}</p>}
                {exp.description && <p className="soumya-resume-desc">{exp.description}</p>}
              </NxTiltCard>
            ))}
            {education.map((edu, idx) => (
              <NxTiltCard key={edu.id || idx} className="soumya-resume-card">
                <span className="card-badge">Education</span>
                <h3>{edu.title}</h3>
                {edu.organization && <p className="purple-text">{edu.organization} {edu.duration ? `· ${edu.duration}` : ''}</p>}
                {edu.description && <p className="soumya-resume-desc">{edu.description}</p>}
              </NxTiltCard>
            ))}
          </div>
        </section>
      )}

      <footer className="ov-nx-soumya__footer">
        <h2>FIND ME ON</h2>
        <p>Feel free to <span className="purple-text">connect</span> with me</p>
        <div className="soumya-social-icons">
          {social.github && nextJsSafeUrl(social.github) && <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" aria-label="GitHub"><NxIcons.github /></a>}
          {social.linkedin && nextJsSafeUrl(social.linkedin) && <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" aria-label="LinkedIn"><NxIcons.linkedin /></a>}
          {social.twitter && nextJsSafeUrl(social.twitter) && <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer" aria-label="Twitter"><NxIcons.twitter /></a>}
          {social.email && <a href={`mailto:${social.email}`} aria-label="Email"><NxIcons.mail /></a>}
        </div>
      </footer>
    </main>
  );
}

/* ---------------- 8. Devfolio (Saad Pasta DeveloperFolio) ---------------- */
function DevfolioDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Full Stack Software Engineer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  return (
    <main className="ov-nx-direct ov-nx-devfolio">
      <header className="ov-nx-devfolio__nav">
        <a href="#ov-nx-devfolio-greet" onClick={nxScrollTo('ov-nx-devfolio-greet')} className="ov-nx-devfolio__logo">
          &lt; <span>{name}</span> /&gt;
        </a>
        <nav>
          {skills.length > 0 && <a href="#ov-nx-devfolio-skills" onClick={nxScrollTo('ov-nx-devfolio-skills')}>Skills</a>}
          {experience.length > 0 && <a href="#ov-nx-devfolio-work" onClick={nxScrollTo('ov-nx-devfolio-work')}>Experience</a>}
          {education.length > 0 && <a href="#ov-nx-devfolio-education" onClick={nxScrollTo('ov-nx-devfolio-education')}>Education</a>}
          {projects.length > 0 && <a href="#ov-nx-devfolio-projects" onClick={nxScrollTo('ov-nx-devfolio-projects')}>Projects</a>}
          <a href="#ov-nx-devfolio-contact" onClick={nxScrollTo('ov-nx-devfolio-contact')}>Contact Me</a>
        </nav>
      </header>

      <section id="ov-nx-devfolio-greet" className="ov-nx-devfolio__hero">
        <div className="ov-nx-devfolio__hero-body">
          <h1 {...nextJsEditableProps('name', onEdit)}>
            Hi all, I’m {name} <span className="devfolio-wave">👋</span>
          </h1>
          <p className="ov-nx-devfolio__role" {...nextJsEditableProps('title', onEdit)}>{title}</p>
          <p className="ov-nx-devfolio__bio" {...nextJsEditableProps('bio', onEdit)}>
            {bio || 'A passionate Full Stack Software Developer having experience building Web and Cloud applications with modern libraries and frameworks.'}
          </p>
          <div className="ov-nx-devfolio__social">
            {social.github && nextJsSafeUrl(social.github) && <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" className="devfolio-social-btn devfolio-social-btn--gh" aria-label="GitHub"><NxIcons.github /></a>}
            {social.linkedin && nextJsSafeUrl(social.linkedin) && <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" className="devfolio-social-btn devfolio-social-btn--li" aria-label="LinkedIn"><NxIcons.linkedin /></a>}
            {social.twitter && nextJsSafeUrl(social.twitter) && <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer" className="devfolio-social-btn devfolio-social-btn--tw" aria-label="Twitter"><NxIcons.twitter /></a>}
            {social.email && <a href={`mailto:${social.email}`} className="devfolio-social-btn devfolio-social-btn--em" aria-label="Email"><NxIcons.mail /></a>}
          </div>
          <div className="ov-nx-devfolio__cta">
            <a href="#ov-nx-devfolio-contact" onClick={nxScrollTo('ov-nx-devfolio-contact')} className="devfolio-btn devfolio-btn--primary">CONTACT ME</a>
            {social.github && nextJsSafeUrl(social.github) && (
              <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" className="devfolio-btn devfolio-btn--secondary">★ STAR ON GITHUB</a>
            )}
          </div>
        </div>

        <div className="ov-nx-devfolio__hero-avatar">
          <div className="devfolio-hero-blob" aria-hidden="true" />
          {avatar ? (
            <img src={avatar} alt={`${name} avatar`} className="devfolio-avatar" {...nextJsEditableProps('avatar', onEdit)} />
          ) : (
            <button type="button" className="devfolio-avatar devfolio-avatar--empty" {...nextJsEditableProps('avatar', onEdit)}>
              {(name || 'D').slice(0, 1).toUpperCase()}
            </button>
          )}
        </div>
      </section>

      {skills.length > 0 && (
        <section id="ov-nx-devfolio-skills" className="ov-nx-devfolio__section">
          <h2>What I do</h2>
          <p className="sub-title">ENGINEER WHO LOVES EXPLORING MODERN TECH STACKS</p>
          <div className="ov-nx-devfolio__skills-layout">
            <div className="ov-nx-devfolio__skills-chips">
              {skills.map(s => (
                <span key={s} className="devfolio-skill-badge"><NxIcons.code /> {s}</span>
              ))}
            </div>
            <div className="ov-nx-devfolio__proficiency">
              <h3>Proficiency</h3>
              {skills.slice(0, 4).map((s, idx) => {
                const pct = nxSkillPercent(idx, skills.length);
                return (
                  <div key={s} className="devfolio-meter">
                    <div className="devfolio-meter__label"><span>{s}</span><span>{pct}%</span></div>
                    <div className="devfolio-meter__track"><div className="devfolio-meter__fill" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <section id="ov-nx-devfolio-work" className="ov-nx-devfolio__section">
          <h2>Experiences</h2>
          <div className="ov-nx-devfolio__cards-grid">
            {experience.map((exp, idx) => (
              <article key={exp.id || idx} className="devfolio-exp-card">
                <div className="devfolio-exp-card__banner">
                  <span>{exp.organization || 'Experience'}</span>
                </div>
                <div className="devfolio-exp-card__avatar">{(exp.organization || exp.title || 'E').slice(0, 1).toUpperCase()}</div>
                <div className="devfolio-exp-card__body">
                  <h3>{exp.title}</h3>
                  {exp.duration && <small>{exp.duration}</small>}
                  {exp.description && <p>{exp.description}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section id="ov-nx-devfolio-education" className="ov-nx-devfolio__section">
          <h2>Education</h2>
          <div className="ov-nx-devfolio__cards-grid">
            {education.map((edu, idx) => (
              <article key={edu.id || idx} className="devfolio-edu-card">
                <div className="devfolio-edu-card__icon"><NxIcons.graduation /></div>
                <div>
                  <h3>{edu.title}</h3>
                  {edu.organization && <h4>{edu.organization}</h4>}
                  {edu.duration && <small>{edu.duration}</small>}
                  {edu.description && <p>{edu.description}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section id="ov-nx-devfolio-projects" className="ov-nx-devfolio__section">
          <h2>Open Source & Featured Projects</h2>
          <div className="ov-nx-devfolio__cards-grid">
            {projects.map((proj, idx) => (
              <article key={proj.id || idx} className="devfolio-proj-card">
                {proj.image && <img src={proj.image} alt={proj.title} />}
                <div className="devfolio-proj-card__head">
                  <NxIcons.folder />
                  <h3>{nextJsSafeUrl(proj.link) ? <a href={nextJsSafeUrl(proj.link)} target="_blank" rel="noreferrer">{proj.title} <NxIcons.external /></a> : proj.title}</h3>
                </div>
                {proj.description && <p>{proj.description}</p>}
                {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                  <div className="devfolio-tech-chips">
                    {proj.technologies.map(t => <span key={t}>{t}</span>)}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      <footer id="ov-nx-devfolio-contact" className="ov-nx-devfolio__footer">
        <h2>Reach Out to me!</h2>
        <p>DISCUSS A PROJECT OR JUST WANT TO SAY HI? MY INBOX IS OPEN FOR ALL.</p>
        {social.email && <a href={`mailto:${social.email}`} className="devfolio-btn devfolio-btn--primary"><NxIcons.mail /> {social.email}</a>}
      </footer>
    </main>
  );
}

/* ---------------- 9. Creative Neon Portfolio (LRC Animated Aurora & Neobrutalist Neon) ---------------- */
function LrcPortfolioDirect({ profileData = {}, textOverrides = {}, imageOverrides = {}, onEdit }) {
  const safeProfile = profileData || {};
  const social = safeProfile.social || {};
  const skills = nxExpandSkills(safeProfile.skills);
  const projects = Array.isArray(safeProfile.projects) ? safeProfile.projects : [];
  const experience = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const education = Array.isArray(safeProfile.education) ? safeProfile.education : [];

  const name = textOverrides?.name || safeProfile.name || 'Your Name';
  const title = textOverrides?.title || safeProfile.title || 'Creative Developer';
  const bio = textOverrides?.bio || safeProfile.bio;
  const avatar = imageOverrides?.avatar || safeProfile.avatar;

  const typingSubtitles = nxUseMemo(() => {
    const list = [title];
    if (skills.length > 0) list.push(`${skills.slice(0, 2).join(' & ')} Creator`);
    list.push('Interactive Web Architect');
    return [...new Set(list.filter(Boolean))];
  }, [title, skills]);

  return (
    <main className="ov-nx-direct ov-nx-lrc">
      <div className="ov-nx-lrc__glow-bg" aria-hidden="true">
        <div className="ov-nx-lrc__glow-blob ov-nx-lrc__glow-blob--purple" />
        <div className="ov-nx-lrc__glow-blob ov-nx-lrc__glow-blob--teal" />
      </div>
      <div className="ov-nx-lrc__grid-overlay" aria-hidden="true" />

      <nav className="ov-nx-lrc__nav">
        <a href="#ov-nx-lrc-top" onClick={nxScrollTo('ov-nx-lrc-top')} className="ov-nx-lrc__brand">
          &lt;{((name && name.split(' ')[0]) || 'Portfolio')}/&gt;
        </a>
        <div className="ov-nx-lrc__nav-links">
          {skills.length > 0 && <a href="#ov-nx-lrc-skills" onClick={nxScrollTo('ov-nx-lrc-skills')}>Skills</a>}
          {projects.length > 0 && <a href="#ov-nx-lrc-projects" onClick={nxScrollTo('ov-nx-lrc-projects')}>Projects</a>}
          {experience.length > 0 && <a href="#ov-nx-lrc-experience" onClick={nxScrollTo('ov-nx-lrc-experience')}>Experience</a>}
          <a href="#ov-nx-lrc-contact" onClick={nxScrollTo('ov-nx-lrc-contact')}>Contact</a>
        </div>
      </nav>

      <section id="ov-nx-lrc-top" className="ov-nx-lrc__hero">
        {avatar ? (
          <img className="ov-nx-lrc__avatar" src={avatar} alt={`${name} avatar`} {...nextJsEditableProps('avatar', onEdit)} />
        ) : (
          <button type="button" className="ov-nx-lrc__avatar ov-nx-lrc__avatar--empty" {...nextJsEditableProps('avatar', onEdit)} aria-label="Edit avatar">
            {(name || 'C').slice(0, 1).toUpperCase()}
          </button>
        )}
        <div className="ov-nx-lrc__badge"><NxIcons.sparkles /> Creative Developer Space</div>
        <h1 className="ov-nx-lrc__title" {...nextJsEditableProps('name', onEdit)}>
          Hi, I’m <span className="ov-nx-lrc__gradient-text">{name}</span>
        </h1>
        <h2 className="ov-nx-lrc__subtitle" {...nextJsEditableProps('title', onEdit)}>
          <NxTypewriter strings={typingSubtitles} />
        </h2>
        <p className="ov-nx-lrc__bio" {...nextJsEditableProps('bio', onEdit)}>
          {bio || 'Passionate developer crafting modern, engaging, and dynamic web experiences with bold visual craft.'}
        </p>
        <div className="ov-nx-lrc__actions">
          <a href="#ov-nx-lrc-projects" onClick={nxScrollTo(projects.length ? 'ov-nx-lrc-projects' : 'ov-nx-lrc-skills')} className="ov-nx-lrc__btn ov-nx-lrc__btn--primary">
            Explore Work <NxIcons.external />
          </a>
          {social.email && (
            <a href={`mailto:${social.email}`} className="ov-nx-lrc__btn ov-nx-lrc__btn--secondary">
              <NxIcons.mail /> Get in Touch
            </a>
          )}
        </div>
      </section>

      {skills.length > 0 && (
        <section id="ov-nx-lrc-skills" className="ov-nx-lrc__section">
          <h2 className="ov-nx-lrc__section-title">Skills & Technologies</h2>
          <div className="ov-nx-lrc__chips">
            {skills.map((skill) => (
              <span key={skill} className="ov-nx-lrc__chip"><NxIcons.code /> {skill}</span>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section id="ov-nx-lrc-projects" className="ov-nx-lrc__section">
          <h2 className="ov-nx-lrc__section-title">Featured Projects</h2>
          <div className="ov-nx-lrc__grid">
            {projects.map((project, idx) => (
              <NxTiltCard key={project.id || idx} className="ov-nx-lrc__card">
                {project.image ? (
                  <img src={project.image} alt={project.title} className="ov-nx-lrc__card-img" />
                ) : (
                  <div className="ov-nx-lrc__card-cover"><NxIcons.layers /></div>
                )}
                <div className="ov-nx-lrc__card-body">
                  <h3>
                    {nextJsSafeUrl(project.link) ? (
                      <a href={nextJsSafeUrl(project.link)} target="_blank" rel="noreferrer">{project.title} <NxIcons.external /></a>
                    ) : project.title}
                  </h3>
                  {project.description && <p>{project.description}</p>}
                  {Array.isArray(project.technologies) && project.technologies.length > 0 && (
                    <div className="ov-nx-lrc__card-tags">
                      {project.technologies.map((t) => <span key={t}>{t}</span>)}
                    </div>
                  )}
                </div>
              </NxTiltCard>
            ))}
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <section id="ov-nx-lrc-experience" className="ov-nx-lrc__section">
          <h2 className="ov-nx-lrc__section-title">Experience</h2>
          <div className="ov-nx-lrc__timeline">
            {experience.map((item, idx) => (
              <article key={item.id || idx} className="ov-nx-lrc__timeline-item">
                <div className="ov-nx-lrc__timeline-dot" />
                <div className="ov-nx-lrc__timeline-content">
                  <h3>{item.title}</h3>
                  {(item.organization || item.duration) && (
                    <h4>{item.organization}{item.duration ? ` · ${item.duration}` : ''}</h4>
                  )}
                  {item.description && <p>{item.description}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section id="ov-nx-lrc-education" className="ov-nx-lrc__section">
          <h2 className="ov-nx-lrc__section-title">Education</h2>
          <div className="ov-nx-lrc__grid">
            {education.map((item, idx) => (
              <NxTiltCard key={item.id || idx} className="ov-nx-lrc__card">
                <div className="ov-nx-lrc__card-body">
                  <h3>{item.title}</h3>
                  {(item.organization || item.duration) && (
                    <h4>{item.organization}{item.duration ? ` · ${item.duration}` : ''}</h4>
                  )}
                  {item.description && <p>{item.description}</p>}
                </div>
              </NxTiltCard>
            ))}
          </div>
        </section>
      )}

      <footer id="ov-nx-lrc-contact" className="ov-nx-lrc__footer">
        <h2>Let’s Connect</h2>
        <p>Feel free to reach out for collaborations, freelance builds, or project discussions.</p>
        <div className="ov-nx-lrc__social-links">
          {social.email && <a href={`mailto:${social.email}`} className="ov-nx-lrc__btn ov-nx-lrc__btn--primary"><NxIcons.mail /> Email Me</a>}
          {social.github && nextJsSafeUrl(social.github) && <a href={nextJsSafeUrl(social.github)} target="_blank" rel="noreferrer" className="ov-nx-lrc__btn ov-nx-lrc__btn--secondary"><NxIcons.github /> GitHub</a>}
          {social.linkedin && nextJsSafeUrl(social.linkedin) && <a href={nextJsSafeUrl(social.linkedin)} target="_blank" rel="noreferrer" className="ov-nx-lrc__btn ov-nx-lrc__btn--secondary"><NxIcons.linkedin /> LinkedIn</a>}
          {social.twitter && nextJsSafeUrl(social.twitter) && <a href={nextJsSafeUrl(social.twitter)} target="_blank" rel="noreferrer" className="ov-nx-lrc__btn ov-nx-lrc__btn--secondary"><NxIcons.twitter /> Twitter</a>}
        </div>
      </footer>
    </main>
  );
}

/* ---------------- Main NextJs Template Dispatcher ---------------- */
function NextJsTemplateRenderer({ templateId, profileData, textOverrides = {}, imageOverrides = {}, onEdit }) {
  if (!profileData) return <div role="status">Profile data is unavailable for this template preview.</div>;
  const props = { profileData, textOverrides, imageOverrides, onEdit };
  const renderers = {
    'tpl-minimal-portfolio': MinimalPortfolioDirect,
    'tpl-my-website': MyWebsiteDirect,
    'tpl-portfolio-next': PortfolioNextDirect,
    'tpl-said-dev': SaidDevDirect,
    'tpl-magicui-core': MagicUiCoreDirect,
    'tpl-yuji-mui': YujiMuiDirect,
    'tpl-soumya-particle': SoumyaParticleDirect,
    'tpl-devfolio': DevfolioDirect,
    'tpl-lrc-portfolio': LrcPortfolioDirect,
  };
  const Component = renderers[templateId];
  return Component ? <Component {...props} /> : <div role="alert">This direct template is not available in this frontend build.</div>;
}

window.NextJsTemplateRenderer = NextJsTemplateRenderer;
