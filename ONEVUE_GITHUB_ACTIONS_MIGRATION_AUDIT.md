# OneVue GitHub Actions Build Infrastructure Migration Audit

**Status:** Audit and implementation blueprint only  
**Audit date:** 2026-11-09  
**Repository examined:** `D:/company/Onevue`  
**Scope:** Existing frontend, Next.js backend, template lifecycle/build/storage code, models, local environment-key presence (values intentionally omitted), and official GitHub Actions documentation.

> No application source, environment, dependency, schema, workflow, or Git history was changed for this audit. No GitHub repository/workflow was created and no workflow was dispatched. The requested report is the only new file.

## 1. Executive summary

OneVue already has a useful synchronous template-ingestion and release pipeline. It validates a GitHub repository URL, pins a commit, fetches and audits source, saves an immutable snapshot, checks a build boundary, provisions a private GitHub mirror, adapts the source, builds and packages it, stores the artifact, then registers the release in the catalog. Submission stages and repository locks are persisted in MongoDB.

The reported `BUILD_BOUNDARY_UNAVAILABLE` is explained by the current code and local configuration. `ENABLE_ISOLATED_BUILD_EXECUTION` is not set to `true` in the local backend environment, so `createConfiguredBuildExecutor()` returns no executor. The submission service fails closed and returns the policy message; the submit route maps that code to HTTP 503. The existing OCI adapter is implemented, but local readiness documentation records no usable rootless daemon/runtime. The correct resolution is not to bypass the boundary or merely flip the flag.

GitHub Actions is technically feasible. OneVue already has a raw-fetch GitHub API client for repository operations, but it has no workflow-dispatch, run-status, run-log, or Actions-artifact integration. The migration therefore needs a new execution-provider boundary: the existing backend remains responsible for trust decisions and artifact acceptance; a centrally controlled workflow on a dedicated private builder repository executes the approved immutable source on GitHub-hosted runners.

The most significant security limitation is network egress. A GitHub-hosted runner is an ephemeral clean VM, but a hostile build script can normally make outbound network requests. With no secrets this sharply limits credential theft, but it does **not** stop source-code or artifact exfiltration. Ordinary hosted runners do not provide OneVue's current `network: none` container guarantee. If submitted private source must remain confidential, an egress-controlled GitHub larger runner/network configuration or a policy that excludes such inputs is a go/no-go requirement.

Recommendation: proceed to implementation planning for a **dedicated private builder repository**, GitHub App credentials with narrowly scoped installation permissions, workflow dispatch with run details enabled, a Mongo-backed durable orchestration state machine, scheduled reconciliation/polling, and central artifact verification before storage. Reuse the current ingestion, audit, adaptation, packaging, storage and catalog code where the process boundary allows it. Do not expose provisioning credentials to the workflow or build step. Treat R2 as an unverified storage option until its live account, permissions, durability and integration are tested.

## 2. Verified current architecture

### GitHub integration

OneVue uses GitHub programmatically, not only for source hosting:

- `backend/lib/github-ingestion.ts` exports `validateGitHubRepoUrl`, `resolveGitHubCommitSha`, archive download/extraction and `ingestPinnedSource`. It uses GitHub REST/codeload endpoints via `fetch`, pins an immutable commit SHA and applies URL, redirect, timeout, size, path traversal and link checks. A server-side read credential is resolved from `GITHUB_READ_TOKEN` / `ONEVUE_GITHUB_READ_TOKEN`, with provisioning-token fallback in the current implementation.
- `backend/lib/github-api-client.ts` implements raw REST calls in `GitHubApiClient`. `createPrivateOrgRepository()` creates a private repository under the fixed `qubort-tech` organization. `pushFiles()` and its blob/tree/commit/ref helpers create commits and push files. These are source-provisioning operations; they do not dispatch Actions.
- `backend/lib/template-provisioning.ts` defines `LiveGitHubProvisioningExecutor` and `resolveProvisioningExecutor()`.
- `backend/app/api/admin/templates/provision/route.ts` provides a separately callable authenticated admin provisioning endpoint. The primary submit pipeline can also provision as a stage after audit and boundary checks.
- No OneVue-owned `.github/workflows` workflow, workflow-dispatch call, Actions run/artifact API call, or GitHub webhook receiver was found in the application repository. Files under retained submitted-source snapshots are contents of external source repos, not OneVue’s trusted builder configuration.
- GitHub credential values were not included in this report. The local backend environment has server-side GitHub read/provisioning credential variables and live provisioning enabled. The actual GitHub grants, repository restrictions and organization policies cannot be determined from local code/config presence.
- GitHub credentials are not request fields. The frontend carries an OneVue admin session bearer token to OneVue; the backend reads GitHub credentials from server environment. The provisioning client uses bearer authentication and sanitizes token strings from errors. The code does not implement GitHub App JWT/install-token auth; a `github_pat_`-style credential appears to be used locally, but its effective permissions are not verifiable here.

### Current build flow at a glance

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Admin dashboard
    participant API as OneVue submit API
    participant DB as MongoDB
    participant GH as GitHub REST API
    participant Life as Template lifecycle
    participant Exec as Local OCI executor
    participant Store as Local artifact storage

    Admin->>UI: Submit repository URL / retry
    UI->>API: POST /api/admin/templates/submit
    API->>DB: Connect; later persist stages, leases, submission record
    API->>GH: Resolve ref to SHA; fetch pinned archive
    API->>API: Validate, duplicate-check, audit, snapshot
    API->>API: Resolve isolated build executor
    alt executor unavailable
        API-->>UI: BUILD_BOUNDARY_UNAVAILABLE (503)
    else executor available
        API->>GH: Provision private mirror and commit files
        API->>Life: Adapt -> build -> package -> store -> validate
        Life->>Exec: Execute declared project build
        Exec-->>Life: Local output directory
        Life->>Store: Verify manifest/checksums; store immutable version
        Life->>DB: Lifecycle/catalog evidence and status
        API-->>UI: Completed submission response
    end
