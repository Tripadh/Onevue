# OneVue Phase 5.7 — Central Template Library and Independent Websites

## Status: PARTIAL — runtime artifacts and public delivery are not verified

This continuation implements the shared release workflow and the owner-preview runtime data binding in code. It does not claim the pilots are complete: the approved OCI runtime is not reachable from the current Windows process, no actual release artifacts were built, and public visitors are not yet connected to these artifact-backed template frontends. Do not enable pilot publishing on the basis of these changes.

## Existing architecture reused

- `UserWebsiteConfig` stores each owner's selected template ID and exact version, customization, username, and active revision pointer.
- `PublishedProfileRevision` stores immutable sanitized `PublicProfileDTO_v1` snapshots with exact `templateId` and `templateVersion`.
- The central registry, canonical manifests and Phase 5 `AdapterRegistry` provide template metadata, readiness and adapters.
- `TemplatePipeline` performs profile privacy/context checks and returns template-native `TemplateData`.
- `TemplateStorageAdapter` and the existing artifact delivery module validate immutable artifact inventories and checksums.
- Existing owner preview auth/session routes provide short-lived owner-bound preview identities.
- Existing public portfolio delivery currently renders the published DTO through its existing OneVue visitor renderer. It does not yet bind the three pilot revisions to their original template artifacts.

## Implemented in this continuation

### Shared artifact release workflow

`backend/lib/template-release.ts` implements an explicit, version-pinned release operation. It resolves the registry entry, canonical manifest and registered adapter; requires a ready status and approved license; asks an administrator to confirm the SHA-256 fingerprint of canonical source; copies source into a private staging directory; rejects symlinks, special files, oversized trees and secret-like files; and builds only through `createConfiguredBuildExecutor`. There is no host build fallback. A per-release exclusive lock prevents concurrent duplicate builds. The stored artifact is packaged and revalidated by the existing storage boundary, with the canonical source snapshot hash and runtime data contract recorded in its manifest. A subsequent release request reuses the same validated immutable artifact and refuses source drift.

`backend/app/api/admin/templates/release/route.ts` exposes admin-only fingerprint inspection and release actions. The build request is pinned to exact template ID/version and reviewed source fingerprint; arbitrary paths and build commands are rejected.

### Runtime profile data binding for owner previews

The existing authenticated preview request still loads the authenticated user's UnifiedProfile and invokes the established Phase 3/4/5 transformation chain. `backend/lib/template-rendering/runtime-data.ts` serializes the resulting template-native payload only; it does not implement a second profile transformation. It stores data in a short-lived, owner-bound session workspace separate from shared artifacts. The renderer route authorizes the preview owner before returning these JSON payloads, marks them no-store, and serves static assets only through the existing manifest-validated artifact delivery boundary.

Mayank and Ryan reuse extracted native injector mappings for runtime JSON paths. The DevPortfolio release adapter adds a generated runtime reader to the staged source copy, preserving original layout/styles while setting dynamic text via `textContent` and validating link protocols. It does not alter canonical template source.

The frontend passes the exact selected version to preview and selection endpoints. Exact version selection remains registry-driven, owner-scoped and compatibility-checked.

## Pilot runtime adaptation

| Template | Artifact build adaptation | Runtime data path | Runtime status |
|---|---|---|---|
| `tpl-devportfolio` | Staged Astro config sets immutable artifact base; generated runtime adapter is added only to the staged copy. | `_onevue/profile.json` | Adapter tests pass. No OCI artifact or browser render verified. |
| `tpl-mayank-vite` | Staged Vite base and router base are set; native JSON URLs remain relative to the OneVue document base. | Existing Phase 5 `profile/*.json` mapping | Mapping and route tests pass. No OCI artifact or browser render verified. |
| `tpl-ryan-modular` | Staged Vite base and native data loader use the OneVue document base. | Existing Phase 5 `data/*.json` mapping | Mapping and route tests pass. No OCI artifact or browser render verified. |

## Public delivery and publication status

