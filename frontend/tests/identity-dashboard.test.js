const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dashboardPath = path.join(__dirname, '..', 'components', 'dashboard', 'shared', 'IdentityDashboard.jsx');
const source = fs.readFileSync(dashboardPath, 'utf8');
const appPath = path.join(__dirname, '..', 'components', 'core', 'app.jsx');
const appSource = fs.readFileSync(appPath, 'utf8');
const cardPagePath = path.join(__dirname, '..', 'components', 'dashboard', 'student', 'StudentVisitingCardPage.jsx');
const cardPageSource = fs.readFileSync(cardPagePath, 'utf8');
const registryPath = path.join(__dirname, '..', '..', 'backend', 'lib', 'templates', 'visiting-card-templates.ts');
const registrySource = fs.readFileSync(registryPath, 'utf8');

test('shared dashboard config covers all five identity domains', () => {
  for (const identity of ['student', 'freelancer', 'business', 'professional', 'creator']) {
    assert.match(source, new RegExp(`^  ${identity}: \\{`, 'm'));
  }
  assert.match(source, /window\.SharedIdentityDashboard = SharedIdentityDashboard/);
});

test('identity-only dashboard fields stay scoped to their domain', () => {
  const studentConfig = source.slice(source.indexOf('student: {'), source.indexOf('freelancer: {'));
  const freelancerConfig = source.slice(source.indexOf('freelancer: {'), source.indexOf('business: {'));
  const businessConfig = source.slice(source.indexOf('business: {'), source.indexOf('professional: {'));
  const professionalConfig = source.slice(source.indexOf('professional: {'), source.indexOf('creator: {'));
  const creatorConfig = source.slice(source.indexOf('creator: {'), source.indexOf('function primaryEducation'));

  assert.match(studentConfig, /\['GPA'/);
  assert.doesNotMatch(freelancerConfig, /\['GPA'/);
  assert.doesNotMatch(businessConfig, /\['GPA'/);
  assert.doesNotMatch(professionalConfig, /\['GPA'/);
  assert.doesNotMatch(creatorConfig, /\['GPA'/);
  assert.match(businessConfig, /\['Business presence analytics'/);
  assert.doesNotMatch(studentConfig, /\['Business presence analytics'/);
});

test('all five identity routes use the shared visiting-card page and canonical catalog', () => {
  for (const [identity, basePath] of [
    ['student', '/app/student'],
    ['freelancer', '/app/freelancer'],
    ['business', '/app/business'],
    ['professional', '/app/professional'],
    ['creator', '/app/creator'],
  ]) {
    assert.match(appSource, new RegExp(`${identity}: '${basePath}'`));
    assert.match(source, new RegExp(`identity=\\{identity\\}`));
    assert.match(source, /window\.StudentVisitingCardPage/);
    assert.ok(identity);
  }
  assert.match(cardPageSource, /identity = 'student'/);
  assert.match(cardPageSource, /window\.setVisitingCardTemplateCatalog/);
  assert.match(registrySource, /const QUBORT_3D_PALETTES = \[/);
  assert.match(registrySource, /const QUBORT_3D_MOTIFS = \[/);
  assert.match(registrySource, /VISITING_CARD_TEMPLATES\[id\] = \{/);
  assert.match(registrySource, /String\(number\)\.padStart\(2, "0"\)/);
});

test('my visiting cards use saved front and back design data in a reusable flip preview', () => {
  assert.match(cardPageSource, /function VisitingCardFlipPreview\(\{ designDocument/);
  assert.match(cardPageSource, /side="front" scale=\{previewScale\}/);
  assert.match(cardPageSource, /side="back" scale=\{previewScale\}/);
  assert.match(cardPageSource, /rotateY\(180deg\)/);
  assert.match(cardPageSource, /<VisitingCardFlipPreview/);
  assert.match(cardPageSource, /designDocument=\{previewDoc\}/);
  assert.match(registrySource, /category: "Animated 3D"/);
});

test('flip previews compose tilt, drag, flip, glare, and reduced-motion layers', () => {
  assert.match(cardPageSource, /onPointerDown=\{handlePointerDown\}/);
  assert.match(cardPageSource, /onPointerMove=\{handlePointerMove\}/);
  assert.match(cardPageSource, /setPointerCapture/);
  assert.match(cardPageSource, /releasePointerCapture/);
  assert.match(cardPageSource, /touchAction: 'none'/);
  assert.match(cardPageSource, /rotateX\(\$\{y\.toFixed\(2\)\}deg\)/);
  assert.match(cardPageSource, /rotateY\(\$\{x\.toFixed\(2\)\}deg\)/);
  assert.match(cardPageSource, /--card-glare-x/);
  assert.match(cardPageSource, /prefers-reduced-motion/);
  assert.match(cardPageSource, /cancelAnimationFrame/);
});
