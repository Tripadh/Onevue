# OneVue Phase 5.6 — Final Runtime Verification Report

## Final status: PARTIAL

The actual-template renderer is implemented, but this environment cannot run the approved isolated OCI runtime. Per the fail-closed build policy, runtime-dependent preview builds and browser verification were stopped. No real `UnifiedProfile` was rendered through the original DevPortfolio, Mayank Vite, or Ryan Modular frontend in this verification run. Phase 5.6 is **not complete**.

## 1. Runtime configuration and verification

No supported runtime executable was found for `docker`, `podman`, `nsjail`, or `firecracker`.

The following required settings are absent from the current process environment and from `backend/.env.local` / `backend/.env.example`:

- `ENABLE_ISOLATED_BUILD_EXECUTION`
- `ONEVUE_BUILD_ISOLATION_RUNTIME`
- `ONEVUE_BUILD_ISOLATION_BINARY`
- `ONEVUE_BUILD_ISOLATION_IMAGE`
- `ONEVUE_BUILD_NETWORK_MODE`
- `ONEVUE_BUILD_READ_ONLY_ROOTFS`
- `ONEVUE_BUILD_TIMEOUT_MS`
- `ONEVUE_BUILD_MEMORY_MB`
- `ONEVUE_BUILD_CPU_LIMIT`
- `ONEVUE_BUILD_PIDS_LIMIT`
- `ONEVUE_BUILD_DEPENDENCY_CACHE_DIR`

`ONEVUE_BUILD_ENV_ALLOWLIST` and `ONEVUE_BUILD_MAX_OUTPUT_BYTES` are optional in the isolation validator; neither is configured here. The runtime's rootless status, digest-pinned image, daemon health, and offline cache therefore could not be verified. Runtime-dependent builds and browser tests were stopped. No host-build fallback was attempted.

The configured OCI executor code enforces a digest-pinned image, rootless runtime preflight, `--network none`, read-only root filesystem, read-only source mount, restricted environment, PID/memory/CPU/output/time limits, offline dependency installation with install scripts disabled, and output traversal/symlink/size validation. Those are code-level safeguards; they are **not evidence that a runtime is configured or operational on this host**.

## 2. Real rendering results

| Template | Owner profile loaded | Phase 3/4/5 reached | OCI build | Original frontend served | Browser result |
|---|---:|---:|---:|---:|---|
| `tpl-devportfolio` | No | No | Not run | No | Not run |
| `tpl-mayank-vite` | No | No | Not run | No | Not run |
| `tpl-ryan-modular` | No | No | Not run | No | Not run |

The preview endpoint is designed to load the authenticated owner's `UnifiedProfile`, run `TemplatePipeline`, invoke the native Phase 5 adapter/injector, and render an isolated build. It returns `503 PREVIEW_RUNTIME_UNAVAILABLE` when the configured OCI executor is absent. The profile API regression environment also encountered a MongoDB SRV timeout, so an authenticated owner fixture was unavailable in this run.

Prior Phase 5 injector suites passed 22/22 in the previous verification turn, including their native build checks. Those suites exercise the existing injectors' host-based test build methods; they do not prove that the new Phase 5.6 OCI renderer produced browser-ready output.

## 3. Browser, assets, and screenshots

Browser automation is unavailable in the current tool environment. No browser was opened, so HTML display, CSS/JavaScript/image/font requests, console errors, native route navigation, refresh behavior, desktop/mobile layout, and dynamic profile content were not browser-verified. No screenshots or tested preview URLs exist to report.

## 4. Security verification

Added route-level tests in `backend/tests/template_render_route_security.test.js`. These use mocked session, user, profile, and build dependencies and do not execute a template build.

- Preview request derives the owner from authenticated server state and ignores a client-supplied owner ID.
- Missing authentication is rejected before profile lookup.
- Owner session can read its preview; another owner is rejected.
- Missing/expired preview IDs and invalid sessions fail closed.
- Missing assets return 404; path traversal returns 400.
- Preview cookies are HttpOnly, SameSite Strict, scoped to one preview path, and limited to 600 seconds.
- Concurrent preview requests receive distinct owner-bound output directories.
- Symlink route test was skipped because this Windows sandbox denied symlink creation. The route still performs an `lstat` symlink check in the exercised implementation.

Result: **12 passed, 0 failed, 1 skipped** across the route-security and renderer contract suites. The tests use fakes and do not establish production database/session behavior or actual frontend isolation in a browser.

## 5. Temporary artifact cleanup

The renderer now creates a per-preview `.active-lease`, refreshes it every 30 seconds during staging/build, and removes it after a successful build. Cleanup runs once per minute in the long-running Node backend process. It skips active leases, removes expired completed previews after their 10 minute TTL, and removes abandoned no-metadata workspaces after the lease grace period. Failed builds remove the entire preview directory in the request's `catch` path.

The renderer contract suite verifies cleanup preserves a fresh lease and removes the directory after lease expiry. This scheduled loop assumes a persistent Node process and a filesystem local to the process. A serverless or multi-replica deployment needs a shared artifact store and an external scheduled cleanup worker; neither was configured or verified here. Local per-process preview storage is not yet production-ready for load-balanced instances.

## 6. Publishing readiness

The existing publishing flow stores immutable `PublishedProfileRevision` DTO snapshots and the visitor app renders registered portfolio templates. These three pilot IDs are not connected to that visitor delivery registry. The current publish endpoint rejects them as ineligible; publishing was not changed in this task.

Public delivery will need an immutable artifact association on each published revision, a public artifact read boundary that verifies the active revision and its template/version, and a sanitized public payload build. It must never reuse owner-preview artifacts or their session cookies. Private contact fields must remain excluded by the public DTO/presentation pipeline. This architecture remains future work.

## 7. Regression results

- Renderer contract and route-security suites: **12 passed, 0 failed, 1 skipped**. These are mock-backed; they are not actual-render proof.
- Phase 5 native template integration suites from the previous verification turn: **22 passed** (DevPortfolio 8, Mayank 7, Ryan 7).
- Frontend suite from the previous verification turn: **32 passed**.
- Backend `npx tsc --noEmit`: still reports five implicit-`any` errors in existing `backend/app/api/admin/audit-logs/{export,retention,stats}/route.ts`; no errors were reported in the changed renderer/routes.
- Phase 3/4 and artifact/catalog batch from the previous verification turn: **101 passed, 15 failed**. The failures were artifact storage/delivery operations under the Windows sandbox temp directory (`UNKNOWN` rename and resulting `ENOENT`).
- `domain_identity_profiles.test.js`: did not complete because MongoDB SRV lookup returned `querySrv ETIMEOUT cluster0.9wnosyh.mongodb.net`.
- OCI build and browser tests: **not run**, because the required runtime/browser prerequisites were absent.

## 8. Remaining blockers

1. Provision an approved rootless Docker or Podman runtime, digest-pinned build image, required isolation settings, and an offline dependency cache.
2. Provide a reachable MongoDB test environment and authenticated owner profiles, including sparse and fully populated fixtures.
3. Run actual OCI preview builds for all three templates, then verify their URLs, assets, routes, responsive layouts, console output, and private data boundaries in an automated browser.
4. Verify cleanup and asset routing in the intended deployment topology; multi-replica deployments require shared artifact storage or an explicitly verified sticky-routing model plus scheduled cleanup.
5. Add symlink route coverage on a platform that permits symlink creation.
6. Connect the resulting template IDs to immutable public revision delivery in a separate publishing phase.

Phase 5.6 remains **PARTIAL** until all three original template frontends render real OneVue profile data through the approved isolated runtime and pass browser verification.
