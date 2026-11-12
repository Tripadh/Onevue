/* Interactive portfolio rendering shared by the website editor and preview page. */
function PortfolioPreviewFrame({ dto, username, customization, templateId = 'magicui-portfolio', height = 720 }) {
  const profile = dto && dto.profile ? dto.profile : (dto || {});
  const sections = Array.isArray(customization?.visibleSections)
    ? customization.visibleSections
    : ['about', 'education', 'projects', 'skills', 'achievements', 'contact'];
  const accent = customization?.accentColor || 'var(--accent-text)';
  const style = templateId === 'orbital-depth' ? 'orbital'
    : templateId === 'prism-gallery' ? 'prism'
      : templateId === 'kinetic-studio' ? 'kinetic' : 'classic';
  const name = profile.name || profile.fullName || username || 'Your name';
  const headline = profile.headline || profile.title || 'Your professional headline';
  const values = (key) => Array.isArray(profile[key]) ? profile[key] : [];
  const label = (value) => typeof value === 'string'
    ? value
    : value?.title || value?.name || value?.degree || value?.role || value?.institution || '';
  const detail = (value) => typeof value === 'string'
    ? ''
    : value?.description || value?.shortDescription || value?.fieldOfStudy || value?.organization || '';
  const sectionTitles = { about: 'About', education: 'Education', experience: 'Experience', projects: 'Selected work', skills: 'Skills', achievements: 'Achievements', contact: 'Contact' };

  function sectionContent(key) {
    if (key === 'about') return profile.summary || profile.bio || 'Add a short introduction to tell your story.';
    if (key === 'skills') return values('skills');
    if (key === 'education') return values('education');
    if (key === 'experience') return values('workExperience').length ? values('workExperience') : values('experience');
    if (key === 'projects') return values('projects').length ? values('projects') : values('portfolio');
    if (key === 'achievements') return values('achievements');
    if (key === 'contact') return [profile.email || profile.contacts?.email, profile.phone || profile.contacts?.phone, profile.website].filter(Boolean);
    return values(key);
  }

  return (
    <div
      className={`portfolio-preview-frame portfolio-preview-frame--${style}`}
      data-template={templateId}
      style={{ height, overflow: 'auto', '--preview-accent': accent }}
    >
      <header className="portfolio-preview-hero">
        <div className="portfolio-preview-art" aria-hidden="true">
          {style === 'orbital' && <><span className="portfolio-preview-orbit" /><span className="portfolio-preview-orbit portfolio-preview-orbit--tilt" /><span className="portfolio-preview-core">{String(name).split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span></>}
          {style === 'prism' && <span className="portfolio-preview-prism" />}
          {style === 'kinetic' && <span className="portfolio-preview-monogram">{String(name).split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span>}
          {style === 'classic' && <span className="portfolio-preview-core">{String(name).split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span>}
        </div>
        <span className="portfolio-preview-kicker">Onevue · {username || 'preview'}</span>
        <h1>{name}</h1>
        <p>{headline}</p>
      </header>
      <main className="portfolio-preview-content">
        {sections.map((key) => {
          const content = sectionContent(key);
          if (!content || (Array.isArray(content) && !content.length)) return null;
          return (
            <section key={key} className="portfolio-preview-section">
              <h2>{sectionTitles[key] || key}</h2>
              {Array.isArray(content)
                ? <div className={`portfolio-preview-items portfolio-preview-items--${key}`}>
                  {content.map((item, index) => (
                    <article className="portfolio-preview-card" key={`${key}-${index}`}>
                      <strong>{label(item)}</strong>
                      {detail(item) && <span>{detail(item)}</span>}
                    </article>
                  ))}
                </div>
                : <p>{content}</p>}
            </section>
          );
        })}
      </main>
    </div>
  );
}

window.PortfolioPreviewFrame = PortfolioPreviewFrame;
