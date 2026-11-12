# Sapphire colour migration — final report

**Branch:** `colour-migration-sapphire` (12 commits on top of `ef1da96d`)
**Scope:** colour only — no layout, copy, logic, animation timing, routing or data handling was changed.
**Palette source of truth:** `frontend/styles/themes.sapphire.css`

---

## 1. Files changed

89 files changed on the branch, in 12 narrowly scoped commits.

| # | commit | files |
|---|---|---|
| 1 | `b1eb8acf` feat(theme): add the Sapphire palette token file | `styles/themes.sapphire.css` **(new, 83 lines)** |
| 2 | `3289ecd5` feat(theme): switch the app over to the Sapphire theme | `index.html`, `styles/themes.css` |
| 3 | `ca3709b5` style: migrate core chrome to the Sapphire tokens | `styles/base.css`, `styles/ui.css`, `styles/auth.css`, `styles/brand.css`, `styles/glassmorphism.css` |
| 4 | `d60955de` style: migrate landing, card and portfolio surfaces | `styles/landing.css`, `styles/scroll-story.css`, `styles/cards-3d.css`, `styles/portfolio-templates.css`, `styles/identity-suggestions.css`, `styles/identity-globe.css`, `styles/lattice-loader.css`, `styles/lanyard.css`, `styles/specular-button.css`, `components/landing/ScrollExpand.css` |
| 5 | `ea983fef` feat(render): read the live palette in the WebGL and canvas scenes | `components/backgrounds/Hyperspeed.jsx`, `components/core/app.jsx`, `components/landing/LightTunnel.jsx`, `components/core/LatticeLoader.jsx`, `components/core/Lanyard.jsx`, `components/dashboard/shared/IdentityGlobe.jsx`, `components/dashboard/shared/IdentityDashboard.jsx` |
| 6 | `a08f7203` style: migrate identity, overview and auth surfaces | `components/auth/onboarding.jsx`, `components/auth/survey.jsx`, 4 × `IdentityPage`, 4 × `Navigation`, 4 × `OverviewPage` (business/creator/freelancer/professional) |
| 7 | `2a8fc61a` style: migrate the student dashboard surfaces | `components/dashboard/shared/{CustomFieldEngine,EditorPrimitives,IdentityProfileEditor,RecordCustomFieldsEditor,TemplateSelector}.jsx`, `components/dashboard/student/{PortfolioPreviewFrame,PublicVisitingCard,StudentProfilePage,StudentAnalyticsPage,StudentIdentityPage,StudentNavigation,StudentOverviewPage,StudentWebsitePage,StudentWebsiteFullPreviewPage}.jsx` |
| 8 | `41b86eb2` style: migrate the visiting-card studio | `components/dashboard/student/StudentVisitingCardPage.jsx` |
| 9 | `b1b3f5f2` style: re-tone the brand marks and visiting-card presets | `onevue-logo-dark.svg`, `onevue-scroll-hero.svg`, `services/visiting-card.js`, `services/_core.js` |
| 10 | `47eaa7ea` docs: add the STEP 1 colour inventory | `colour-migration/inventory.md` |
| 11 | `0bd1a36a` docs: add the STEP 0 baseline captures | `colour-migration/before/*.png` (15) |
| 12 | `cca32d5c` docs: add the after-state captures | `colour-migration/after/*.png` (15) |

**Token contract introduced in `styles/themes.sapphire.css`**

```
--bg-0 #0B1A14   --bg-1 #172520   --bg-2 #212F29   --surface-3 #303C37
--text-1 #FFFFFF --text-2 #C0C3C2 --text-3 #949A98 --on-primary #FFFFFF
--primary #0F52BA (FILL only)  --primary-hi #2763C1  --primary-lo #0E4188
--accent-text #7BA0D9 (text/links/focus)  --soft #7BA0D9
--glow rgb(15 82 186 / 32%)  --glass  --glass-hi  --line  --line-hi  --shade  --sheen
--danger #fb7185
```

