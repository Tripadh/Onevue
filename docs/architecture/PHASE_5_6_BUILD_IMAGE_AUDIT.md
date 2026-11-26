# Phase 5.6 Build Image Preparation Audit

## Status

**Current status (2026-11-18): local candidate built and smoke-tested; not organization-approved or published.** The canonical templates and runtime implementation were not changed. A reproducible candidate Dockerfile is now at `backend/build-images/onevue-template-builder/Dockerfile`.

The Ubuntu 24.04.3 WSL environment was verified directly: rootless Podman 4.9.3, cgroups v2 with CPU/memory/PID controllers, and the backend checkout at `/mnt/d/company/Onevue/backend`. The configured build-image owner/repository and GHCR credentials are still unavailable.

## Local candidate build and smoke (2026-11-18)

The candidate uses the locally pulled official Debian Bookworm slim Node base, pinned by its registry digest. Node 22.23.4 and npm 10.9.9 satisfy the minimums derived from the three lockfiles. The Dockerfile checks `/bin/sh`, `cp`, the Node/npm version floors, and `npm_config_logs_max=0`; it adds no OS packages or template dependencies.

| Evidence | Result |
|---|---|
| Base reference used | `docker.io/library/node:22-bookworm-slim@sha256:5ec23b7c622b00547753bc6ffd78085dd868a68aeb41c8e0a1418f033e13d96d` |
| Candidate image ID | `d4bb79afab0bb610f031dbd5fd97d2c53bde4b0e9d98cf0c936a1dfae4ee94c8` |
| Local candidate manifest digest | `sha256:1e640ee8e020bff4747e000f6f3038c6b5c220029ae2f86eded55f8a180fbae8` |
| Local Podman reference | `localhost/onevue-template-builder@sha256:1e640ee8e020bff4747e000f6f3038c6b5c220029ae2f86eded55f8a180fbae8` |
| Candidate image smoke | **PASS** under network-none, read-only rootfs, dropped capabilities, no-new-privileges, and capped resources |
| Executor preflight | **PASS** against this local candidate: Podman 4.9.3, rootless, digest match, smoke passed |
| Registry publication / owner approval | **NOT DONE**; no GHCR or GitHub CLI login was configured |

The `localhost/...` digest is a local Podman storage reference, not a registry-published digest and not an approval. Do not configure it for production releases. The organization must supply/authorize the registry repository and the build-image owner must approve the candidate before release builds.

## Findings

The three canonical pilot directories are under `D:\company\templates\canonical`. Each has a `package-lock.json` with lockfile version 3 and a `package.json` `build` script. The existing runtime copies staged sources into `/work`, installs locked dependencies offline when a lockfile is present, and then runs `npm run build` inside the container.

| Template | Locked key build packages | Declared build script | Locked Node engine floor | npm floor |
|---|---|---|---|---|
| `tpl-devportfolio` | Astro 5.12.3, Vite 6.3.5, Tailwind 4.1.11 | `astro build` | Astro: `18.20.8 || ^20.3.0 || >=22.0.0` | Astro: `>=9.6.5` |
| `tpl-mayank-vite` | Vite 8.3.8, `@vitejs/plugin-react` 5.2.0; React 18.3.1 | `vite build` | Vite/plugin: `^20.19.0 || >=22.12.0`; locked optional wasm runtime: `^20.19.0 || ^22.13.0 || >=23.5.0` | npm 7+ for lockfile v3; no stricter npm engine floor found |
| `tpl-ryan-modular` | Vite 6.4.3, `sass-embedded` 1.104.0, React 18.3.1, Swiper 14.2.0 | `vite build` | `sass-embedded`, `sass`, `chokidar`, and `readdirp`: `>=20.19.0`; Vite also allows Node 18/20/22+ | Rollup 4.63.1: npm `>=8.0.0` |

