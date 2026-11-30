# OneVue — Personal User Templates 01–06

Development workspace for **Templates 01–06** of the OneVue *Personal User* role.

A **personal identity page** in the [guns.lol](https://guns.lol/monkedevltd) tradition — an identity card over a template background and track, complete on its own, with opt-in optional sections below when the owner chooses to add them. Not a résumé, not a portfolio.

> **Shared contract:** [`shared/personal-profile-contract.ts`](./shared/personal-profile-contract.ts) (`shared/README.md`) defines `PersonalProfileDTO_v1`, `IPersonalCustomization`, and the template registry types.

---

## Running it

```bash
npm install
npm run dev        # http://127.0.0.1:5174
npm run build      # type-check + production bundle
npm run typecheck  # type-check only
```

No backend, no API, no account. State lives in React and `localStorage`.

---

## The six templates

| | Template | Character |
|---|---|---|
| **01** | **Identity Archive** | Editorial, structured, dark. A typographic masthead with an index column, grouped technology archive, and numbered project archive. Archivo 900 uppercase, archival gold. |
| **02** | **Night Shift** | Cinematic, immersive, dark. Full-screen hero with oversized serif italics, long-form prose, moving technology strips, and project films. Neon rose. |
| **03** | **Open Canvas** | Light, loose, playful. Cool paper, a tilted portrait card, a technology cluster of tiles, and an uneven project grid. Cobalt on paper. |
| **04** | **Terminal** | Monospaced system environment. Phosphor green on near-black, system modules, and repository records. |
| **05** | **Scrapbook** | Warm, tactile, handmade. Cream paper, sticker-like frames, and warm ink. |
| **06** | **Brutalist** | Monochrome ink on white paper, oversized type, thick rules, zero-radius blocks, and hard offset shadows. |

They share a data contract, default-media resolver, effects system, generic section renderer, and identity card; they share no layout, no palette, and no motion style.

---

## Layout

```
shared/                     the contract (`PersonalProfileDTO_v1`, `IPersonalCustomization`)
  personal-profile-contract.ts
  README.md
docs/
  DESIGN.md                 the design record: intent, decisions, verification
  superpowers/specs/        feature design specs
public/media/
  defaults/<template-id>/   bundled default video, poster, and audio per template + ATTRIBUTION.md
scripts/
  build-default-media.py    downloads, trims, cross-fades, and grades default media
  generate-placeholder-media.py
  extract-brand-paths.mjs
src/
  templates/
    IdentityArchive/         01
    NightShift/              02
    OpenCanvas/              03
    Terminal/                04
    Scrapbook/               05
    Brutalist/               06
    animations/              shared motion primitives and template personalities
    default-media.ts         per-template default video, audio, treatment, overlay, tone
    registry.ts              template descriptors, palettes, default faces, supported effects
    types.ts                 props every template implements
  components/              IdentityCard, Avatar, BadgeList, SocialLinks, MusicControl,
                            MusicProvider, ProfileBackground, ProfileRenderer, SectionRenderer, Tooltip, EnterGate
  effects/                 EffectsProvider, BackgroundEffectLayer, CursorLayer, effect helpers & CSS
  sections/                section registry, empty-section predicates, generic section kinds
  editor/                   the 8-group customization panels and controls
  preview/                  the live preview (an iframe) and its frame
  public-view/              the public profile page
  data/                     badge catalogue, social platforms, technology catalogue
  utils/                    media, resolve-media, validation, storage, theme, profile state
  onevue/runtime.ts         the DTO reader the backend adapter generates
```

---

## How the pieces fit

**One renderer, two mounts.** `src/components/ProfileRenderer.tsx` is the only thing that renders a profile.
The editor's live preview and the public profile page both mount it.

**The preview is a real iframe.** `src/preview/PreviewHost.tsx` renders the template in an iframe sized to a
true viewport (1440×900, 834×1112, 390×844) and pushes state over `postMessage`.

**Data splits in two.** Content is `PersonalProfileDTO_v1`; presentation is `IPersonalCustomization`.
Templates can be swapped without touching owner content or custom uploads.

**Default media per template.** Each template ships a bundled background video, poster still, and audio track
under `public/media/defaults/`. `resolveTemplateMedia` substitutes the active template's defaults at render
time when `mediaOrigin === 'template'`, leaving `mediaOrigin === 'custom'` uploads untouched.

**The theme follows the background.** `themeMode: "auto"` reads the background: template default media carries
its own `tone`, owner uploads resolve dark for legibility, colour/gradient compute luminance, and `"none"`
falls back to the template's own page colour.

**Media is session-only.** Uploads become browser object URLs, revoked when replaced and stripped before
`localStorage`. Shipped defaults live under `public/media/defaults/` and persist normally.

---

## The editor

Eight groups:

- **Profile** — Identity, Badges
- **Assets** — Background, Portrait
- **Card** — Identity Card, Page (Appearance)
- **Effects** — Username effect, per-target glow, icon effects, avatar decoration, background effect, cursor
- **Colours** — Accent, glow, icon, background, gradient, theme mode
- **Links** — Social and custom links
- **Sections** — Section manager (reorder, toggle, add/edit/remove generic sections) + About, Technology, Projects, Personal
- **Audio** — Background music track, volume, mute, elapsed-time display

---

## Backend readiness

This workspace is a frontend prototype, but it is shaped to drop into OneVue:

- `index.html` carries the `#__ONEVUE_DTO__` placeholder that
  `backend/lib/template-adapters/react-vite.ts` injects at build time.
- `src/onevue/runtime.ts` mirrors the runtime DTO reader the adapter generates.
- Template components never touch a router, so the adapted artifact can use `MemoryRouter`.
- `PersonalTemplateDefinition` / `PersonalTemplateRelease` mirror the backend's `TemplateDefinition`
  / `TemplateRelease` field-for-field, so `src/templates/registry.ts` can be lifted into
  `backend/lib/template-registry.ts` with minimal editing.

See [`docs/DESIGN.md`](./docs/DESIGN.md) for the full decision record and
[`shared/README.md`](./shared/README.md) for the contract.

---

## Reference

`research/guns-lol/` in the repo root — the analysis this work is built on: guns.lol's verbatim 70-field
customization contract, measured design values, and a feature-by-feature list of what to port and what to leave
behind.
