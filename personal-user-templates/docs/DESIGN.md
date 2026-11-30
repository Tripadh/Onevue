# Design — OneVue Personal User Templates 01–03

**Workspace:** `personal-user-templates/` (isolated; `frontend-main/` and `backend/` are read-only references)
**Author:** Template 01–03 owner
**Date:** 2026-11-26
**Status:** implemented and verified

---

## 1. Intent and the why

OneVue has five profile identities today — `student`, `professional`, `freelancer`, `creator`, `business` —
and all of them are résumé-shaped: sections, competencies, employment history.

The **Personal User** identity is a different thing: a *link-in-bio / personal-profile* page in the
guns.lol tradition, and — after this redesign — a **full-length scrolling personal site**. Not a screen: a
site, with a hero, an About section, a technology list, a project showcase and the personal stuff.

This phase delivers **three** of the six Personal User templates (01–03). A second developer owns 04–06
independently, so the data contract must be shared, not invented three times.

### 1.1 Three findings that drove every structural decision

1. **`backend/lib/public-profile-dto.ts` defines `PublicProfileDTO_v1`** (`PUBLIC_PROFILE_SCHEMA_VERSION = "1.0.0"`)
   — professional-shaped: `education`, `projects`, `skills`, `credentials`, `achievements`, `resume`. A personal
   site needs none of those.
2. **`backend/lib/template-registry.ts` defines the template contract**: `TemplateDefinition` / `TemplateRelease` /
   `TemplateCustomizationOptions` / `supportedDtoVersions` / `supportedSections` / `artifact`.
3. **`backend/lib/template-adapters/react-vite.ts` defines what a OneVue template *is***: a standalone React + Vite
   app with an `index.html` carrying the `#__ONEVUE_DTO__` placeholder, a runtime DTO reader at
   `src/onevue/runtime.js`, `MemoryRouter` (it renders inside an iframe `srcDoc`), a build base of
   `/templates/<id>/<version>/`, and no EmailJS.

A template in OneVue is therefore **not a component** — it is a *self-contained React + Vite application that
reads a DTO*. The workspace is shaped to produce exactly that artifact.

### 1.2 The reference material

`research/guns-lol/` — a completed research phase (10 documents, 17 screenshots) containing guns.lol's verbatim
70-field customization contract, measured design values, and a feature-by-feature "OneVue adaptation" column
naming what to port and what **not** to port.

---

## 2. Goals, non-goals, anti-goals

### Goals

- **G1** — Three full-length personal sites that are genuinely different in layout, composition, typography,
  palette and motion.
- **G2** — A shared, backend-aligned profile contract that Templates 04–06 can adopt without a rewrite.
- **G3** — A working customization editor driving a **live preview** of the real template.
- **G4** — The same renderer serves the editor preview and the public profile representation.
- **G5** — Backend-ready artifacts: `__ONEVUE_DTO__`, a runtime DTO reader, router-free template components.
- **G6** — Honest about media: object URLs for previews, explicit revocation, no faked permanent uploads.

### Non-goals

- **N1** — No backend, API, database, auth, upload server or deployment work.
- **N2** — No modification to `frontend-main/` or `backend/`.
- **N3** — No Templates 04–06. The registry is written so they can be added.
- **N4** — No "verified" / "official" badge semantics. Verification is a backend concern and is not invented here.

### Anti-goals

- **A1** — Not a portfolio: no résumé sections, no work history, no skills grid, no recruiter framing.
- **A2** — Not three recolours of one component. Different DOM structure, different grid, different type system.
- **A3** — Not generic AI-generated UI: no glassmorphism sprawl, no gradient soup, no glow everywhere.
- **A4** — Not decorative noise: every animation must earn its place or be absent.
- **A5** — Not guns.lol cloned. The research explicitly says its purple accent *"is guns.lol's brand, not a
  pattern to copy"*.

---

## 3. Constraints

| Constraint | Consequence |
|---|---|
| `frontend-main/` is a Vite 8 + React 19 + Tailwind v4 app | The workspace mirrors its exact dependency versions, so templates lift across with no friction. |
| `frontend-main/` uses `HashRouter` | The dev shell uses `HashRouter`. Template components never touch a router, so the adapted artifact can use `MemoryRouter` freely. |
| Backend registry validates `supportedDtoVersions` | The new family uses its own version string `personal-1.0.0` so it cannot be confused with `PublicProfileDTO_v1`. |
| Adapter requires `MemoryRouter` + `__ONEVUE_DTO__` + `src/onevue/runtime.js` | These are present in the workspace from day one. |
| `frontend-main/` has no test suite and no lint config | Verification is **typecheck + production build + real-browser inspection**. |
| No backend ⇒ no permanent media | Media is session-only (object URLs); everything else persists to `localStorage`. |