`PublishedProfileRevision` already provides the correct immutable public snapshot and exact template version pin. The publish endpoint continues to validate a release before creating a revision. The three pilots do not yet satisfy that public release eligibility gate. The portfolio visitor path still uses the existing generic DTO renderer rather than delivering these original frontends with a revision-bound runtime data route.

Public delivery is intentionally not enabled here. The remaining implementation must resolve only the active `PublishedProfileRevision` for a username, validate its exact artifact release, transform the already-sanitized published snapshot through the established pipeline/adapters (or a formally supported DTO-to-native adapter path), then serve a public, cache-safe template data response tied to that revision. It must never read owner-preview session files. Only after this path and private-data tests pass should pilot releases become publish-eligible.

## Security and isolation notes

- Release requests require administrator authorization; template ID/version and reviewed source hash are validated server-side.
- Build execution uses the existing configured isolated OCI executor only; no host execution fallback was added.
- Canonical sources are read-only inputs to an isolated stage; user data is not baked into shared artifacts.
- Artifact files are immutable and served through the existing manifest inventory and digest checks.
- Owner preview identity comes from the trusted session/auth path. Runtime data is scoped to that owner, expires, and is not cacheable.
- Static artifacts contain no owner data. Runtime file paths are template-specific allowlists; arbitrary paths, traversal and symlinks are rejected by the renderer/storage boundary.
- Public revision delivery for these pilots remains unimplemented and is a release blocker.

## Verification performed

Executed from `backend`:

```text
node --test tests/devportfolio_runtime_adapter.test.js tests/template_release.test.js tests/template_release_route_security.test.js tests/template_runtime_data.test.js tests/template_render_route_security.test.js tests/template_rendering_engine.test.js tests/integrated_template_catalog.test.js tests/student_template_selection.test.js
```

Result: **49 tests total; 47 passed, 0 failed, 2 skipped**. The skips cover symlink cases that the Windows sandbox cannot create. Release/build tests use test doubles for the executor and storage; they prove workflow logic, not an OCI build or browser-rendered artifact.

Earlier in this continuation, frontend tests passed **32/32**. Backend TypeScript checking had five existing implicit-any errors in `app/api/admin/audit-logs/{export,retention,stats}/route.ts`; this continuation has not established that a fresh full typecheck is clean.

Actual OCI readiness is still unavailable in this environment: a Docker Desktop CLI is present, but `docker info` cannot connect to its Linux engine (`permission denied` on `npipe:////./pipe/dockerDesktopLinuxEngine`); the WSL query is also denied (`WSL/ E_ACCESSDENIED`). The executor requires a verified rootless runtime and refuses builds before successful preflight. The CLI's presence is not runtime verification, and no isolation boundary was bypassed. Browser automation/screenshots were not performed. The existing Phase 3/4/5 regression suite was not rerun as part of this continuation.

## Files changed in this continuation

- `backend/lib/template-build.ts` — artifact provenance/runtime contract metadata.
- `backend/lib/template-release.ts` — fingerprinted, isolated, immutable shared release workflow.
- `backend/app/api/admin/templates/release/route.ts` — admin-only release API.
- `backend/lib/template-integrations/devportfolio/runtime.ts` — staged Astro runtime adaptation.
- `backend/lib/template-rendering/runtime-data.ts` — native runtime payload serialization and owner preview session binding.
- `backend/lib/template-rendering/engine.ts` — artifact-backed preview metadata/session handling.
- `backend/app/api/templates/preview/route.ts` — runs existing pipeline and creates artifact-backed owner preview.
- `backend/app/api/templates/render/[previewId]/[[...assetPath]]/route.ts` — private runtime JSON and artifact-backed asset serving.
- `backend/lib/template-integrations/{mayank-vite,ryan-modular}/injector.ts` — reusable native runtime file mappings.
- `backend/app/api/templates/selection/route.ts`, `backend/app/api/templates/route.ts`, `backend/lib/integrated-template-catalog.ts` — registry catalog and exact version selection (from the prior Phase 5.7 work).
- `frontend/components/dashboard/student/StudentWebsitePage.jsx`, `frontend/components/dashboard/student/StudentWebsiteFullPreviewPage.jsx` — exact selected version included in preview requests.
- `backend/tests/template_release.test.js`, `backend/tests/template_release_route_security.test.js`, `backend/tests/template_runtime_data.test.js`, `backend/tests/devportfolio_runtime_adapter.test.js`, `backend/tests/template_render_route_security.test.js` — release, adaptation, runtime binding and owner-route coverage.