**Common minimum:** Node **20.19.0+ within the 20 line**, or Node **22.13.0+ within the 22 line**, or a later major satisfying every locked engine range. Do not use Node 18 or 20 below 20.19.0; do not use Node 22.12 for the full Mayank lock because one locked package’s declared range begins at 22.13.0. The lockfiles are npm lockfile v3, and the strictest npm engine found is Astro’s **npm >=9.6.5**. The proposed Node 26 base is above these floors and is an LTS line as of this audit ([Node.js release schedule](https://nodejs.org/en/about/previous-releases/)).

These are requirements read from the checked-in lockfile/package metadata, not proof that the image or all platform-specific optional packages have been tested. The exact locked versions may change only with an intentional template dependency update; rebuild and re-audit the image inputs after any lockfile change.

## Minimum OCI image contents

The adapter requires the image to provide:

- `/bin/sh` for the fixed POSIX shell script;
- `cp` with `cp -a` support to copy `/src` to writable `/work` and copy build output to `/out`;
- Node.js satisfying the locked engine ranges;
- npm satisfying the lockfile and package engines.

The adapter does not invoke Git, Python, a compiler, a package manager daemon, or a development server. `npm ci` installs dependencies inside the disposable writable `/work` mount; dependency lifecycle scripts are disabled. Native dependencies must therefore be usable as locked prebuilt platform packages. Use a glibc Debian base rather than Alpine/musl for the first image, and ensure the offline cache includes the correct Linux architecture’s optional packages. `npm run build` executes the scripts exactly as declared: Astro’s `astro build` for DevPortfolio, and Vite’s `vite build` for Mayank and Ryan.

The base image supplies the runtime shell, Node, and npm. The proposed Dockerfile adds no apt packages. Its build-time checks intentionally fail if the base lacks `/bin/sh` or `cp -a` support.

The lockfiles also mark some packages as having install scripts (DevPortfolio includes `@tailwindcss/oxide`, `esbuild`, and `sharp`; Ryan includes `esbuild` and `@parcel/watcher`). The sandbox deliberately runs `npm ci --ignore-scripts`, so those scripts will not run. The lockfiles contain optional platform packages, but this audit cannot establish that each build succeeds without its package install script. Confirm it in the actual isolated builds; do not remove `--ignore-scripts` or execute package lifecycle code to make a build pass.

### Read-only npm cache constraint

The current executor mounts `ONEVUE_BUILD_DEPENDENCY_CACHE_DIR` read-only at `/deps` and invokes:

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund --cache /deps
```

npm’s default log directory is inside its cache. npm documents `logs-max=0` as disabling log-file writes ([npm config](https://docs.npmjs.com/cli/v11/using-npm/config/), [npm logging](https://docs.npmjs.com/cli/v11/using-npm/logging/)). Accordingly, the proposed image sets `npm_config_logs_max=0`; this does not turn networking on or change the runtime command. The cache itself remains read-only. This is a compatibility mitigation, **not runtime evidence**: the real offline install must be run with the existing gated test and then through all three actual template builds. If npm still attempts a cache write or a lockfile package is absent, the build must fail; do not make `/deps` writable or add a network fallback.

## Original Node 26 base proposal

Use the official Node Docker image, **`docker.io/library/node:26-bookworm-slim`**, as the candidate base. The official Node image repository publishes the Node 26 Bookworm slim variant ([official image source](https://github.com/nodejs/docker-node), [published tags](https://github.com/docker-library/official-images/blob/master/library/node)). Node 26 is an LTS line at the audit date ([Node.js releases](https://nodejs.org/en/about/previous-releases/)). The tag is mutable: resolve it to a registry digest and pass the full digest reference to the build. No digest is supplied here.

Proposed `Dockerfile` (store in a separate build context, not in any canonical template directory):

```dockerfile
ARG NODE_BASE
FROM ${NODE_BASE}

# npm's default log directory is under its cache. The OneVue runtime mounts
# that cache read-only, so disable log-file writes while preserving CLI output.
ENV npm_config_logs_max=0

# Fail the image build unless the runtime's required shell/copy/toolchain exists.
RUN set -eu; \
    test -x /bin/sh; \
    command -v cp >/dev/null; \
    cp --help >/dev/null 2>&1; \
    node --version; \
    npm --version; \
    test "$(npm config get logs-max)" = "0"
```

The runtime explicitly overrides the image entrypoint to `/bin/sh`, so no custom entrypoint or CMD is needed. Do not set `NODE_ENV=production`: Vite, Astro, and plugins are in development dependencies and must be installed by `npm ci`. Do not set `USER node` in this first proposal: the current engine creates per-preview source/output paths with private host permissions and does not set a container user. A non-root image user may not be able to traverse/write the existing mounts. Rootless Podman still maps container root through the rootless user namespace; the executor also drops all capabilities, applies `no-new-privileges`, makes the image root filesystem read-only, and grants no host paths beyond the explicit mounts. A non-root container UID requires a separate, tested mount-permission design and is outside this image-only audit.

The build context can contain only this Dockerfile:

```text
onevue-template-builder/
└── Dockerfile
```

## Resolve and pin the official base digest

Run from Ubuntu 24.04 WSL2 under the same user that owns rootless Podman. First resolve the current official tag into a digest:

```bash
BASE_TAG='docker.io/library/node:26-bookworm-slim'
podman pull "$BASE_TAG"
podman image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$BASE_TAG"
```

Copy the returned `docker.io/library/node:26-bookworm-slim@sha256:<64-hex>` value into `NODE_BASE` below. The placeholder must be replaced with the actual returned digest. Do not treat the tag alone as a reproducible base, and do not invent or reuse a digest from this document. `podman build --pull=never` below ensures the build uses the locally pulled digest and does not silently resolve a changed tag.

## Subsequent build and local image checks

After review/approval of the Dockerfile, create a dedicated build context outside the canonical templates and write the proposed Dockerfile there:

```bash
set -eu
BUILD_CONTEXT="$HOME/onevue-template-builder"
mkdir -p "$BUILD_CONTEXT"
cat > "$BUILD_CONTEXT/Dockerfile" <<'DOCKERFILE'
ARG NODE_BASE
FROM ${NODE_BASE}

ENV npm_config_logs_max=0

RUN set -eu; \
    test -x /bin/sh; \
    command -v cp >/dev/null; \
    cp --help >/dev/null 2>&1; \
    node --version; \
    npm --version; \
    test "$(npm config get logs-max)" = "0"
DOCKERFILE
```

Then run the build and image checks:

```bash
set -eu
BUILD_CONTEXT="$HOME/onevue-template-builder"
BASE_TAG='docker.io/library/node:26-bookworm-slim'
BASE_DIGEST='sha256:REPLACE_WITH_THE_RESOLVED_64_HEX_DIGEST'
NODE_BASE="${BASE_TAG}@${BASE_DIGEST}"
IMAGE='ghcr.io/REPLACE_WITH_ORG/onevue-template-builder'
VERSION='phase5.6-audit-candidate'

case "$NODE_BASE" in
  *'REPLACE_WITH_'*) echo 'Resolve and replace the base digest first.' >&2; exit 2 ;;
esac

podman pull "$NODE_BASE"
podman build --pull=never --no-cache \
  --build-arg NODE_BASE="$NODE_BASE" \
  --tag "$IMAGE:$VERSION" \
  "$BUILD_CONTEXT"

podman image inspect --format \
  'id={{.Id}} digest={{.Digest}} os={{.Os}} arch={{.Architecture}} user={{.User}}' \
  "$IMAGE:$VERSION"
podman run --rm --network none --read-only --cap-drop ALL \
  --security-opt no-new-privileges --pids-limit 64 --memory 256m \
  --cpus 1 --entrypoint /bin/sh "$IMAGE:$VERSION" -c \
  'test -x /bin/sh && command -v cp && node --version && npm --version && test "$(npm config get logs-max)" = 0'
```

Use the registry and repository assigned by the organization in `IMAGE`; GHCR above is an example registry format, not an approved destination. The local smoke run validates only image contents. It does not prove rootless preflight, a read-only cache install, network isolation, or a production approval.

## Publish and obtain the immutable repository digest

Use a registry identity with permission limited to the designated image repository. Authenticate interactively so no token is written into shell history:

```bash
REGISTRY='ghcr.io'
podman login "$REGISTRY"
```

Push a versioned tag and have Podman record the digest returned by the registry. Podman 4.9 documents `--digestfile` for this purpose ([Podman 4.9 push reference](https://docs.podman.io/en/v4.9.3/markdown/podman-push.1.html)):

```bash
DIGEST_FILE="$HOME/onevue-template-builder.digest"
podman push --digestfile "$DIGEST_FILE" \
  "$IMAGE:$VERSION" "docker://$IMAGE:$VERSION"

DIGEST="$(cat "$DIGEST_FILE")"
printf '%s\n' "$DIGEST" | grep -Eq '^sha256:[a-f0-9]{64}$' || {
  echo 'Unexpected registry digest.' >&2
  exit 3
}

PINNED_IMAGE="$IMAGE@$DIGEST"
printf 'Pinned image: %s\n' "$PINNED_IMAGE"
```

`DIGEST_FILE` contains only the manifest digest, so the executor image reference is the repository plus `@` plus that digest. Verify the registry-published reference by pulling it and checking the local repository digest list:

```bash
podman pull "$PINNED_IMAGE"
REPO_DIGESTS="$(podman image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$PINNED_IMAGE")"
printf '%s\n' "$REPO_DIGESTS"
printf '%s\n' "$REPO_DIGESTS" | grep -Fqx "$PINNED_IMAGE"
podman image inspect --format '{{.Digest}} {{.Id}}' "$PINNED_IMAGE"
```

The `RepoDigests` output must include exactly `PINNED_IMAGE`. This is the same data the existing executor checks: it inspects the configured image and requires a local `RepoDigests` entry ending in the configured SHA-256 digest. Keep the human-readable version tag for traceability, but configure and deploy only the immutable `PINNED_IMAGE` reference.

## Pull for the rootless OneVue runtime

On the same Ubuntu WSL2 distro and as the same non-root user running OneVue:

```bash
PINNED_IMAGE='ghcr.io/REPLACE_WITH_ORG/onevue-template-builder@sha256:REPLACE_WITH_PUSH_DIGEST'
podman pull "$PINNED_IMAGE"
podman image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$PINNED_IMAGE"
```

The printed repository digest must match the complete configured reference. Set `ONEVUE_BUILD_ISOLATION_IMAGE` to this exact reference in the backend runtime environment. Do not put a tag-only value there; the validator rejects it, and runtime preflight does not pull an image automatically.

## Offline npm cache and end-to-end compatibility verification

The build image contains npm; it does **not** contain template dependencies or a vendored `node_modules`. The existing design supplies a host-prepared npm cache at `/deps` as a read-only mount. Populate it from the exact three lockfiles on a trusted networked preparation host using npm with lifecycle scripts disabled, then mount the completed cache read-only. Include Linux platform-specific optional packages for the WSL architecture. Keep cache preparation separate from the network-disabled template build.

The following existing gated test proves the adapter can install its `is-number@7.0.0` fixture from the read-only cache with network isolation, but it is not proof that all three template caches are complete. The cache must also include every tarball, package metadata object, and required optional platform package referenced by each pilot lockfile.

After the image is pushed/pulled by digest, the cache is populated, and the OneVue isolation variables point at it, run from `backend` in WSL:

```bash
set -a
. ./.env.local
set +a

