# Step 1 — Colour inventory (OneVue → Sapphire)

Scanned **230 distinct colour literals** across **48 files** (692 total occurrences). Source tree only — `node_modules/`, `dist/` and screenshot folders excluded.

Scanner: `scan-colours.cjs` (hex 3/4/6/8, `rgb()/rgba()/hsl()`, `0xRRGGBB`, `vec3(...)`, `setRGB(...)`, `new THREE.Color(...)`).

## Violet accent — 29 distinct

**Role:** fill / text / border / glow / icon  
**Proposed token:** var(--primary) (fill) · var(--accent-text) (text, icon, border on dark)

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#8b5cf6` | hex6 | 104 | 24 | `components/dashboard/student/StudentVisitingCardPage.jsx` (18)<br>`components/dashboard/student/StudentWebsitePage.jsx` (11)<br>`components/backgrounds/Hyperspeed.jsx` (10)<br>`components/dashboard/student/StudentProfilePage.jsx` (10)<br>…+20 more |
| `#a78bfa` | hex6 | 6 | 5 | `styles/themes.css` (2)<br>`onevue-logo-dark.svg` (1)<br>`onevue-scroll-hero.svg` (1)<br>`services/visiting-card.js` (1)<br>…+1 more |
| `0xc4b5fd` | hexnum | 3 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (3) |
| `#c4b5fd` | hex6 | 2 | 2 | `components/dashboard/shared/IdentityGlobe.jsx` (1)<br>`styles/themes.css` (1) |
| `0x8b5cf6` | hexnum | 2 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (2) |
| `0xa78bfa` | hexnum | 2 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (2) |
| `rgba(56, 189, 248, 0.15)` | rgb | 2 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (2) |
| `rgb(167 139 250 / 42%)` | rgb | 2 | 1 | `styles/themes.css` (2) |
| `#5427bd` | hex6 | 2 | 1 | `styles/ui.css` (2) |
| `#4c3385` | hex6 | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(167, 139, 250, .48)` | rgb | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(167, 139, 250, .62)` | rgb | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(196, 181, 253, .16)` | rgb | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(196, 181, 253, .78)` | rgb | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(167, 139, 250, 0)` | rgb | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(59,130,246,0.15)` | rgb | 1 | 1 | `components/dashboard/shared/TemplateSelector.jsx` (1) |
| `rgba(56, 189, 248, 0.1)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(59,130,246,0.3)` | rgb | 1 | 1 | `components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `rgb(139 92 246 / 20%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(61 39 114 / 40%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(196 181 253 / 52%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(196 181 253 / 80%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(107 70 190 / 84%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(167 139 250 / 38%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(139 92 246 / 25%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(196 181 253 / 30%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(196 181 253 / 75%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(196 181 253 / 24%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(139 92 246 / 18%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |

## White & white-alpha — 50 distinct

**Role:** text / fill / sheen / border  
**Proposed token:** var(--text-1) / var(--on-primary) (white-alpha → var(--text-1) alpha)

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#f8fafc` | hex6 | 93 | 16 | `components/dashboard/student/StudentVisitingCardPage.jsx` (18)<br>`components/dashboard/student/StudentWebsitePage.jsx` (12)<br>`styles/landing.css` (11)<br>`components/backgrounds/Hyperspeed.jsx` (9)<br>…+12 more |
| `#ffffff` | hex6 | 15 | 4 | `services/visiting-card.js` (9)<br>`components/landing/LightTunnel.jsx` (3)<br>`styles/themes.css` (2)<br>`components/core/Lanyard.jsx` (1) |
| `rgba(255,255,255,0.12)` | rgb | 9 | 2 | `components/dashboard/shared/RecordCustomFieldsEditor.jsx` (8)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `#faf8f5` | hex6 | 8 | 2 | `components/dashboard/student/StudentVisitingCardPage.jsx` (5)<br>`services/visiting-card.js` (3) |
| `0xffffff` | hexnum | 7 | 2 | `components/core/gem.jsx` (5)<br>`components/core/Lanyard.jsx` (2) |
| `rgba(255,255,255,0.05)` | rgb | 7 | 3 | `components/dashboard/shared/TemplateSelector.jsx` (5)<br>`components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `rgb(248 250 252 / 12%)` | rgb | 7 | 2 | `styles/scroll-story.css` (4)<br>`styles/portfolio-templates.css` (3) |
| `rgba(255,255,255,0.08)` | rgb | 6 | 2 | `components/dashboard/shared/RecordCustomFieldsEditor.jsx` (4)<br>`components/dashboard/shared/TemplateSelector.jsx` (2) |
| `rgb(248 250 252 / 2%)` | rgb | 5 | 2 | `styles/scroll-story.css` (4)<br>`styles/portfolio-templates.css` (1) |
| `rgba(255,255,255,0.03)` | rgb | 4 | 3 | `components/dashboard/student/StudentVisitingCardPage.jsx` (2)<br>`components/dashboard/shared/RecordCustomFieldsEditor.jsx` (1)<br>`components/dashboard/shared/TemplateSelector.jsx` (1) |
| `#fff7ed` | hex6 | 4 | 2 | `services/visiting-card.js` (3)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgb(248 250 252 / 8%)` | rgb | 4 | 2 | `styles/scroll-story.css` (2)<br>`styles/themes.css` (2) |
| `rgb(248 250 252 / 10%)` | rgb | 3 | 2 | `styles/scroll-story.css` (2)<br>`styles/glassmorphism.css` (1) |
| `rgb(248 250 252 / 18%)` | rgb | 3 | 2 | `styles/portfolio-templates.css` (2)<br>`styles/glassmorphism.css` (1) |
| `rgb(248 250 252 / 15%)` | rgb | 3 | 2 | `styles/scroll-story.css` (2)<br>`styles/portfolio-templates.css` (1) |
| `rgb(248 250 252 / 5%)` | rgb | 3 | 1 | `styles/portfolio-templates.css` (3) |
| `rgb(248 250 252 / 16%)` | rgb | 3 | 1 | `styles/portfolio-templates.css` (3) |
| `rgb(248 250 252 / 4%)` | rgb | 3 | 1 | `styles/scroll-story.css` (3) |
| `#fff` | hex3 | 2 | 2 | `components/auth/onboarding.jsx` (1)<br>`components/landing/ScrollExpand.css` (1) |
| `rgba(255,255,255,0.1)` | rgb | 2 | 2 | `components/dashboard/shared/RecordCustomFieldsEditor.jsx` (1)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(255,255,255,0.02)` | rgb | 2 | 2 | `components/dashboard/shared/TemplateSelector.jsx` (1)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(255,255,255,0.06)` | rgb | 2 | 2 | `components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `rgba(255,255,255,.1)` | rgb | 2 | 2 | `styles/cards-3d.css` (1)<br>`styles/landing.css` (1) |
| `rgb(248 250 252 / 6%)` | rgb | 2 | 2 | `styles/glassmorphism.css` (1)<br>`styles/scroll-story.css` (1) |
| `rgb(248 250 252 / 9%)` | rgb | 2 | 2 | `styles/portfolio-templates.css` (1)<br>`styles/scroll-story.css` (1) |
| `rgb(248 250 252 / 7%)` | rgb | 2 | 1 | `styles/scroll-story.css` (2) |
| `rgb(248 250 252 / 20%)` | rgb | 2 | 1 | `styles/scroll-story.css` (2) |
| `rgba(248, 250, 252, .98)` | rgb | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(255,255,255,0.15)` | rgb | 1 | 1 | `components/dashboard/shared/RecordCustomFieldsEditor.jsx` (1) |
| `rgba(255, 255, 255, 0.55)` | rgb | 1 | 1 | `components/landing/ScrollExpand.css` (1) |
| `#fdfcf7` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#ecfdf5` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#f5f3ff` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#fff1f2` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#fafafa` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `rgba(255, 255, 255, 0.6)` | rgb | 1 | 1 | `services/visiting-card.js` (1) |
| `rgba(255,255,255,.22)` | rgb | 1 | 1 | `styles/cards-3d.css` (1) |
| `rgba(255,255,255,.18)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgba(255,255,255,.08)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgba(255,255,255,.24)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgba(255,255,255,.06)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgb(248 250 252 / 76%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |
| `rgb(248 250 252 / 36%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |
| `rgb(248 250 252 / 22%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |
| `rgb(248 250 252 / 45%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |
| `rgb(248 250 252 / 1%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |
| `rgb(248 250 252 / 34%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |
| `rgba(255,255,255,.28)` | rgb | 1 | 1 | `styles/ui.css` (1) |
| `rgba(255,255,255,.34)` | rgb | 1 | 1 | `styles/ui.css` (1) |
| `rgba(255,255,255,.35)` | rgb | 1 | 1 | `styles/ui.css` (1) |

## Obsidian surface — 51 distinct

**Role:** background / glass / canvas clear  
**Proposed token:** var(--bg-0) / var(--bg-1) / var(--bg-2)

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#0b0f19` | hex6 | 30 | 11 | `components/backgrounds/Hyperspeed.jsx` (5)<br>`components/dashboard/shared/IdentityDashboard.jsx` (5)<br>`onevue-logo-dark.svg` (5)<br>`onevue-scroll-hero.svg` (4)<br>…+7 more |
| `#161b26` | hex6 | 10 | 6 | `onevue-scroll-hero.svg` (3)<br>`styles/identity-globe.css` (2)<br>`styles/themes.css` (2)<br>`components/dashboard/shared/IdentityGlobe.jsx` (1)<br>…+2 more |
| `rgba(0,0,0,0.25)` | rgb | 7 | 1 | `components/dashboard/shared/RecordCustomFieldsEditor.jsx` (7) |
| `#111622` | hex6 | 4 | 2 | `styles/themes.css` (3)<br>`components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(0,0,0,0.2)` | rgb | 3 | 2 | `components/dashboard/student/StudentVisitingCardPage.jsx` (2)<br>`components/dashboard/shared/RecordCustomFieldsEditor.jsx` (1) |
| `rgba(0,0,0,0.1)` | rgb | 3 | 3 | `components/dashboard/student/PublicVisitingCard.jsx` (1)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (1)<br>`components/landing/ScrollExpand.css` (1) |
| `rgba(0,0,0,0.45)` | rgb | 3 | 3 | `components/dashboard/student/StudentProfilePage.jsx` (1)<br>`components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/landing/ScrollExpand.css` (1) |
| `rgba(0,0,0,0.7)` | rgb | 3 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (3) |
| `rgba(0, 0, 0, .32)` | rgb | 3 | 2 | `styles/landing.css` (2)<br>`styles/brand.css` (1) |
| `rgba(0,0,0,.48)` | rgb | 3 | 3 | `styles/cards-3d.css` (1)<br>`styles/identity-suggestions.css` (1)<br>`styles/ui.css` (1) |
| `rgba(0,0,0,0.5)` | rgb | 2 | 2 | `components/dashboard/student/StudentProfilePage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `#090d16` | hex6 | 2 | 2 | `components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `#0e1424` | hex6 | 2 | 2 | `components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `rgba(0,0,0,.42)` | rgb | 2 | 1 | `styles/landing.css` (2) |
| `rgb(0 0 0 / 25%)` | rgb | 2 | 1 | `styles/portfolio-templates.css` (2) |
| `rgb(0 0 0 / 32%)` | rgb | 2 | 1 | `styles/portfolio-templates.css` (2) |
| `rgb(0 0 0 / 45%)` | rgb | 2 | 1 | `styles/scroll-story.css` (2) |
| `rgb(22 27 38 / 58%)` | rgb | 2 | 1 | `styles/themes.css` (2) |
| `rgb(31 37 52 / 78%)` | rgb | 2 | 1 | `styles/themes.css` (2) |
| `rgb(3 5 12 / 82%)` | rgb | 2 | 1 | `styles/themes.css` (2) |
| `0x0b0f19` | hexnum | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `0x16122a` | hexnum | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `#1e1e24` | hex6 | 1 | 1 | `components/dashboard/shared/RecordCustomFieldsEditor.jsx` (1) |
| `rgba(0, 0, 0, 0.4)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(0,0,0,0.3)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(0,0,0,0.22)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(0, 0, 0, 0.75)` | rgb | 1 | 1 | `components/landing/ScrollExpand.css` (1) |
| `rgba(0, 0, 0, 0.35)` | rgb | 1 | 1 | `components/landing/ScrollExpand.css` (1) |
| `#0e1320` | hex6 | 1 | 1 | `styles/base.css` (1) |
| `rgba(0, 8, 6, .5)` | rgb | 1 | 1 | `styles/brand.css` (1) |
| `rgba(11, 15, 25, .72)` | rgb | 1 | 1 | `styles/brand.css` (1) |
| `rgba(8, 3, 5, .9)` | rgb | 1 | 1 | `styles/cards-3d.css` (1) |
| `rgba(0,0,0,.26)` | rgb | 1 | 1 | `styles/cards-3d.css` (1) |
| `rgba(0,0,0,.3)` | rgb | 1 | 1 | `styles/cards-3d.css` (1) |
| `rgb(22 27 38 / 94%)` | rgb | 1 | 1 | `styles/glassmorphism.css` (1) |
| `rgb(22 27 38 / 96%)` | rgb | 1 | 1 | `styles/glassmorphism.css` (1) |
| `rgb(0 0 0 / 62%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(11 15 25 / 68%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgba(11,15,25,.34)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgba(11,15,25,.9)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgba(11,15,25,.24)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgba(11,15,25,.62)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `rgb(0 0 0 / 7%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |
| `rgb(0 0 0 / 30%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |
| `rgb(0 0 0 / 16%)` | rgb | 1 | 1 | `styles/portfolio-templates.css` (1) |
| `rgb(11 15 25 / 91%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |
| `rgb(11 15 25 / 58%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |
| `rgb(11 15 25 / 52%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |
| `rgb(11 15 25 / 82%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |
| `rgb(0 0 0 / 42%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |
| `rgb(0 0 0 / 34%)` | rgb | 1 | 1 | `styles/scroll-story.css` (1) |

## User-content / library neutral — 42 distinct

**Role:** content or neutral — not app chrome  
**Proposed token:** KEEP (allowlist)

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#0f1e36` | hex6 | 12 | 2 | `components/dashboard/student/StudentVisitingCardPage.jsx` (6)<br>`services/visiting-card.js` (6) |
| `#0f172a` | hex6 | 8 | 3 | `services/visiting-card.js` (6)<br>`components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `#c5a880` | hex6 | 5 | 2 | `components/dashboard/student/StudentVisitingCardPage.jsx` (3)<br>`services/visiting-card.js` (2) |
| `#1e1b4b` | hex6 | 4 | 2 | `services/visiting-card.js` (3)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `#111111` | hex6 | 3 | 2 | `services/visiting-card.js` (2)<br>`components/core/Lanyard.jsx` (1) |
| `#1b4dff` | hex6 | 3 | 2 | `components/dashboard/shared/IdentityProfileEditor.jsx` (2)<br>`services/identity-profile-state.js` (1) |
| `#f1f5f9` | hex6 | 3 | 3 | `components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1)<br>`services/visiting-card.js` (1) |
| `#e5e7eb` | hex6 | 2 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (2) |
| `#0d1117` | hex6 | 2 | 2 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1)<br>`services/visiting-card.js` (1) |
| `#334155` | hex6 | 2 | 2 | `components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `#fee2e2` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#0a0a0a` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#38bdf8` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#2563eb` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#1c1917` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#94a3b8` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#18181b` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#4b5563` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#def` | hex3 | 1 | 1 | `components/backgrounds/Hyperspeed.jsx` (1) |
| `#d9dce2` | hex6 | 1 | 1 | `components/core/Lanyard.jsx` (1) |
| `#aaa` | hex3 | 1 | 1 | `components/dashboard/shared/RecordCustomFieldsEditor.jsx` (1) |
| `#9ca3af` | hex6 | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `#6c63ff` | hex6 | 1 | 1 | `services/_core.js` (1) |
| `#525252` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#030712` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#010409` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#e6edf3` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#180828` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#090111` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#faf5ff` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#a855f7` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#f8faf9` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#64748b` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#a3a3a3` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#fdf6ec` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#3b2a1a` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#8a6d4f` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#a5b4fc` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#4c0519` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#9f1239` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#0ea5e9` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#475569` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |

## Black & black-alpha — 3 distinct

**Role:** shadow / scrim / overlay  
**Proposed token:** var(--shade) (black-alpha kept; hue is neutral)

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#000` | hex3 | 12 | 7 | `styles/specular-button.css` (4)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (2)<br>`styles/scroll-story.css` (2)<br>`styles/identity-globe.css` (1)<br>…+3 more |
| `#000000` | hex6 | 10 | 5 | `services/visiting-card.js` (5)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (2)<br>`components/backgrounds/Hyperspeed.jsx` (1)<br>`components/core/Lanyard.jsx` (1)<br>…+1 more |
| `0x000000` | hexnum | 2 | 2 | `components/backgrounds/Hyperspeed.jsx` (1)<br>`components/core/Lanyard.jsx` (1) |

## Error / danger — 20 distinct

**Role:** error text, delete icon, warning chip  
**Proposed token:** KEEP semantic red — outside brand palette (flag for user)

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#b42318` | hex6 | 6 | 2 | `components/dashboard/shared/CustomFieldEngine.jsx` (3)<br>`components/dashboard/shared/IdentityProfileEditor.jsx` (3) |
| `#ef4444` | hex6 | 5 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (5) |
| `rgba(239,68,68,0.1)` | rgb | 2 | 2 | `components/dashboard/shared/TemplateSelector.jsx` (1)<br>`components/dashboard/student/StudentProfilePage.jsx` (1) |
| `rgba(239,68,68,0.25)` | rgb | 2 | 2 | `components/dashboard/shared/TemplateSelector.jsx` (1)<br>`components/dashboard/student/StudentProfilePage.jsx` (1) |
| `rgba(217, 119, 6, 0.15)` | rgb | 2 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (2) |
| `rgba(245, 158, 11, 0.4)` | rgb | 2 | 1 | `components/dashboard/student/StudentWebsitePage.jsx` (2) |
| `rgba(245, 158, 11, 0.3)` | rgb | 2 | 1 | `components/dashboard/student/StudentWebsitePage.jsx` (2) |
| `#ea580c` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `rgba(245,158,11,0.15)` | rgb | 1 | 1 | `components/dashboard/shared/TemplateSelector.jsx` (1) |
| `rgba(217, 119, 6, 0.3)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(234, 179, 8, 0.15)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(234, 179, 8, 0.3)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `#fcd34d` | hex6 | 1 | 1 | `components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `#b45309` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#d97706` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#f59e0b` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#c2410c` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#e11d48` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#f43f5e` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#fb7185` | hex6 | 1 | 1 | `styles/themes.css` (1) |

## Legacy forest green — 16 distinct

**Role:** SVG brand asset fill/stroke  
**Proposed token:** var(--bg-0) / var(--primary) / var(--accent-text)

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#0b5b49` | hex6 | 6 | 1 | `onevue-scroll-hero.svg` (6) |
| `#064e3b` | hex6 | 3 | 2 | `services/visiting-card.js` (2)<br>`components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `#10b981` | hex6 | 2 | 2 | `components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` (1)<br>`services/visiting-card.js` (1) |
| `#248b70` | hex6 | 2 | 1 | `onevue-logo-dark.svg` (2) |
| `#052e2b` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#34d399` | hex6 | 2 | 1 | `services/visiting-card.js` (2) |
| `#061a25` | hex6 | 1 | 1 | `onevue-scroll-hero.svg` (1) |
| `#06231b` | hex6 | 1 | 1 | `onevue-scroll-hero.svg` (1) |
| `#178767` | hex6 | 1 | 1 | `onevue-scroll-hero.svg` (1) |
| `#a8c8b9` | hex6 | 1 | 1 | `onevue-scroll-hero.svg` (1) |
| `#000806` | hex6 | 1 | 1 | `onevue-scroll-hero.svg` (1) |
| `#6ee7b7` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#ecfccb` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#4d7c0f` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#1a2e05` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#3f6212` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |

## Unclassified — 19 distinct

**Role:** ?  
**Proposed token:** ?

| colour | kind | count | files | where |
|---|---|---|---|---|
| `#17130a` | hex6 | 4 | 4 | `components/dashboard/business/BusinessOverviewPage.jsx` (1)<br>`components/dashboard/creator/CreatorOverviewPage.jsx` (1)<br>`components/dashboard/freelancer/FreelancerOverviewPage.jsx` (1)<br>`components/dashboard/professional/ProfessionalOverviewPage.jsx` (1) |
| `0xf8fafc` | hexnum | 4 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (4) |
| `vec3(0.2126, 0.7152, 0.0722)` | vec3 | 2 | 2 | `components/core/Lanyard.jsx` (1)<br>`components/landing/LightTunnel.jsx` (1) |
| `#c5cad4` | hex6 | 2 | 1 | `styles/themes.css` (2) |
| `#8b95a7` | hex6 | 2 | 1 | `styles/themes.css` (2) |
| `rgb(151 161 183 / 16%)` | rgb | 2 | 1 | `styles/themes.css` (2) |
| `#e4b965` | hex6 | 1 | 1 | `components/core/Lanyard.jsx` (1) |
| `#4d4f55` | hex6 | 1 | 1 | `components/core/Lanyard.jsx` (1) |
| `#13070d` | hex6 | 1 | 1 | `components/dashboard/shared/IdentityDashboard.jsx` (1) |
| `rgba(221, 214, 254, .68)` | rgb | 1 | 1 | `components/dashboard/shared/IdentityGlobe.jsx` (1) |
| `rgba(16, 185, 129, 0.15)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `rgba(16, 185, 129, 0.3)` | rgb | 1 | 1 | `components/dashboard/student/StudentVisitingCardPage.jsx` (1) |
| `#93c5fd` | hex6 | 1 | 1 | `components/dashboard/student/StudentWebsitePage.jsx` (1) |
| `#a1a1aa` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `#e2e8f0` | hex6 | 1 | 1 | `services/visiting-card.js` (1) |
| `rgb(228 219 255 / 52%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgb(228 219 255 / 20%)` | rgb | 1 | 1 | `styles/identity-globe.css` (1) |
| `rgba(233,247,240,.78)` | rgb | 1 | 1 | `styles/landing.css` (1) |
| `#98a2b3` | hex6 | 1 | 1 | `styles/themes.css` (1) |