Other pre-existing workspace changes were not part of this continuation and were left untouched.

## Remaining acceptance blockers

1. Configure and access the approved digest-pinned OCI executor, offline dependency cache and resource limits from the running backend environment.
2. Build and validate each pilot release with that real executor; record immutable manifests and storage digests.
3. Render each artifact in a real browser with sparse and populated profile fixtures; verify asset paths, routing, mobile layout, console and private-data isolation.
4. Implement and test active PublishedProfileRevision-bound public rendering for the original template artifacts. Keep pilot publishing disabled until verified.
5. Run the Phase 3/4/5 and full frontend/backend regression suites in the configured environment, then resolve any newly introduced type or integration failures.
6. Verify two-owner isolation against real shared artifacts and the public visitor flow.

**Final Phase 5.7 status: PARTIAL.** Shared release workflow and owner data binding are implemented and unit/route tested, but immutable OCI artifacts, public revision delivery, real-browser validation and full two-user end-to-end verification remain outstanding.

## Rootless Podman Compatibility Assessment

### Scope and evidence

Inspected these implementation files and functions:

- `backend/lib/template-build.ts`: `IsolatedSandboxBuildExecutor`, which delegates to the configured isolation adapter; no host build fallback is selected.
- `backend/lib/template-build-isolation.ts`: `SUPPORTED_ISOLATION_RUNTIMES`, `readBuildIsolationConfig`, and `getBuildIsolationStatus`.
- `backend/lib/template-build-runtime.ts`: `cliEnvironment`, `verifyRuntimeBinary`, `runtimeInfo`, `verifyImageDigest`, `smokeTest`, `preflightRuntime`, `OciContainerIsolationRuntimeAdapter.buildContainerArgs`, `executeBuild`, `resolveBuildRuntime`, and `createConfiguredBuildExecutor`.
- `backend/tests/build_runtime_adapter.test.js`: fake CLI contract tests for rootless gating, digest checks, smoke test, command flags, mounts, cleanup and `createConfiguredBuildExecutor`. These tests do not prove real Podman/kernel behavior.
- `backend/tests/build_runtime_real.test.js`: opt-in real runtime test; it is not equivalent to the adapter fake tests.
- `backend/BUILD_RUNTIME_ISOLATION.md` and `docs/architecture/PHASE_5_6_OCI_ENVIRONMENT_SETUP.md`: documented policy and WSL setup expectations.

The user reports manual verification of Ubuntu WSL 2, Podman 4.9.3 at `/usr/bin/podman`, and `podman info --format '{{.Host.Security.Rootless}}'` returning `true`. The user also reports Docker Desktop does not report `name=rootless`. These are recorded as user-provided environment results, not a fresh verification from this execution environment: this session's `wsl.exe` invocation still returns `WSL/ E_ACCESSDENIED`. No Podman command, runtime smoke test, image build, or template build was run in this audit.

### Runtime compatibility findings

The executor is not Docker-only. Configuration accepts `docker` and `podman`; `runtimeInfo()` has separate runtime branches. For Podman it runs `podman --version`, then parses `podman info --format json`, requires rootless `true`, cgroups v2, and cpu/memory/pids controllers. Image verification uses `podman image inspect --format '{{json .RepoDigests}}' <digest-pinned-image>` and requires a matching repository digest in local image storage. Smoke and build use the same `podman run`/`podman rm` CLI shape as Docker.

No Docker Engine API, socket client, Docker SDK, or Docker-specific endpoint is used. Docker-specific logic is limited to parsing `docker info`'s server version and `SecurityOptions` string for `name=rootless`. That branch is not used for `ONEVUE_BUILD_ISOLATION_RUNTIME=podman`. The runtime CLI variable name `runtimeBinary` and environment key `ONEVUE_BUILD_ISOLATION_BINARY` are generic.

