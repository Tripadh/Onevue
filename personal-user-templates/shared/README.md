# Shared Personal Profile Contract

Copy **`personal-profile-contract.ts`** into your workspace. It has **zero dependencies** — no React, no imports —
so it drops into any bundler.

This file is the contract for **all six** Personal User templates. Templates 01–03 live in
`personal-user-templates/`; Templates 04–06 are yours. Both sets must render the same shapes so any of the six
can be registered, previewed and published interchangeably.

---

## 1. Why a second DTO family

`backend/lib/public-profile-dto.ts` defines `PublicProfileDTO_v1` (`PUBLIC_PROFILE_SCHEMA_VERSION = "1.0.0"`)
for the professional identities: student, professional, freelancer, creator, business. Those shapes are
résumé-shaped — `education`, `projects`, `skills`, `credentials`, `achievements`, `resume`.

A Personal User profile is not a résumé. It is a long, scrolling personal site: a hero, an About section, a
technology list, a project showcase and the personal stuff. So Personal User gets its own family:

| | Version string | Used by |
|---|---|---|
| Professional | `"1.0.0"` | student, professional, freelancer, creator, business |
| **Personal** | **`"personal-1.0.0"`** | **Personal User templates 01–06** |

The strings are deliberately different so the backend's `supportedDtoVersions` check can never confuse the two.

`PersonalProfileDTO_v1` reuses the professional DTO's vocabulary wherever the meaning is identical — `meta`,
`profile`, `contact.socialLinks`, `media` — and adds the content a personal site is made of.

---

## 2. The DTO — `PersonalProfileDTO_v1`

```ts
{
  meta: {
    schemaVersion: "personal-1.0.0",
    username, canonicalUrl, publishedAt, templateId, templateVersion
  },

  profile: {
    displayName, preferredName, initials,
    headline,          // one-line status, sits under the name
    bio,               // the short line shown on the portrait card
    profilePhoto,      // "" means no avatar
    location: { city, state, country, formatted },
    currentStatus
  },

  personal: {
    status,            // short status line, distinct from currentStatus
    badges: [{ id, kind, label, imageUrl?, tone? }],
    glow: { enabled, color },
    stats: { uid, views, hideViews },
    enterGate: { enabled, text, subtitle }
  },

  about: {
    heading,           // section heading
    description,       // the lead paragraph
    blocks: [{ id, kind: "text" | "image", heading?, body?, imageUrl?, alt?, caption? }],
    details: [{ id, label, value }]     // "Based in" / "Berlin"
  },

  tech: [{ id, name, icon, category, proficiency? }],

  projects: [{
    id, title, summary, description?,
    coverImage?,       // optional — a template draws its own fallback
    tech: string[],    // technology names, matched against `tech`
    repoUrl?, liveUrl?,
    featured           // featured projects get the lead treatment
  }],

  content: {
    hobbies: [{ id, label, icon? }],
    favouriteMusic: [{ id, title, artist }],
    currentlyListening: { title, artist },
    quotes: [{ id, text, source? }],
    facts: [{ id, text }],
    gallery: [{ id, imageUrl, alt, caption? }],
    favourites: [{ id, label, detail? }],       // games, films, books, records
    sections: [{ id, heading, body, imageUrl?, visible }]
  },

  contact: { socialLinks: [{ id, platform, url, category, username?, isPrimary? }] },
  media:   [{ id, mediaUrl, mediaType, title, description?, category, isFeatured?, altText? }]
}
```

### Notes on the content shapes

- **`about.blocks`** is an ordered list of mixed text and image blocks. Text blocks carry a `heading` and a
  `body`; image blocks carry an `imageUrl`, an `alt` and an optional `caption`. A template may lay them out
  however it likes — Identity Archive puts text in one column and images in another; Night Shift threads
  them through a long-form prose column; Open Canvas scatters them.
- **`tech[].icon`** is a key into the *template's own* icon catalogue, not a shared one. Identity Archive
  and Night Shift use Lucide glyphs; Open Canvas uses the same set. Pick something your template can draw.
- **`tech[].category`** is free text, and the grouping is the section's main structure. `Frontend`,
  `Languages`, `Infrastructure` and so on.
- **`projects[].featured`** is a boolean, not an ordering. The template decides what "featured" means — a wide
  lead entry in Identity Archive, a full-bleed film in Night Shift, a big pinned tile in Open Canvas.
- **`content.sections`** are the owner's own sections. `visible: false` hides one without deleting it.

---

## 3. The customization blob — `IPersonalCustomization`

Presentation, not content. It travels separately (the backend does the same: profile content in the DTO,
presentation settings in `UserWebsiteConfig.customization`), so a template can be swapped without touching
anything the owner wrote.

