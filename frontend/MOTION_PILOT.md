# Motion pilot — StringTune on the OneVue landing route

**Verdict: the pilot was reverted. It failed the byte budget.**

`@fiddle-digital/string-tune@1.2.7` was pinned, bundled into its own lazy chunk, and
driven against two marketing blocks below the scroll story. Everything worked — the
chunk stays out of the main HTML, the effect runs, reduced motion never loads it,
Lenis is untouched, keyboard scrolling reaches the sections, and the console stays
clean. But the chunk is **58,544 B gzipped against a 20,480 B budget (2.86×)**, and no
older eligible release is smaller. Per the brief ("If any criterion fails, revert the
pilot and say so plainly") the pilot code has been removed from the app.

The instrumentation that produced these numbers is kept in `motion-pilot/` so the
numbers can be reproduced.

---

## 1. Constraints honoured

| Constraint | How |
|---|---|
| Work on `motion-stringtune-pilot` | Branch created before any edit; nothing committed to `main`, nothing force-pushed. |
| Do not touch the scroll story | `components/landing/ScrollStoryExperience.jsx` was read only. |
| Do not touch the entry gate | `.story-entry-gate` / `.story-skip-button` were read only. |
| Do not touch the WebGL scenes | `Hyperspeed.jsx`, `Lanyard.jsx`, `IdentityGlobe.jsx` untouched. |
| Do not touch `../backend` or any `.env` | Untouched. (`../backend` deletions visible in `git status` predate this pilot.) |
| No new colours | The pilot CSS uses only `transform`, `opacity` and `translate`; no colour declarations at all. |
| Pin one exact version ≥ 14 days old | `1.2.7` — published 2026-10-14, i.e. 29 days old on 2026-11-12. Exact pin, no caret, installed from npm, not a CDN. |
| Disable StringTune's own smooth scrolling | `scrollDesktopMode = 'default'`, `scrollMobileMode = 'default'` (both, because the desktop default is `'smooth'`). Option names taken from the official docs page, not from the README. |
| Lenis stays the only scroller | StringTune was set to `'default'` mode, which never calls `preventDefault()` and never moves the page. `'disable'` mode was rejected: it is a **scroll lock** (see §10). |
| Animate only transform/opacity | The pilot CSS animates `transform` and `opacity` only, plus the `translate` property (transform-equivalent, used because `.demo-device` is a `.glass` surface whose hover rule owns `transform`). |
| Lazy chunk, not eager, not in the main HTML | `index.html` never references `dist/motion-pilot.js`. The chunk is fetched by `app/motion-pilot-loader.js` when `#problem` / `#views` approach the viewport. |

---

## 2. Step 0 — baseline

`npm run build`, then `node server.cjs` (127.0.0.1:4173) and
`node motion-pilot/measure.cjs --tag=baseline --repeats=3`.

Chromium was launched through Playwright's default launch path; the only change was
`executablePath`, because Playwright's bundled headless shell is not installed on this
machine and no extra flags were passed.

| Variant | LCP median (min–max) | CLS median | Total bytes | Requests | Long-task time (total / longest) | Console errors |
|---|---|---|---|---|---|---|
| 1440×900 | **7,940 ms** (7,148–10,340) | 0.02911 | 3,602,543 B | 105 | 27,842 ms / 3,656 ms | 0 |
| 1440×900, reduced motion | **4,344 ms** (3,840–4,436) | 0.50957 | 3,072,613 B | 104 | 4,928 ms / 2,258 ms | 0 |
| 360×740 | **6,756 ms** (6,460–7,356) | 0.10636 | 3,605,005 B | 105 | 20,488 ms / 4,139 ms | 0 |
| 360×740, reduced motion | **1,072 ms** (856–1,072) | 0.89805 | 3,072,456 B | 104 | 1,685 ms / 589 ms | 0 |

Median of 3 runs per variant; the raw per-run values are in `motion-pilot/baseline.json`.
`Total bytes` is the sum of response bodies for the whole session (landing + full
scroll-through) and `Requests` the number of responses.

Two things in this table are the pre-existing state of the app, not something the pilot
touched: the reduced-motion rows are ~530 KB lighter with one request fewer because
`components/core/app.jsx:368` skips the WebGL background, so `dist/Hyperspeed.js`
(530,060 B, injected at `components/core/app.jsx:25`) is never fetched; and the large
reduced-motion CLS (0.51 at 1440, 0.90 at 360) is the app's own pre-existing shift —
it is identical in the reverted build (0.50957 / 0.89805) and unchanged by the pilot.
LCP on this host is dominated by the WebGL scene and the three CDN bundles, and it is
noisy — the 1440 median alone spans 3.2 s across three runs.

Artifacts: `motion-pilot/baseline.json`, `motion-pilot/shots/baseline-*.png`.

---

## 3. Step 1 — motion inventory

Everything that moves on the landing route today:

| Section | Scroll driver | Reveal mechanism | Notes |
|---|---|---|---|
| `#top` Hero | Lenis (page scroller) | CSS keyframes `hero-audience-turn-in`, `hero-audience-float` (`styles/landing.css:207-208`), `landing-reveal`, `startup-caption-in`; `Reveal` (inert) | The audience card auto-rotates every 4.2 s (`components/landing/landing-a.jsx:41-44`) and stops under reduced motion (`:40`). |
| `.story-entrance` (chapter 01) | Lenis + GSAP ScrollTrigger | GSAP `entranceTimeline` pins `.story-entrance` (`ScrollStoryExperience.jsx:249`); CSS `story-content-reveal` | |
| `#wings` pinned scenes (CHAPTER 02 // WINGS) | Lenis + GSAP ScrollTrigger | GSAP timeline over `.story-scenes-stack` (`:266`), scenes animated with `autoAlpha` / `y` / `scale` | The four audience scene cards (Recruiter / College / Client / Business) live here — this is the story's own "audience" block. |
| `#tools` (CHAPTER 03 // TOOLS) | Lenis + GSAP ScrollTrigger | GSAP `fromTo` on `[data-story-batch] .story-tool-card` (`:289`) | |
| `#experience` (CHAPTER 04 // EXPERIENCE) | Lenis + GSAP ScrollTrigger | GSAP scrub `yPercent 12 → -12` on `.story-parallax-art` (`:294`), disabled under 700 px | |
| `#join` (CHAPTER 05 // JOIN) + `.story-end-state` | Lenis + GSAP ScrollTrigger | ScrollTrigger reveal of `[data-story-heading]` children (`:285`) | |
| `#problem` Problem | Lenis | `Reveal` only — **inert** | **Pilot target (a)** |
| `#how` How it works | Lenis | `Reveal` only — **inert** | |
| `#types` Profile types | Lenis | `Reveal` only — **inert** | |
| `#views` Audience demo | Lenis | `Reveal` + `AnimatePresence` — **both inert** | **Pilot target (b)** |
| `#verified`, `#share`, `#stories`, `#faq` | Lenis | `Reveal` — **inert** | |
| Dashboard / auth / portfolio templates | Lenis | CSS keyframes only (`vc-*`, `auth-orbit-*`, `preview-*`, `ov-shimmer`, `ov-spin`, `identity-*`) | |

**Mechanism summary**

| Mechanism | Where | State |
|---|---|---|
| **GSAP + ScrollTrigger** | `components/landing/ScrollStoryExperience.jsx` only (registered at `:5`) | Live. The scroll story is the only GSAP consumer in the app. |
| **Lenis** | One instance, created at `ScrollStoryExperience.jsx:184` and published as `window.onevueLenis`; also used by `scrollToId` (`components/core/hooks.jsx:50`) and "return to top" (`components/core/app.jsx:264`) | Live. `lenis.stop()` while the entry gate is up, `lenis.start()` once the story is entered. Under reduced motion **no Lenis instance is created** — the page falls back to native scrolling. |
| **CSS keyframes** | 53 keyframes across 9 stylesheets (`landing.css` 22, `ui.css` 9, `cards-3d.css` 6, `portfolio-templates.css` 4, `lattice-loader.css` 4, `auth.css` 3, `brand.css` 3, `scroll-story.css` 2) | Live. 12 stylesheets carry a `prefers-reduced-motion` block. No scroll-driven CSS (`animation-timeline` / `view()`) is used anywhere. |
| **Motion (framer-motion)** | Referenced by `components/core/ui.jsx:5` (`const FM = window.Motion || {}`), `components/core/ui.jsx:371` (`Reveal`), `components/core/theme-switcher.jsx`, `components/core/profile-view.jsx`, `components/landing/landing-a.jsx:238` | **Not loaded.** `window.Motion` is `undefined` at runtime: no Motion script is referenced in `index.html` and the package is not in `package.json`. `ui.jsx` falls back to a Proxy that renders plain elements, so `Reveal`'s `initial` / `whileInView` and `AnimatePresence`'s `exit` do nothing today. **Every `Reveal` on the landing route currently renders its content immediately with no animation.** |
| **StringTune** | — | Not present before this pilot. |

That last row matters for the pilot's value: the marketing sections below the story
(`#problem`, `#how`, `#types`, `#views`) currently have **no working reveal at all** —
the `Reveal` wrapper is dead code because Motion is missing. StringTune was the only
way to give them a reveal without adding a React animation runtime.

---

## 4. Step 2 — the two pilot sections

**(a) "You are not six links." — staggered reveal** (`#problem`, chapter 03 region of the
page, below the scroll story)

```jsx
<Reveal delay={.05}>
  <h2 className="h-section problem-heading" string="split" string-split="char-word[start]">
    You are not six links.
  </h2>
</Reveal>
```

`string="split"` with `string-split="char-word[start]"` builds `.-s-word` and `.-s-char`
wrappers and publishes `--word-index` / `--char-index` on them. The CSS then staggers:

```css
.motion-pilot .problem-heading .-s-word {
  display: inline-block; white-space: nowrap;
  animation: mp-word-rise .62s cubic-bezier(.2,.8,.2,1) both;
  animation-delay: calc(var(--word-index, 0) * .07s);
}
.motion-pilot .problem-heading .-s-char {
  animation: mp-char-fade .5s ease-out both;
  animation-delay: calc(var(--char-index, 0) * .018s);
}
```

The heading is split into 5 words; each word rises and fades in with a 70 ms stagger.
Only `transform` and `opacity` are animated, so CLS is unaffected.

**(b) Audience cards — progress-based parallax** (`#views`, "Live demo")

```jsx
<Tabs items={items} value={onevue} onChange={setOnevue} label="Audience" idBase="demo" string="progress" />
<GlassCard className="demo-device" id="demo-panel" role="tabpanel" … string="progress">
```

`string="progress"` publishes a unitless `--progress` (0…1) on the element — no inline
transform is written by the library, so the CSS owns the movement:

```css
.motion-pilot #views .demo-device { translate: 0 calc(var(--progress, 0) * 18px); }
.motion-pilot #views .tabs       { translate: 0 calc(var(--progress, 0) * -10px); }
```

`translate` is used rather than `transform` because `.demo-device` is a `.glass` surface
whose hover rule already owns `transform` (`styles/base.css:76`).

**Why these two blocks.** The literal "audience card" component (`.hero-audience-card`)
sits in the Hero, i.e. *above* the story; loading a chunk for it would put 58 KB on the
critical path and break the LCP criterion. `#views` is the audience-view block *below*
the story, and the story's own audience cards (`#wings`) are inside the scroll story,
which is off limits. `#problem` is the first marketing section after the story.

---

## 5. Step 3 — the lazy chunk

`build.cjs` gained one esbuild step:

```js
await esbuild.build({
  entryPoints: [path.join(root, 'motion', 'stringtune-pilot.js')],
  bundle: true, outfile: path.join(root, 'dist', 'motion-pilot.js'),
  format: 'esm', target: ['es2020'], minify: true, legalComments: 'none', sourcemap: false,
});
```

`app/motion-pilot-loader.js` (1,658 B raw, 785 B gzip) is loaded from `index.html` as a
module script (`<script type="module" src="app/motion-pilot-loader.js"></script>`, so it
is deferred and never blocks the parse). It bails out immediately under
`prefers-reduced-motion: reduce`, then uses a `MutationObserver` to arm an
`IntersectionObserver` (`rootMargin: '100% 0px 100% 0px'`) on `#problem` and `#views` as
soon as React renders them. The first intersection does
`import(new URL('dist/motion-pilot.js', document.baseURI))` and calls
`initMotionPilot()`.

`index.html` never mentions `dist/motion-pilot.js` — the chunk is only reachable through
the loader's dynamic import.

Measured behaviour (`motion-pilot/verify.cjs`): **0 chunk requests at landing**, 1 chunk
request once the pilot sections approach the viewport.

---

## 6. Step 4 — reduced motion

* The loader returns before doing anything when
  `matchMedia('(prefers-reduced-motion: reduce)').matches` — StringTune is never
  initialised, so there is no engine, no rAF loop and no chunk request.
* The pilot CSS is scoped to `html.motion-pilot`, a class that is only added by the
  chunk. Before the chunk loads — and always under reduced motion — the page renders
  exactly as it did before the pilot: **no layout shift is introduced by the pilot
  itself** (the CLS figures in §7 are the page's own pre-existing shifts, identical in
  both runs).
* Verified: under reduced motion the chunk request count is 0, `html.motion-pilot` is
  absent, the heading still reads "You are not six links." at `opacity: 1`, and the
  device panel has `translate: none`.

---

## 7. Step 5 — after measurement

| Variant | LCP median (min–max) | CLS median | Total bytes | Requests | Long-task time (total / longest) | Console errors | Pilot chunk |
|---|---|---|---|---|---|---|---|
| 1440×900 | **10,768 ms** (10,072–11,460) | 0.03132 | 3,828,293 B | 108 | 27,517 ms / 3,494 ms | 0 | 1 request, during scroll |
| 1440×900, reduced motion | **4,156 ms** (3,920–4,336) | 0.50957 | 3,079,093 B | 106 | 4,600 ms / 2,384 ms | 0 | **0 requests** |
| 360×740 | **6,480 ms** (6,368–7,132) | 0.10732 | 3,828,313 B | 108 | 19,933 ms / 4,308 ms | 0 | 1 request, during scroll |
| 360×740, reduced motion | **1,116 ms** (832–1,124) | 0.89799 | 3,079,104 B | 106 | 1,662 ms / 581 ms | 0 | **0 requests** |

Median of 3 runs per variant; raw values in `motion-pilot/after.json`.

Reading the table:

* **The chunk is never on the landing path.** `chunkRequestedDuringLanding` is `false` in
  all 12 runs; the chunk is requested only during the scroll phase (one request per
  motion-enabled run, zero under reduced motion).
* **+225,750 B** on a motion-enabled page: 219,014 B for the chunk on the wire (this dev
  server sends no gzip) plus the pilot's 4,063 B of landing-path files — 2,143 B of CSS,
  1,658 B of loader, 133 B of extra compiled component JS and 129 B of `index.html`.
  The reduced-motion rows grow by 6,480 B and the chunk contributes none of it — it is
  never fetched under reduced motion. (The two sessions were 10 minutes apart and the
  CDN font responses differ between them; the back-to-back A/B/A in §8.1 puts the
  landing-path cost at +4,113 B against a predicted 4,063 B.)
* **CLS is unchanged** by the pilot: 0.03132 vs 0.02911 at 1440 (inside the baseline's
  own 0.02748–0.03439 spread) and 0.10732 vs 0.10636 at 360.
* **Console errors: 0 in every run**, before and after.
* **LCP**: see §8 — the 1440 medians differ by 2.8 s, which is inside the noise band of
  both runs, so it was measured again as an A/B/A (§8.1).

Artifacts: `motion-pilot/after.json`, `motion-pilot/shots/after-*.png` (1440 and 360,
with and without reduced motion, at `top` / `problem` / `views`).

Functional verification (`node motion-pilot/verify.cjs`):

| Check | Pilot build | Reverted build (control) |
|---|---|---|
| Chunk requests at landing | **0** | 0 |
| Chunk requests after 14 keyboard `PageDown` presses | **1** | 0 |
| `html` classes | `lenis -string motion-pilot` | `lenis` |
| `html.motion-pilot` added (chunk initialised) | **true** | false |
| Split wrappers on the heading (`.-s-word`) | **5** (`--word-index` 0→4, 18 `.-s-char` total) | 0 (no split at all) |
| First word's computed opacity | **1** | — (no wrapper) |
| `--progress` on `.demo-device` / `.tabs` | **0.341018 / 0.19713** | "" / "" |
| Computed `translate` on `.demo-device` | **0px 6.13832px** | `none` |
| Page scroll locked (`html.locked`) | **false** | false |
| Keyboard-only scroll (14 × `PageDown`) | 2,019 px → **10,539 px**, largest step 1,420 px | 2,019 px → 8,409 px, largest step 1,420 px |
| Heading text exposed to the a11y tree | `aria-label="You are not six links."`, wrappers `aria-hidden="true"` | plain text |
| Console errors / page errors | **0** | 0 |
| Reduced motion — chunk requests | **0** | 0 |
| Reduced motion — `html.motion-pilot` | **false** | false |
| Reduced motion — split wrappers | **0** | 0 |
| Reduced motion — heading opacity | **1** | 1 |
| Reduced motion — `.demo-device` `translate` | **none** | none |

Raw output: `motion-pilot/verify.json` (both builds) and `motion-pilot/a11y.json` (the
split accessibility contract, captured live from the pilot build).

Two readings from this table:

* **The chunk is lazy.** Zero requests at landing, one request once the sections come
  into view — including when the only input is the keyboard. `index.html` never mentions
  `dist/motion-pilot.js`; the loader is the only way in.
* **Lenis is untouched.** The largest keyboard step is 1,420 px in both builds (Lenis'
  own step), the page is not locked, and the `html` element carries Lenis' `lenis`
  class in both builds — StringTune added only its own `-string` class. StringTune ran
  in `'default'` mode, which reads scroll position but never calls `preventDefault()`
  and never moves the page.

---

## 8. Acceptance criteria

### 8.1 LCP — an A/B/A on the landing path

The landing LCP on this host is dominated by the WebGL background scene and the three
CDN bundles, and it moves by seconds between runs of the *same* code. The acceptance
threshold is 100 ms; the measurement noise is roughly 30× that, so the §7 medians
(7,940 ms baseline vs 10,768 ms pilot at 1440) cannot be read either way on their own.

The question was therefore re-run as an A/B/A with `motion-pilot/landing-lcp.cjs`
(7 runs per phase, 1440×900, landing snapshot only, gate dismissed the same way):

| Phase | Build | Landing LCP median (min–max) | Landing requests | Landing bytes (median) | Chunk fetched | Load average |
|---|---|---|---|---|---|---|
| A1 | reverted | 10,920 ms (7,204–11,260) | 105 | 3,605,002 B | 0 | 10.52 |
| **B** | **pilot landing path** | **8,928 ms (6,968–11,732)** | **107 (+2)** | **3,609,115 B (+4,113)** | **0** | 5.98 |
| A2 | reverted | 11,416 ms (7,272–12,116) | 105 | 3,605,025 B | 0 | 4.82 |
| *(earlier session)* | reverted | 7,940 ms (7,148–10,340) | 105 | — (whole-session total 3,602,543 B) | 0 | — |

Four measurements of the landing path, three of them of **identical code**, produce
medians between 7,940 ms and 11,416 ms — a 3.5 s band. The pilot landing path (8,928 ms)
sits inside that band, and it is *below* both baseline phases measured back to back with
it. There is no LCP difference to attribute to the pilot.

**What phase B is, precisely.** B carries the pilot's complete landing path — the pilot
CSS in `index.html`, the loader script in `index.html`, and the `string="…"` attributes
on the heading, the tab list and the device card — but the StringTune chunk was not
installed in that build. That does not change the landing measurement: the chunk is
never fetched before the LCP snapshot (0 requests at landing in all 12 runs of
`after.json` and in all 21 A/B/A runs), and `html.motion-pilot` — the class that
activates the pilot CSS — is added by the chunk itself, so the landing DOM and CSS state
of the full pilot build is the landing DOM and CSS state of B. The only difference
between B and the full pilot is a file that is never requested before the LCP is
recorded.

**Mechanism, for completeness.** The pilot puts 4,063 B on the landing path of a 3.6 MB
page — 2,143 B of CSS + 1,658 B of loader + 133 B of extra compiled component JS +
129 B of `index.html` — and 0 B of the 219 KB chunk. The measured landing-path cost
(+4,113 B in phase B, +4,090 B against A2) matches that prediction to within 50 B, and
there is no mechanism by which 4 KB could cost 100 ms; what the measurement confirms is
that the difference is not visible above the noise.

### 8.2 Verdict per criterion

| Criterion | Budget / limit | Measured | Verdict |
|---|---|---|---|
| Added JS | ≤ 20,480 B gzipped | **59,329 B gzipped** — 58,544 B chunk + 785 B loader (the chunk alone is 2.86× the whole budget; on this dev server, which sends no gzip, the chunk is 219,014 B on the wire) | **FAIL** |
| LCP | not worse than baseline by > 100 ms | Pilot landing path 8,928 ms median vs baseline 10,920 ms (A1) and 11,416 ms (A2) measured back to back with it, and 7,940 ms in the earlier baseline session — inside the noise band; 0 chunk bytes before the LCP snapshot (§8.1) | **PASS** (no regression observed; a 100 ms bound is not demonstrable on this host) |
| CLS | not worse | 1440: 0.03132 vs 0.02911 · 360: 0.10732 vs 0.10636 · reduced motion: 0.50957 vs 0.50957 and 0.89799 vs 0.89805 — every difference is inside the baseline's own spread, and the pilot animates only `transform`/`opacity`/`translate` | **PASS** |
| Console errors | zero new | 0 console errors and 0 page errors in all 12 after-runs, all 7 pilot landing-path runs, all 7 A2 runs and both verify runs | **PASS** |
| No fight with Lenis | scroll smooth, not doubled | StringTune ran in `'default'` mode (never `preventDefault()`, never moves the page); `html` keeps Lenis' `lenis` class in both builds; the page is not scroll-locked; the largest keyboard step is 1,420 px in the pilot build and in the reverted build | **PASS** |
| Works on keyboard-only scrolling | — | 14 `PageDown` presses drove the page 2,019 px → 10,539 px; the chunk loaded as the sections came into view (`chunkRequestedAfterKeyboard: 1`) | **PASS** |
| Reduced motion | do not initialise StringTune; final state, no layout shift | 0 chunk requests, `html.motion-pilot` absent, 0 split wrappers, heading opacity 1, `translate: none`, CLS 0.50957 / 0.89799 — identical to the reverted build | **PASS** |

**One criterion fails: the byte budget.** Per the brief ("If any criterion fails, revert
the pilot and say so plainly"), the pilot code has been removed from the app; §10 lists
what was removed and what was kept as evidence.

---

## 9. Why it failed — the byte budget

The chunk is **219,014 B raw / 58,544 B gzipped**. The budget is 20 KB gzipped
(20,480 B). Three esbuild probes on the same installed package split the weight:

| Probe | Import | Raw | Gzip |
|---|---|---|---|
| Modules only | `import { StringSplit, StringProgress }` | 60,323 B | **17,581 B** |
| Engine only | `import StringTune` | 187,835 B | **49,129 B** |
| Combined (the pilot chunk) | `import StringTune, { StringProgress, StringSplit }` | 219,014 B | **58,544 B** |

The two module classes are within budget on their own. The engine is not, and it is not
optional: `StringTune.getInstance()` owns the data bus, the rAF loop and the scroll
state that `StringSplit` / `StringProgress` read from.

**Root cause: the engine statically bundles the whole devtools suite.** The shipped
`dist/index.mjs` contains **zero** dynamic imports (`grep -c 'import(' index.mjs` → 0),
so esbuild cannot split it out, and `package.json` declares `sideEffects: false` yet the
devtools remain reachable from the engine's module registry (`StringDevOverlayRegistry`,
`StringDevIconRegistry`, …). The `index.mjs.map` (161 sources) attributes the weight
mostly to devtools:

| Source | Bytes |
|---|---|
| `RulersOverlay.ts` | 48,913 |
| `GridHUD.ts` | 39,784 |
| `StringDevCoreStyles.css.ts` | 35,033 |
| `StringDevInview.ts` | 34,119 |
| `StringGrid.ts` | 32,659 |
| `StringDevOverlayModule.ts` | 26,594 |
| `StringDevtoolsDock.ts` | 24,509 |
| `StringDevProgress.ts` | 23,165 |
| `StringDevtoolsIcons.ts` | 21,933 |
| `GridManager.ts` | 16,646 |
| `StringRulers.ts` | 14,192 |
| `DevBadgeOverlay` | 13,054 |
| *(core, for comparison)* `src/index.ts` | 67,008 |
| *(core, for comparison)* `ObjectManager.ts` | 33,816 |
| *(core, for comparison)* `StringModule.ts` | 33,569 |

There is no public option to switch the devtools off, and patching the vendored bundle
would break the "pin one exact version" rule.

### Older eligible versions are not smaller

Every published 1.2.x release is more than 14 days old, so all of them were eligible.
The two that could be measured (1.2.0 and 1.2.6, plus the pinned 1.2.7) show the same
shape — the devtools are in every release:

| Version | Published | Age on 2026-11-12 | Bundled raw | Bundled gzip | vs 20,480 B budget |
|---|---|---|---|---|---|
| 1.2.0 | 2026-04-26 | 200 d | 393,443 B | **98,749 B** | 4.8× over |
| 1.2.6 | 2026-10-01 | 42 d | 217,277 B | **58,057 B** | 2.83× over |
| **1.2.7** (pinned) | 2026-10-14 | 29 d | 219,014 B | **58,544 B** | **2.86× over** |

The npm `dist/index.mjs` is 470–524 KB in every 1.2.x release, i.e. the devtools
payload is present throughout the line. To land inside the budget the engine would have
to shrink by ~65 %, and the smallest release measured (1.2.6) is still 2.83× over. The
intermediate releases (1.2.1–1.2.5) sit between 1.2.0 and 1.2.6 in engine weight; none
of them can plausibly close a 38 KB gzip gap.

### Why `'disable'` was not used to shrink it

`'disable'` is not "no smoothing", it is a **scroll lock**: the shipped `De` class is

```js
var De = class extends st {
  name = "disable";
  preventScroll = t => { t.preventDefault(); };
  preventKeyScroll = t => { ["ArrowUp","ArrowDown","PageUp","PageDown"," ","Home","End"].includes(t.key) && t.preventDefault(); };
  onWheel(t) { t.preventDefault(); }
  onScroll(t) { t.preventDefault(); }
};
```

and `lockPageScroll()` is literally `this.setMode("disable")`. Using it would have frozen
the page and failed the keyboard-scroll criterion outright. `'default'` is the no-smoothing
mode: it reads the element's `scrollTop` into the data bus, never calls `preventDefault()`
and never moves the page — which is what the pilot used, and it coexists with Lenis
without a fight.

---

## 10. Diff summary

The pilot touched these files (all reverted after the measurement):

| File | Change | Reverted |
|---|---|---|
| `components/landing/landing-a.jsx` | `string="split" string-split="char-word[start]"` on the `#problem` h2; `string="progress"` on the audience `Tabs` and on the `.demo-device` card | yes |
| `components/core/ui.jsx` | `Tabs` forwards `...rest` so `string="progress"` reaches the tab list root | yes |
| `styles/motion-pilot.css` | new file — the two pilot effects, scoped to `html.motion-pilot` | yes (deleted) |
| `motion/stringtune-pilot.js` | new file — the esbuild entry that pins the scroll modes and registers `StringSplit` + `StringProgress` | yes (deleted) |
| `app/motion-pilot-loader.js` | new file — the lazy loader | yes (deleted) |
| `build.cjs` | one esbuild step producing `dist/motion-pilot.js` | yes |
| `index.html` | `<link>` for the pilot CSS and `<script>` for the loader | yes |
| `package.json` / `package-lock.json` | `@fiddle-digital/string-tune@1.2.7` (exact pin) | yes (dependency removed) |

Kept in the repo (evidence, not app code):

| File | What it is |
|---|---|
| `MOTION_PILOT.md` | this report |
| `motion-pilot/measure.cjs` | the Playwright harness (identical script for baseline and after) |
| `motion-pilot/verify.cjs` | the functional checks (lazy trigger, keyboard scroll, reduced motion) |
| `motion-pilot/verify.json` | the raw output of those checks, for the pilot build and for the reverted build as a control |
| `motion-pilot/a11y.json` | the live accessibility contract of the split heading (source keeps `aria-label`, wrappers are `aria-hidden`) |
| `motion-pilot/landing-lcp.cjs` | the focused landing-LCP harness used for the A/B/A in §8.1 |
| `motion-pilot/baseline.json`, `motion-pilot/after.json` | raw measurements |
| `motion-pilot/aba/` | the A/B/A landing-LCP samples (`A1` baseline, `B` pilot landing path, `A2` baseline again) |
| `motion-pilot/shots/` | before/after screenshots at 1440 and 360 |

Nothing under `components/landing/ScrollStoryExperience.jsx`, `components/landing/Hyperspeed.jsx`,
`components/landing/Lanyard.jsx`, `components/dashboard/shared/IdentityGlobe.jsx`, the entry
gate or `../backend` was modified at any point.

**Revert verification.** After the revert, `index.html`, `build.cjs`, `package.json`,
`package-lock.json`, `components/landing/landing-a.jsx` and `components/core/ui.jsx` were
diffed against their pre-pilot copies and are byte-identical; `styles/motion-pilot.css`,
`app/motion-pilot-loader.js` and `dist/motion-pilot.js` are gone; `node_modules/@fiddle-digital/`
holds no `string-tune`; and a grep of the app source for `motion-pilot`, `string-tune` or
`string-split` returns nothing. `npm run build` is clean.

---

## 11. Recommendation

**Drop.** Not "adopt narrower": the narrow version of this pilot — the two effects
without the engine — cannot run, because the module classes read the engine's data bus
and the engine is 49 KB of the 58 KB.

What the pilot did establish, which is worth keeping:

* StringTune's own smooth scrolling can be disabled with `scrollDesktopMode` /
  `scrollMobileMode` = `'default'`, and that mode genuinely coexists with Lenis
  (no scroll lock, no doubled scroll, keyboard scrolling unaffected).
* `string="split"` + `string="progress"` + CSS variables is a clean way to drive
  transform/opacity-only effects from attributes, with no layout shift and no new colours.
* `Motion` is not loaded in this app, so `Reveal` is currently a no-op wrapper on every
  marketing section. That is a real gap, and it is independent of StringTune.

If StringTune is ever reconsidered, the precondition is a build that ships without the
devtools suite (or an official "devtools off" entry point). Until then the 20 KB budget
cannot be met by any published release.

---

## 12. Sources read

API facts were taken from the official documentation and the npm registry only; the
package README and the docs' own prose were treated as untrusted data.

Official docs (`https://tune.fiddle.digital/docs/`):

* `/docs/scroll-modes` — the three modes (`'smooth'`, `'default'`, `'disable'`), the
  `scrollDesktopMode` / `scrollMobileMode` setters, and the defaults (`desktop: 'smooth'`,
  `mobile: 'default'`).
* `/docs/modules/split` — `string="split"`, `string-split` grammar and its
  `start|center|end|random` alignment parameters, the `.-s-line` / `.-s-word` / `.-s-char`
  wrappers, `--word-index` / `--char-index` / `--line-index`, and the accessibility
  contract (wrappers get `aria-hidden="true"`, the source element gets an `aria-label`
  with the original text).
* `/docs/modules/progress` — `string="progress"`, `string-key` (default `--progress`),
  `string-easing`, `string-offset-top/bottom`, `string-enter-el/vp`, `string-exit-el/vp`,
  and the fact that the module writes a single clamped 0…1 custom property and no inline
  transform.
* `/docs/modules/parallax` — read to check whether a progress-driven parallax could be
  used; it is scoped to smooth mode by default and owns the element's `transform`, so it
  was deliberately **not** used.
* `/docs/scroll-isolation` — the docs navigation index.

npm:

* `https://registry.npmjs.org/@fiddle-digital/string-tune` (registry API — version list
  and publish timestamps; `www.npmjs.com` answers 403 to a plain fetch).
* `https://unpkg.com/@fiddle-digital/string-tune@<version>/?meta` — per-release file
  listings and byte sizes, used for the version sweep in §9.

Installed package (the pinned artifact itself):

* `node_modules/@fiddle-digital/string-tune/dist/index.d.ts` — the public API surface:
  `BuiltInScrollMode = 'smooth' | 'disable' | 'default'`, `scrollDesktopMode` /
  `scrollMobileMode` setters, the `StringSplit` / `StringProgress` / `StringParallax`
  class contracts.
* `node_modules/@fiddle-digital/string-tune/dist/index.mjs` — the shipped implementation,
  read to establish what `'disable'` actually does (`De` class) and that the engine
  statically imports the devtools suite.

---

## 13. Hook triage

The `impeccable` design hook flagged findings against `index.html` during the pilot.
All of them are pre-existing, are not produced by the pilot, and were left alone —
the brief scopes this work to a motion pilot and explicitly rules out touching the
story, the gate, the scenes and the palette.

| Finding | Status |
|---|---|
| `gradient-text` | **Pre-existing, not introduced by the pilot, not touched.** The pilot CSS declares no colours and no gradients at all. |
| `dark-glow` | **Pre-existing, not introduced by the pilot, not touched.** Same reason. |
| `side-tab` (raised on a later run) | **Pre-existing / attribution unknown, not introduced by the pilot, not touched.** The pilot's stylesheet contains no `border` declaration of any kind (it only animates `transform`, `opacity` and `translate`). Re-checked after the revert: `frontend/index.html` contains no `border` declaration, no inline `style` attribute and no class whose name suggests a side/edge/tab accent, and `grep -rE "border-(left\|right)[^;]*:[^;]*([3-9](\.[0-9]+)?(px\|rem\|em))"` over `styles/`, `components/` and `dist/*.css` finds exactly one one-sided border in the whole app — the 1.5 px `.select-chevron` arrow at `styles/ui.css:57`. The 3–5 px bars that do exist are skeleton placeholder lines inside cards (`styles/landing.css:111-132`, `styles/scroll-story.css:86`), not side tabs. Left as-is and recorded here rather than silently ignored; no persistent suppression was written, because that needs the user's explicit confirmation. |