Most command-line flags used by the adapter (`--network none`, `--read-only`, `--cap-drop ALL`, `--security-opt no-new-privileges`, `--pids-limit`, `--memory`, `--cpus`, `--tmpfs`, and `--mount type=bind,...`) are available in Podman. The prior implementation passed `--memory-swap` equal to `--memory` in smoke and build invocations. Podman 4.9.3 documents that argument as requiring a value larger than memory, so the follow-up implementation uses `--cgroup-conf memory.swap.max=0` for Podman and verifies the effective cgroup file in the smoke container. Docker keeps its equal-memory `--memory-swap` behavior. Podman's v4.9.3 reference documents these flags, rootless operation, capability dropping, cgroup controls, bind mounts and image `RepoDigests` [Podman `run` v4.9.3](https://docs.podman.io/en/v4.9.3/markdown/podman-run.1.html), [Podman `info` v4.9.3](https://docs.podman.io/en/v4.9.3/markdown/podman-info.1.html), and [Podman `image inspect` v4.9.3](https://docs.podman.io/en/v4.9.3/markdown/podman-image-inspect.1.html). This establishes most CLI-level compatibility, not successful host execution.

### Root mount propagation warning

The warning `"/" is not a shared mount, this could cause issues or missing mounts with rootless containers` concerns mount propagation behavior. It is not proof that ordinary explicit bind mounts will fail, and it is not safe to ignore as proof that they work. The executor uses direct bind mounts for `/src`, `/work`, `/out`, and optional `/deps`; it does not request shared/rshared propagation or nested mount propagation. The warning therefore does not by itself establish a defect in these mount declarations.