```ts
{
  background: {
    type: "none" | "color" | "gradient" | "image" | "video",
    color, gradientFrom, gradientTo, gradientAngle,
    imageUrl, videoUrl,
    position: "center" | "top" | "bottom" | "left" | "right",
    fit: "cover" | "contain",
    blur,      // px, 0–24, media layer only
    dim,       // 0–1, darkness overlay
    parallax   // 6% overscale of the media layer
  },
  music: {
    enabled, trackUrl, title, artist,
    volume,        // 0–1, default 0.25
    muted, showPlayer
  },
  appearance: {
    themeMode: "light" | "dark" | "auto",
    accentColor, glowEnabled, glowColor,
    font: "template" | "archivo" | "inter" | "serif" | "mono",
    avatarSize, avatarRadius,
    showCard,
    borderStyle: "none" | "solid" | "dashed", borderWidth, borderColor, borderRadius,
    animation: "none" | "fade" | "rise" | "scale",
    spacing: "compact" | "normal" | "relaxed",
    visibility: { avatar, displayName, username, status, bio, badges, socials, location, views, uid, music }
  },
  sections: {
    hero, about, tech, projects, personal   // which parts of the page are shown
  }
}
```

### `themeMode: "auto"` — what it means

`"auto"` is not "guess from the background". It is **"let the template decide"**, and every template resolves
it the same way:

| Background | Resolved tone |
|---|---|
| `none` | the template's own colour — near-black for a dark template, paper for a light one |
| `color` | light if the colour is light, dark otherwise |
| `gradient` | light if both stops are light, dark otherwise |
| `image` / `video` | always dark — white text over the picture, as on guns.lol |

`"light"` and `"dark"` force the tone for every template.

This is what lets three templates with genuinely different base tones share one background configuration: set a
light background and every template goes light; leave it alone and each template keeps its own character.

### `font: "template"` — the default face

`"template"` means "use this template's own face". Every other value overrides it. A template that ignores the
setting should still accept the key, so switching templates never loses the owner's preference.

---

## 4. Registering your templates

`PersonalTemplateDefinition` / `PersonalTemplateRelease` mirror the backend's `TemplateDefinition` /
`TemplateRelease` **field-for-field**, so a catalog can be lifted into `backend/lib/template-registry.ts` with
minimal editing.

```ts
import {
  registerPersonalTemplate,
  type PersonalTemplateDefinition,
} from "./personal-profile-contract";

registerPersonalTemplate({
  id: "your-template-id",           // kebab-case
  name: "Your Template Name",
  description: "One line, shown in the selector.",
  author: { name: "Your Name" },
  repository: { type: "git", url: "https://github.com/…", defaultBranch: "main" },
  tags: ["personal", "…"],
  releases: {
    "1.0.0": {
      version: "1.0.0",
      approvalStatus: "approved",
      supportedDtoVersions: ["personal-1.0.0"],
      supportedSections: [
        "identity", "status", "badges", "bio", "socials", "metadata", "music",
        "about", "tech", "projects", "personal",
      ],
      customizationOptions: {
        supportsAccentColor: true,
        supportsThemeMode: true,
        defaultAccentColor: "#fafafa",
        defaultThemeMode: "dark",
        allowedThemeModes: ["light", "dark", "system"],
      },
      artifact: {
        format: "static",
        entrypoint: "index.html",
        assetBaseUrl: "/templates/your-template-id/1.0.0/",
      },
      releasedAt: "2026-11-26T00:00:00.000Z",
      notes: "Initial release.",
    },
  },
});
```

### Rules for a registered template

1. `id` is kebab-case and matches `^[a-z0-9][a-z0-9_-]{0,63}$`.
2. `version` is semver.
3. `supportedDtoVersions` **must include `"personal-1.0.0"`**.
4. `supportedSections` must be a subset of `PERSONAL_TEMPLATE_SECTIONS` — the canonical list is exported so
   all six templates agree on what "hide the bio" means.
5. `customizationOptions` mirrors the backend's `TemplateCustomizationOptions` exactly. Note the backend uses
   `"system"` where the appearance contract uses `"auto"` — they mean the same thing: derive from the background.

### Template ids

Templates 01–03 use these ids. They were renamed during the redesign — if you read an earlier copy of this
file, the old ids were `mono-identity`, `afterhours` and `bare`.

| Id | Name | Character |
|---|---|---|
| `identity-archive` | Identity Archive | Editorial, structured, dark. A typographic masthead, an index column, grouped technology entries, a numbered project record. |
| `night-shift` | Night Shift | Cinematic, immersive, dark. Full-screen hero, oversized serif italics, moving technology strips, project films. |
| `open-canvas` | Open Canvas | Light, loose, playful. Paper background, tilted portrait card, a technology cluster, a collage of uneven tiles. |

