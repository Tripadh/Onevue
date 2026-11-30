# Identity Page, Custom Effects & Optional Sections — Design

**Date:** 2026-11-30
**Status:** approved for implementation
**Workspace:** `personal-user-templates` (OneVue Personal User, templates 01–06)

---

## 1. Intent and the why

The Personal User product is a **personal identity page**, not a portfolio. A visitor
arrives, sees who this person is, and that is a complete experience. Everything
beyond it — About, Tech, Projects, Gallery, Timeline — is something the owner
*adds*, never something the product *imposes*.

Today the opposite is true: `createDefaultPersonalProfile()` ships a populated
About, a populated tech list, four projects and a full personal-content bundle,
and the default page reads as a portfolio whether the owner wants one or not.
The identity block is there, but it is the first of five sections rather than the
whole point.

The second half of the intent is **depth of customization**. The reference
(`research/guns-lol/`) shows a profile owner controlling the background layer,
the identity card's geometry and transparency, the name's treatment, glow per
element, the cursor, and icon colour — all from one place, and all optional.
OneVue should offer that same depth without copying guns.lol's source, assets or
branding.

### 1.1 What the reference actually gives us

The reference analysis in `research/guns-lol/` is the working source of truth for
this design, not a mood board. Concretely it supplies:

- **Background layer stack** (`background-system.md`): base colour/gradient →
  fixed media layer inset by −6 % for parallax headroom → darkness overlay at
  `rgba(0,0,0,0.26)` → content. The 6 % overscale and the fixed layer are
  measured facts and are already implemented here.
- **Effect vocabulary** (`design-system.md` §4.4, `background-system.md` §4):
  `aurora · blur · bounce · fire · glow · gradient · matrix · particles · pulse ·
  rainbow · shadow · sparkle · typewriter · zoom`, plus
  `background_effects_color`. The shipped guns.lol CSS backs each name with a
  keyframe or an asset.
- **Username effect mechanism** (`design-system.md` §1.4): the name's effect is a
  layered `background-image` + CSS animation *behind* the text, and the glow is a
  separate flat `text-shadow` of `0 0 16.5px`. Effect and glow are two
  independent knobs, not one.
- **Cursor** (`assets.md` §8): `cursor: url("….cur") 16 16, auto` on `<html>`,
  inherited everywhere.
- **Icon colour** (`design-system.md` §5): icons are inline SVG at `1em × 1em`
  with `fill: currentColor`, so a single `icon_color` token recolours every
  social and status icon.
- **Music** (`music-system.md`): volume default `0.25`, mute does not pause,
  autoplay gated behind the enter gate.

There is no reference **video** in this workspace. The 17 screenshots and the
written analysis carry the design intent; nothing below depends on video frames.

### 1.2 The default-media work already in flight

A prior task — default background video and audio per template — is a
prerequisite of this one and is folded in rather than restarted. Its findings:

- **Source.** Pexels and Pixabay are unreachable from this environment (HTTP
  403 to non-browser clients on both the site and the CDN). Mixkit is reachable,
  carries both the video and music categories the brief needs, and every item
  states its licence in its own JSON-LD.
- **Licence.** Mixkit marks some "free" videos with
  `copyrightNotice: "Mixkit Restricted License"`. Only items with
  `copyrightNotice === "Free"` (the *Stock Video Free License*) are bundled.
  Music is under the *Stock Music Free License*.
- **Selected assets** — six videos, six tracks, each licence-verified in a
  browser session and each visually inspected frame-by-frame before selection.

---

## 2. Goals, non-goals, anti-goals

### Goals

1. The identity page is complete and polished on its own, with no optional
   section enabled and no content authored.
2. Optional sections are opt-in. An empty section renders nothing — not a
   heading, not a rule, not a placeholder card.
3. Sections can be added, removed, reordered, hidden and edited from the editor.
4. A customization system with real depth: background, card, name, glow per
   element, icons, avatar, cursor, entrance — each optional, each with sensible
   defaults, each gated per template where it would damage the design.
5. Every template ships its own default background video and its own default
   background track, chosen for that template's aesthetic.
6. The editor is organised into eight groups rather than eleven loose panels.
7. Template switching preserves profile data and customization; preview updates
   immediately; persistence survives refresh; the contract stays backend-ready.

### Non-goals