Legacy aliases (`--obsidian-canvas`, `--card-surface`, `--electric-violet`, `--violet-light`,
`--primary-text`, `--muted-text`, `--forest-green`, `--deep-ocean`, `--network-teal`,
`--city-light`, `--jet-black`, `--bone-white`, `--racing-red`) are **kept** and now resolve by
value into the new palette, so every existing consumer stays wired up. `styles/themes.css` was
**not deleted** — it now re-exports `themes.sapphire.css` via `@import`.

**Surfaces that carry no token of their own** (content, not chrome): the visiting-card template
catalogue, the card ink colours, the amber/green status tints — all itemised in §3.

---

## 2. Before / after counts of hard-coded colours

Same scanner, same pattern set (hex 3/4/6/8, `rgb()/rgba()/hsl()`, `0xRRGGBB`, `vec3(...)`,
`setRGB(...)`, `new THREE.Color(...)`), source tree only (`node_modules/`, `dist/`, screenshot
folders excluded).

| | distinct literals | occurrences | files |
|---|---|---|---|
| **before** (STEP 1 inventory, pre-migration tree) | **230** | **692** | **48** |
| **after** (final tree) | **122** | **353** | **22** |
| of which violet family | 29 → **0** | 0 | — |
| of which old-obsidian family | 7 → **0** | 0 | — |

Remaining literals, by category (the allowlist in §3 explains every one):

| category | occurrences | where |
|---|---|---|
| the palette itself | 45 | `styles/themes.sapphire.css` |
| runtime fallbacks (new palette hexes) | ~60 | `Hyperspeed.jsx`, `Lanyard.jsx`, `app.jsx`, `LightTunnel.jsx`, `IdentityGlobe.jsx`, `IdentityDashboard.jsx`, `gem.jsx` |
| user-content templates & card ink | ~142 | `services/visiting-card.js` (110), `StudentVisitingCardPage.jsx` (32) |
| brand assets | 47 | `onevue-logo-dark.svg` (10), `onevue-scroll-hero.svg` (37) |
| semantic status tints + copy examples | ~20 | `TemplateSelector.jsx`, `StudentWebsitePage.jsx`, `IdentityProfileEditor.jsx`, `identity-profile-state.js` |

**Grep proof (zero old violet / old obsidian in source):**

```
grep -rniE "#0b0f19|#161b26|#111622|#090d16|#0e1424|#0e1320|#030712|#1e1e24|0x0b0f19|0x16122a|\
#8b5cf6|#a78bfa|#c4b5fd|#5427bd|#4c3385|#7c3aed|#9333ea|#a855f7|#c084fc|rgba\(56, *189, *248|\
rgba\(59, *130, *246|139, *92, *246|167, *139, *250" --include='*.css' --include='*.js' \
--include='*.jsx' --include='*.html' --include='*.svg' .
→ (no matches)
```

Token-discipline checks:

```
grep -rnE "color:\s*var\(--primary\)"   → 1 hit, and it is `accent-color:` on the auth checkbox (a fill)
grep -rnE "color:\s*var\(--accent\)"    → 0 hits
grep -rnE "color:\s*var\(--accent-text\)" → accent text everywhere it is needed
```

---

## 3. The allowlist (every remaining hard-coded colour, and why)