---

## 4. Approaches considered

### 4.1 Where the shared contract lives

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. New `PersonalProfileDTO_v1` family** — sibling of `PublicProfileDTO_v1`, own schema version `personal-1.0.0`; reuses `meta` / `profile` / `contact.socialLinks` / `media` shapes verbatim, adds `about` / `tech` / `projects` / `content` | Keeps the student DTO clean; "Personal User" reads as a real second profile type. Costs a second DTO family in the backend. | **Chosen** — approved by the requester. |
| B. Extend `PublicProfileDTO_v1` additively | Smallest backend diff, one registry version. Every non-personal template ships unused personal fields forever. | Rejected |
| C. Fully standalone contract, no DTO binding | Total isolation, but not backend-ready and guarantees a later mapping pass. | Rejected — violates "keep the frontend prototype backend-ready". |

### 4.2 What a template *is*

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Standalone React + Vite app per template** reading a DTO | Matches the backend adapter exactly; each template becomes an independently buildable artifact. | **Chosen** |
| B. One app, three template components, one build | Simpler to develop. But the adapted artifact would be one monolith and the adapter's per-template build/base path would not apply. | Rejected |

### 4.3 How the three templates differ

Three type voices, three DOM structures, three palettes, three motion personalities:

| | 01 Identity Archive | 02 Night Shift | 03 Open Canvas |
|---|---|---|---|
| Character | Editorial, structured, dark | Cinematic, immersive, dark | Light, loose, playful |
| Display face | Archivo 900, uppercase, tight | Instrument Serif *italic*, up to 216px | Bricolage Grotesque 700 |
| Body face | Inter | Inter | Inter |
| Page | cold ink `#0b0d12` | near-black `#08090c` | cool paper `#eef0f3` |
| Accent | archival gold `#e8b04b` | neon rose `#ff4d5e` | cobalt `#3b4bd8` |
| Structure | masthead + index column, grouped records | full-screen hero, long-form prose, moving strips | tilted portrait card, loose collage, uneven tiles |
| Motion | editorial — tight stagger, rules that draw | cinematic — slow, blur resolves, parallax | playful — slight rotation, spring, quick stagger |

---

## 5. The design

### 5.1 Contract

See `shared/README.md` for the full spec. Two objects:

- **`PersonalProfileDTO_v1`** (`schemaVersion: "personal-1.0.0"`) — content: identity, about, technology,
  projects, personal content, badges, glow, stats, social links, media.
- **`IPersonalCustomization`** — presentation: background, music, appearance, section visibility.

### 5.2 The three sections of a personal site

Every template renders the same five parts, in the same order, but composes them differently:

1. **Hero** — identity, badges, status, socials, portrait.
2. **About** — a heading, a lead paragraph, mixed text and image blocks, and a set of labelled details.
3. **Technology** — a list grouped by category, with icons and an optional proficiency label.
4. **Projects** — name, summary, description, cover image, technology tags, source and live URLs, and a
   `featured` flag.
5. **Personal** — hobbies, favourite music, what is playing now, quotes, facts, a gallery, favourites, and any
   sections the owner wrote themselves.

Each can be switched off through `customization.sections`.

### 5.3 Design tokens

Drawn from `research/guns-lol/design-system.md` and `music-system.md`:

| Token | Value | Source |
|---|---|---|
| Page base | `#0a0a0a` | measured `body` background |
| Surface | `#141414` | measured surface ramp |
| Foreground | `#fafafa` | measured primary text |
| Muted | `#8f8f8f` | measured tertiary text |
| Glow | `text-shadow: 0 0 var(--ov-glow-blur) var(--ov-glow)` | measured signature treatment; the blur is per-template (5.3a) |
| Tooltip | `rgba(20,20,20,.39)` + `blur(10px)` + radius `15px` + `2px solid rgba(26,26,26,.2)` + `rgba(0,0,0,.45) 0 20px 45px` | measured |
| Tooltip delay | 110 ms pointer / 55 ms touch | measured |
| Overlay | `rgba(0,0,0,.776)` + `backdrop-filter: blur(15px)` | measured enter gate |
| Dim layer | `--ov-bg-dim`, 0–1 | research recommendation |
| Media overscale | 6 % | measured parallax headroom |
| Social hover | inner element `scale(1.1)` | measured |
| Card entrance | `cubic-bezier(.22,1,.36,1)` | measured |
| Tooltip reveal | `cubic-bezier(.16,1,.3,1)` | measured |
| Audio volume | `0.25` | measured |
| Radius set | 12 / 15 / 20 px, 999 px pills | measured |
| Touch target | 44 px | measured |

