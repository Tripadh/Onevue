# Phase 5.6 OCI Runtime Environment Setup (Windows / WSL2)

Status of this audit: **the setup guide is complete; local WSL runtime and cache checks passed on 2026-11-18, while approved-image and release readiness remain blocked**. This document describes the existing executor only. It does not change the rendering engine or enable a host build fallback.

Execution update: Ubuntu 24.04.3 WSL, rootless Podman 4.9.3, cgroups v2 (`cpu`, `memory`, `pids`), and the real backend CLI were verified. A Node 22.23.4/npm 10.9.9 local candidate passed image smoke and executor preflight, but is not published or approved. No GHCR or GitHub login is configured. The offline cache at `/home/onevuebuild/.cache/onevue/template-build-dependencies/phase5.7` passed online and offline installs for all three canonical lockfiles plus the documented fixture. No canonical template was built or released.

## Executive answers

1. **OCI runtimes actually implemented:** Docker Engine and Podman, through `OciContainerIsolationRuntimeAdapter` in `backend/lib/template-build-runtime.ts`. The configuration validator lists `nsjail` and `firecracker`, but this adapter explicitly returns “not supported by this adapter” for them. They are not usable through `createConfiguredBuildExecutor`.
2. **Docker Desktop with WSL2:** not accepted by default. The executor checks Docker’s `SecurityOptions` for `name=rootless`; normal Docker Desktop WSL2 does not satisfy that check unless the connected daemon reports rootless. There is no Desktop-specific exception. Use a rootless runtime that passes the executor’s preflight. Docker’s WSL integration shares the Desktop engine with the distro; it does not turn that engine into rootless Docker. See [Docker rootless mode](https://docs.docker.com/engine/security/rootless/) and [Docker Desktop WSL2 backend](https://docs.docker.com/desktop/features/wsl/).
3. **Rootless required:** yes. Rootful Docker and rootful Podman are rejected. The recommended development arrangement is rootless Podman inside an Ubuntu WSL2 distribution, with OneVue’s backend also run inside that same distro. Podman on Windows uses a Linux VM; Podman documents Windows’ default machine provider as WSL and says Podman machines run rootless ([Podman machine](https://docs.podman.io/en/stable/markdown/podman-machine.1.html)). However, the Windows-host backend plus remote `podman.exe` path/mount/termination behavior has not been verified for this executor, so this guide does not treat that arrangement as verified.
4. **Required environment variables:** see the configuration table below. `ONEVUE_BUILD_ENV_ALLOWLIST`, `ONEVUE_BUILD_MAX_OUTPUT_BYTES`, and the cache path are optional to the validator; for these locked pilot templates, configure the cache or their offline installs fail closed.
5. **Expected image/digest:** the repository contains no approved Phase 5.6 build image name or digest. Supply the image approved by the OneVue build-image owner, pinned as `<registry>/<repository>@sha256:<64 lowercase hex>`. Do not copy the example placeholder into a live environment.
6. **Offline cache:** it must be a pre-populated npm cache, mounted read-only into the build container at `/deps`. All three pilot templates have `package-lock.json`; the sandbox runs `npm ci --offline --ignore-scripts --no-audit --no-fund --cache /deps`.
7. **Mounts:** the engine copies the canonical template to a private per-preview staging tree, applies the existing Phase 5 injectors there, then that staging tree is bind-mounted read-only at `/src`; a per-build workspace is writable at `/work`; separate output is writable at `/out`; the optional dependency cache is read-only at `/deps`; `/tmp` is a 64 MiB `rw,noexec,nosuid,nodev` tmpfs. The container root filesystem is read-only. The canonical template directory itself is not the build mount and is not modified.
8. **Limits:** timeout is 1,000–1,800,000 ms; memory 64–8,192 MiB; CPU 0.1–8; PIDs 16–4,096; output defaults to 256 MiB and accepts 1 MiB–1 GiB. These configured values are applied to builds; the preflight smoke container additionally caps its own test at 256 MiB, 1 CPU, and 64 PIDs.
9. **Network isolation:** configuration must be exactly `ONEVUE_BUILD_NETWORK_MODE=none`; every build and the preflight smoke container pass `--network none`. Lockfile installs are offline and lifecycle scripts are disabled. There is no networked or host-execution fallback.
10. **Windows readiness commands:** use the PowerShell and WSL commands in “Readiness verification” below. The decisive application-level check is `node scripts/run-adapter-build.mjs --preflight-only`, followed by the explicitly gated real-isolation test.

## What is present in the repository

- `backend/lib/template-build-runtime.ts` contains the Docker/Podman runtime adapter, runtime preflight, digest inspection, smoke test, fixed offline build script, and isolated container arguments.
- `backend/lib/template-build-isolation.ts` validates the environment variables and fails closed if required values are absent or out of range.
- `backend/lib/template-build.ts` exposes the isolated executor contract. `createConfiguredBuildExecutor()` returns no executor unless runtime configuration and preflight succeed.
- `backend/BUILD_RUNTIME_ISOLATION.md` describes the threat model and isolation contract. `backend/LOCAL_ENVIRONMENT_READINESS.md` has prior Linux-oriented setup notes. `backend/TEMPLATE_PIPELINE_PRODUCTION_READINESS.md` documents the build configuration contract.
- `backend/host-runner.config.json` has an allowlist for selected build environment keys and a `/usr/bin/podman` host-runner setting. It is a separate host-runner configuration, not the source of configuration used by `createConfiguredBuildExecutor()`, which reads `process.env`.
- The OneVue candidate Dockerfile is `backend/build-images/onevue-template-builder/Dockerfile`. The local candidate digest is recorded in the build-image audit, but no approved registry digest exists. The backend `.env.example` has no active OCI build settings.
- The Phase 5.6 final verification report records **PARTIAL**: no runtime executable/configuration was detected and no real OCI template build or browser verification was performed.

## Windows and WSL2 setup

Run these in an elevated PowerShell terminal if WSL is not already installed. WSL installation may require a Windows restart:

```powershell
wsl.exe --status
wsl.exe --install -d Ubuntu
wsl.exe --update
wsl.exe --list --verbose
```

The Ubuntu row must show version `2`. If it is version 1, convert it and verify again:

```powershell
wsl.exe --set-version Ubuntu 2
wsl.exe --list --verbose
```

Open Ubuntu from the Start menu, create/use a non-root Linux user, and install Podman and the subordinate-ID tools:

```bash
sudo apt-get update
sudo apt-get install -y podman uidmap
command -v podman newuidmap newgidmap
id
grep "^$(id -un):" /etc/subuid /etc/subgid
podman info --format '{{.Host.Security.Rootless}}'
```

The final command must print `true`. The user needs subordinate UID and GID ranges (normally at least 65,536 each) for rootless user namespaces. If the two `grep` checks have no entry, configure subordinate ranges for the dedicated Linux user according to the distribution’s rootless Podman setup, then restart the distro and re-check. Do not run the build backend or Podman as root to work around a failed rootless check.

Run the OneVue backend from that same WSL distribution so `/usr/bin/podman`, Linux absolute paths, user permissions, temporary workspaces, and mount paths all refer to one Linux environment. The repo can be reached at `/mnt/d/company/Onevue`; the templates are at `/mnt/d/company/templates`. Rootless bind-mount behavior on the Windows-mounted drive must pass the actual smoke/build checks below. If it does not, use a Linux-filesystem checkout and keep it synchronized through your normal development workflow. Do not change mount flags to make a failed check pass.

Docker Desktop WSL2 may remain installed for unrelated development, but the executor must not target its standard daemon unless its `docker info` output actually reports rootless mode. The adapter’s exact Docker check is:

```bash
docker info --format '{{.ServerVersion}}|{{json .SecurityOptions}}'
```

The output must contain `name=rootless`; `userns` alone is not sufficient. The equivalent Podman check used by the adapter is:

```bash
podman info --format '{{.Host.Security.Rootless}}'
```

## Environment configuration

Set these in `backend/.env.local` for a backend process started inside WSL. `.env.local` is local configuration and should not be committed. The image and cache paths below are examples of shape only; replace them with actual approved values and paths.

```dotenv
ENABLE_ISOLATED_BUILD_EXECUTION=true
ONEVUE_BUILD_ISOLATION_RUNTIME=podman
ONEVUE_BUILD_ISOLATION_BINARY=/usr/bin/podman
ONEVUE_BUILD_ISOLATION_IMAGE=registry.example.invalid/onevue/template-builder@sha256:<64-lowercase-hex-digest>
ONEVUE_BUILD_NETWORK_MODE=none
ONEVUE_BUILD_READ_ONLY_ROOTFS=true
ONEVUE_BUILD_TIMEOUT_MS=300000
ONEVUE_BUILD_MEMORY_MB=512
ONEVUE_BUILD_CPU_LIMIT=1
ONEVUE_BUILD_PIDS_LIMIT=128
ONEVUE_BUILD_DEPENDENCY_CACHE_DIR=/home/onevuebuild/.cache/onevue/template-build-dependencies/phase5.7
ONEVUE_BUILD_MAX_OUTPUT_BYTES=268435456
```

The digest placeholder is deliberately invalid and must be replaced before startup preflight can pass. `ONEVUE_BUILD_ENV_ALLOWLIST` is intentionally omitted: no custom template environment is required for these builds. If it is ever set, include only explicitly reviewed, non-sensitive variable names. The validator rejects names that look like secrets and reserved variables such as `PATH`, `HOME`, and `NODE_OPTIONS`.

| Variable | Required value / accepted range | Meaning |
|---|---|---|
| `ENABLE_ISOLATED_BUILD_EXECUTION` | `true` | Enables the fail-closed isolated build path. |
| `ONEVUE_BUILD_ISOLATION_RUNTIME` | `docker` or `podman` for this adapter | Runtime name. Although `nsjail` and `firecracker` pass the name validator, this adapter does not support them. |
| `ONEVUE_BUILD_ISOLATION_BINARY` | Absolute path to a regular executable not group/world-writable | In the recommended WSL setup: `/usr/bin/podman`. |
| `ONEVUE_BUILD_ISOLATION_IMAGE` | `<image>@sha256:<64 lowercase hex>` | Immutable, approved build image already present in the selected runtime. |
| `ONEVUE_BUILD_NETWORK_MODE` | Exactly `none` | No host, bridge, or other build network. |
| `ONEVUE_BUILD_READ_ONLY_ROOTFS` | Exactly `true` | Container root filesystem is read-only. |
| `ONEVUE_BUILD_TIMEOUT_MS` | Integer `1000`–`1800000` | Hard build timeout in milliseconds. |
| `ONEVUE_BUILD_MEMORY_MB` | Integer `64`–`8192` | Container memory limit in MiB; memory swap is set to the same value. |
| `ONEVUE_BUILD_CPU_LIMIT` | Number `0.1`–`8` | CPU quota expressed as CPUs. |
| `ONEVUE_BUILD_PIDS_LIMIT` | Integer `16`–`4096` | Maximum process count. |
| `ONEVUE_BUILD_ENV_ALLOWLIST` | Optional comma-separated safe names | Only explicitly named values can enter the build container. |
| `ONEVUE_BUILD_MAX_OUTPUT_BYTES` | Optional integer 1,048,576–1,073,741,824 | Output cap; default 268,435,456 bytes. |
| `ONEVUE_BUILD_DEPENDENCY_CACHE_DIR` | Optional absolute existing directory | For these three locked templates, configure it; mounted read-only at `/deps`. |

The runtime CLI receives only `PATH`, `HOME`, `DOCKER_HOST`, `XDG_RUNTIME_DIR`, and `TMPDIR` from the backend environment. The build container receives only the configured allowlist plus fixed `CI=true` and `HOME=/work` values.

## Image requirements and preparation

There is **no organization-approved image name or digest currently expected by the repository**. The local candidate reference is `localhost/onevue-template-builder@sha256:1e640ee8e020bff4747e000f6f3038c6b5c220029ae2f86eded55f8a180fbae8`; it passed the harmless preflight but is not a registry-published image and must not be used for release builds. Obtain the approved registry/repository and owner approval before configuring a release server. Do not substitute `node:latest`, a mutable tag, or an unreviewed third-party image. The existing preflight checks that the configured digest appears in the runtime’s local image `RepoDigests` and runs a harmless smoke container.

The image must contain at least:

- `/bin/sh` and `cp` (the adapter invokes a fixed POSIX shell build script and copies the read-only source into `/work`);
- Node.js and npm compatible with each template’s lockfile/toolchain;
- enough toolchain for each template’s declared `npm run build` command.

All three canonical pilot templates—`tpl-devportfolio`, `tpl-mayank-vite`, and `tpl-ryan-modular`—currently have `package-lock.json`, so this adapter selects the npm offline install path for them. No template source changes are needed to prepare the image. Pull the approved immutable reference from inside WSL:

```bash
IMAGE='registry.example.invalid/onevue/template-builder@sha256:<64-lowercase-hex-digest>'
podman pull "$IMAGE"
podman image inspect --format '{{json .RepoDigests}}' "$IMAGE"
```

Replace the example with the owner-provided full reference. The inspected digest must exactly match it. Configure the same reference in `ONEVUE_BUILD_ISOLATION_IMAGE`; preflight does not pull images automatically and should not depend on registry access at build time.

## Prepare the offline npm cache

The project templates are immutable inputs for this task. The following commands make temporary copies under `/tmp`, populate a shared npm cache over the network with install scripts disabled, and leave canonical template directories untouched. Run this only on the trusted preparation host/network, before building; the actual template build remains network-disabled. On 2026-11-18, the cache was prepared and checked using the candidate image's npm 10.9.9: `npm ci --ignore-scripts` followed by `npm ci --offline --ignore-scripts` for each exact canonical `package.json`/`package-lock.json` pair. The verified persistent cache path is `/home/onevuebuild/.cache/onevue/template-build-dependencies/phase5.7`.

```bash
set -eu
CACHE_DIR="$HOME/.cache/onevue-npm"
PREP_ROOT="$(mktemp -d /tmp/onevue-cache-prep.XXXXXX)"
mkdir -p "$CACHE_DIR"

for slug in tpl-devportfolio tpl-mayank-vite tpl-ryan-modular; do
  source_dir="/mnt/d/company/templates/canonical/$slug"
  prep_dir="$PREP_ROOT/$slug"
  mkdir -p "$prep_dir"
  cp -a "$source_dir/." "$prep_dir/"
  (cd "$prep_dir" && npm ci --ignore-scripts --no-audit --no-fund --cache "$CACHE_DIR")
done

# The sandbox only needs to read this cache. Keep it non-writable by other users.
chmod -R a+rX "$CACHE_DIR"
rm -rf "$PREP_ROOT"
test -d "$CACHE_DIR"
```

This populates the npm cache from each checked-in lockfile while `npm ci` installs into temporary copies. It does not run dependency lifecycle scripts. Use a Node/npm toolchain on the preparation host compatible with the approved build image and the lockfiles. Keep the cache separate from template sources and never mount it writable into a build. If the cache misses an entry, the isolated install fails with an offline-cache error; regenerate it from the exact lockfiles on a trusted networked preparation host and retry.

The repository also includes `backend/tests/build_runtime_offline_real.test.js`, which tests a real offline install of the fixture dependency `is-number@7.0.0`. To run that isolated cache test, add that exact fixture package to the same cache on the preparation host:

```bash
npm cache add is-number@7.0.0 --cache "$HOME/.cache/onevue-npm"
```

## Filesystem access and permissions

- Run the backend as the same unprivileged WSL user that owns/runs rootless Podman.
- The configured runtime binary must exist, be executable, and not be group/world writable.
- The app must be able to read the canonical template and write its private staged copy before the container starts. The container receives that staged source read-only at `/src`.
- The runtime must be able to read source and cache paths and write only to the distinct `/work` and `/out` bind mounts. The code creates a fresh `/work` directory and sets its host-side mode to `0777` to accommodate rootless UID mapping; it removes that directory after completion.
- The dependency cache must exist and be readable by the runtime user mapping, but should not be writable by other host users. It is mounted read-only.
- `/src`, `/work`, `/out`, and `/deps` are separate paths. Source and output overlap is rejected by the adapter. Do not put credentials, `.env` files, SSH keys, Docker sockets, or broad home-directory mounts in template source, build output, or the dependency cache.
- Keep the OneVue backend’s application credentials out of the build container. Its environment is not inherited wholesale.

## Resource and network enforcement

Each build uses the configured limits with `--pids-limit`, `--memory`, `--memory-swap` (equal to memory), and `--cpus`; the host process applies a hard wall-clock timeout and attempts to kill the spawned process group. The fixed container invocation also applies:

```text
--network none
--read-only
--cap-drop ALL
--security-opt no-new-privileges
--tmpfs /tmp:rw,noexec,nosuid,nodev,size=67108864
source -> /src:readonly
workspace -> /work:read-write
output -> /out:read-write
dependency cache -> /deps:readonly (when configured)
```

The rootless runtime must support the requested kernel/cgroup limits. Check Podman’s cgroup mode and run the actual smoke/build tests below; do not treat a syntactically accepted variable as proof the host kernel enforces it.

## Readiness verification commands

### 1. Windows host checks (PowerShell)

```powershell
wsl.exe --status
wsl.exe --list --verbose
Get-Command docker,podman,nsjail,firecracker -ErrorAction SilentlyContinue |
  Select-Object Name,Source
```

For the recommended layout, the backend runtime command should be inside WSL, not a Windows path. `wsl --list --verbose` must complete and show the intended distro at WSL version 2.

### 2. Rootless runtime and kernel checks (Ubuntu WSL)

```bash
command -v podman
podman --version
podman info --format 'rootless={{.Host.Security.Rootless}} cgroups={{.Host.CgroupsVersion}} manager={{.Host.CgroupManager}}'
test "$(podman info --format '{{.Host.Security.Rootless}}')" = true
stat -c '%A %a %U:%G %n' "$(command -v podman)"
```

Expected: rootless is `true`, cgroups report a supported version, and the runtime binary is not group/world-writable. If Podman reports rootless false, stop; do not enable build execution.

### 3. Image presence and fixed smoke-container security check

After setting `IMAGE` to the actual approved digest reference:

```bash
IMAGE='registry.example.invalid/onevue/template-builder@sha256:<64-lowercase-hex-digest>'
podman image inspect --format '{{json .RepoDigests}}' "$IMAGE"
podman run --rm --network none --read-only --cap-drop ALL \
  --security-opt no-new-privileges --pids-limit 64 --memory 256m \
  --memory-swap 256m --cpus 1 --tmpfs /tmp:rw,noexec,nosuid,nodev,size=67108864 \
  --entrypoint /bin/sh "$IMAGE" -c \
  'test -x /bin/sh && command -v cp && command -v node && command -v npm && printf "uid=" && id -u && printf "capabilities=" && grep CapEff /proc/self/status && printf "memory=" && cat /sys/fs/cgroup/memory.max && printf "cpu=" && cat /sys/fs/cgroup/cpu.max && printf "pids=" && cat /sys/fs/cgroup/pids.max'
```

The image inspect output must include the exact configured `@sha256:` digest. The smoke command must exit zero and show expected cgroup limits. It is not a substitute for application preflight, which performs its own exact digest/rootless checks and smoke container.

### 4. Backend configuration and executor preflight

In Ubuntu WSL, set the environment in `backend/.env.local` as shown above, replace placeholders, install backend dependencies if they are not already installed, then:

```bash
cd /mnt/d/company/Onevue/backend
set -a
. ./.env.local
set +a
node scripts/run-adapter-build.mjs --preflight-only
```

Expected output includes `Preflight passed`, `rootless=true`, `image=true`, and `smoke=true`. A nonzero result means builds remain disabled. Never launch build requests after a failed preflight.

Run the explicitly gated real runtime test only after the preflight passes:

```bash
ONEVUE_TEST_REAL_ISOLATION=1 node --test tests/build_runtime_real.test.js
```

For the actual offline-cache test (after the cache includes `is-number@7.0.0`):

```bash
ONEVUE_TEST_REAL_OFFLINE_BUILD=1 \
ONEVUE_TEST_DEPENDENCY_CACHE_DIR="$HOME/.cache/onevue-npm" \
node --test tests/build_runtime_offline_real.test.js
```

These are real runtime checks, unlike the fake-runtime adapter unit tests. Passing them verifies the runtime boundary and a controlled offline fixture; it does not by itself prove dynamic OneVue owner-profile previews for the three templates. Those must be exercised through the application’s authenticated preview flow and browser checks described in the final verification report.

### 5. Check current backend environment without printing values

From PowerShell, this reports only whether each setting is present in that PowerShell process (it does not read WSL’s `.env.local`):

```powershell
$names = @(
  'ENABLE_ISOLATED_BUILD_EXECUTION','ONEVUE_BUILD_ISOLATION_RUNTIME',
  'ONEVUE_BUILD_ISOLATION_BINARY','ONEVUE_BUILD_ISOLATION_IMAGE',
  'ONEVUE_BUILD_NETWORK_MODE','ONEVUE_BUILD_READ_ONLY_ROOTFS',
  'ONEVUE_BUILD_TIMEOUT_MS','ONEVUE_BUILD_MEMORY_MB',
  'ONEVUE_BUILD_CPU_LIMIT','ONEVUE_BUILD_PIDS_LIMIT',
  'ONEVUE_BUILD_DEPENDENCY_CACHE_DIR'
)
foreach ($name in $names) {
  if ([Environment]::GetEnvironmentVariable($name)) { "$name=set" } else { "$name=missing" }
}
```

## Troubleshooting

| Symptom | Likely cause | Safe response |
|---|---|---|
| `Runtime 'nsjail'/'firecracker' is not supported by this adapter` | Validator permits the name, but the OCI adapter only implements Docker/Podman. | Configure rootless Podman or rootless Docker Engine. Do not point this adapter at another binary. |
| `The isolation runtime is not rootless` | Runtime daemon/machine reports rootful, including the usual Docker Desktop daemon. | Use rootless Podman in WSL2 or a genuine rootless Docker Engine and re-check the exact runtime info command. |
| `The Docker daemon is not reachable` | `DOCKER_HOST`/context points to an unavailable daemon or the rootless daemon is stopped. | Start the rootless daemon and run the same Docker CLI as the backend. In WSL rootless Docker, use the user socket documented by Docker; do not silently switch to the rootful system socket. |
| Runtime binary missing, non-executable, or group/world-writable | Wrong `ONEVUE_BUILD_ISOLATION_BINARY` or unsafe file mode. | Use the absolute trusted executable path and restore package-managed permissions. |
| Pinned image absent or digest mismatch | Image was not pulled into this Podman store or configured reference differs from its local digest. | Pull the approved immutable digest and verify `RepoDigests`; do not replace it with a mutable tag. |
| Preflight smoke fails at `/bin/sh` | Build image lacks POSIX shell or runtime cannot execute image. | Ask the image owner for a compliant minimal build image and pinned digest. |
| Offline install reports cache missing / `ENOTCACHED` | Cache path is unset, inaccessible, mounted incorrectly, or lacks packages in the exact lockfile. | Rebuild the cache from the pilot lockfiles on a trusted networked preparation host; the build itself stays offline. |
| Bind mount denied or output is unwritable | Windows-drive permissions, rootless ID mapping, or wrong path namespace. | Run backend and Podman in the same WSL distro; validate the actual mounts through the real test. Use an isolated Linux-filesystem checkout if required. Do not broaden mounts or make output shared/world-writable as a workaround. |
| Memory/CPU/PID files report `max` or tests exceed configured limits | Kernel/cgroup delegation is not enforcing resource limits. | Keep builds disabled and fix the WSL/Podman cgroup setup before retrying. |
| Preflight passes but a build times out/OOMs | Template needs exceed configured limits or toolchain/cache is incomplete. | Check safe build output, cache completeness, and actual resource need; adjust only within validator ranges. |
| `wsl --list --verbose` returns access denied | WSL service/distro access is unavailable in that Windows session. | Run the WSL checks in an authorized interactive Windows session and keep Phase 5.6 runtime marked unverified until they succeed. |

## Current readiness: configured vs. verified vs. missing

| Requirement | State at audit time |
|---|---|
| Docker/Podman adapter code and fail-closed checks | **Configured in code**; no production behavior changed by this guide. |
| Runtime executable on the audited Windows process PATH | **Missing**; PowerShell found only `wsl.exe`, not Docker, Podman, nsjail, or Firecracker. |
| WSL distro availability | **Unverified**; `wsl.exe --list --verbose` returned `Wsl/E_ACCESSDENIED` in the audit session. |
| `ONEVUE_BUILD_*` settings in the audited process | **Missing**; all required settings and the optional cache path were absent. |
| Approved image and immutable digest | **Missing**; none is defined in the repository. |
| Offline npm cache | **Missing / unverified**; no cache path is configured. |
| Rootless status, digest check, smoke container, resource limits | **Not verified**; no usable runtime was available. |
| Real OCI template builds and browser previews | **Not run**; see `docs/architecture/PHASE_5_6_FINAL_VERIFICATION_REPORT.md`. |

**Final readiness status: NOT READY.** The environment is ready only after the missing runtime, approved digest-pinned image, WSL configuration, npm cache, and variables are supplied and the application preflight plus real isolation tests pass. Configuration alone is not verification.

## References in this repository

- `backend/lib/template-rendering/engine.ts` copies the verified canonical source into a private preview staging tree, injects native data there, then invokes `createConfiguredBuildExecutor()`; the canonical tree stays untouched.
- `backend/lib/template-build-runtime.ts`
- `backend/lib/template-build-isolation.ts`
- `backend/BUILD_RUNTIME_ISOLATION.md`
- `backend/LOCAL_ENVIRONMENT_READINESS.md`
- `backend/TEMPLATE_PIPELINE_PRODUCTION_READINESS.md`
- `backend/host-runner.config.json`
- `backend/tests/build_runtime_real.test.js`
- `backend/tests/build_runtime_offline_real.test.js`
- `docs/architecture/PHASE_5_6_FINAL_VERIFICATION_REPORT.md`

