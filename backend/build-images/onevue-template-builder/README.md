# OneVue template builder image

This is the minimal OCI runtime image for the three isolated npm template builds. It provides `/bin/sh`, `cp -a`, Node.js, and npm; it contains no template source or dependencies. The build executor supplies those through read-only mounts and installs from the offline cache with lifecycle scripts disabled.

The canonical lockfiles require Node.js 20.19.0 or later in the 20 line, 22.13.0 or later in the 22 line, or a later supported major, and npm 9.6.5 or later. The Dockerfile checks those floors and disables npm log files because `/deps` is mounted read-only.

Build only from an official Node base pinned by its immutable registry digest:

```bash
podman build --pull=never --no-cache \
  --build-arg NODE_BASE='docker.io/library/node:22-bookworm-slim@sha256:5ec23b7c622b00547753bc6ffd78085dd868a68aeb41c8e0a1418f033e13d96d' \
  --tag onevue-template-builder:phase5.7-candidate \
  backend/build-images/onevue-template-builder
```

The base reference above is the Ubuntu WSL Podman store's verified `node:22-bookworm-slim` registry digest at preparation time. Confirm the base digest and image architecture in the target Podman store before rebuilding elsewhere.

Current local candidate evidence:

- Image ID: `d4bb79afab0bb610f031dbd5fd97d2c53bde4b0e9d98cf0c936a1dfae4ee94c8`
- Local manifest digest: `sha256:1e640ee8e020bff4747e000f6f3038c6b5c220029ae2f86eded55f8a180fbae8`
- Local Podman reference: `localhost/onevue-template-builder@sha256:1e640ee8e020bff4747e000f6f3038c6b5c220029ae2f86eded55f8a180fbae8`
- Node/npm: `v22.23.4` / `10.9.9`
- Restricted image smoke and the executor's real Podman preflight: passed

The `localhost/...` digest exists only in this Podman store. It is not a registry-published digest. The candidate has not been approved by the OneVue build-image owner. Once the approved registry/repository and credentials are available, push the reviewed image, record the registry-returned digest, pull and verify that full reference in this WSL Podman store, and configure OneVue with that registry digest rather than this local tag or the base image digest.

**Approval state:** a local build and smoke test do not constitute organization approval. Record the final registry reference, registry digest, smoke evidence, and build-image owner approval in the Phase 5.6/5.7 audit before enabling releases.