| # | entry | where | explanation |
|---|---|---|---|
| A | `#0B1A14`, `#172520`, `#212F29`, `#303C37`, `#0F52BA`, `#2763C1`, `#0E4188`, `#7BA0D9`, `#FFFFFF`, `#949A98`, `#C0C3C2` | `Hyperspeed.jsx`, `Lanyard.jsx`, `app.jsx`, `LightTunnel.jsx`, `IdentityGlobe.jsx`, `IdentityDashboard.jsx`, `gem.jsx` | **Runtime fallbacks only.** Each of these sites resolves the colour from `getComputedStyle(document.documentElement).getPropertyValue('--token')` at runtime and uses the hex only if the token is missing (WebGL/canvas cannot read CSS variables directly). They are the *new* palette, not the old one. |
| B | 45 palette literals | `styles/themes.sapphire.css` | The token file itself — the single source of truth. |
| C | `#0F52BA`, `#7BA0D9`, `#0B1A14`, `#172520`, `#212F29`, `#040C09` | `onevue-logo-dark.svg`, `onevue-scroll-hero.svg` | **SVG assets.** A standalone `.svg` file cannot read CSS custom properties, so the brand mark and the scroll hero carry the palette values literally. Both were re-drawn in the Sapphire/Forest Black palette (mark: sapphire feathers + white feathers + forest-black strokes). |
| D | 110 literals | `services/visiting-card.js` | **User-content template catalogue.** 12 named templates × own identity + 10 Qubort 3D palettes (4 colours each) + card ink/tan divider colours (`#0F1E36`, `#FAF8F5`, `#C5A880`). These are the *user's card designs*, not app chrome; re-toning them would change saved card designs. **The two violet-family presets inside this file were migrated**: `creator-bold` (`#180828/#090111/#FAF5FF/#A855F7` → `#0B1A14/#172520/#FFFFFF/#7BA0D9`) and the violet Qubort palette (`#1e1b4b/#a78bfa/#f5f3ff/#a5b4fc` → `#0B1A14/#7BA0D9/#FFFFFF/#C0C3C2`). The `isDark` palette list was updated in step so the dark/light label still matches. |
| E | ~32 literals | `components/dashboard/student/StudentVisitingCardPage.jsx` | **User content:** card ink (`#0F1E36`), paper (`#FAF8F5`, `#FFF7ED`), photo placeholder (`#E5E7EB`), the background swatch picker's user-selectable backdrops (`#0D1117`, `#1E1B4B`, `#064E3B`), plus amber/green status tints. The three sky-blue literals that were in the violet family (`rgba(56,189,248,0.15/0.1)`) were **removed** → neutral `--text-1` 10 % shape fills and an `--accent-text` 15 % selection highlight. |
| F | `rgba(245,158,11,…)`, `rgba(234,179,8,…)`, `rgba(16,185,129,…)`, `rgba(217,119,6,…)` | `TemplateSelector.jsx` (Test badge), `StudentWebsitePage.jsx` (draft borders), `StudentVisitingCardPage.jsx` (published/draft badges, pill badge) | **Semantic status tints outside the target palette** — amber = draft/test, green = published. They are not violet or obsidian and the palette contains no amber/green token to derive them from, so they were left as-is rather than inventing a colour. Their labels sit in `--text-1`/`--accent-text`, so contrast is unaffected. **Flagged for your decision in §7.** |
| G | `#fb7185` | `styles/themes.sapphire.css` | The `--danger` token value (error text, destructive actions). Replaces `#b42318` (2.69:1) which failed AA. |
| H | `#1B4DFF` | `IdentityProfileEditor.jsx`, `services/identity-profile-state.js` | **Copy, not colour** — the example hex inside a placeholder ("Hex color, for example #1B4DFF.") and in a validation message. Changing it would be a copy change. |
| I | `#d9dce2`, `#e4b965`, `#4d4f55` | `components/core/Lanyard.jsx` | Physical **metal materials** (silver / gold / graphite) for the 3D lanyard, not UI chrome. |
| J | `0xffffff`, `#000000`, `0x000000` | `components/core/gem.jsx`, `components/backgrounds/Hyperspeed.jsx` | Shader **key-light constants** for the gem and the tunnel — white light and black void, not palette surfaces. |
| K | `rgba(0, 0, 0, 0)`, `rgba(255, 255, 255, 0.6)` | `services/visiting-card.js` | Fully transparent / white-alpha constants inside the canvas painter and the card shadow. |

---

## 4. Contrast table

Measured in a real browser (headless Chromium) on the live app — every text node's effective
background was reconstructed by compositing ancestor background layers **and** expanding
gradient stops, and gradient-clipped text was measured against its own gradient stops.
Pages: landing, login, sign-up, public profile (`/amara`), dashboard (`/app/student`) ×
1440 / 768 / 360.

**17 distinct text/background pairs, 0 below WCAG AA.**