- No backend work. The contract stays a mirror of what the backend will hold.
- No separate data model per template.
- No copying guns.lol's source, assets, fonts or branding. Its *vocabulary* is
  inspiration; OneVue keeps its own identity.
- No visitor-side settings, no accounts, no routing changes.

### Anti-goals

- **Not a portfolio.** Shipping a populated About/Projects/Tech by default is the
  failure this whole change exists to undo.
- **Not an effects carnival.** Every effect implemented must have a default that
  is *off* or near-invisible. "Polished, not overloaded."
- **Not guns.lol with a new coat of paint.** OneVue's templates keep their own
  palettes, type and motion; the reference informs *depth*, not appearance.

---

## 3. Constraints

- **One contract, six templates.** The shared contract at
  `shared/personal-profile-contract.ts` is mirrored field-for-field by the
  backend. Every new field added here must be addable there.
- **Media is session-only for owner uploads** (browser object URLs, revoked on
  replace, stripped before `localStorage`). Shipped defaults are static files
  under `public/media/defaults/`, so they persist normally.
- **The preview is a real iframe.** State crosses via `postMessage`; anything
  the templates see must travel in that payload.
- **No ffmpeg on PATH.** A static ffmpeg is available via `imageio-ffmpeg` and
  is used by the asset pipeline script, not at runtime.
- **Mixkit's HTML is Cloudflare-challenged**; its asset CDN is not. Browsing
  needs a real browser; downloading does not.

---

## 4. Approaches considered

### 4.1 How the customization records "this media is the template's default"

| | Approach | Trade-off |
|---|---|---|
| **A** | Add explicit fields: `background.mediaOrigin: 'template' \| 'custom'`, `music.mediaOrigin`, and `background.treatmentOverrides: Record<templateId, Treatment>`. | Explicit and unambiguous; the blob is the single source of truth; the backend mirrors three fields. **Chosen.** |
| B | Infer intent from empty URLs (`type:'video'` with no `videoUrl` means "template default"). | No contract change, but the encoding is implicit, and per-template treatment tweaks would have to live outside the persisted blob — so a backend-rendered page would not carry them. |

Chosen: **A**. This workspace's whole purpose is to be liftable into OneVue's
backend, and the customization blob is the unit of persistence. Implicit
encoding would leak a frontend-only concern into the contract's semantics.

### 4.2 How the optional sections are modelled

| | Approach | Trade-off |
|---|---|---|
| **A** | One generic section engine: every optional section is a list of typed items, drawn by one shared renderer with a per-template look. | Uniform behaviour, one editor panel, new kinds are cheap to add; each kind is less bespoke. **Chosen.** |
| B | A distinct typed field, editor panel and per-template composition for each of the twelve kinds. | Richest per kind, but roughly eight times the work and every kind must be hand-built into all six templates. |

Chosen: **A**. The spec asks that a newly added section "blend naturally into the
selected template" — a shared renderer with six looks does that by
construction, and keeps the templates from ballooning. The four sections that
already have bespoke, characterful template compositions (**About**, **Tech**,
**Projects**, **Personal**) keep them; the generic engine sits beside them.

### 4.3 Where the default media configuration lives

A per-template module (`src/templates/default-media.ts`), read at render time by
a single resolver — never hardcoded into a visual component. The customization
blob stores only *what the owner chose*; the template supplies *what the
template defaults to*. This is what makes "switching templates shows the new
template's default media, but never overwrites the owner's upload" fall out for
free rather than needing a watcher.

### 4.4 Asset source

Mixkit only, as agreed. Pexels and Pixabay are not reachable from this
environment without API credentials.

---

## 5. The design

### 5.1 The section model

**Built-in sections** keep their existing bespoke template renderers and their
existing typed data in the DTO:

| id | source | notes |
|---|---|---|
| `about` | `dto.about` | |
| `tech` | `dto.tech` | grouped by category |
| `projects` | `dto.projects` | |
| `personal` | `dto.content` | the "logs / now" bundle |

**Generic sections** are new, and are how Experience, Education, Achievements,
Interests, Gallery, Favourite music, Games, Movies, Timeline and user-defined
text/image blocks are expressed. They live in the customization, because a
section is a *website setting* (which appear, in what order) as much as it is
content:

