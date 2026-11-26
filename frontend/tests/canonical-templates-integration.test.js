const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../../..");
const REGISTRY_PATH = path.join(ROOT, "templates/registry.json");
const FRONTEND_DIR = path.join(ROOT, "Onevue/frontend");

test("all 12 canonical templates are registered, approved, and selectable", () => {
  const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));
  assert.equal(registry.templates.length, 12);
  assert.equal(registry.registrySummary.totalCanonicalTemplates, 12);
  assert.equal(registry.registrySummary.totalApprovedPublicTemplates, 12);
  assert.equal(registry.registrySummary.totalQuarantinedTemplates, 0);

  const expectedIds = [
    "tpl-devportfolio",
    "tpl-mayank-vite",
    "tpl-ryan-modular",
    "tpl-minimal-portfolio",
    "tpl-my-website",
    "tpl-portfolio-next",
    "tpl-said-dev",
    "tpl-magicui-core",
    "tpl-yuji-mui",
    "tpl-soumya-particle",
    "tpl-devfolio",
    "tpl-lrc-portfolio",
  ];

  for (const id of expectedIds) {
    const entry = registry.templates.find((t) => t.id === id);
    assert.ok(entry, `Template ${id} must exist in registry.json`);
    assert.equal(entry.integrationStatus, "READY");
    assert.equal(entry.license.gateStatus, "VERIFIED_APPROVED");
    assert.equal(entry.license.commercialUsePermitted, true);
    assert.ok(registry.licenseGateStatuses.VERIFIED_APPROVED.includes(id));

    // Verify template manifest exists and matches version
    const manifestPath = path.join(ROOT, "templates/canonical", id, "template.json");
    assert.ok(fs.existsSync(manifestPath), `Manifest must exist at ${manifestPath}`);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    assert.equal(manifest.id, id);
    assert.equal(manifest.version, entry.version);
    assert.equal(manifest.license.gateStatus, "VERIFIED_APPROVED");
  }
});

test("create-customize service mirrors all 12 canonical templates for frontend compatibility", () => {
  const createCustomizePath = path.join(FRONTEND_DIR, "services/create-customize.js");
  const content = fs.readFileSync(createCustomizePath, "utf8");
  
  const expectedIds = [
    "tpl-devportfolio",
    "tpl-mayank-vite",
    "tpl-ryan-modular",
    "tpl-minimal-portfolio",
    "tpl-my-website",
    "tpl-portfolio-next",
    "tpl-said-dev",
    "tpl-magicui-core",
    "tpl-yuji-mui",
    "tpl-soumya-particle",
    "tpl-devfolio",
    "tpl-lrc-portfolio",
  ];

  for (const id of expectedIds) {
    assert.ok(content.includes(id), `create-customize.js must include ${id}`);
  }
});

test("NextJsTemplateRenderer provides direct React renderers for all 9 direct templates", () => {
  const rendererPath = path.join(FRONTEND_DIR, "components/dashboard/student/NextJsTemplateRenderer.jsx");
  const content = fs.readFileSync(rendererPath, "utf8");

  const directTemplates = [
    "tpl-minimal-portfolio",
    "tpl-my-website",
    "tpl-portfolio-next",
    "tpl-said-dev",
    "tpl-magicui-core",
    "tpl-yuji-mui",
    "tpl-soumya-particle",
    "tpl-devfolio",
    "tpl-lrc-portfolio",
  ];

  for (const id of directTemplates) {
    assert.ok(content.includes(`'${id}'`), `NextJsTemplateRenderer must register renderer for ${id}`);
  }
});

test("nextjs-direct-templates.css includes stylesheets for all direct template classes", () => {
  const cssPath = path.join(FRONTEND_DIR, "styles/nextjs-direct-templates.css");
  const css = fs.readFileSync(cssPath, "utf8");

  const classes = [
    ".ov-nx-minimal",
    ".ov-nx-website",
    ".ov-nx-portfolio",
    ".ov-nx-said",
    ".ov-nx-magicui",
    ".ov-nx-yuji",
    ".ov-nx-soumya",
    ".ov-nx-devfolio",
    ".ov-nx-lrc",
  ];

  for (const cls of classes) {
    assert.ok(css.includes(cls), `nextjs-direct-templates.css must contain rules for ${cls}`);
  }

  // Ensure global OneVue Cormorant Garamond serif headings are reset inside direct templates
  assert.ok(css.includes(".ov-nx-direct h1"), "nextjs-direct-templates.css must isolate heading typography inside .ov-nx-direct");
  assert.ok(css.includes("@keyframes ov-nx-marquee"), "nextjs-direct-templates.css must include keyframe animations");
});

test("NextJsTemplateRenderer includes interactive effects and safe HashRouter anchor scrolling", () => {
  const rendererPath = path.join(FRONTEND_DIR, "components/dashboard/student/NextJsTemplateRenderer.jsx");
  const content = fs.readFileSync(rendererPath, "utf8");

  for (const symbol of ["NxTypewriter", "NxParticleCanvas", "NxTiltCard", "NxGlowCard", "NxSpotlightCard", "nxScrollTo", "nxExpandSkills"]) {
    assert.ok(content.includes(symbol), `NextJsTemplateRenderer must define ${symbol}`);
  }
});