ONEVUE_TEST_REAL_ISOLATION=1 node --test tests/build_runtime_real.test.js
ONEVUE_TEST_REAL_OFFLINE_BUILD=1 \
  ONEVUE_TEST_DEPENDENCY_CACHE_DIR="$ONEVUE_BUILD_DEPENDENCY_CACHE_DIR" \
  node --test tests/build_runtime_offline_real.test.js
```

Then use the authenticated Phase 5.6 owner-preview flow to build `tpl-devportfolio`, `tpl-mayank-vite`, and `tpl-ryan-modular` separately. The existing real offline fixture test exercises the adapter’s `npm ci --offline --ignore-scripts --no-audit --no-fund --cache /deps` path and asserts it can use a read-only cache, but it uses only its fixture lockfile. Only successful builds of all three actual lockfiles prove template-specific cache coverage and compatibility with the fixed `/src` → `/work` → `/out` build script. No such build was run for this audit.

## Security and reproducibility notes

- Continue to use rootless Podman 4.9.3 in the verified Ubuntu 24.04 WSL2 environment. The image does not alter the runtime flags or isolation settings.
- The OneVue executor still owns `--network none`, `--read-only`, `--cap-drop ALL`, `--security-opt no-new-privileges`, memory/CPU/PID/timeout limits, the read-only source/cache mounts, and output validation. The image Dockerfile must not override these controls.
- The build context contains no template source, profile data, credentials, or npm token. The built image contains the base runtime and a harmless npm log setting only.
- Resolve and retain both base and final image digests with the build record. A digest makes the selected OCI manifest immutable; it does not by itself attest to the builder, Dockerfile review, vulnerability state, or approval status.
- Podman 4.9 supports an explicit pull policy for build ([Podman 4.9 build reference](https://docs.podman.io/en/v4.9.3/markdown/podman-build.1.html)); this proposal uses `--pull=never` after the base has been pulled by digest to avoid tag drift.
- `node:26-bookworm-slim` is a suitable official candidate as of this audit, not a OneVue-approved image. Validate its digest, architecture, package contents, offline behavior, and all template builds before approving it.

## Audit completion table

| Item | Result |
|---|---|
| Lockfiles/build scripts audited | Yes; all three lockfiles are v3 and the declared build scripts were read. |
| Node/npm minimum derived | Yes; common Node floor 20.19.0 on Node 20, or 22.13.0 on Node 22; npm >=9.6.5. |
| Base image selected for local candidate | Official `node:22-bookworm-slim`, pinned to `sha256:5ec23b7c622b00547753bc6ffd78085dd868a68aeb41c8e0a1418f033e13d96d`; the original Node 26 proposal above was not used. |
| Reproducible OneVue Dockerfile | Added at `backend/build-images/onevue-template-builder/Dockerfile`. |
| Base digest obtained and matched locally | Yes; Podman image metadata reported the same registry digest. |
| OneVue image built | Yes, local candidate only: image ID `d4bb79afab0bb610f031dbd5fd97d2c53bde4b0e9d98cf0c936a1dfae4ee94c8`, manifest digest `sha256:1e640ee8e020bff4747e000f6f3038c6b5c220029ae2f86eded55f8a180fbae8`. |
| Candidate smoke / executor preflight | Passed locally; no template code or artifact build was run. |
| Offline npm cache verification | Passed networked and offline `npm ci --ignore-scripts` for all three exact lockfiles, plus the documented `is-number@7.0.0` fixture. |
| Registry publication | Not done; no GHCR/GitHub login was configured. |
| Image approved by OneVue owner | No; approval remains required. |

