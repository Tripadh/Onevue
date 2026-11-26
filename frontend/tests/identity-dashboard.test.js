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
const accountPath = path.join(__dirname, '..', 'components', 'auth', 'account.jsx');
const accountSource = fs.readFileSync(accountPath, 'utf8');
const onboardingPath = path.join(__dirname, '..', 'components', 'auth', 'onboarding.jsx');
const onboardingSource = fs.readFileSync(onboardingPath, 'utf8');

test('identity onboarding offers Personal and resolves it to its dedicated dashboard', () => {
  assert.match(accountSource, /id: 'personal',\s+title: 'Personal'/);
  assert.match(accountSource, /personal: '\/app\/personal'/);
  assert.match(onboardingSource, /const options = window\.IDENTITY_OPTIONS/);
  assert.match(appSource, /personal: '\/app\/personal'/);
  assert.match(appSource, /'professional', 'freelancer', 'creator', 'business', 'personal'/);
});

test('shared dashboard config covers all six identity domains', () => {
  for (const identity of ['student', 'freelancer', 'business', 'professional', 'creator', 'personal']) {
    assert.match(source, new RegExp(`^  ${identity}: \\{`, 'm'));
  }
  assert.match(source, /window\.SharedIdentityDashboard = SharedIdentityDashboard/);
});

test('Google account linking is available from the shared profile menu for every identity', () => {
  assert.match(source, /Connect Google sign-in/);
  assert.match(source, /auth\.linkGoogleAccount\(\)/);
  assert.match(appSource, /google_callback_account_conflict:[^\n]*profile menu[^\n]*Connect Google sign-in/);
  assert.match(appSource, /params\.get\('reason'\) === 'google_linked'/);
});

test('Personal routes to its dedicated studio with profile, media, template, and draft preview flows', () => {
  const studioPath = path.join(__dirname, '..', 'components', 'dashboard', 'personal', 'PersonalStudio.jsx');
  const studio = fs.readFileSync(studioPath, 'utf8');
  assert.match(source, /^  personal: \{/m);
  assert.match(source, /identity === 'personal' && window\.PersonalStudio/);
  for (const section of ['Overview', 'Profile', 'Social links', 'Interests & hobbies', 'Favorites', 'Quotes', 'Custom cards', 'Media & gallery', 'Appearance', 'Templates', 'Website preview', 'Website settings']) {
    assert.ok(studio.includes(`"${section}"`), `missing Personal studio section: ${section}`);
  }
  for (const template of ['personal-minimal', 'personal-dark', 'personal-creative']) assert.ok(studio.includes(template));
  assert.match(studio, /\/student\/website\/preview/);
  assert.match(studio, /\/assets/);
  assert.match(studio, /beforeunload/);
  assert.match(studio, /onDirtyChange/);
  assert.match(studio, /username\.trim\(\) && username\.trim\(\) !== \(config\?\.username \|\| ""\)/);
  assert.match(studio, /websiteConfig = await requestConfig/);
  assert.match(source, /unsaved Personal website changes/);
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

test('all six identity routes use the shared visiting-card page and canonical catalog', () => {
  for (const [identity, basePath] of [
    ['student', '/app/student'],
    ['freelancer', '/app/freelancer'],
    ['business', '/app/business'],
    ['professional', '/app/professional'],
    ['creator', '/app/creator'],
    ['personal', '/app/personal'],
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