```

## 3. Current 503 failure root cause

The diagnostic `Isolated build execution is disabled by server policy (ENABLE_ISOLATED_BUILD_EXECUTION != true)` is generated by `getBuildIsolationStatus()` in `backend/lib/template-build-isolation.ts` when the environment flag is not exactly `true`. The local `backend/.env.local` has no isolation enable flag or `ONEVUE_BUILD_*` values. `backend/lib/template-build-runtime.ts:createConfiguredBuildExecutor()` returns no executor when `resolveBuildRuntime()` cannot produce a verified adapter.

In `backend/lib/template-submission.ts:submitTemplateRepository()`, the `BUILD_BOUNDARY` gate persists a retryable failure and returns code `BUILD_BOUNDARY_UNAVAILABLE` if there is no executor and isolation is not executable. `backend/app/api/admin/templates/submit/route.ts` maps that code to 503. The browser console reports the HTTP response; the frontend service throws the response message and the submission page displays it.

This is intentional fail-closed behavior, not a broken status mapping. Local readiness documents (`backend/LOCAL_ENVIRONMENT_READINESS.md` and `backend/BUILD_RUNTIME_ISOLATION.md`) say the OCI implementation exists but the host has no usable rootless daemon/socket and no configured build image. Configuration absence is sufficient to explain this exact error; runtime absence is an additional blocker to safely enabling builds. Do not enable the old execution policy or remove the OCI implementation as part of the Actions migration.

## 4. Complete current template submission sequence

The wired UI is `frontend/components/dashboard/admin/TemplateSubmissionPage.jsx`, `submit()` and `submitRetry()`. It validates the form, sets the submitting state, and awaits `window.OV.services.templateAdmin.submit(...)`. `frontend/services/template-admin.js` POSTs to `/admin/templates/submit` (default API base `http://localhost:3000/api`), passes the OneVue admin bearer token, parses JSON, and throws on non-2xx. The current UI therefore remains occupied for the full backend pipeline; it is synchronous.

The route is `backend/app/api/admin/templates/submit/route.ts:POST`:

1. Calls `verifyAdminAuth`; parses and validates JSON/body URL.
2. Requires `ONEVUE_SOURCE_SNAPSHOT_ROOT`; constructs `FileSystemSourceSnapshotStore`. Missing snapshot configuration returns 500 before submission.
3. Calls `createConfiguredBuildExecutor(process.env)`. It passes an executor only if current isolation settings and OCI runtime preflight succeed.
4. Resolves the provisioning executor from server config and calls `submitTemplateRepository()` with review model, local artifact adapter, fetch, executors and DB connection function.
5. Maps outcome codes to HTTP statuses; `BUILD_BOUNDARY_UNAVAILABLE` is 503.

`backend/lib/template-submission.ts:submitTemplateRepository()` then:

1. Connects to MongoDB, requires explicit confirmation and authenticated admin identity, validates the HTTPS GitHub repo URL, and acquires a cross-process Mongo lease keyed to repository identity. There is also an in-process lock. A live/held lease returns conflict rather than running another submission.
2. Resolves the requested ref to a 40-character commit SHA and fetches its bounded source archive via GitHub. Commit/ref errors and source-download errors are classified separately; archive fetch has bounded retries/timeouts.
3. Checks duplicate commit/version and retry eligibility. A successful identical commit returns `NO_UPDATE`; a failed same-commit attempt may reuse its immutable version on an eligible retry.
4. Runs source license/security audit, stores a durable source snapshot, and records stage data. Reject/review-required results stop before build.
5. Checks `deps.buildExecutor`. When missing and isolation is disabled, it saves `build_boundary_unavailable` plus stage/error/source snapshot and returns `BUILD_BOUNDARY_UNAVAILABLE`.
6. When executor exists, creates an approved/processing review record, creates a provisioning plan and provisions a private `qubort-tech` repository. This occurs **before** adaptation/build. Provisioning is a live GitHub side effect performed with the server credential; it is not delegated to the build runner.
7. Calls `orchestrateTemplateLifecycle()` in `backend/lib/template-lifecycle.ts`. It runs adaptation, build/package, storage/validation using local process-visible directories and updates lifecycle lease/status in the existing Mongo record.
8. `backend/lib/template-build.ts:buildAndPackageTemplate()` calls the injected `BuildExecutor`, validates output/manifest/checksums, and publishes to an immutable version path. The current executor contract passes local `sourceDir` and `outputDir`, which a remote hosted runner cannot directly satisfy.
9. `backend/lib/template-storage.ts:LocalFilesystemStorageAdapter` stores and validates the release. The submission then writes catalog eligibility/lifecycle evidence to Mongo. Failure states and stage details are persisted; retry eligibility is derived from those states.

`GET /api/admin/templates/submissions` in `backend/app/api/admin/templates/submissions/route.ts` supplies the frontend's recent/status view. It sanitizes records and avoids returning local filesystem paths or credentials. It is a read API; it does not poll GitHub Actions today.

## 5. GitHub Actions integration feasibility

### Repository and workflow ownership

Use a **dedicated private builder repository** under `qubort-tech`, provisionally `onevue-template-builder` (name/availability and organizational approval remain to be confirmed). Put the only trusted build workflow and locked actions in that repo. The workflow ref must be a controlled branch/ref in the builder repo. It must download or receive the pinned source commit as data and must never check out or execute the submitted repository's workflow files.

OneVue's existing `GitHubApiClient` does not support workflow dispatch. Add a dedicated Actions API client or extend the GitHub client behind a separate interface. Current GitHub docs support `POST /repos/{owner}/{repo}/actions/workflows/{workflow_id}/dispatches` with `workflow_dispatch`; the fine-grained credential needs repository `Actions: write`. Dispatch `ref` selects the trusted workflow version; user input must not choose it. Dispatch inputs are limited to 25 values. Current API supports `return_run_details: true`, returning the run ID and URLs (otherwise older/default behavior can return 204 with no run details). [GitHub workflow dispatch API](https://docs.github.com/en/rest/actions/workflows).

Use an installation token from a narrowly installed GitHub App if operationally possible; otherwise a fine-grained PAT restricted to the builder repository is an interim choice. Do not reuse the provisioning token for build dispatch. The workflow token used for dispatch never needs to be sent to the runner.

### Trusted input and framework flow

Backend should dispatch only server-derived values: Mongo `ingestionId`/job ID, canonical source owner/repo, pinned 40-character SHA, expected framework/strategy, lockfile type, OneVue pipeline version, size limits, and a random correlation nonce. Validate every value again in the workflow. Do not pass raw shell commands, arbitrary workflow refs, tokens, or user-supplied artifact paths.

Existing detection in `backend/lib/template-adaptation.ts` identifies Vite, Next.js (by `next.config.*`), and Create React App; supported adaptation strategies are primarily Vite and CRA/static-standard. Vue and Astro are not detected. Although Next.js is detected, the current static portfolio adapter does not provide a general Next.js static-export path, and it should be classified unsupported until its output contract is explicitly implemented. React+Vite and CRA are the established cases. Static-standard Vite is also represented.

Lockfile recognition is pnpm, npm, and yarn (in that preference order in the adaptation code). The OCI script has corresponding offline install commands with frozen lock behavior and ignored lifecycle scripts. It then runs `npm run build` when a build script exists, and searches a fixed list of output directories: `dist`, `build`, `out`, `.output/public`, `public`. For Actions, use `setup-node` only in the central workflow, enable Corepack or install a pinned package manager version, enforce exactly one supported lockfile, fail on missing/multiple/mismatching lockfiles, and keep command invocation fixed to reviewed strategies. Pin dependencies with lockfiles. Do not execute install scripts for dependencies unless there is an explicit reviewed exception; note that project build scripts themselves execute untrusted code.