```ts
export type PersonalSectionKind =
  | 'text'        // free text blocks
  | 'image'       // an image grid
  | 'gallery'     // photographs
  | 'timeline'    // dated entries
  | 'experience'  // role / organisation / period
  | 'education'   // course / organisation / period
  | 'achievement' // title / date / note
  | 'interest'    // label / value
  | 'media';      // title / creator — favourite music, games, movies

export interface IPersonalSectionItem {
  id: string;
  title: string;
  subtitle: string;   // organisation, creator, studio
  body: string;
  imageUrl: string;
  url: string;
  period: string;     // "2023 — now"
}

export interface IPersonalSection {
  id: string;
  kind: PersonalSectionKind;
  enabled: boolean;
  title: string;
  items: IPersonalSectionItem[];
}
```

`IPersonalCustomization.sections` gains:

```ts
export interface IPersonalSectionVisibility {
  hero: boolean;
  about: boolean;
  tech: boolean;
  projects: boolean;
  personal: boolean;
}

export interface IPersonalSections {
  /** Built-in flags, unchanged. */
  visible: IPersonalSectionVisibility;
  /** Every section id in display order — built-ins and generic alike. */
  order: string[];
  /** The generic sections. */
  extra: IPersonalSection[];
}
```

**One ordering concept.** `order` holds ids for everything — `'about'`,
`'tech'`, `'projects'`, `'personal'` plus each generic section's id. A template
builds a `Record<string, ReactNode>` of its section renderers and walks
`order`. Adding a section inserts it into `order`; removing drops it. This is
what makes "reorder" possible at all.

**The empty-section rule.** A section renders only when it is enabled *and*
populated. "Populated" means, per kind: at least one item with content, or (for
built-ins) the underlying collection is non-empty. `PersonalSectionRegistry`
holds this predicate per kind so the rule is stated once, not six times.

**Migration.** `dto.content.gallery` and `dto.content.favouriteMusic` move into
generic sections of kind `gallery` and `media` respectively, so there is exactly
one gallery and one favourites list. `dto.content` keeps `currentlyListening`,
`hobbies`, `quotes`, `facts` and `favourites` for the built-in `personal`
section.

### 5.2 Defaults — the identity page stands alone

`createDefaultPersonalProfile()` stops shipping About, Tech, Projects and the
personal content bundle. `createDefaultPersonalCustomization()` ships:

- `sections.visible`: `about/tech/projects/personal` all **false**; `hero`
  **true**.
- `sections.order`: `['about', 'tech', 'projects', 'personal']`.
- `sections.extra`: empty.
- `effects`: every effect off or at its tasteful minimum (see 5.4).

The result: a fresh profile is a hero — avatar, name, handle, badges, status,
bio, location, socials, metadata, music — over a template background, and
nothing else. A visitor who scrolls finds the end of the page, not an empty
"About" heading.

### 5.3 Default media per template

`src/templates/default-media.ts` is the single source of truth:

```ts
export interface TemplateDefaultMedia {
  video: { src: string; poster: string; title: string; credit: string; sourceUrl: string };
  audio: { src: string; title: string; artist: string; credit: string; sourceUrl: string };
  treatment: { dim: number; blur: number; position: PersonalBackgroundPosition; fit: PersonalBackgroundFit };
  overlay:  { color: string; opacity: number };
  /** The tone this media implies, for `themeMode: "auto"`. */
  tone: 'dark' | 'light';
}

export const TEMPLATE_MEDIA: Record<TemplateId, TemplateDefaultMedia>;
```

**`resolveTemplateMedia(customization, templateId)`** runs inside
`ProfileRenderer` and produces the customization the templates actually see:

- `background.mediaOrigin === 'template'` → `videoUrl` becomes the active
  template's default video, its poster is attached, and the effective treatment
  is the template's default merged with `treatmentOverrides[templateId]`.
- `music.mediaOrigin === 'template'` → `trackUrl`, `title` and `artist` become
  the active template's default track.