At the initial audit, `smokeTest()` had no bind mounts and therefore could not establish behavior under this warning. The follow-up implementation now uses a harmless fixture with direct bind mounts and verifies expected reads/writes; the smoke has not run on the WSL Podman host in this session, so the warning's impact remains empirically unverified. Podman's own warning says mounts can be missing in some circumstances; the warning is also present in the Podman project implementation [Podman rootless mount warning source](https://github.com/containers/podman/blob/main/pkg/rootless/rootless_linux.go). Do not add propagation flags or make mounts writable to suppress the warning.

### Resource limits and configuration

The validator accepts a pinned runtime and image plus the following settings (all mandatory except noted):

| Variable | Required shape | Executor behavior |
|---|---|---|
| `ENABLE_ISOLATED_BUILD_EXECUTION` | `true` | Enables config evaluation; unset/false keeps builds disabled. |
| `ONEVUE_BUILD_ISOLATION_RUNTIME` | `podman` | Selects Podman-specific rootless check. |
| `ONEVUE_BUILD_ISOLATION_BINARY` | Absolute executable, e.g. `/usr/bin/podman` | Must exist, be executable and not group/world-writable. |
| `ONEVUE_BUILD_ISOLATION_IMAGE` | `<repo>@sha256:<64 lowercase hex>` | Immutable reference, must already exist locally with matching RepoDigest. |
| `ONEVUE_BUILD_NETWORK_MODE` | Exactly `none` | Passed to smoke and build containers. |
| `ONEVUE_BUILD_READ_ONLY_ROOTFS` | Exactly `true` | Passed as `--read-only`. |
| `ONEVUE_BUILD_TIMEOUT_MS` | Integer `1000`–`1800000` | Host kills runtime process group at the configured timeout and attempts container removal. |
| `ONEVUE_BUILD_MEMORY_MB` | Integer `64`–`8192` | Passed as `--memory` and equal `--memory-swap`. |
| `ONEVUE_BUILD_CPU_LIMIT` | Number `0.1`–`8` | Passed as `--cpus`. |
| `ONEVUE_BUILD_PIDS_LIMIT` | Integer `16`–`4096` | Passed as `--pids-limit`. |
| `ONEVUE_BUILD_DEPENDENCY_CACHE_DIR` | Optional absolute existing directory; required operationally for locked pilots | Read-only bind at `/deps`; install uses offline package-manager mode and refuses cache misses. |
| `ONEVUE_BUILD_MAX_OUTPUT_BYTES` | Optional integer 1 MiB–1 GiB | Host validates output size; default 256 MiB. |
| `ONEVUE_BUILD_ENV_ALLOWLIST` | Optional safe variable names | Only reviewed allowed values are passed; secret-like/reserved names are rejected. |

Podman's documentation notes cgroup resource options may be unsupported on rootless cgroups v1 and may fail if the user's system does not permit changing limits. Cgroup v2 is therefore necessary for the intended rootless resource controls, but reporting cgroup v2 alone is insufficient: CPU, memory, swap and PID controllers must be available and limits must be observed on a real test container. Podman's `info` exposes `cgroupVersion`, `cgroupManager`, and controllers; its v4.9.3 reference documents cgroup fields and rootless status. This session could not inspect the reported WSL's actual `podman info`, delegated controllers, or effective test-container limits. **Resource enforcement remains NOT VERIFIED.**

### Security requirement status

| Requirement | Result | Evidence / gap |
|---|---|---|
| Rootless execution | **PASS (user-reported)** | User reports Podman 4.9.3 and `.Host.Security.Rootless=true`; executor requires exactly `true`. Not freshly re-run in this session. |
| Docker Desktop rejected unless rootless | **PASS (user-reported)** | User reports no `name=rootless`; Docker runtime branch rejects that. Podman is configured independently. |
| Network isolation | **PASS (source-level)** | Smoke and build args set `--network none`; no runtime container was launched here. |
| Read-only container root filesystem | **PASS (source-level)** | Smoke and build args set `--read-only`; no runtime check in this audit. |
| All capabilities dropped | **PASS (source-level)** | Smoke and build args set `--cap-drop ALL`; no runtime check in this audit. |
| No-new-privileges | **PASS (source-level)** | Smoke and build args set `--security-opt no-new-privileges`; no runtime check in this audit. |
| CPU, memory, swap, PID limits | **NOT VERIFIED (Podman adaptation implemented)** | The Podman path now requests `memory.swap.max=0` and smoke reads effective cgroup files, but this smoke has not run on the target WSL runtime; live controller availability and enforcement remain unproven. |
| Timeout and cleanup | **PASS (source-level only)** | Executor sets a hard timeout, kills its process group and attempts `podman rm -f`; real timeout/cleanup behavior not tested. |
| Read-only canonical source mount | **NOT VERIFIED** | The updated smoke verifies `/src` is read-only; live WSL mount behavior remains unverified. |
| Separate writable work/output mounts | **NOT VERIFIED** | The updated smoke verifies separate writable `/work` and `/out`; live WSL mount behavior remains unverified. |
| Read-only offline dependency cache mount | **NOT VERIFIED** | Build args mount `/deps` `readonly` when configured; no cache setting or real mount was verified here. |
| Digest-pinned image and local match | **NOT VERIFIED** | Source checks a strict `@sha256:` reference and matching local RepoDigest; actual approved image reference/digest and local availability were not supplied or inspected. |
| No host execution fallback | **PASS (source-level)** | `createConfiguredBuildExecutor()` returns no executor unless config and preflight pass; release/preview path is fail-closed. |
| Root mount propagation warning | **NOT VERIFIED** | Warning is not conclusive for direct binds; actual `/src`, `/work`, `/out`, `/deps` mount behavior is untested. |

### Required minimal implementation and runtime verification

The Podman CLI path does not need a wholesale Docker-to-Podman command translation. Keep the current rootless check and isolation flags. A minimal safe runtime adaptation is still needed before calling the WSL Podman host verified:

1. Add a Podman-specific memory/swap argument policy that preserves the approved no-extra-swap limit without passing the currently invalid equal `--memory-swap` value. Podman v4.9.3 documents `--cgroup-conf` on cgroups v2; assess whether setting `memory.swap.max=0` and omitting `--memory-swap` enforces the intended boundary on this rootless host. Do not ship that strategy unless a real harmless container proves the effective cgroup value is zero and startup fails closed when it cannot be applied. Keep Docker current argument behavior separate.
2. Extend the harmless preflight smoke test to bind temporary fixture directories as read-only source, writable work/output, and optional read-only dependency cache; verify expected contents and write-denials/allowed writes. Include the Podman memory/swap option and bounded CPU/memory/PID controls. Ensure cleanup runs after all outcomes. This directly tests mount behavior relevant to the shared-mount warning without executing template code.
3. On the target WSL host, verify `podman info --format json` for cgroup version/manager/controllers, inspect `/sys/fs/cgroup/cgroup.controllers`, and run a non-template test container with conservative CPU/memory/PID limits while observing its cgroup files. Confirm unsupported controllers cause a fail-closed result.
4. Verify the exact approved image reference with `podman image inspect --format '{{json .RepoDigests}}' "$ONEVUE_BUILD_ISOLATION_IMAGE"`; use the exact same digest reference in the backend environment. Verify `/usr/bin/podman` as seen by the backend process, not just an interactive shell.
5. Configure the listed `ONEVUE_BUILD_*` variables and an existing pre-populated npm cache in the backend's WSL environment. Run application preflight and the real-isolation runtime test against a harmless fixture. Only after those pass may a separately authorized template release build be considered.

No code was changed during this assessment, no canonical source was modified, no publishing eligibility was enabled, and no real template build was attempted.

### Decision

**2. Podman supported with minimal safe runtime adaptation.** The Podman-specific swap setting and stronger smoke assertions are implemented. Mocked command construction and isolation-config tests pass. Real Podman validation remains blocked because WSL access from this session returns `WSL/ E_ACCESSDENIED`; the approved image, backend OCI settings and offline dependency cache were not verified. No real template build was run. This is not a Phase 5.7 completion claim; real immutable artifacts, public revision delivery and browser verification remain open.

### Minimal runtime adaptation implementation and test results

Implemented after the compatibility assessment:

- `backend/lib/template-build-runtime.ts` now emits Docker's existing `--memory-swap=<memory>` separately from Podman's cgroups-v2 `--cgroup-conf memory.swap.max=0`. The Podman path requires rootless status, cgroup v2, and `cpu`, `memory`, and `pids` controllers before image inspection or container start. Its smoke verifies effective cgroup values from inside the container and fails closed on mismatches.
- The smoke uses only temporary known-content directories; it does not run template source. It verifies network namespace interfaces, read-only root mount options, zero effective capabilities, `NoNewPrivs`, read-only source and dependency mounts, writable work/output mounts, and the effective CPU/memory/swap/PID limits. It explicitly requests runtime container removal and always removes fixture directories after the invocation.
- The preflight cache key now includes runtime resource and cache settings, preventing a prior result for different CPU/memory/swap-related settings from being reused.
- `backend/tests/build_runtime_adapter.test.js` adds Docker-vs-Podman swap argument separation, Podman cgroup-version/controller gating, and smoke-failure cleanup coverage. Fake runtime tests remain contract tests only.
- `backend/BUILD_RUNTIME_ISOLATION.md` documents the Podman cgroup-v2 behavior and expanded smoke scope.

Executed on the Windows host:

- Mocked argument-separation test selected by name: **1 passed**.
- Runtime isolation configuration suite: **7 passed**.
- `node --check tests/build_runtime_adapter.test.js`: **passed**.
- `git diff --check` for changed runtime/docs/tests: **passed**.
- Full TypeScript check remains blocked by existing implicit-any errors in three audit-log routes and the existing preview renderer `Buffer`/`BodyInit` typing error; it reported no issue in `template-build-runtime.ts`.
- Existing `build_runtime_adapter.test.js` suite was attempted but its fake POSIX shell executable cannot run through Windows `spawn`; it reported 18 failures at runtime-version startup. This is an environment limitation, not evidence of a Podman failure or pass. The real runtime suite was not run because this session cannot access WSL (`WSL/ E_ACCESSDENIED`).

**Real Podman status:** not verified. The container smoke was not run against Podman, so effective cgroup files, mount semantics, and cleanup on the target host remain unproven. Do not start pilot artifact builds until this harmless runtime preflight passes from the backend process in WSL with the approved digest-pinned image and configured offline dependency cache.