**Deliberately not ported** (per the research): guns.lol's purple accent family; the unverified `blur` media
filter; `rel="ugc"`; the flat 39.5 px name size; the three independent responsive scale factors; the
broadsheet hairline-and-zero-radius newspaper look; the tracked-out ALL-CAPS eyebrow above every heading.

### 5.3a The glow is per-template

The research measures `text-shadow: 0 0 16.5px` on a ~39px grotesque. Carrying that radius to a 216px serif
italic blooms the thin strokes until the letterforms read as blurred. The blur radius is therefore a per-template
CSS variable:

| Template | Display size | `--ov-glow-blur` |
|---|---|---|
| Identity Archive | 128px, Archivo 900 uppercase | 9px |
| Night Shift | up to 216px, Instrument Serif italic | 6px |
| Open Canvas | 112px, Bricolage Grotesque | 6px, and the name carries no glow at all |

### 5.4 Background layer stack and the theme

Adopted from the research's explicit recommendation, with one addition:

```
z -2  base colour (or gradient, or the template's own page colour)
z -1  media layer   — fixed, overscaled 6 %, blur filter here only
z -1  scrim         — the darkness overlay, or a paper scrim on a light theme
z  0  content
```

The scrim's colour follows the resolved theme: black at `dim` over a dark theme, paper at
`max(dim, 0.72)` over a light one. That is what keeps the foreground readable over an arbitrary
owner-supplied picture whichever way the theme resolved.

**Tone resolution** (`themeMode: "auto"`):

| Background | Resolved tone |
|---|---|
| `none` | the template's own colour — near-black for 01 and 02, paper for 03 |
| `color` | light if the colour is light, dark otherwise |
| `gradient` | light if both stops are light, dark otherwise |
| `image` / `video` | always dark — white text over the picture, as on guns.lol |

This is what lets three templates with genuinely different base tones share one background configuration.

**The template root stays transparent.** The page colour comes from the background layer behind it, so an
opaque root would hide the owner's media. That is why every template root is transparent and its content sits
in a `z-index: 1` wrapper above the atmosphere layers.

### 5.5 The enter gate

A **per-profile opt-in toggle**, on by default for Night Shift (full-bleed media, hides an arbitrary user
background until the visitor commits) and off for Identity Archive and Open Canvas (a curtain contradicts a
compact card and a deliberately minimal, fast page). When off, the music control is the explicit playback
gesture. It doubles as the autoplay unlock when on. It is edited from the **Background** panel, next to the
thing it hides.

### 5.6 Music controls

The requester specified **play/pause**; the research found guns.lol ships a **mute toggle that does not pause**.
Both are implemented: play/pause (primary), mute (toggle), and a hover-revealed volume slider. The `<audio>`
element is hidden, `loop`s, carries **no `autoplay` attribute**, and starts only from a user gesture.

### 5.7 Badges

Two kinds: `platform` badges (self-declared chips) and `custom` badges (owner-supplied images). Both carry a
label surfaced through the ported tooltip. There is deliberately **no "verified" badge** — badges are
self-declared, and the editor labels them as such.

### 5.8 Persistence

`localStorage` key `ov_personal_profile_draft_v1` holds the profile content and the customization blob.
**Media is session-only** — object URLs held in memory, revoked when replaced and on reset. The editor shows a
clear "session-only" note so nothing looks like a permanent upload. Nothing is faked.

### 5.9 Motion

Three personalities, one implementation. `src/templates/animations/` holds the primitives — `SplitText`,
`Reveal`, `MaskImage`, `Divider`, `ScrollProgress`, `Parallax` — and each template passes a personality:

| | Stagger | Duration | From | Easing |
|---|---|---|---|---|
| editorial | 0.042 s | 0.62 s | y 16px | `cubic-bezier(.22,1,.36,1)` |
| cinematic | 0.085 s | 1.15 s | y 30px, blur 9px | `cubic-bezier(.16,1,.3,1)` |
| playful | 0.034 s | 0.52 s | y 14px, rotate −2.4° | `cubic-bezier(.34,1.56,.64,1)` |

`appearance.animation: "none"` and `prefers-reduced-motion` both render the page fully composed, without any
transform or filter.