| text | background | ratio | min size | pages | example |
|---|---|---|---|---|---|
| `#7BA0D9` | `#212F29` | **5.24** | 10px | dashboard | Academic signal |
| `#949A98` | `#172520` | **5.55** | 7px | landing, dashboard | SCROLL TO CHANGE YOUR VIEW |
| `#7BA0D9` | `#1C2A24` | 5.57 | 36px (large) | landing | onevue.id/you |
| `#7BA0D9` | `#172520` | 5.96 | 7px | landing | ↓ |
| `#949A98` | `#0B1A14` | 6.26 | 9px | all five pages | 01 |
| `#7BA0D9` | `#0B1A14` | 6.72 | 8px | all five pages | ONE IDENTITY. EVERY VIEW. |
| `#FFFFFF` | `#0F52BA` | **7.15** | 14px | all five pages | Claim your Onevue |
| `#C0C3C2` | `#1C2A24` | 8.37 | 12px | landing | Your name is waiting |
| `#C0C3C2` | `#172520` | 8.95 | 8px | landing | ONE SOURCE. A CLEARER SIGNAL. |
| `#C0C3C2` | `#12201B` | 9.44 | 14px | landing | Client |
| `#C0C3C2` | `#0B1A14` | 10.09 | 10px | all five pages | Experience |
| `#0B1A14` | `#C0C3C2` | 10.09 | 16px | landing | AO |
| `#FFFFFF` | `#212F29` | 13.97 | 15px | dashboard | Claim your public link |
| `#FFFFFF` | `#1C2A24` | 14.87 | 36px (large) | landing | Claim before someone else does. |
| `#FFFFFF` | `#172520` | 15.89 | 9px | landing, dashboard | Experience |
| `#FFFFFF` | `#12201B` | 16.77 | 10px | landing | ↗ |
| `#FFFFFF` | `#0B1A14` | 17.92 | 8px | all five pages | Replay entrance ↺ |

**Interaction states (measured live):**

| state | treatment | ratio |
|---|---|---|
| primary button, rest | `#FFFFFF` on `#0F52BA` | 7.15:1 ✅ |
| primary button, hover (`--primary-hi`) | `#FFFFFF` on `#2763C1` | 5.77:1 ✅ |
| primary button, pressed (`--primary-lo`) | `#FFFFFF` on `#0E4188` | 9.86:1 ✅ |
| focus ring | `2px solid #7BA0D9` on `#0B1A14` / `#212F29` | 6.72 / 5.24:1 ✅ |
| input focus | border `--soft` + `0 0 0 3px color-mix(--soft 18%)` | ✅ |
| error text (`--danger`) | `#fb7185` on `#0B1A14` / on the glass panel `#101E1A` | 6.66 / 6.38:1 ✅ |
| destructive confirm button | `#0B1A14` on `--danger #fb7185` | 6.66:1 ✅ |
| disabled controls | `opacity: .45 / .55 / .7` (`.select-option`, `.select-trigger`, `.auth-submit`) | n/a — WCAG exempts disabled controls; no colour is hard-coded ✅ |
| `--surface-3` usage | white 11.49:1, `--text-2` 6.47:1 (never `--text-3` 4.01 or soft blue 4.31) | ✅ |

**Verification states** (label *and* shape, never colour alone) — `styles/ui.css:95-98`:

| state | rule | shape |
|---|---|---|
| Verified | `background: var(--text-1)`, `color: var(--bg-0)` (white fill, forest-black text) | seal icon + "Verified" label |
| Pending | `background: var(--text-3)`, `color: var(--bg-0)` | filled grey pill + label |
| Unverified | `background: transparent`, `color: var(--text-2)` | **dashed** 1px outline + label |

---

## 5. Anything not verified — **NOT VERIFIED**

1. **Sub-12px text — NOT VERIFIED / NOT FIXED.** The brief says "nothing below 12px", but the
   tree contains **264** sub-12px text nodes: `7px ×2`, `8px ×26`, `9px ×77`, `10px ×122`,
   `11px ×37` (e.g. `story-scenes-scroll-hint`, `story-kicker`, `vc-template-brand`,
   `vc-template-edition`, `vc-template-coordinate`, `audience-card-view`). Every one of them
   passes AA on contrast, but each fails the 12px floor. Raising them changes line boxes and
   therefore layout, which this migration was told not to touch. See §7.
2. **Light theme — NOT VERIFIED.** `[data-theme="ivory"]` rules still exist in
   `styles/base.css` but the theme switcher no longer exposes a light palette, so those rules
   are dead. No light-mode audit was possible.
3. **Legacy alias coverage — NOT VERIFIED end-to-end.** All 13 legacy aliases are defined and
   resolve, but only the aliases actually referenced by live components were visually confirmed;
   the rest were verified by definition, not by rendering.
