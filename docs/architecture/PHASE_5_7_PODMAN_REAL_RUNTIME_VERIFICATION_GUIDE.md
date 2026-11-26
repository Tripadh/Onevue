# Phase 5.7 — Rootless Podman Real Runtime Verification Guide

**Status: PARTIALLY VERIFIED.** The real Podman preflight and offline cache checks passed against a local OneVue builder candidate. The candidate has not been published to an organization-approved registry or approved by the build-image owner, so do not run pilot artifact builds or releases yet.

## Exact command being run

Use the backend's supported preflight-only CLI:

```bash
node scripts/run-adapter-build.mjs --preflight-only
```

This invokes `createConfiguredBuildExecutor()` and `preflightRuntime()`. On Podman, preflight checks the executable, rootless mode, cgroups v2/controllers, local pinned image digest, then runs `smokeTest()`. `--preflight-only` returns immediately after that; it does not inspect a source snapshot, adapt a template, run template code, create an artifact, or publish. Do **not** omit `--preflight-only` or add `--repo`/`--commit` for this procedure.

There is no `npm run preflight` project script. `backend/package.json` has only `dev`, `build`, `start`, and `lint`. The smoke requires the backend TypeScript dependency because the CLI registers `typescript` to load the `.ts` runtime modules. On 2026-11-18, the command was run from the actual Ubuntu 24.04.3 WSL checkout as user `onevuebuild`; WSL Node was v22.18.0, npm v11.6.0, and the backend TypeScript dependency resolved. A normal Windows-shell WSL probe initially returned `Wsl/E_ACCESSDENIED`; the preflight was then run through the permitted WSL launch.

## Prerequisites

- Run commands in the interactive Ubuntu WSL 2 distribution as the normal non-root user who owns rootless Podman. Do not use `sudo` for Podman or the backend.
- The backend checkout is reachable at `/mnt/d/company/Onevue/backend`. Use the project's actual WSL mount path if different.
- Node.js and npm are installed in WSL. `node`, the backend `typescript` dependency, and the CLI file must resolve there.
- Rootless Podman 4.9.3 is `/usr/bin/podman`; `podman info` reports rootless `true`.
- Cgroups v2 exposes `cpu`, `memory`, and `pids` controllers. The smoke checks effective limits, including `memory.swap.max=0`.
- An approved builder image digest is already pulled into this user's Podman store. Do not substitute a tag, image, or invented digest. Preflight never pulls an image.
- For future pilot builds, `ONEVUE_BUILD_DEPENDENCY_CACHE_DIR` must name an existing offline cache prepared from the exact template lockfiles. It is optional for the executor's configuration validator, but locked pilot builds fail closed without the cache. This preflight's `/deps` mount check uses a disposable fixture; it does not validate the contents of the configured npm cache.
- Do not run `npm install`, `npm ci`, or cache-population commands as part of this verification. If dependencies/cache/image are missing, stop and use the separately approved preparation procedure.

## Environment contract

Set these in the same Ubuntu shell that runs the backend CLI. The CLI is plain Node; it does not load Next.js `.env.local` automatically. Do not source the whole application `.env.local`; export only the build-runtime values needed here.

| Variable | Required format |
|---|---|
| `ENABLE_ISOLATED_BUILD_EXECUTION` | `true` |
| `ONEVUE_BUILD_ISOLATION_RUNTIME` | `podman` |
| `ONEVUE_BUILD_ISOLATION_BINARY` | `/usr/bin/podman` |
| `ONEVUE_BUILD_ISOLATION_IMAGE` | Actual approved `<repository>@sha256:<64 lowercase hex>` reference already present locally |
| `ONEVUE_BUILD_NETWORK_MODE` | `none` |
| `ONEVUE_BUILD_READ_ONLY_ROOTFS` | `true` |
| `ONEVUE_BUILD_TIMEOUT_MS` | Integer 1000–1800000; use the approved backend value |
| `ONEVUE_BUILD_MEMORY_MB` | Integer 64–8192; use the approved backend value |
| `ONEVUE_BUILD_CPU_LIMIT` | Number 0.1–8; use the approved backend value |
| `ONEVUE_BUILD_PIDS_LIMIT` | Integer 16–4096; use the approved backend value |
| `ONEVUE_BUILD_DEPENDENCY_CACHE_DIR` | Optional for preflight; absolute existing WSL directory for pilot-build readiness |
| `ONEVUE_BUILD_ENV_ALLOWLIST` | Optional; leave unset unless a reviewed non-sensitive build variable is required |
| `ONEVUE_BUILD_MAX_OUTPUT_BYTES` | Optional; integer 1048576–1073741824, default 268435456 |

