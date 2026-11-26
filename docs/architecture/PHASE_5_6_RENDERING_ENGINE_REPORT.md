# OneVue Phase 5.6 — Actual Template Rendering Engine Report

## Status

**Implementation is partial and is not production-verified.** The shared rendering path is implemented, but this environment cannot run its required isolated OCI build runtime. The preview endpoint therefore fails closed with `503 PREVIEW_RUNTIME_UNAVAILABLE`. No claim is made that the three original frontends were rendered or visually verified through OneVue.

The runtime was not available in this workspace (`docker` and `podman` were not found), and the backend environment has no validated OCI build configuration. The Phase 5.18 build boundary correctly prohibits host execution as a fallback.

## Architecture audit

- Phase 5 adapters convert Phase 4 `TemplateData` into each native contract: DevPortfolio `siteConfig`, Mayank's nine JSON documents, and Ryan Modular's profile and section JSON documents.
- The existing injectors already own native payload serialization/injection and isolated staging-build test flows. Their injection logic was extracted into reusable methods so the new engine uses the same contracts.
- The existing Phase 5.18 OCI runtime provides the security boundary for builds: rootless runtime preflight, no network, read-only root filesystem and source mount, resource limits, restricted environment, offline package installation, output validation, and timeout.
- The previous Phase 5.5 JSON preview endpoint did not render template HTML. The new preview request uses `UnifiedProfile → TemplatePipeline → Phase 5 native adapter → renderer`.
- Publishing remains based on immutable `PublishedProfileRevision` DTO snapshots and the existing portfolio renderer. The three pilot IDs are not registered as visitor-rendered releases in that delivery path. The current publish endpoint rejects them as ineligible; this phase does not alter that publishing contract.

## Rendering architecture

`backend/lib/template-rendering/engine.ts` implements one `renderActualTemplate` interface and an allowlisted renderer registry for the three verified template IDs. Each renderer uses the existing Phase 5 injector to write its native payload into a fresh, private staging copy. The engine never edits the canonical source directory.

The Vite staging adaptation sets a unique preview base path. Mayank's `BrowserRouter` receives that base as its basename, and its JSON endpoints resolve below the preview path. Ryan's original Vite base and data loader use the same unique path. DevPortfolio's Astro base is set for the preview path. Known root-relative public asset references are rebased after the isolated build.

The engine creates a random preview ID and a private directory with a 10 minute lifetime. It builds only through `createConfiguredBuildExecutor`; when no verified OCI executor is available, it stops before staging or execution. Builds are limited to two concurrent requests per backend process. Output is checked again for symlinks, special files, secrets, file count, byte limits, and the HTML entrypoint.

## API and frontend integration

- `POST /api/templates/preview` now returns a `previewUrl` for the original template frontend. It authenticates the owner, derives their ID from the server session, loads only their `UnifiedProfile`, validates template compatibility through `TemplatePipeline`, and builds the native payload.
- The response sets a short-lived, HttpOnly session cookie scoped to that preview ID. `GET /api/templates/render/{previewId}/{assetPath}` verifies the session and owner on every document, route, image, script, style, font, and data request.
- The asset route confines normalized paths to that preview's output directory, rejects traversal and symlinks, returns safe MIME types, disables caching, and applies a CSP tied to the allowed OneVue frontend origin.
- Same-origin previews are refused. The iframe uses a sandbox with scripts enabled; the API and dashboard must have different origins so the original template cannot access the dashboard DOM or browser storage.
- Both the gallery preview action and the existing full-page draft preview now open the generated original frontend. The full-page preview exposes a return action to the dashboard.
- **Use Template** remains backed by `UserWebsiteConfig`, and the selection endpoint performs server-side domain compatibility checks. The selected template is used when generating the actual owner preview.

## Files changed

- `backend/lib/template-rendering/engine.ts` — shared source staging, validation, payload injection, isolated build orchestration, output validation, TTL cleanup, and preview lookup.
- `backend/lib/template-integrations/devportfolio/injector.ts` — reusable native config injection method.
- `backend/lib/template-integrations/mayank-vite/injector.ts` — reusable JSON payload injection method.
- `backend/lib/template-integrations/ryan-modular/injector.ts` — reusable section payload injection method; removes stale optional section files for sparse profiles.
- `backend/app/api/templates/preview/route.ts` — authenticated owner preview build and short-lived session cookie.
- `backend/app/api/templates/render/[previewId]/[[...assetPath]]/route.ts` — owner-checked static asset and route delivery.
- `frontend/components/dashboard/student/StudentWebsitePage.jsx` — gallery preview opens the returned frontend URL in a dashboard overlay.
- `frontend/components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` — selected integrated templates use the actual preview URL.
- `backend/tests/template_rendering_engine.test.js` — isolated renderer contract tests using a fake executor.
- `docs/architecture/PHASE_5_6_RENDERING_ENGINE_REPORT.md` — this report.

Canonical template source directories were not modified.

## Security

- Only three fixed template IDs with matching registry version, canonical manifest version, verified license, and registered Phase 5 adapter can enter this renderer.
- Template build scripts must match the expected `astro build` or `vite build` command. Build execution is delegated to the configured OCI isolation runtime; there is no application-host fallback.
- Per-preview session directories are random and private. Temporary build sources are removed after successful builds. Expired artifacts are cleaned during subsequent preview or asset requests; incomplete abandoned workspaces are removed after the maximum build timeout window.
- Asset requests validate the authenticated session, account status, owner ID, preview lifetime, path segments, resolved output path, and file type. Responses are private and non-cacheable.
- Owner previews may include private contact data for that owner. These assets are protected by the owner session and are not added to public profile revisions. Existing public DTO sanitization and publication checks remain in place.

## Validation results

- New renderer contract suite: **5 passed**. It checks that all three adapters inject dynamic native data into a staged copy, that preview paths are rebased, that expired previews are cleaned, and that the renderer fails closed when isolated builds are disabled. Its fake executor does not prove browser rendering.
- Phase 5 native integration suites: **22 passed** (DevPortfolio 8, Mayank Vite 7, Ryan Modular 7), including their existing native production build tests.
- Frontend suite: **32 passed**.
- Frontend JSX parsing: both modified dashboard files parsed successfully.
- Backend TypeScript: no errors in the changed routes or engine; the full check still reports five existing implicit-`any` errors in `backend/app/api/admin/audit-logs/*`.
- Phase 3/4 and catalog/artifact batch: 101 tests passed; 15 artifact delivery/storage tests failed on Windows `UNKNOWN` rename/`ENOENT` errors while working under the sandbox's OS temp directory. These failures are outside the new preview engine.
- `domain_identity_profiles.test.js`: could not run because MongoDB SRV lookup failed with `querySrv ETIMEOUT cluster0.9wnosyh.mongodb.net`.
- Browser automation was not available. No screenshots, console checks, mobile checks, or browser-level asset/navigation verification were performed.

## Remaining work before completion

1. Configure an approved rootless OCI runtime, digest-pinned image, offline dependency cache, and required environment settings for the backend.
2. Run the authenticated preview endpoint for all three templates against real UnifiedProfile fixtures and capture browser evidence for desktop/mobile, assets, navigation, sparse profiles, and parallel owners.
3. Add route-level automated coverage for owner-cookie authorization, cross-owner denial, missing assets, traversal, and concurrent preview isolation.
4. Design the immutable publication artifact/revision link and public visitor delivery path for these template IDs. Until that exists, public publishing is intentionally unavailable for the three pilot templates.

Phase 5.6 should be marked complete only after the isolated runtime is configured and all three original frontends are verified in a browser with dynamic OneVue profile data.
