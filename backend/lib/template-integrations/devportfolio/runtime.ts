import fs from "node:fs";
import path from "node:path";
import type { DevPortfolioSiteConfig } from "./types";
import { DevPortfolioInjector } from "./injector";

export const DEVPORTFOLIO_RUNTIME_CONTRACT = "onevue-profile-v1";

const NEUTRAL_SITE_CONFIG: DevPortfolioSiteConfig = {
  name: "Your Name",
  title: "Your headline",
  description: "Portfolio",
  accentColor: "#2563eb",
  social: { email: "profile@example.invalid", linkedin: "https://example.invalid", twitter: "https://example.invalid", github: "https://example.invalid" },
  aboutMe: "Your biography",
  skills: ["Skill"],
  projects: [{ name: "Project", description: "Project description", link: "https://example.invalid", skills: ["Skill"] }],
  experience: [{ company: "Company", title: "Role", dateRange: "Dates", bullets: ["Achievement"] }],
  education: [{ school: "School", degree: "Degree", dateRange: "Dates", achievements: ["Achievement"] }],
};

const RUNTIME_SCRIPT = String.raw`(() => {
  const base = document.querySelector('base')?.href || document.baseURI;
  const endpoint = new URL('_onevue/profile.json', base).toString();
  const text = (root, key, value) => root.querySelectorAll('[data-onevue="' + key + '"]').forEach((node) => { node.textContent = value == null ? '' : String(value); });
  const httpUrl = (value) => { try { const url = new URL(String(value || '')); return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''; } catch { return ''; } };
  const setLink = (node, value, kind) => {
    if (!node) return;
    const safe = kind === 'email' ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '')) ? 'mailto:' + String(value) : '') : httpUrl(value);
    if (!safe) { node.removeAttribute('href'); node.hidden = true; return; }
    node.href = safe; node.hidden = false;
    if (kind !== 'email') { node.target = '_blank'; node.rel = 'noopener noreferrer'; }
  };
  const items = (value) => Array.isArray(value) ? value : [];
  const fillList = (host, marker, values, update) => {
    if (!host) return;
    const seed = host.querySelector('[data-onevue-item="' + marker + '"]');
    if (!seed) return;
    const template = seed.cloneNode(true);
    host.replaceChildren();
    values.forEach((value, index) => { const clone = template.cloneNode(true); update(clone, value || {}, index); host.appendChild(clone); });
  };
  const showSection = (id, visible) => {
    const section = document.getElementById(id);
    if (section) section.hidden = !visible;
    document.querySelectorAll('header a[href="#' + id + '"]').forEach((link) => { if (link.parentElement) link.parentElement.hidden = !visible; });
  };
  fetch(endpoint, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } }).then((response) => {
    if (!response.ok) throw new Error('Profile data unavailable');
    return response.json();
  }).then((profile) => {
    if (!profile || typeof profile !== 'object') return;
    text(document, 'name', profile.name);
    text(document, 'title', profile.title);
    text(document, 'about', profile.aboutMe);
    document.title = [profile.name, profile.title].filter(Boolean).join(' - ');
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = String(profile.description || profile.title || 'Portfolio').slice(0, 300);
    if (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(String(profile.accentColor || ''))) document.documentElement.style.setProperty('--accent-color', profile.accentColor);
    document.querySelectorAll('[data-onevue-social]').forEach((node) => { const key = node.getAttribute('data-onevue-social'); setLink(node, profile.social && profile.social[key], key === 'email' ? 'email' : 'url'); });

    const skills = items(profile.skills).filter((value) => typeof value === 'string' && value.trim());
    fillList(document.querySelector('[data-onevue-list="skills"]'), 'skill', skills, (node, value) => { node.textContent = value; });
    showSection('projects', items(profile.projects).length > 0);
    fillList(document.querySelector('[data-onevue-list="projects"]'), 'project', items(profile.projects), (node, project, index) => {
      text(node, 'project-name', project.name); text(node, 'project-description', project.description);
      const count = node.querySelector('[data-onevue-project-number]'); if (count) count.textContent = String(index + 1).padStart(2, '0');
      const link = node.querySelector('[data-onevue-project-link]');
      const safe = httpUrl(project.link);
      if (link) { if (safe) { link.href = safe; link.target = '_blank'; link.rel = 'noopener noreferrer'; } else { link.removeAttribute('href'); link.removeAttribute('target'); link.removeAttribute('rel'); link.tabIndex = -1; } }
      fillList(node.querySelector('[data-onevue-list="project-skills"]'), 'project-skill', items(project.skills), (skill, value) => { skill.textContent = value; });
    });
    const experience = items(profile.experience);
    showSection('experience', experience.length > 0);
    fillList(document.querySelector('[data-onevue-list="experience"]'), 'experience', experience, (node, value) => {
      text(node, 'experience-title', value.title); text(node, 'experience-company', value.company); text(node, 'experience-dates', value.dateRange);
      fillList(node.querySelector('[data-onevue-list="experience-bullets"]'), 'experience-bullet', items(value.bullets), (bullet, item) => { bullet.textContent = item; });
    });
    const education = items(profile.education);
    showSection('education', education.length > 0);
    fillList(document.querySelector('[data-onevue-list="education"]'), 'education', education, (node, value) => {
      text(node, 'education-degree', value.degree); text(node, 'education-school', value.school); text(node, 'education-dates', value.dateRange);
      fillList(node.querySelector('[data-onevue-list="education-achievements"]'), 'education-achievement', items(value.achievements), (item, achievement) => { item.textContent = achievement; });
    });
  }).catch(() => {});
})();`;