---

## 5. What a OneVue template *is*

From `backend/lib/template-adapters/react-vite.ts`, a template is a **standalone React + Vite application**, not
a component in someone else's app. To be adaptable it must:

| Requirement | Why |
|---|---|
| `vite.config.{js,ts,mjs}` at the root | Adapter detection. |
| `index.html` containing `<!-- <script type="application/json" id="__ONEVUE_DTO__">{}</script> -->` | The DTO injection point. The adapter replaces this exact comment. |
| A runtime DTO reader | The adapter generates `src/onevue/runtime.js`. `personal-user-templates/src/onevue/runtime.ts` is the source-level twin. |
| `MemoryRouter`, not `BrowserRouter` | Templates render inside an iframe `srcDoc`. |
| Build base `/templates/<id>/<version>/` | The adapter sets it; don't hardcode a `base` in `vite.config`. |
| No EmailJS | Rejected by the adapter — it performs third-party calls and carries credentials. |
| An optional `onevue.adapter.json` | Declarative content mapping. Arbitrary template content is never guessed. |

**Template components must not read the router.** They receive `dto` and `customization` as props and render
purely. That is what lets one renderer serve the editor's live preview *and* the public profile.

---

## 6. Rules that apply to all six templates

1. **No verification semantics.** There is no `verified` badge and no `isOfficial` flag. Badges are
   **self-declared** by the profile owner. Do not display anything that implies an authenticated verification.
2. **Media is not permanent.** This prototype uses browser object URLs, which die on reload. The real backend
   stores media and returns URLs.
3. **Audio never autoplays with sound.** The `<audio>` element carries no `autoplay` attribute. Playback starts
   only from a user gesture — either the enter gate or the music control.
4. **Mute does not pause.** A mute toggle sets `muted`; playback continues silently.
5. **Links are http(s) only.** `javascript:`, `data:` and every other scheme are rejected — they are the
   classic way a profile page turns into a script injection vector. `mailto:` and `tel:` are allowed, for the
   email and phone platforms.
6. **One root scale.** Use a single `clamp()`-driven scale so the name, badges and icons move together. The
   research flagged guns.lol's three independent scale factors as a defect — do not reproduce it.
7. **Test at 320 px**, not 390 px. That is where a fixed-size card first breaks.
8. **Reduced motion.** Every animation degrades to a still, fully composed page under
   `prefers-reduced-motion: reduce`.
9. **The glow blur is per-template.** guns.lol measures `16.5px` on a ~39px grotesque. The same radius on a
   142px serif blooms the thin strokes instead of rimming them, so a template sets its own
   `--ov-glow-blur`. A large display face wants a much tighter radius.
10. **A full-length page, not a screen.** The page is a scrolling site: hero, About, Technology, Projects,
    Personal. Each of those is a section that can be turned off through `customization.sections`.

---

## 7. Reference material

`research/guns-lol/` in the OneVue repo root — 10 documents and 17 screenshots. The useful ones:

| File | What it gives you |
|---|---|
| `overview.md` | The **verbatim 70-field** guns.lol customization contract, plus the feature inventory |
| `design-system.md` | Measured colours, type scale, radii, shadows, motion easings, the glow treatment |
| `music-system.md` | The audio element contract, mute-don't-pause, the volume slider geometry |
| `profile-layout.md` | Card geometry and hierarchy for both guns.lol layouts |
| `background-system.md` | The background layer stack and parallax overscale |
| `interaction-map.md` | Element-by-element interaction matrix |
| `responsive-analysis.md` | Measured values at four viewports |
| `final-report.md` | The **"OneVue adaptation"** column — what to port, what not to port, and why |

That last one is the important one. It is explicit about guns.lol's mistakes: don't copy the purple accent, don't
port the unverified `blur` field, don't copy `rel="ugc"`, don't reproduce the three independent responsive scale
factors, and don't introduce guns.lol's flat 70-field object as a parallel model.

---

## 8. Getting started in your workspace

```
your-workspace/
├─ shared/
│  ├─ personal-profile-contract.ts   ← copy from here
│  └─ README.md                      ← copy from here
└─ src/
   ├─ templates/<YourTemplate>/
   ├─ components/                    ← yours; do not import from 01–03
   └─ …
```

The renderer signature is fixed across all six templates:

```tsx
<ProfileRenderer dto={dto} customization={customization} templateId="your-template-id" />
```

The same component must serve the editor's live preview and the public profile page. One renderer, two mounts —
not a preview that re-implements the template and drifts from it.

### Content, not chrome

The sections a template renders are driven by the DTO, not by hardcoded copy. `about.heading`,
`about.description`, `about.blocks`, `tech`, `projects` and `content` all come from the owner. A template that
hardcodes a section title is not a template.