The local candidate image digest is `sha256:1e640ee8e020bff4747e000f6f3038c6b5c220029ae2f86eded55f8a180fbae8` under the local-only reference `localhost/onevue-template-builder@sha256:...`. This is not an organization registry digest or an approved image reference. The verified persistent cache is `/home/onevuebuild/.cache/onevue/template-build-dependencies/phase5.7` (154 MiB). The image prompt below must be answered only with the exact registry-published digest after the build-image owner approves it.

## Copy-paste procedure (Ubuntu WSL)

Run this block in the interactive Ubuntu shell after the organization-approved image is published and pulled. Enter that exact registry digest when prompted. The currently available `localhost/...` candidate must not be used for an artifact release. The cache path can be set to the verified WSL path above; do not enter a Windows path such as `D:\...`.

```bash
(
  set -euo pipefail
  cd /mnt/d/company/Onevue/backend
  evidence="$HOME/onevue-podman-preflight-$(date -u +%Y%m%dT%H%M%SZ)"
  mkdir -m 700 "$evidence"

  echo '== Backend prerequisites =='
  test -f scripts/run-adapter-build.mjs
  test -f package-lock.json
  node --version
  npm --version
  node -e 'console.log("typescript=" + require.resolve("typescript"))'

  echo '== Rootless Podman and cgroups =='
  test "$(id -u)" -ne 0
  test "$(command -v podman)" = /usr/bin/podman
  podman --version
  test "$(podman info --format '{{.Host.Security.Rootless}}')" = true
  podman info --format json > "$evidence/podman-info.json"
  node -e 'const h=require(process.argv[1]).host; const v=h.cgroupVersion; const cs=h.cgroupControllers||[]; console.log(JSON.stringify({rootless:h.security?.rootless,cgroupVersion:v,cgroupManager:h.cgroupManager,controllers:cs})); if(h.security?.rootless!==true || !/^v?2$/.test(String(v)) || !["cpu","memory","pids"].every(x=>cs.includes(x))) process.exit(1)' "$evidence/podman-info.json"
  cat /sys/fs/cgroup/cgroup.controllers
  for controller in cpu memory pids; do grep -qw "$controller" /sys/fs/cgroup/cgroup.controllers; done
  stat -c '%A %a %U:%G %n' /usr/bin/podman
  test -x /usr/bin/podman
  podman info --format '{{.Host.Security.Rootless}}'

  echo '== Runtime settings =='
  unset ONEVUE_BUILD_ENV_ALLOWLIST ONEVUE_BUILD_MAX_OUTPUT_BYTES
  export ENABLE_ISOLATED_BUILD_EXECUTION=true
  export ONEVUE_BUILD_ISOLATION_RUNTIME=podman
  export ONEVUE_BUILD_ISOLATION_BINARY=/usr/bin/podman
  export ONEVUE_BUILD_NETWORK_MODE=none
  export ONEVUE_BUILD_READ_ONLY_ROOTFS=true
  # Set these three numeric values to the already approved backend settings.
  export ONEVUE_BUILD_TIMEOUT_MS=300000
  export ONEVUE_BUILD_MEMORY_MB=512
  export ONEVUE_BUILD_CPU_LIMIT=1
  export ONEVUE_BUILD_PIDS_LIMIT=128
  read -r -p 'Approved digest-pinned builder image reference: ' ONEVUE_BUILD_ISOLATION_IMAGE
  export ONEVUE_BUILD_ISOLATION_IMAGE
  [[ "$ONEVUE_BUILD_ISOLATION_IMAGE" =~ ^[^[:space:]@]+@sha256:[a-f0-9]{64}$ ]]
  read -r -p 'Existing offline dependency-cache directory (blank if not configured): ' ONEVUE_BUILD_DEPENDENCY_CACHE_DIR
  if [[ -n "$ONEVUE_BUILD_DEPENDENCY_CACHE_DIR" ]]; then
    export ONEVUE_BUILD_DEPENDENCY_CACHE_DIR
    [[ "$ONEVUE_BUILD_DEPENDENCY_CACHE_DIR" = /* ]]
    test -d "$ONEVUE_BUILD_DEPENDENCY_CACHE_DIR"
    realpath "$ONEVUE_BUILD_DEPENDENCY_CACHE_DIR"
  fi

  echo '== Digest pin and local image =='
  printf 'configured image: %s\n' "$ONEVUE_BUILD_ISOLATION_IMAGE"
  repo_digests=$(podman image inspect --format '{{json .RepoDigests}}' "$ONEVUE_BUILD_ISOLATION_IMAGE")
  printf 'local RepoDigests: %s\n' "$repo_digests"
  grep -Fq "\"$ONEVUE_BUILD_ISOLATION_IMAGE\"" <<< "$repo_digests"

  echo '== Harmless isolated preflight =='
  smoke_tmp=$(mktemp -d /tmp/onevue-podman-preflight.XXXXXX)
  export TMPDIR="$smoke_tmp"
  printf 'wsl_user=%s\n' "$(id -un)" > "$evidence/environment.txt"
  podman --version >> "$evidence/environment.txt"
  podman info --format json > "$evidence/podman-info.json"
  cat /sys/fs/cgroup/cgroup.controllers > "$evidence/cgroup.controllers"
  printf 'image=%s\n' "$ONEVUE_BUILD_ISOLATION_IMAGE" > "$evidence/image-reference.txt"

  set +e
  node scripts/run-adapter-build.mjs --preflight-only 2>&1 | tee "$evidence/preflight.log"
  preflight_status=${PIPESTATUS[0]}
  set -e
  printf 'preflight_exit=%s\n' "$preflight_status" | tee "$evidence/exit-status.txt"

  echo '== Smoke fixture cleanup =='
  remaining=$(find "$TMPDIR" -mindepth 1 -maxdepth 1 -type d -name 'onevue-runtime-smoke-*' -print)
  test -z "$remaining"
  rmdir "$TMPDIR"
  unset TMPDIR
  printf 'smoke_fixture_cleanup=PASS\nEvidence: %s\n' "$evidence"
  test "$preflight_status" -eq 0
)
```