---

## 6. What was built

| # | Item | File |
|---|---|---|
| 1 | Shared contract: DTO, customization, registry types, defaults, normalisers | `shared/personal-profile-contract.ts` |
| 2 | Workspace scaffold: Vite 8, React 19, TS 7, Tailwind 4, `HashRouter` | `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` |
| 3 | Theme tokens and shared template primitives | `src/index.css` |
| 4 | Motion primitives and the three personalities | `src/templates/animations/` |
| 5 | Utilities: media object-URL lifecycle, URL validation, draft storage, theme resolution | `src/utils/*` |
| 6 | Default content — real copy, real projects, real categories | `shared/personal-profile-contract.ts` |
| 7 | Placeholder imagery, generated locally and deterministically | `public/media/`, `scripts/generate-placeholder-media.py` |
| 8 | Technology catalogue and icons | `src/data/technology-catalog.ts` |
| 9 | Shared components: background stack, avatar, badge list, social links, music, tooltip, enter gate | `src/components/*` |
| 10 | Template 01 — Identity Archive | `src/templates/IdentityArchive/` |
| 11 | Template 02 — Night Shift | `src/templates/NightShift/` |
| 12 | Template 03 — Open Canvas | `src/templates/OpenCanvas/` |
| 13 | Dispatching renderer (preview **and** public view) | `src/components/ProfileRenderer.tsx` |
| 14 | Editor: profile group (identity, background, music, links, badges, appearance) | `src/editor/*` |
| 15 | Editor: content group (sections, about, technology, projects, personal) | `src/editor/*` |
| 16 | Live preview with desktop / tablet / mobile frames | `src/preview/*` |
| 17 | Public profile route using the same renderer | `src/public-view/PublicProfilePage.tsx` |
| 18 | Adapter readiness: `__ONEVUE_DTO__` placeholder + runtime DTO reader | `index.html`, `src/onevue/runtime.ts` |

---

## 7. Verification

`frontend-main/` has no test runner, so verification is:

1. `npm run typecheck` — clean.
2. `npm run build` — clean production build.
3. Real-browser inspection at 1440 × 900, 834 × 1112 and 390 × 844 (and 320 px).

### 7.1 Results

Verified in Chromium via Playwright against the running dev server.

| Check | Result |
|---|---|
| Typecheck / production build | clean |
| All three templates render | yes — and they are three different *sites*, not one layout recoloured |
| Every template renders all five parts | yes — hero, About, Technology, Projects, Personal |
| Page length | 6,465 px / 8,840 px / 5,778 px |
| Editing identity updates the preview | yes, immediately |
| Switching templates preserves shared profile data | yes — the typed name and every content change survive |
| Draft survives a reload | yes (`localStorage`) |
| Sections can be enabled and disabled | yes — hiding and re-showing the projects section |
| Projects: add / edit / reorder / remove | yes, and the change reaches the preview |
| Technology: add from the catalogue | yes |
| About: add a text block | yes |
| Personal content: add a quote | yes |
| Background image upload | yes |
| Background video upload | yes — `<video>` with `loop`, `muted`, `autoplay`, `playsInline`, `object-fit: cover`, blur on the media layer only |
| Layer stack | base `z -2`, media `z -1`, scrim `z -1`, content `z auto` |
| Music does not autoplay | yes — `paused: true`, no `autoplay` attribute, `currentTime 0` on load |
| Play / pause | yes |
| Mute does not pause | yes — `muted: true`, `paused: false`, `currentTime` still advancing |
| Volume | yes — 0.25 default, slider applied to the element |
| Links: add / edit / remove / reorder / validate | yes |
| Links: `javascript:` rejected | yes, with a clear message |
| Badges | yes — added, shown, removed on reset |
| Enter gate | yes — renders, dismisses on click |
| Reset | yes — content returns to the defaults |
| Horizontal overflow | none at 1440, 834, 390 or 320 px — in the editor *or* the preview frame |
| Reduced motion | the page composes fully, no transform, no filter |
| Console errors | none |

### 7.2 Bugs found and fixed during verification