**Network tradeoff:** current OCI design uses network `none` and a pre-populated cache. Hosted runners need package downloads unless OneVue supplies a vetted package cache. Network access required for dependency acquisition must be separated from executing package lifecycle scripts and build scripts. Dependency proxy/caching plus lockfile integrity improves reproducibility, but does not prevent a malicious build script from making outbound requests. The normal GitHub-hosted runner cannot be assumed to have egress disabled.

### Tracking, retry, reconciliation

Prefer **backend polling/reconciliation** for the initial implementation; it uses authenticated Actions REST API reads and does not expose a callback secret to untrusted code. A managed scheduler calls a protected reconciliation endpoint or invokes a background task. The frontend polls OneVue's existing submission status API, not GitHub directly. Webhooks can reduce latency later, but require signature verification over the raw request body, replay/timestamp checks, event/action allowlists and idempotent updates; webhook receipt alone must not authorize accepting an artifact.

Dispatch must request run details and persist run ID immediately. Record workflow repository, workflow ID/ref, run ID, `head_sha` for trusted workflow revision, input commit SHA, event, attempt, URL, and timestamps. Poll `GET /repos/{owner}/{repo}/actions/runs/{run_id}` and logs endpoint; download artifacts only after completed/success. GitHub API supports run status/log reads and artifact enumeration/download. Artifact download redirect URLs expire quickly; download immediately and never persist the signed redirect. [Workflow run API](https://docs.github.com/en/rest/actions/workflow-runs), [artifact API](https://docs.github.com/en/rest/actions/artifacts).

Dispatch itself is not an end-to-end exactly-once transaction with MongoDB. A network timeout after GitHub accepted a dispatch but before OneVue stored the response is ambiguous. Send a unique job ID and include it in a trusted `run-name`; reconcile recent workflow runs against this ID before red dispatch. Do not blind-retry an ambiguous dispatch. If it cannot be reconciled, mark it `dispatch_unknown` for bounded recovery/manual review. Persist `attemptId` before making the network call. GitHub run retry creates another run and must be a deliberate new attempt, not an automatic duplicate.

Terminal `success`, `failure`, `cancelled`, `timed_out`, `artifact_missing`, `artifact_expired`, `provenance_mismatch`, `validation_failed` and `dispatch_rejected` must remain distinct. Apply max attempts and backoff only to transient dispatch/API/service errors; source audit rejection and provenance/validation failures are terminal. Support admin cancellation through the Actions cancel-run endpoint and persist the cancellation request/result.

## 6. Recommended builder repository architecture

```mermaid
flowchart LR
    A[Admin Dashboard] -->|submit / poll| B[OneVue Backend API]
    B --> C[(MongoDB: submission + buildExecution)]
    B --> D[GitHub App / Actions API]
    D --> E[Private trusted builder repository]
    E --> F[workflow_dispatch on hosted ephemeral runner]
    F --> G[fetch exact approved source SHA]
    G --> H[adapt/build using central workflow]
    H --> I[upload run artifact + metadata]
    I --> J[OneVue reconciler]
    J -->|verify run + download| D
    J --> K[Central archive/path/hash/manifest verification]
    K --> L[Existing storage adapter]
    L --> C
    C --> M[Existing catalog and status API]
    M --> A
```

Workflow jobs should be split by trust:

1. **Trusted input-preparation job:** obtains only the approved source SHA. If source is private, use a short-lived GitHub App installation token scoped to that one source repository with `Contents: read`, only in this job; do not persist Git credentials. This job does not run package managers, config files or source scripts. Package a source archive without `.git` and upload it as a workflow artifact.
2. **Untrusted build job:** downloads only the source archive and runs the centrally maintained adapter/build commands. It has no provisioning secret, no source-read token, no cloud-storage secret, and a minimal read-only or no-permission job `GITHUB_TOKEN`. `actions/checkout` is unnecessary for submitted source. Pin every third-party Action by full commit SHA and set permissions explicitly.
3. **Output job (optional, separate from code execution):** collects the build directory, enforces basic path/size/file-count limits and uploads a named artifact plus non-secret correlation metadata. The backend still treats all of it as attacker-controlled and revalidates it.

Separation into jobs reduces credential exposure but is not equivalent to network isolation or a hardware security guarantee. Workflow job boundaries get fresh hosted runner VMs, but the untrusted job's egress remains a blocker for confidential source. `GITHUB_TOKEN` must be explicitly least-privilege; GitHub warns about privileged untrusted checkout patterns and recommends avoiding `pull_request_target` for running untrusted code. No `pull_request_target` or `workflow_run` trigger is needed for this design; use only `workflow_dispatch`. [GitHub secure-use guidance](https://docs.github.com/en/actions/reference/security/secure-use).

## 7. Security threat model and mitigations

| Threat | Recommended control | Residual limitation / verification |
|---|---|---|
| Malicious npm lifecycle scripts | Locked dependencies; install with scripts disabled where compatible; no source scripts before untrusted job; disposable runner; no secrets in build job. | Build scripts still intentionally execute untrusted code. Some packages require install scripts; exceptions need review. |
| Read environment variables / steal tokens | Do not expose OneVue/provisioning/App secrets to build job; minimal `GITHUB_TOKEN`; tokens only in a preparation job; no token in command-line args/logs. | Code can read anything present in its own job context. Job separation and actual workflow testing required. |
| Steal GitHub token | Dispatch token remains only in OneVue backend. Use private builder installation token with `Actions: write`; runner `GITHUB_TOKEN` has no write permissions. | A write-capable token in any untrusted job is unacceptable. Audit composite/third-party Actions too. |
| Access other jobs/artifacts | Separate workflow runs by job ID; no shared cache across untrusted runs; use exact artifact ID/run ID and Actions read permission only in backend. | GitHub Actions runtime services exist during a run; minimize job token and never trust a runner-provided artifact ID. |
| Malicious dependency / compromised source | Immutable SHA, lockfile and package manager checks, dependency review/scanning, provenance/SBOM metadata, no install scripts if possible. | Lockfiles do not guarantee benign dependencies; review and scanning reduce, not eliminate, risk. |
| Network exfiltration | No secrets, no privileged network access; consider dependency mirror and enterprise network controls. | **Ordinary GitHub-hosted runner egress is not guaranteed off.** A hostile build can exfiltrate checked-out source/public artifacts. If confidential inputs cannot egress, do not run them on ordinary hosted runners; evaluate larger runners with VNET/egress controls or exclude them. |
| Resource exhaustion/fork bombs | `timeout-minutes`, job concurrency group/queue, runner class/resource choice, artifact/output caps, cancellation and max-attempt budget. | Hosted runner CPU/RAM are bounded by selected SKU, but workflow-level process-count/disk quotas are not OneVue OCI limits. Job timeout is a ceiling (standard hosted job max 6h), not a precise CPU quota. |
| Shell injection via inputs | Treat dispatch inputs as data; never interpolate directly into shell; strict allowlists/regex; environment-variable handoff; use a fixed workflow and fixed commands. | Workflow and all Actions need review and SHA pinning. |
| Output path traversal / symlinks / oversize | Download as archive into a fresh temp dir; reject absolute/`..` paths, symlinks, special files, excessive compressed/uncompressed bytes/file count; require `index.html`; compute SHA-256 centrally. Existing backend validators are reusable. | Validation must happen after retrieval in trusted backend code, before storage/catalog. Do not trust workflow-generated manifest alone. |
| Artifact substitution/tampering | Bind acceptance to exact builder repository, workflow ID/ref, run ID, run attempt, successful conclusion, job ID, source SHA and artifact ID/name. Compare GitHub API artifact digest, compute downloaded archive/file hashes independently, and persist audit trail. | GitHub artifact digest authenticates stored artifact bytes, not that the build is benign. Consider GitHub artifact attestation for provenance; it is not a security review of output. |
| Dispatch abuse/replay | Authenticated admin route, rate limit/admin role, server-derived workflow ref, Mongo unique job key, nonce/job ID, commit pinning, explicit confirmation, max concurrent jobs and quota. | External API acceptance plus Mongo writes are not one transaction; ambiguous dispatch needs reconciliation rather than blind retry. |
| Compromised source repo/workflow | Never execute source `.github/workflows`; workflow definition is only in private builder repo and pinned. Fetch source at exact SHA as archive. | Package config, build scripts and dependencies remain hostile. |
| Provisioning credential abuse | Keep `GITHUB_PROVISIONING_TOKEN` solely in backend; separate it from Actions dispatch credential; restrict GitHub App installation to required org/repositories and required API permissions; log actor/job, rotate token. | Existing credential scope/policy could not be verified. The current source is provisioned to a private repo before build; review whether that side effect is still required in the Actions flow. |

GitHub-hosted runners provide ephemeral, clean VMs; GitHub documentation explicitly distinguishes these from self-hosted runners, which are not guaranteed clean/ephemeral. This supports cross-run cleanup, but it does not prevent malicious in-run data exfiltration or make untrusted output trustworthy. [Hosted runner security](https://docs.github.com/en/actions/reference/security/secure-use).

## 8. MongoDB job orchestration

### Reuse and model choice

`TemplateIngestionReview` already has unique indexed `ingestionId`, repository key, pinned `commitSha`, `submissionStatus`, stages, source snapshot, provisioning and lifecycle provenance. `template-submission.ts` has a Mongo lease for per-repository exclusion and stale-processing retry logic; `template-lifecycle.ts:createMongoLifecyclePersistence()` has atomic lifecycle claim/renew/update methods. This is enough to extend the existing review record with a nested `buildExecution` object for the first implementation; do not introduce Redis/BullMQ absent a measured Mongo throughput/backpressure requirement.

The current lease belongs to synchronous submission/lifecycle work and is not yet a durable dispatch queue. Add explicit `buildExecution` persistence and Mongo atomic claims with a lease owner/expiry, attempt ID and `findOneAndUpdate` compare-and-swap. Keep request acceptance fast: persist the job and return `202`/submission ID. A scheduled reconciler claims eligible jobs and interacts with Actions. Use a unique idempotency key such as hash of `(ingestionId, templateVersion, sourceCommitSha, pipelineVersion)` with a unique/sparse index, and recheck before dispatch.

Suggested fields: provider, jobKey, status, workflow repo/workflow ID/workflow ref, workflow run ID/attempt/URL, source repo and pinned SHA, adapter/pipeline version, attempt count/max attempts, dispatch attempt ID/time, lease owner/expiry, next retry time, artifact ID/name/digest/size/expiry, trusted workflow SHA, failure code/category, cancel state, created/updated/completed timestamps. Do not store GitHub tokens, artifact redirect URLs, or source secrets.

### State machine

```mermaid
stateDiagram-v2
    [*] --> queued
    queued --> dispatching: atomic claim + persist attempt ID
    dispatching --> dispatched: API returns run ID; persist it
    dispatching --> dispatch_unknown: ambiguous timeout / response lost
    dispatch_unknown --> dispatched: reconciler matches job correlation
    dispatch_unknown --> manual_review: cannot safely determine dispatch outcome
    dispatched --> running: workflow run in_progress
    dispatched --> artifact_pending: run completed success
    running --> artifact_pending: run completed success
    dispatched --> retry_wait: API transient failure before accepted
    running --> retry_wait: retryable infrastructure failure, attempts remain
    dispatched --> cancelled: workflow cancelled
    running --> cancelled: admin or platform cancellation
    artifact_pending --> validating: artifact found and downloaded
    artifact_pending --> artifact_expired: artifact absent/expired
    validating --> completed: exact provenance + artifact checks pass and stored
    validating --> terminal_failure: provenance, archive, manifest or policy check fails
    retry_wait --> queued: nextRetryAt reached and retry budget remains
    retry_wait --> terminal_failure: attempts exhausted
    manual_review --> queued: explicit admin requeue with new attempt
    completed --> [*]
    cancelled --> [*]
    artifact_expired --> [*]
    terminal_failure --> [*]
```

Failure classes should include `dispatch_rejected` (usually terminal config/permission error), `dispatch_unknown` (reconcile first), `workflow_failed`, `workflow_timed_out`, `workflow_cancelled`, `artifact_missing`, `artifact_expired`, `provenance_mismatch`, `archive_rejected`, `artifact_validation_failed`, `storage_failed`, and `catalog_failed`. Retry only explicitly classified transient failures and respect a configured max attempt count/backoff. Once artifact storage succeeds, catalog registration retry should reuse the validated immutable artifact rather than rebuild (the existing pipeline already has recovery logic for this case).

## 9. Artifact retrieval and verification strategy

1. The backend accepts an artifact only for the recorded private builder repository, expected workflow ID, exact trusted workflow ref/SHA, `workflow_dispatch` event, successful terminal run, expected correlation job ID, and original pinned source SHA. Check the workflow run API record and dispatch/run relationship; do not accept status claims from request input.
2. Enumerate artifacts for that exact run and require the expected single artifact name/ID, unexpired state, size within OneVue limits, and workflow-run linkage. Record GitHub artifact digest and expiry. Download immediately using the artifact REST endpoint; its redirected URL is short-lived. [GitHub artifact API](https://docs.github.com/en/rest/actions/artifacts).
3. Extract to a fresh backend temp directory using a safe archive extractor. Reject path traversal, absolute paths, links/special files, duplicate paths, unreasonable compression ratio, excessive file count, individual file size and total uncompressed size. Existing source archive checks are not automatically applied to Actions artifact ZIPs; implement/test this separate extractor.
4. Run existing `verifyAndPackageArtifact()` and storage-adapter validation in trusted backend code. Recompute SHA-256 for every file and manifest. Require `index.html`, supported DTO contract, matching `templateId/version/sourceCommitSha`, expected output structure, and no forbidden files. Workflow-produced JSON claims alone are not authority.
5. Store only after validation. Reuse `TemplateStorageAdapter.storeArtifact()` and `validateStoredArtifact()`, then persist manifest checksum, source/run provenance and lifecycle success in Mongo. Catalog eligibility remains downstream of verification.
6. Persist a OneVue-owned durable artifact before GitHub retention expires. Do not use the Actions artifact as the long-term delivery store. Use local filesystem only if the actual deployment provides persistent, backed-up storage with access controls; otherwise R2 is a candidate only after live credential/configuration, failure behavior, lifecycle, cost, checksum and restore tests pass.

Current local storage is implemented, and the R2 adapter includes S3-compatible signing and storage operations. However the submission route selects `LocalFilesystemStorageAdapter`; local readiness documents say live R2 is not configured/verified. Therefore neither production persistence nor R2 production readiness is established by this audit.

## 10. Existing build-engine reuse and boundary

| Component | Reuse decision |
|---|---|
| GitHub URL validation, pinned-SHA resolution, archive safety | Reuse unchanged for backend intake. Workflow must consume that exact SHA, not resolve a moving ref again. |
| Source audit, snapshot, duplicate/retry decisions | Reuse in `template-submission.ts`; preserve before dispatch and keep the exact source snapshot as audit evidence. |
| `adaptTemplateSource()` | Reuse if adaptation runs in trusted backend and adapted source is safely packaged, or port the same versioned adapter into the trusted builder image/workflow and record an adapter version. Do not silently maintain two divergent copies. |
| Build command/output validation | Reuse `verifyAndPackageArtifact()` in OneVue backend. Do not trust runner-only validation. Current local `BuildExecutor` cannot itself represent a remote run because it needs shared local directories. |
| Manifest, checksums, immutable version rules | Reuse after download in backend; include run/workflow provenance alongside existing source SHA/build manifest. |
| `TemplateStorageAdapter` | Reuse. Configure and verify durable storage separately; Actions artifacts are transport only. |
| Catalog registration and lifecycle status | Reuse after central artifact validation/storage. Extend lifecycle with Actions status/run fields and idempotent recovery. |
| OCI executor | Retain as an optional future provider and test implementation; isolate it behind a provider interface. It is not used by the selected hosted-runner path. |

Clean boundary proposal: `BuildPreparation` (canonical immutable source archive, adaptation files/metadata, approved build plan) → `BuildExecutionProvider.submit(job)` returning provider/run identity → `BuildExecutionProvider.getStatus(run)` / `cancel(run)` → `ArtifactTransport.download(verifiedRun, artifact)` returning bytes/stream into fresh temp storage → existing central `verifyAndPackageArtifact` → existing `TemplateStorageAdapter` → existing catalog lifecycle. Persist the `BuildPreparation` digest, workflow SHA and source SHA so the remote output is tied to precisely what was approved.

The largest incompatibility is local filesystem coupling: adaptation writes an adapted temp directory; executor takes a local source path and writes a local output path; packaging/storage assumes the output exists on the backend filesystem. The Actions adapter must transport immutable prepared input and return an artifact archive, not pretend the runner shares OneVue's disk.

## 11. GitHub permissions and secrets matrix

| Principal | Permission / secret | Intended scope | Must not receive |
|---|---|---|---|
| OneVue backend GitHub App installation token | `Actions: write` on builder repository; `Actions: read` for run/log/artifact metadata. Prefer app token. | Dispatch workflow, inspect runs and artifacts in builder repo only. | Org-wide admin, provisioning token, build source credential in build job. |
| Source-fetch preparation job (only for private source) | Short-lived GitHub App installation token with `Contents: read` for the exact selected source repository. | Download exact SHA archive, only in job that does not execute source. | Organization-wide read, contents write, Actions write, provisioning rights. |
| Build job `GITHUB_TOKEN` | Explicitly set minimal permissions (`contents: none`, `actions: none`, no packages/deployments/attestations unless narrowly justified). | None or only the specific workflow artifact mechanism that requires it. | Any OneVue PAT/App key/R2/Mongo/JWT/API credential or source repo token. |
| Backend source-read credential | Existing env-based GitHub read token or future app token. | Backend fetch of approved source only; prefer repo-scoped installation token where source is private. | Runner environment. |
| Existing provisioning credential | Existing `GITHUB_PROVISIONING_TOKEN` / alias, server-side only. | Existing private mirror operations if that behavior remains required. Scope and access must be verified/rotated. | Builder repository workflow and untrusted runner. |
| Optional webhook secret | New random secret if webhooks are adopted. | Verify webhook HMAC at backend endpoint; rotate and keep outside source/build job. | Workflow inputs, logs, runner environment. |

GitHub fine-grained installation/PAT permissions for dispatch require `Actions: write`; listing/downloading artifacts requires `Actions: read` according to the current REST documentation. Existing `GitHubApiClient` combines repo provisioning and content writes, so prefer a separate `GitHubActionsClient` / app integration to avoid widening the existing credential's responsibility. Exact `Administration` permission needed for creating repositories and exact app access policies must be tested against the org's chosen GitHub App installation; this audit cannot verify the account's grants. [Dispatch permission docs](https://docs.github.com/en/rest/actions/workflows), [artifact permission docs](https://docs.github.com/en/rest/actions/artifacts).

## 12. Environment-variable changes required (names and purposes only)

No values are provided here.

| Variable (proposed/current) | Purpose |
|---|---|
| `ONEVUE_GITHUB_BUILDER_OWNER` | Trusted builder org/account (likely fixed to `qubort-tech`). |
| `ONEVUE_GITHUB_BUILDER_REPO` | Dedicated builder repo name. |
| `ONEVUE_GITHUB_BUILDER_WORKFLOW_ID` | Centrally controlled workflow ID/file. |
| `ONEVUE_GITHUB_BUILDER_REF` | Immutable or protected trusted workflow ref; never sourced from submission. |
| `ONEVUE_GITHUB_APP_ID` | GitHub App identity for least-privilege backend calls. |
| `ONEVUE_GITHUB_APP_PRIVATE_KEY` or secret-manager reference | App signing credential; backend only. Prefer external secret manager over flat env in deployment. |
| `ONEVUE_GITHUB_APP_INSTALLATION_ID` | Installation used by backend to mint scoped tokens. |
| `ONEVUE_GITHUB_SOURCE_APP_ID` / installation reference | Optional distinct app for private source read, if separation is required. |
| `ONEVUE_GITHUB_ACTIONS_MODE` | Explicit feature gate for Actions dispatch; default off until production readiness/approval. |
| `ONEVUE_GITHUB_ACTIONS_POLL_INTERVAL_SECONDS` | Reconciliation cadence/limits. |
| `ONEVUE_GITHUB_ACTIONS_MAX_ATTEMPTS` | Maximum workflow dispatch/build attempts. |
| `ONEVUE_GITHUB_ACTIONS_JOB_TIMEOUT_MINUTES` | Workflow timeout, bounded below GitHub maximum. |
| `ONEVUE_GITHUB_ACTIONS_MAX_CONCURRENCY` | OneVue dispatch/backpressure limit. |
| `ONEVUE_TEMPLATE_ARTIFACT_MAX_BYTES`, `ONEVUE_TEMPLATE_ARTIFACT_MAX_FILES` | Backend archive and extracted-output safety limits. |
| `ONEVUE_TEMPLATE_ARTIFACT_RETENTION_DAYS` | Desired Actions artifact retention before download; must remain within org/repo policy. |
| `ONEVUE_TEMPLATE_STORAGE_ROOT` | Persistent local artifact storage root if local adapter is selected. |
| Existing `ONEVUE_SOURCE_SNAPSHOT_ROOT` | Retain for immutable source snapshot storage. |
| Existing `ENABLE_LIVE_R2_STORAGE`, `CLOUDFLARE_R2_*` | Only if R2 passes live verification; do not enable solely for Actions. |
| Optional `ONEVUE_GITHUB_WEBHOOK_SECRET` | Only if a signed callback design is selected. Polling-first design does not require it. |

Do not add `ENABLE_ISOLATED_BUILD_EXECUTION` to the Actions design. That flag belongs to the retained OCI executor and must remain independently controlled. Confirm actual app hosting secret-manager conventions and rotation before selecting variable names as permanent interfaces.

## 13. File-by-file implementation plan

Every item below is proposed for a later approved implementation; none was changed in this audit.

| Existing/new file | Current responsibility | Proposed change and why | Dependencies / tests |
|---|---|---|---|
| `frontend/components/dashboard/admin/TemplateSubmissionPage.jsx` (modify) | Submit/retry UX and recent submissions display. | Return quickly after durable job creation; show queued/running/terminal states and poll OneVue status API. Handle cancel/retry availability and failure category. | Status API, component tests for polling, cancellation, stale responses and terminal states. |
| `frontend/services/template-admin.js` (modify) | Admin API calls for submit/list/get. | Add job status/cancel calls if not folded into existing submissions endpoint. Never call GitHub from browser. | API contract tests, auth/error handling. |
| `backend/app/api/admin/templates/submit/route.ts` (modify) | Auth, input and executor resolution, synchronous pipeline call/status mapping. | Validate idempotency/limit fields; persist/return queued job (`202`); do not await Actions build; remove current OCI resolution from Actions path while retaining separate provider selection. | Route tests for auth, validation, duplicate request, dispatch disabled, 202 response. |
| `backend/lib/template-submission.ts` (modify) | Synchronous source ingest/audit/provision/lifecycle. | Split preparation from build dispatch; persist source/audit outcome, create job, dispatch after durable state; retain existing same-commit and post-storage retry/recovery rules. Decide whether private GitHub mirror provisioning remains necessary before build. | Unit/integration tests with fake GitHub Actions client and Mongo model. |
| `backend/models/TemplateIngestionReview.ts` (modify, avoid new model initially) | Review, audit, provisioning, lifecycle, stages and repository-lock fields. | Add typed nested `buildExecution`; indexes for unique job key and recovery queries; migration/default compatibility. Never store credentials or signed download URLs. | Schema/index migration tests; legacy-record compatibility and atomic claim tests. |
| `backend/lib/github-api-client.ts` (likely no broad extension) | GitHub repo/content API, repository creation and commits. | Keep provisioning duties isolated. Prefer a new Actions client rather than mixing workflow control with source write operations. | Existing tests unchanged; verify no credential-sharing regression. |
| `backend/lib/github-actions-client.ts` (new) | None. | App token minting, dispatch with returned run details, fetch run/log metadata, enumerate/download artifacts, cancel. Fixed builder repo/workflow/ref. | Mocked REST contract tests, permission failures, rate limits, ambiguous dispatch, expired redirect. |
| `backend/lib/template-build-actions.ts` (new) | None. | Implement `BuildExecutionProvider` or equivalent remote lifecycle adapter, request correlation, polling/reconciliation and cancellation. | Provider contract, state transition, duplicate/timeout/restart tests. |
| `backend/lib/template-build-runtime.ts` (modify only for provider abstraction) | OCI config/preflight and container adapter. | Preserve OCI; place behind shared provider contract or leave untouched if selector boundary is elsewhere. No deletion. | Existing OCI tests plus provider selection tests. |
| `backend/lib/template-build-isolation.ts` (likely no change) | OCI-only config parser and fail-closed policy. | Keep separate from Actions feature flag; do not reinterpret this env flag as approval for hosted builds. | Guard against accidentally coupling flags. |
| `backend/lib/template-build.ts` (modify) | Local build executor interface, output validation/manifest, immutable staging. | Extract reusable central artifact validation/packaging from local-path executor contract. Accept safely extracted remote archive in backend temp dir; recompute hashes and bind commit/job provenance. | Path traversal, symlink, zip bomb, duplicate file, hash mismatch, manifest mismatch, max-size/file-count tests. |
| `backend/lib/template-lifecycle.ts` (modify) | Adapt/build/store lifecycle with Mongo lease and synchronous stages. | Add asynchronous job-wait/complete/fail transitions and idempotent catalog finalization, or create explicit callbacks into lifecycle finalization. | Mongo atomic claim/lease recovery, repeated finalization, crash after storage tests. |
| `backend/lib/template-adaptation.ts` (modify after support decision) | Detect framework/strategy, transform source and build readiness. | Expose serializable versioned preparation metadata; explicitly reject unsupported Next.js/Vue/Astro or implement tested adapters. Ensure build preparation digest is persisted. | Fixture tests per supported framework/package manager. |
| `backend/lib/template-storage.ts` (likely no code change initially) | Local/R2 storage adapters and artifact verification. | Reuse interface. Choose actual durable target after verification; add streaming API only if Actions artifact size/memory warrants. | Local persistence/live R2 tests, checksum/collision/recovery. |
| `backend/app/api/admin/templates/submissions/route.ts` (modify) | Admin status/list, sanitized fields and retry eligibility. | Include `buildExecution` status/run URL/attempt/failure safely; optionally reconcile on read only if bounded and rate-limited (scheduled reconciler preferred). | Sanitization, status view, no secret/path exposure tests. |
| `backend/app/api/admin/templates/build-jobs/[jobId]/route.ts` (new, optional) | None. | Dedicated status/cancel endpoint if existing submissions API cannot cleanly serve build jobs. | Authorization/object ownership and polling tests. |
| `backend/app/api/internal/github-actions/webhook/route.ts` (new, optional later) | None. | Only if signed webhook callbacks are adopted; verify raw-body HMAC, timestamp/replay, event/action, and run ownership. Polling remains source of truth. | Forged signature, replay, duplicate delivery, malformed payload tests. |
| `backend/app/api/internal/build-reconcile/route.ts` (new, or platform scheduled task) | None. | Protected scheduled reconciler claims leases, polls runs, downloads/validates successful artifacts, retries safe transient states. | Scheduler auth, crash recovery, run/artifact expiry, backoff tests. |
| `backend/app/api/admin/templates/provision/route.ts` and `backend/lib/template-provisioning.ts` (review) | Admin-approved private repository provisioning. | Decide whether mirror creation/source push remains in main submission. Ensure no provisioning token enters workflow. Split source fetch/build from provisioning. | Permission boundary and regression tests. |
| `backend/.env.example` and readiness docs (modify) | Env template and operational requirements. | Document Actions feature gate, builder identity, app permissions, polling, storage and launch procedure; leave OCI settings separately documented. | Config validation and documentation consistency. |
| `qubort-tech/onevue-template-builder/.github/workflows/build-template.yml` (new, **separate private repository**) | No trusted workflow exists. | Centrally controlled `workflow_dispatch`; prepare input without running it, then untrusted build job, upload artifact + correlation metadata. Full SHA pin of Actions, explicit permissions, no privileged triggers, no OneVue secrets in build job. | Workflow lint/security review, adversarial fixture repos, permissions audit and hosted-runner end-to-end test. |
| `qubort-tech/onevue-template-builder` settings (GitHub UI/API; external config) | Not inspected/verified. | Restrict Actions allowed actions, runner types, workflow write access, default token permissions, visibility, retention and concurrency; protect builder default branch and required reviewers. | Org owner review, cost/retention policy validation. |

## 14. Test strategy

No tests were run for this audit. For implementation, add these without weakening existing suites:

1. **GitHub client contract:** dispatch sends fixed owner/repo/workflow/ref, encoded validated inputs, requested run details; rejects unexpected response/run URL; supports rate limit/timeout; never logs credential. Test App grant errors and missing workflow.
2. **Mongo concurrency/recovery:** atomic unique job insert; claim only queued/expired lease; simultaneous claim yields one owner; retry budget; dispatch-accepted/DB-write-failed ambiguity; backend crash after run ID persistence; stale run; duplicate frontend submit and duplicate callback.
3. **Run reconciliation:** in-progress, queued, completed success/failure/cancelled/timed-out; API 404/403/429; artifact missing/expired; webhook duplicate/replay if used; cancellation and terminal state monotonicity.
4. **Provenance and archive security:** wrong builder repo/workflow/ref, run ID, event, run attempt, source SHA, correlation ID, artifact ID/digest; forged workflow metadata; path traversal, absolute paths, symlink/hardlink/special entries, duplicate names, zip bomb, oversized files/total and malformed ZIP.
5. **Build workflow threat fixtures:** malicious npm lifecycle script, shell metacharacter inputs, attempt to read environment/secrets, network exfiltration simulation, background process that mutates output, fork bomb/time limit, cache poisoning and unexpected output layout. Verify the documented limits honestly; hosted runner egress test must demonstrate whether an actual policy controls it.
6. **Framework matrix:** supported React+Vite, CRA, static Vite; npm/pnpm/yarn lockfiles, frozen lock enforcement, no/multiple lockfiles, missing cache/network fallback, unsupported Next.js/Vue/Astro, each expected output directory and DTO adaptation.
7. **Lifecycle/storage:** artifact downloaded then validated/stored once; storage succeeds but Mongo catalog update fails and recovers without rebuilding; local persistent root and R2 tests if R2 is selected.
8. **Frontend/API:** 202 accepted response, polling/backoff/stop at terminal state, status sanitization, cancel/retry visibility, lost connection, admin auth and rate limits.
9. **GitHub staging end-to-end:** use a non-production builder repo, disposable test app installation and deliberately malicious sample repositories. No real provisioning credential; verify secret isolation and cost controls before production enablement.

## 15. Cost and platform limitations

Current official GitHub documentation lists standard Linux hosted runner rates of **$0.002/min for 1-core x64 slim** and **$0.006/min for 2-core x64**; partial job minutes round up. Larger runner SKUs cost more and availability depends on plan. Private/internal repo use draws from plan-dependent included compute credits and overage billing; public standard runner compute differs. Current listed included compute credits are $12 Free, $18 Pro, $12 Free for organizations, $18 Team, and $300 Enterprise Cloud; included artifact storage is 500 MB / 1 GB / 500 MB / 2 GB / 50 GB respectively. These are current docs, not a statement of OneVue’s actual organization plan or billing setup. Verify account billing, budget limits, Actions enablement and included usage before launch. [Runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing), [included plan usage](https://docs.github.com/en/billing/reference/product-usage-included).

Illustrative compute only: 1,000 builds × 5 minutes each on a standard 2-core Linux hosted runner is 5,000 billable minutes (already whole-minute duration), or about **$30 at the listed $0.006/min rate before included compute credits, multipliers, storage, and other billable use**. If builds average 7.4 minutes, each rounds to 8, making 1,000 runs about 8,000 minutes / $48 at that SKU before included credits. Actual duration includes setup/dependency time and retries. Build measurement is required before forecast.

GitHub-hosted standard job execution has a six-hour limit; overall workflow and queue/concurrency limits also apply. Standard runner concurrency depends on plan (current docs list Free 20, Pro 40, Team 60, Enterprise 500 standard hosted jobs, with separate macOS limits; subject to change/support adjustment). Artifacts/logs default to 90-day retention; private repos can configure up to 400 days subject to org/enterprise cap. They are temporary delivery, not durable release storage. [Actions limits](https://docs.github.com/en/actions/reference/limits), [artifact retention](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository).

The dedicated private builder repo must have Actions enabled and permitted by organization policy. Confirm who may dispatch, whether selected hosted runner labels are allowed, billing account budget/usage, private repo minute/storage allowances, concurrency, artifact retention policy, and whether larger-runner network controls are available. Do not assume public repository free-use rules apply to this private builder repo.

## 16. Risks, unresolved questions and approvals

### Security blockers / go-no-go items

1. **Private-source egress:** Are private or confidential submitted repositories allowed to run on ordinary GitHub-hosted runners with outbound network access? If no, current Option A needs an approved egress-restricted runner/network configuration or an input policy excluding private/confidential source. This cannot be solved by removing secrets alone.
2. **Hosted runner threat acceptance:** Product/security owners must accept that source build scripts execute arbitrary code in a GitHub VM. GitHub documents ephemeral isolation, not a guarantee against exfiltration, malicious dependency behavior or all VM escape classes.
3. **Credential scope:** Verify current local/prod read and provisioning credential scope. Rotate if scope is broader than needed; create a separate GitHub App for Actions with only builder repo Actions permissions.
4. **Private source acquisition:** Confirm GitHub App installation model for reading arbitrary private owner/repositories. A backend-held read credential must never be passed to the build step. If private source access cannot be safely scoped to a preparation-only job, restrict source visibility.
5. **Mirror provisioning:** Existing flow writes submitted source to a private mirror before building. Is that still a required product behavior? Who authorizes that destination and approves write permissions? Can Actions build the original snapshot and provisioning happen after successful validation instead?
6. **Storage:** Is local artifact storage on the production host persistent and backed up? If no, authorize R2 implementation/verification or another durable store. R2 account access and configuration are not proven here.
7. **Framework scope:** Confirm whether initial Actions launch supports React+Vite and CRA only. Next.js static export, Vue and Astro require explicit implementation and acceptance tests.
8. **Async API UX and hosting scheduler:** Confirm platform supports a protected scheduled reconciler and that MongoDB deployment supports the required unique indexes/atomic update semantics. No Redis requirement is demonstrated by current scale evidence.
9. **Retention/cost:** Organization plan, usage credits, budget actions, artifact retention caps, runner policies and Actions concurrency were not accessible from repository inspection; owner confirmation required.

### Assumptions

- The trusted builder is a new private repo in `qubort-tech`; actual organization access and naming availability are not verified.
- The workflow executes only on GitHub-hosted runners, never self-hosted runners.
- MongoDB remains the durable source of truth; OneVue APIs and a scheduled reconciler track jobs.
- Initial acceptable frameworks are those with verified current OneVue adapters, not every framework detected by a config file.
- Artifact delivery/storage remains OneVue-controlled, independent of GitHub retention.

## 17. Recommended implementation phases and acceptance criteria

### Phase A — Decisions and threat acceptance

- Resolve private-source network egress decision, supported frameworks, whether mirror provisioning remains, durable artifact target, GitHub app ownership, budget and plan settings.
- **Accept when:** security/product/platform owners sign off the documented residual egress risk or provision a supported egress-control path; builder repo and app permission model approved.

### Phase B — Data model and provider contracts

- Extend Mongo review record with build execution state and indexes; define `BuildExecutionProvider`, immutable preparation metadata, correlation/job key, error taxonomy and retry rules.
- **Accept when:** duplicate submits are idempotent; atomic claim yields one dispatch owner; crash/retry simulations recover without lost or duplicate accepted artifacts; existing OCI implementation remains intact.

### Phase C — Trusted builder workflow

- Create private builder repo/workflow; pin all Actions to SHAs; split source preparation from untrusted execution; no `pull_request_target`; no OneVue secrets in build job; use fixed lockfile/framework command policy and artifact metadata.
- **Accept when:** review confirms workflow is centrally controlled, inputs cannot select workflow code or execute shell injection, permissions are least-privilege, malicious samples cannot access OneVue provisioning token, and egress policy matches approved risk.

### Phase D — Backend dispatch, reconciliation and artifact acceptance

- Implement app auth, dispatch/run tracking, scheduled polling, bounded retries/cancel, safe artifact download/extraction, independent verification, durable storage and existing catalog finalization.
- **Accept when:** wrong repo/workflow/SHA/run/artifact is rejected; artifact tampering/path escapes/oversize rejected; workflow completion after API crash is reconciled; artifact is stored and cataloged once; GitHub artifact expiration does not remove published release.

### Phase E — Admin UX and guarded rollout

- Return job ID promptly, poll status, show stage/error/run link, and expose safe cancel/retry. Feature gate remains off by default; enable only for test admins then staged rollout.
- **Accept when:** frontend remains responsive; terminal status and retries agree with Mongo; rate/concurrency/cost budgets work; rollback can disable new dispatch while preserving job records and OCI code; monitoring alerts on stale leases, run failures, dispatch ambiguity, artifact expiration and storage errors.

## 18. Final assessment

**Reusable:** source validation and pinning, safe archive intake, audit/snapshots, duplicate and retry decisions, adaptation for supported Vite/CRA templates, manifest/output checks, checksum/immutable storage abstraction, Mongo lifecycle records, catalog registration and status UI foundations.

**Must change:** synchronous build execution becomes a durable remote job; add GitHub Actions App client/dispatch and run/artifact tracking; persist execution state; add reconciliation and robust artifact intake/verification; decouple local filesystem `BuildExecutor` from remote artifacts; improve the UI for asynchronous status. Add a centrally controlled workflow in a new private builder repository.

**Exact next-phase files:** the frontend submission page/service; `backend/app/api/admin/templates/submit/route.ts`; `backend/lib/template-submission.ts`; `backend/models/TemplateIngestionReview.ts`; `backend/lib/template-build.ts`; `backend/lib/template-lifecycle.ts`; `backend/app/api/admin/templates/submissions/route.ts`; `backend/lib/template-adaptation.ts`; `backend/lib/template-storage.ts` only as needed; `backend/.env.example` and readiness docs; new `backend/lib/github-actions-client.ts`, `backend/lib/template-build-actions.ts`, and reconciliation/status route or scheduled task; plus `.github/workflows/build-template.yml` in the **separate private builder repository**.

**Security blockers:** ordinary hosted runner egress can expose private source; actual GitHub credential grants, billing/org Actions policy, private-source fetch model, production storage durability, and build output delivery isolation need owner verification. Do not pass provisioning credentials to Actions. A successful workflow/artifact is not trusted until OneVue verifies provenance and content.

**Complexity:** medium-high to high. The source/build pipeline is mature enough to reuse, but cross-system job orchestration, artifact transfer/provenance, crash recovery, private-source credentials and security testing are substantial new work.

**Safe to proceed to implementation?** Safe to proceed with Phase A and a prototype workflow design. Do **not** enable production execution until private-source egress, credential permissions, builder-repo policy, durable artifact storage, and async recovery are resolved and tested. Per the request, this audit stops here and makes no implementation changes.

---

### Official GitHub documentation consulted

- [Workflow dispatch REST API and permissions](https://docs.github.com/en/rest/actions/workflows)
- [Workflow runs, logs and cancellation](https://docs.github.com/en/rest/actions/workflow-runs)
- [Actions artifacts REST API](https://docs.github.com/en/rest/actions/artifacts)
- [GitHub Actions secure-use reference](https://docs.github.com/en/actions/reference/security/secure-use)
- [Actions limits and concurrency](https://docs.github.com/en/actions/reference/limits)
- [Hosted runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing)
- [Plan included usage](https://docs.github.com/en/billing/reference/product-usage-included)
- [Actions artifact retention settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)