The `300000` ms, `512` MiB, `1` CPU, and `128` PID values match the repository's documented harmless runtime test example. If OneVue has approved different limits for this backend, use those values instead; do not relax them to make preflight pass.

## Expected success

The output should include:

```text
podman version 4.9.3
true
{"rootless":true,"cgroupVersion":"v2",..."controllers":[..."cpu"..."memory"..."pids"...]}
[adapter] Validating isolation configuration...
[adapter] Running preflight on podman (/usr/bin/podman)...
[adapter] Preflight passed: ... rootless=true, image=true, smoke=true
preflight_exit=0
smoke_fixture_cleanup=PASS
```

Controller ordering and exact image/version output may vary. The decisive evidence is exit status `0`, rootless `true`, cgroups `v2` with required controllers, image digest match, and preflight `smoke=true`. The smoke internally fails unless it observes: only loopback networking; root mount `ro`; `CapEff=0000000000000000`; `NoNewPrivs=1`; source and disposable `/deps` writes denied; work/output writes successful; exact smoke CPU quota/period, memory.max, `memory.swap.max=0`, and pids.max; and no fixture directories remaining. Smoke limits are capped at `min(configured CPUs, 1)`, `min(configured memory, 256 MiB)`, and `min(configured PIDs, 64)`; this is a harmless capped verification, not a measurement of the full build limits. It writes only disposable fixture files and never executes a template.

The CLI summarizes the smoke as a boolean rather than printing each cgroup value. Preserve the command transcript and `podman-info.json`; the successful smoke assertion is the evidence for the in-container effective values. The disposable dependency mount proves the read-only `/deps` mount behavior, not that the configured cache has correct npm contents. The actual cache path is only checked for existence here.