Because resolution happens at render time, switching templates swaps the
default media with no state change, and an owner's upload (`mediaOrigin:
'custom'`) is never touched.

**Selected assets.** Videos are Mixkit *Stock Video Free License*; tracks are
Mixkit *Stock Music Free License*. Each is trimmed, cross-faded into a seamless
loop, colour-graded where the template needs it, and stored under
`public/media/defaults/<template-id>/`.

| # | Template | Video | Music |
|---|---|---|---|
| 01 | Identity Archive | *Abstract Orange Glow* — amber light through smoke on black | *Lo-Fi 02* — Chillout, Lily J |
| 02 | Night Shift | *Traffic on a rainy night* — wet asphalt, reflections, a passing taxi | *Feedback Dreams* — Ambient, Eugenio Mininni |
| 03 | Open Canvas | *Clouds and blue sky background* — soft cloud tops | *Slow Pop* — Dream Pop, Arulo |
| 04 | Terminal | *A laptop and four screens running green text scripts*, graded to muted green/black | *Deep Techno Ambience* — Techno, Alejandro Magaña (A. M.) |
| 05 | Scrapbook | *Couple kissing in vintage car* — golden hour, through the window frame | *Long Gone* — Indie Folk, Michael Ramir C. |
| 06 | Brutalist | *A vast concrete road with vehicles moving through its lanes* — a hard diagonal across a pale plain | *New Bass 01* — Underscore, Lily J |

`public/media/defaults/ATTRIBUTION.md` records every asset's title, creator,
source URL and licence.

**Behaviour.** The video is `muted loop playsInline preload="metadata"` with a
`poster`, behind everything, `position: fixed`, and never inside the enter
gate's hit path. It loads only for the active template — the resolver never
puts five other templates' video URLs in the DOM. The audio element keeps
**no `autoplay` attribute**; the enter gate's click is the autoplay unlock, and
the volume slider owns the level (default **0.15** for the shipped track).

**Theme.** A template's default media states its own `tone`. Open Canvas,
Scrapbook and Brutalist keep their light palettes over their own media, because
*we* chose that media and know it is bright — the existing "media is always
dark" rule applies only to owner uploads, whose brightness we cannot know.

### 5.4 The effects system

`IPersonalCustomization.effects`:

```ts
export type PersonalUsernameEffect =
  | 'none' | 'gradient' | 'glow' | 'rainbow' | 'fire'
  | 'sparkle' | 'typewriter' | 'shimmer';

export type PersonalBackgroundEffect =
  | 'none' | 'aurora' | 'fire' | 'matrix' | 'particles'
  | 'rainbow' | 'sparkle' | 'pulse' | 'zoom' | 'blur' | 'grain';

export type PersonalAvatarDecoration =
  | 'none' | 'ring' | 'glow' | 'pulse' | 'orbit' | 'corner';

export interface IPersonalGlowTarget {
  enabled: boolean;
  color: string;
  size: number;      // blur radius in px
}