| Bug | Fix |
|---|---|
| Bare rendered light text on the shared dark background and was unreadable | the background and the theme now share one rule — see 5.4 |
| The UID appeared twice in Mono Identity | removed from the metadata row; guns.lol shows it above the name only |
| The name glow bloomed the display type | the blur radius is per-template — see 5.3a |
| Field labels were not associated with their controls | `Field` now clones its child with a matching `id`; radio groups get a caption instead of a `for` |
| "Add link" rendered nothing — the draft form was nested inside the list map | the draft is now its own row |
| `javascript:` URLs were rejected with a misleading message | schemes are checked before normalisation, with the right message |
| The avatar fallback was a fixed 6%-white disc, invisible on paper | it now derives from the current text colour |
| Afterhours ignored the avatar visibility setting | the avatar moved into the aside column |
| The About image block rendered full-width and dominated the page | About is now two columns — text left, images right, capped at 520px |
| The Open Canvas portrait card showed a 120px circle in an empty 420px card | `Avatar` gained a `fill` mode; the card is now a container and the initials scale with `cqw` |
| The Open Canvas tiles stretched to the tallest neighbour, leaving dead space | the collage grid is `align-items: start` |

### 7.3 A note on paths

`research/guns-lol/` was written against the **legacy** `frontend/` app (`frontend/services/profile.js`
and friends), which today lives vendored at `frontend-main/src/legacy/`. The research's "what OneVue already has"
table therefore needs re-pointing at `frontend-main/src/legacy/**` before it is used as an implementation map.
`frontend-main/` itself is a Vite + React 19 rewrite — the legacy app is the source of the `window.OV` service
namespace and the `create-customize.js` template mirror.

---

## 8. 2026-11-30 Expansion — Identity-First Page, Default Media, Effects & Six Templates

See [`docs/superpowers/specs/2026-11-30-identity-page-and-effects-design.md`](./superpowers/specs/2026-11-30-identity-page-and-effects-design.md) for the full design spec. Key updates implemented across all six templates (`identity-archive`, `night-shift`, `open-canvas`, `terminal`, `scrapbook`, `brutalist`):

1. **Identity-page-first defaults.** `createDefaultPersonalProfile()` ships empty `about`, `tech`, `projects`, and `content`; `createDefaultPersonalCustomization()` ships `sections.visible` all `false` (`hero: true`). Empty sections render nothing (no heading, rule, or placeholder), enforced centrally in `src/sections/registry.ts` and `SectionRenderer`.
2. **Optional section engine.** `customization.sections` holds `{ visible, order, extra }`. Nine generic section kinds (`text`, `image`, `gallery`, `timeline`, `experience`, `education`, `achievement`, `interest`, `media`) are rendered through `src/components/SectionRenderer.tsx` in each template's variant and edited in `src/editor/SectionsSettings.tsx`.
3. **Default background video & track per template.** Each template bundles a Mixkit Free-licensed loop video, poster still, and audio track under `public/media/defaults/<template-id>/` (built via `scripts/build-default-media.py`, documented in `public/media/defaults/ATTRIBUTION.md`). `resolveTemplateMedia()` in `src/utils/resolve-media.ts` substitutes template defaults when `mediaOrigin === 'template'`, preserving `mediaOrigin === 'custom'` uploads and per-template `treatmentOverrides`. `ProfileBackground` adds `poster`, `onError` poster fallback, per-template scrim overlays, and the background effect layer.
4. **Effects system & per-template gating.** `src/effects/` implements username effects (separate from flat per-element glow on username/socials/badges), icon monochrome/recolouring, avatar decorations, background effects, and `@media (pointer: fine)` custom cursors. `TEMPLATE_EFFECTS` in `src/templates/registry.ts` gates options per template in `EffectsSettings.tsx`.
5. **Eight-group editor.** `src/editor/EditorPanel.tsx` organizes customization into `Profile`, `Assets`, `Card`, `Effects`, `Colours`, `Links`, `Sections`, and `Audio`.

### 8.1 Phase 6 verification (2026-11-30)

Verified via `npm run typecheck`, `npm run build`, and headless Chromium (Playwright) against the production preview across all six templates at desktop (1440×900), tablet (834×1112), and mobile (390×844):

- Fresh profile renders complete identity card with 0 optional section headings across all 6 templates.
- Default video (with poster, muted/loop/fixed), per-template scrim/tone, and default track (non-autoplaying, 0.15 volume, enter-gate unlock, synced mute/volume) verified across all 6 templates.
- Custom background replacement, removal (`none`), template switching preservation, and template-default restoration verified.
- Effects (username, per-target glow, icon monochrome + glow composition, circular avatar ring radius, matrix background, pointer-fine cursor) and per-template gating verified.
- Generic section add, empty-section suppression, population, safe link rendering, index/rail sync, reordering, removal, and `localStorage` reload persistence verified.
- Zero horizontal overflow on desktop/tablet/mobile and zero console/page errors.