4. **Screen-reader / forced-colors modes — NOT VERIFIED.** Only computed-style contrast was
   measured; Windows High Contrast and `prefers-contrast` were not exercised.
5. **The "before" baseline is the pre-migration working tree**, not `HEAD`: the tree already
   contained an uncommitted violet re-theme before the migration began (see §7 note on commits).
   The STEP 1 inventory (230 / 692 / 48) is the reference used for the before-column.

### Test & build status

| check | result |
|---|---|
| `npm test` | **39 pass / 1 fail** — the single failure is pre-existing and colour-unrelated (below) |
| `npm run build` | ✅ passes (`node build.cjs`, "components compiled for a CSP-safe browser load") |
| colour grep | ✅ zero old-violet / old-obsidian literals in source |
| contrast audit | ✅ 0 failing pairs across 5 pages × 3 viewports |
| canvas export probe | ✅ `var(--bg-0)` → `#0B1A14`, `var(--accent-text)` → `#7BA0D9`, `color-mix(--text-1 10%)` → `rgb(35,49,44)` over the background |

---

## 6. Unrelated bugs found (not fixed — out of scope)

1. **Stale test expectation.** `tests/auth-static-flow.test.js:218` expects
   `introStage === 'logo-reveal'`, but `components/core/app.jsx` uses `card-reveal`. The test
   fails; it is **pre-existing** — `dist/components/core/app.js` (built 11:38, before the first
   migration edit at 12:04) already contained `card-reveal` and no `logo-reveal`, and no edit in
   this migration touched either string.
2. **`c:c:` key prefix in `services/_core.js`** — a store key is written with a doubled prefix,
   so a public profile at `/amara` renders the "unclaimed" state instead of the seeded profile.
   It affects the profile screenshot in both `before/` and `after/` sets (both show the
   unclaimed layout).
3. **`backend/` is deleted in the working tree** (555+ files) while `frontend/` was rebuilt
   uncommitted. Nothing was staged from `backend/` and no deletion was committed.

---

## 7. Decisions for you

1. **Surfaces read green.** `#0B1A14 / #172520 / #212F29 / #303C37` are green-tinted neutrals, so
   panels look olive-forest rather than neutral graphite. That is what the palette spec asks
   for, but if you want the same value structure with a cooler cast, say so and I will re-derive
   the four surfaces (keeping every measured pair at or above its current ratio).
2. **The 12px floor vs. the no-layout-change rule — pick one.** 264 text nodes are below 12px
   (7–11px). Options: (a) leave them, as done now — AA contrast holds, the typography keeps its
   intended scale; (b) bump the floor to 12px in a follow-up commit and accept the reflow; or
   (c) bump only the smallest ones (7px and 8px — 28 nodes) where the reflow risk is lowest.
3. **Sapphire is a fill, not a colour you can read.** `--primary` is now only ever a background.
   If a component needs a blue *mark* on a dark surface it must use `--accent-text` (#7BA0D9,
   6.72:1). Say the word and I will add a lint rule to keep it that way.
4. **Amber/green status tints were left untouched** (§3 F). If you want the amber "Test" badge
   and the draft/published tints inside the new palette, the palette needs an amber and a green
   token — which means adding colours beyond the given spec.
5. **Visiting-card template catalogue.** Only the violet-family presets were re-toned; the other
   nine template identities (amber freelancer, green business, rose, white…) keep their own
   colours. Re-tone the whole catalogue to the Sapphire family on request.
6. **Pre-existing uncommitted work rides along in the commits.** The branch base (`ef1da96d`)
   predates the uncommitted violet re-theme and the app rebuild, so each commit's diff for a
   tracked file also carries that pre-existing work for the same file (e.g. `index.html` shows
   198 changed lines). No deletions were staged, nothing outside `frontend/` was touched, and
   the `backend/` deletions remain uncommitted exactly as I found them. If you would rather
   have colour-only diffs, the app rebuild should be committed first and the branch rebased.
7. **Dead `[data-theme="ivory"]` rules** remain in `styles/base.css`. Harmless, but they can be
   removed if the light theme is gone for good.