function replaceOnce(source: string, needle: string, replacement: string, label: string): string {
  const index = source.indexOf(needle);
  if (index < 0 || source.indexOf(needle, index + needle.length) !== -1) throw new Error(`DevPortfolio runtime adaptation contract changed at '${label}'.`);
  return source.slice(0, index) + replacement + source.slice(index + needle.length);
}

function patchFile(sourceDir: string, relativePath: string, edits: Array<[string, string, string]>) {
  const file = path.join(sourceDir, relativePath);
  let text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  for (const [needle, replacement, label] of edits) text = replaceOnce(text, needle, replacement, label);
  fs.writeFileSync(file, text, "utf8");
}

/** Adapts only the isolated release copy; the canonical Astro source is read-only. */
export function prepareDevPortfolioRuntimeSource(sourceDir: string) {
  DevPortfolioInjector.injectSiteConfig(sourceDir, NEUTRAL_SITE_CONFIG);
  patchFile(sourceDir, "src/pages/index.astro", [
    ["<meta name=\"description\" content={siteConfig.description} />", "<meta name=\"description\" content={siteConfig.description} />", "description metadata"],
    ["  </head>", "    <script src=\"/_onevue/runtime.js\" defer></script>\n  </head>", "runtime script"],
  ]);
  patchFile(sourceDir, "src/components/Hero.astro", [
    ["<span style={{ color: siteConfig.accentColor }}", "<span data-onevue=\"name\" style={{ color: siteConfig.accentColor }}", "hero name"],
    ["      <p\n        class=\"mt-4 sm:mt-6 md:mt-8 text-pretty text-base sm:text-lg md:text-xl/8 font-medium text-gray-600 animate-fade-in animation-delay-400\"", "      <p\n        data-onevue=\"title\"\n        class=\"mt-4 sm:mt-6 md:mt-8 text-pretty text-base sm:text-lg md:text-xl/8 font-medium text-gray-600 animate-fade-in animation-delay-400\"", "hero title"],
    ["          aria-label=\"Email\"", "          aria-label=\"Email\"\n          data-onevue-social=\"email\"", "hero email"],
    ["          aria-label=\"LinkedIn\"", "          aria-label=\"LinkedIn\"\n          data-onevue-social=\"linkedin\"", "hero LinkedIn"],
    ["          aria-label=\"Twitter\"", "          aria-label=\"Twitter\"\n          data-onevue-social=\"twitter\"", "hero Twitter"],
    ["          aria-label=\"GitHub\"", "          aria-label=\"GitHub\"\n          data-onevue-social=\"github\"", "hero GitHub"],
  ]);
  patchFile(sourceDir, "src/components/About.astro", [
    ["<p class=\"text-lg sm:text-xl md:text-2xl leading-relaxed text-gray-600\">", "<p data-onevue=\"about\" class=\"text-lg sm:text-xl md:text-2xl leading-relaxed text-gray-600\">", "about text"],
    ["<div class=\"flex flex-wrap gap-3\">", "<div class=\"flex flex-wrap gap-3\" data-onevue-list=\"skills\">", "skills list"],
    ["<span class=\"px-3 sm:px-4 py-1.5 sm:py-2 bg-gray-100 text-gray-800 rounded-full text-sm sm:text-base md:text-lg font-medium hover:bg-gray-200 transition-colors duration-200\">", "<span data-onevue-item=\"skill\" class=\"px-3 sm:px-4 py-1.5 sm:py-2 bg-gray-100 text-gray-800 rounded-full text-sm sm:text-base md:text-lg font-medium hover:bg-gray-200 transition-colors duration-200\">", "skill item"],
  ]);
  patchFile(sourceDir, "src/components/Projects.astro", [
    ["<div class=\"space-y-8\">", "<div class=\"space-y-8\" data-onevue-list=\"projects\">", "project list"],
    ["<div class=\"group relative\">", "<div class=\"group relative\" data-onevue-item=\"project\">", "project item"],
    ["<Component\n                      {...linkProps}", "<Component\n                      data-onevue-project-link\n                      {...linkProps}", "project link"],
    ["<span\n                            class=\"text-sm font-mono\"", "<span\n                            data-onevue-project-number\n                            class=\"text-sm font-mono\"", "project number"],
    ["<h3 class=\"text-xl sm:text-2xl font-bold text-gray-900 mt-1\">", "<h3 data-onevue=\"project-name\" class=\"text-xl sm:text-2xl font-bold text-gray-900 mt-1\">", "project name"],
    ["<p\n                          class={`text-base sm:text-lg text-gray-600 leading-relaxed", "<p\n                          data-onevue=\"project-description\"\n                          class={`text-base sm:text-lg text-gray-600 leading-relaxed", "project description"],
    ["<div class=\"flex flex-wrap gap-1.5 sm:gap-2 pt-2\">", "<div class=\"flex flex-wrap gap-1.5 sm:gap-2 pt-2\" data-onevue-list=\"project-skills\">", "project skills"],
    ["<span\n                                class={`px-2.5", "<span\n                                data-onevue-item=\"project-skill\"\n                                class={`px-2.5", "project skill"],
  ]);
  patchFile(sourceDir, "src/components/Experience.astro", [
    ["<div class=\"relative\">", "<div class=\"relative\" data-onevue-list=\"experience\">", "experience list"],
    ["<div class=\"relative mb-12 last:mb-0\">", "<div class=\"relative mb-12 last:mb-0\" data-onevue-item=\"experience\">", "experience item"],
    ["<h3 class=\"text-lg sm:text-xl font-semibold text-gray-900\">\n                          {exp.title}", "<h3 data-onevue=\"experience-title\" class=\"text-lg sm:text-xl font-semibold text-gray-900\">\n                          {exp.title}", "experience title"],
    ["class=\"text-base sm:text-lg\"\n                          style={`color: ${siteConfig.accentColor}`}\n                        >\n                          {exp.company}", "data-onevue=\"experience-company\"\n                          class=\"text-base sm:text-lg\"\n                          style={`color: ${siteConfig.accentColor}`}\n                        >\n                          {exp.company}", "experience company"],
    ["<span class=\"text-xs sm:text-sm text-gray-500 mt-2 sm:mt-0\">\n                        {exp.dateRange}", "<span data-onevue=\"experience-dates\" class=\"text-xs sm:text-sm text-gray-500 mt-2 sm:mt-0\">\n                        {exp.dateRange}", "experience dates"],
    ["<ul class=\"space-y-2\">", "<ul class=\"space-y-2\" data-onevue-list=\"experience-bullets\">", "experience bullets"],
    ["<li class=\"flex items-start\">", "<li class=\"flex items-start\" data-onevue-item=\"experience-bullet\">", "experience bullet"],
  ]);
  patchFile(sourceDir, "src/components/Education.astro", [
    ["<div class=\"space-y-8\">", "<div class=\"space-y-8\" data-onevue-list=\"education\">", "education list"],
    ["<div class=\"bg-white rounded-lg shadow-sm border border-gray-100 p-4 sm:p-5 md:p-6 hover:shadow-md transition-shadow duration-300\">", "<div data-onevue-item=\"education\" class=\"bg-white rounded-lg shadow-sm border border-gray-100 p-4 sm:p-5 md:p-6 hover:shadow-md transition-shadow duration-300\">", "education item"],
    ["<h3 class=\"text-lg sm:text-xl font-semibold text-gray-900\">\n                        {edu.degree}", "<h3 data-onevue=\"education-degree\" class=\"text-lg sm:text-xl font-semibold text-gray-900\">\n                        {edu.degree}", "education degree"],
    ["class=\"text-base sm:text-lg\"\n                        style={`color: ${siteConfig.accentColor}`}\n                      >\n                        {edu.school}", "data-onevue=\"education-school\"\n                        class=\"text-base sm:text-lg\"\n                        style={`color: ${siteConfig.accentColor}`}\n                      >\n                        {edu.school}", "education school"],
    ["<span class=\"text-xs sm:text-sm text-gray-500 mt-2 sm:mt-0\">\n                      {edu.dateRange}", "<span data-onevue=\"education-dates\" class=\"text-xs sm:text-sm text-gray-500 mt-2 sm:mt-0\">\n                      {edu.dateRange}", "education dates"],
    ["<ul class=\"space-y-2\">", "<ul class=\"space-y-2\" data-onevue-list=\"education-achievements\">", "education achievements"],
    ["<li class=\"flex items-start\">", "<li class=\"flex items-start\" data-onevue-item=\"education-achievement\">", "education achievement"],
  ]);
  patchFile(sourceDir, "src/components/Footer.astro", [
    ["<h3 class=\"text-2xl font-bold text-gray-800\">", "<h3 data-onevue=\"name\" class=\"text-2xl font-bold text-gray-800\">", "footer name"],
    ["<p class=\"text-base text-gray-600\">", "<p data-onevue=\"title\" class=\"text-base text-gray-600\">", "footer title"],
    ["aria-label=\"Email\"", "aria-label=\"Email\" data-onevue-social=\"email\"", "footer email"],
    ["aria-label=\"LinkedIn\"", "aria-label=\"LinkedIn\" data-onevue-social=\"linkedin\"", "footer LinkedIn"],
    ["aria-label=\"Twitter\"", "aria-label=\"Twitter\" data-onevue-social=\"twitter\"", "footer Twitter"],
    ["aria-label=\"GitHub\"", "aria-label=\"GitHub\" data-onevue-social=\"github\"", "footer GitHub"],
  ]);

  const runtimeDir = path.join(sourceDir, "public", "_onevue");
  fs.mkdirSync(runtimeDir, { recursive: true });
  fs.writeFileSync(path.join(runtimeDir, "runtime.js"), RUNTIME_SCRIPT, "utf8");
  return DEVPORTFOLIO_RUNTIME_CONTRACT;
}