## Failure conditions

Any missing package/config value, non-executable or unsafe runtime binary, non-rootless Podman, cgroups v1, missing `cpu`/`memory`/`pids`, absent/mismatched digest image, failed Podman command, unsupported `memory.swap.max=0`, missing cgroup files, mismatched effective value, writable protected mount/root, unexpected network interface, remaining capability, missing no-new-privileges, or failed cleanup must yield nonzero preflight. Do not change flags, use Docker, add swap, skip checks, or run a template as a workaround. Save the evidence directory and stop.

Common actionable smoke errors include `CPU_LIMIT_MISMATCH`, `MEMORY_LIMIT_MISMATCH`, `SWAP_LIMIT_MISMATCH`, `PIDS_LIMIT_MISMATCH`, `SOURCE_MOUNT_WRITABLE`, `DEPENDENCY_MOUNT_WRITABLE`, `ROOTFS_NOT_READONLY`, `NETWORK_INTERFACE_PRESENT`, `CAPABILITIES_REMAIN`, and `NO_NEW_PRIVS_NOT_SET`. Errors before smoke identify runtime, config, cgroup, or image readiness failures.

## Execution record (2026-11-18)

| Acceptance area | Status | Evidence |
|---|---|---|
| Canonical registry pins | VERIFIED | `tpl-devportfolio@1.0.0` (`READY_PILOT`), `tpl-mayank-vite@1.0.0` (`READY`), and `tpl-ryan-modular@2.0.3` (`READY_PILOT`) match their canonical manifests and approved license gates. |
| Builder image | PARTIALLY VERIFIED | Local candidate built from the pinned official Node 22 Bookworm base; candidate image ID and local manifest digest are recorded in `PHASE_5_6_BUILD_IMAGE_AUDIT.md`. It is not published or owner-approved. |
| Runtime configuration | VERIFIED | The actual WSL CLI received the documented Podman, network-none, read-only-root, timeout `300000`, memory `512 MiB`, CPU `1`, PID `128`, and cache settings as process environment values. The earlier disabled message was caused by those variables not being set in that process; no loader defect was found. |
| Rootless Podman preflight | PARTIALLY VERIFIED | `node scripts/run-adapter-build.mjs --preflight-only` exited `0`; output reported Podman 4.9.3, `rootless=true`, `image=true`, and `smoke=true` against the local candidate. Repeat after configuring the approved registry digest. |
| Offline dependency cache | VERIFIED | Networked then offline `npm ci --ignore-scripts` passed for each exact canonical lockfile inside the candidate image. The documented `is-number@7.0.0` fixture was added. Cache: `/home/onevuebuild/.cache/onevue/template-build-dependencies/phase5.7` (154 MiB). The gated real offline test passed both its successful-install and missing-package cases. |
| Three canonical pilot builds | BLOCKED | Not run: the only available image is an unapproved local candidate. |
| Immutable artifact integrity and storage | BLOCKED | No pilot artifacts were manufactured or stored outside the release workflow. |
| Admin release API | BLOCKED | Not called; approved image and an authenticated admin session are required. The admin source-fingerprint inspection was not bypassed. |
| Preview API and browser rendering | BLOCKED | No released pilot versions exist to resolve or render. |
| Regression tests | FIXED AND TESTED | Real Podman smoke and offline-cache tests passed. The affected adapter/registry rerun passed 38/38 tests. The wider focused run initially had 133/137 pass because of stale test call selection, a missing Mongoose mock connection, and outdated message assertions; those four test failures were corrected and the affected 38 tests passed on rerun. |

The candidate smoke confirmed network isolation, read-only rootfs/source/dependency fixture, writable work/output mounts, no capabilities, no-new-privileges, CPU/memory/swap/PID limits, and cleanup. No template source was built and no artifact or registry version was changed.

**Phase 5.7 remains PARTIALLY VERIFIED and is not COMPLETE.** The remaining external action is for the OneVue build-image owner to approve the candidate and provide an authorized registry/repository with GHCR write credentials available to the WSL Podman user. After publication, configure the returned registry digest, rerun preflight, and proceed through the authenticated admin release workflow.