export interface IPersonalEffects {
  username: {
    effect: PersonalUsernameEffect;
    color: string;
    colorSecondary: string;
    speed: number;          // seconds per cycle
  };
  glow: {
    username: IPersonalGlowTarget;
    socials: IPersonalGlowTarget;
    badges: IPersonalGlowTarget;
  };
  icons: { monochrome: boolean; color: string };
  avatar: { decoration: PersonalAvatarDecoration; color: string };
  background: { effect: PersonalBackgroundEffect; color: string; speed: number };
  cursor: {
    mode: 'default' | 'preset' | 'custom';
    preset: PersonalCursorPreset;
    customUrl: string;       // owner upload (blob URL)
    hotspotX: number;
    hotspotY: number;
  };
}
```

**Username effect and glow are separate knobs**, exactly as the reference
measures: the effect paints behind the glyphs (`background-clip: text` over an
animated gradient), the glow is a flat `text-shadow`. Both default off.

**Cursor.** Presets are inline SVG data-URL cursors (`ring`, `crosshair`,
`dot`, `arrow`); a custom upload accepts `.cur` and `.png` with a hotspot.
Applied to `html` as `cursor: url(…) x y, auto`, and only inside
`@media (pointer: fine)` so touch devices are untouched. The `auto` fallback
keeps the pointer usable if the asset fails to load.

**Icon effects.** `monochrome` applies `filter: grayscale(1)` to the social and
status icon set; `color` overrides them via `currentColor`, matching the
reference's `icon_color` mechanism.

**Defaults.** Everything off. `icons.monochrome` false, no glow, no username
effect, no background effect, no avatar decoration, default cursor. The one
non-zero default is the identity card's own treatment, which already exists.

### 5.5 Per-template effect availability

`PersonalTemplateDefinition` gains an optional `supportedEffects`:

```ts
supportedEffects?: {
  username?: readonly PersonalUsernameEffect[];
  background?: readonly PersonalBackgroundEffect[];
  avatar?: readonly PersonalAvatarDecoration[];
  cursor?: boolean;
  iconEffects?: boolean;
};
```

The editor filters its option lists against the active template, so an effect
that would damage a template's design is simply not offered there. Terminal
offers `matrix` and `typewriter` but not `rainbow`; Brutalist offers the
sharp end of the range only; Open Canvas and Scrapbook get the playful end.

### 5.6 The editor — eight groups

| Group | Contents |
|---|---|
| **Profile** | Display name, preferred name, username, avatar upload, status, bio, location, badges |
| **Assets** | Background media (template default / image / video / colour / gradient), background treatment (position, fit, blur, darkness, parallax), cursor asset, avatar asset |
| **Identity Card** | Width, padding, gap, radius, border style/width/colour, surface, opacity, blur, avatar size, username size, metadata visibility and order |
| **Effects** | Username effect, glow per target, icon effects, avatar decoration, background effect, entrance animation, cursor |
| **Colors** | Accent, glow colours, icon colour, background colour, gradient stops and angle, theme mode |
| **Links** | Social links, custom links, platform and icon, ordering, primary flag |
| **Sections** | The manager: every section in order, add / remove / reorder / hide, and an editor for each generic section's title and items |
| **Audio** | Default track, upload, enable, volume, mute, player visibility |

### 5.7 The background layer stack

`ProfileBackground` gains what the new media needs and what the reference
already does:

- A `poster` on the video, so there is no black flash before the first frame.
- An `onError` handler that falls back to the poster image layer if the video
  cannot decode.
- A template-supplied **overlay** (colour + opacity) when the media is the
  template's default, replacing the generic "black over dark, paper over light"
  rule with a per-template scrim. Owner uploads keep the generic rule, because
  their brightness is unknown.
- The background **effect** layer, drawn between the media and the content.

### 5.8 Persistence

Everything new is plain JSON in the customization blob and persists through the
existing `localStorage` draft. Owner-uploaded cursors follow the same
session-object-URL rule as uploaded media: revoked on replace, stripped before
storage.

---

## 6. Phases

Each phase lands working, verifiable software.

| Phase | Delivers |
|---|---|
| **1** | Identity-page foundation — empty defaults, sections opt-in, ordering, the empty-section rule, the section registry, the shared `SectionRenderer` |
| **2** | Default media — asset pipeline, the six videos and six tracks, the media config module, the resolver, poster/fallback, attribution |
| **3** | Effects — username effects, glow per target, icon effects, avatar decoration, background effects, cursor, per-template gating |
| **4** | The new optional section kinds and the editor's section manager |
| **5** | The editor regrouped into the eight groups |
| **6** | Verification across all six templates, and the design record updated |

---

## 7. Verification

Per template, per acceptance criterion:

1. A fresh profile renders a complete identity page with no optional section.
2. No empty heading, rule or placeholder appears anywhere.
3. Adding a section makes it appear in the chosen position, in the template's
   own idiom.
4. Removing, reordering and hiding a section work and persist across reload.
5. The default video loads, loops, fills the background and is behind
   everything; it does not block the enter gate and causes no layout shift.
6. The overlay keeps the identity card, badges and body text readable.
7. The default track is available, does not play on load, starts on the enter
   gate's click, and respects mute and volume.
8. Replacing the video or the track works; the replacement survives a template
   switch; returning to "template default" restores it.
9. Removing the media works and does not come back on a template switch.
10. Switching templates shows that template's default media when nothing is
    customised, and the owner's media when something is.
11. Every effect renders, is independently toggleable, and is off by default.
12. An unsupported effect is not offered for that template.
13. The cursor does not interfere with clicking, and is disabled on touch.
14. Preview updates immediately; a refresh restores everything.
15. Mobile viewport and performance are checked.

---

## 8. Open items

- The generic `media` kind covers favourite music, games and movies with one
  shape. If the owner wants distinct editors per medium, that is a follow-up
  and does not change the model.
- `dto.content.hobbies` and `dto.content.favourites` remain in the built-in
  `personal` section, which overlaps conceptually with the generic `interest`
  kind. The `personal` bundle is opt-in as a whole and off by default; the
  overlap is only visible to an owner who enables both deliberately.
