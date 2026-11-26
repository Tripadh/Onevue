# GitHub Actions build migration status

Updated: 2026-11-09

## Phase B1 controls — implemented

- GitHub source reads now use only `GITHUB_READ_TOKEN` or `ONEVUE_GITHUB_READ_TOKEN`. Provisioning credentials are not a fallback for repository ingestion.
- Source ingestion queries `GET /repos/{owner}/{repo}` and requires a boolean `private: false` before resolving a ref or downloading an archive. Private, inaccessible, unknown, rate-limited, and unavailable responses fail closed with structured error codes.
- API responses map the visibility and GitHub availability failures to explicit HTTP status codes.
- GitHub API responses are treated as untrusted: missing/non-boolean visibility and malformed JSON are rejected.

## Phase B1 controls — tested

- Focused ingestion tests cover public acceptance; private, missing, invalid, malformed, inaccessible, rate-limited, and unavailable rejection; verification-before-commit/archive ordering; approved token variable selection; provisioning-token exclusion; and credential redaction.
- Submission workflow tests cover public repository end-to-end regression behavior, private repository rejection even with a read token, and HTTP status/error-code mapping.
- The ten failures from the earlier workflow run came from fixtures that did not answer the new repository-metadata request, plus assertions that expected private-source reads to proceed. The shared GitHub fixture now returns repository visibility; route fixtures explicitly model public/private/error responses; private-source cases assert rejection before commit/archive requests. The stabilized workflow suite now passes.

## Configuration and production state

- **Configured:** No GitHub Actions App, private builder repository, source scanner, runner policy, or staging integration is configured in this checkout.
- **Production enabled:** No GitHub Actions provider is enabled. The existing OCI execution architecture and its existing fail-closed flag are unchanged.
- **Secret scanning:** Not implemented; remains a mandatory future gate.
- **GitHub Actions provider:** Disabled. Phase B2 now supplies a typed GitHub App Actions client and isolated builder staging package; this checkout has no verified external builder repository/App and has not dispatched a real run.

## Phase B2 — locally implemented, external setup and staging pending

- Added `lib/github-actions-client.ts`: feature flag defaults off; validates immutable source inputs and reuses B1 public-repository verification; creates short-lived RS256 App JWTs and installation tokens scoped to Actions write and Contents read; verifies the private builder repository and exact active workflow; dispatches only the configured workflow/ref; supports run provenance/status and artifact metadata reads; redacts credentials and classifies uncertain dispatch responses as ambiguous.
- Existing `lib/github-api-client.ts` is not reused: it is the provisioning client with fixed repository assumptions and a provisioning token. App JWT/install-token auth and Actions permissions are a separate trust boundary.
- Added `builder-staging/` for transfer to a separately administered private repository. Its central `workflow_dispatch` workflow checks out trusted scripts, accepts only the two supported React frameworks, verifies a public source and full commit SHA, clones that exact SHA, requires npm lockfiles, disables lifecycle scripts during install, caps static output, then validates/checksums it in a fresh runner job and emits a correlation manifest. Third-party actions are pinned by full commit SHA.
- No source-repository workflow is read or executed. No credential is passed to source build commands. The Actions client is not wired into the synchronous submission route; durable async job orchestration belongs to B3. The client lists artifact metadata only; download/import and storage belong to B4.
- Ordinary GitHub-hosted runners have network egress; this workflow does not claim network isolation. Keep secrets out of the untrusted job and require organization-level runner/network controls before production use.
- Environment keys are documented in `.env.example`; `ONEVUE_ACTIONS_ENABLED` remains `false`.

### External setup still required

1. Create a new private GitHub repository dedicated to the builder. Copy the contents of `builder-staging/` to its root, preserve `.github/workflows/build-template.yml`, and protect `main` with required reviews, restricted push/admin access, and CODEOWNERS review for workflow and script changes. Do not copy source-repository workflow files into the builder.
2. Restrict Actions to approved actions and require full-SHA pins. Permit only the central workflow and `workflow_dispatch`; review changes to the workflow/scripts, set concurrency/cost controls, and use isolated ephemeral runners with an explicit network-egress policy.
3. Register a GitHub App and install it only on that private builder repository. Grant repository Actions write and Contents read; use the private key, App ID, and installation ID as backend secrets. The backend additionally needs the existing B1 public-source read configuration only if source visibility verification requires authenticated rate-limit capacity; it does not use provisioning credentials.
4. Configure the `ONEVUE_*` variables from `.env.example` in a staging backend, with the private repository owner/name and protected workflow ref. Keep the feature flag false until review, permissions, branch protection, runner policy, and end-to-end staging evidence are recorded.
5. Stage a public test repository containing a supported lockfile and framework, dispatch a known commit, verify run identity/attempt and manifest checksums, then test private/unknown source rejection, malformed output, oversized output, timeout/ambiguous dispatch recovery, and least-privilege permissions. No such external staging was available or performed in this checkout.

### Phase B2 status

**B2 IMPLEMENTED LOCALLY — AWAITING PRIVATE REPOSITORY, APP CONFIGURATION, AND STAGING VERIFICATION.** It is not production-enabled. B3 async persistence/recovery, B4 artifact download/import, B5 frontend integration, B6 browser isolation, secret scanning, and real GitHub dispatch remain out of scope or pending.

## Temporary local staging dispatch harness

- `POST /api/admin/templates/staging/dispatch` and `GET /api/admin/templates/staging/status` are temporary admin-only endpoints for exercising the existing Actions client without changing the normal template submission flow. POST accepts exactly `repositoryUrl`, `sourceCommitSha` (40 hexadecimal characters), and `framework` (`react-vite` or `create-react-app`). It creates its own staging/job/submission/template/attempt IDs; clients cannot choose a repository owner, builder, workflow, ref, command, or IDs.
- Both endpoints require `ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED=true`, `ONEVUE_ACTIONS_ENABLED=true`, valid Actions configuration, and `NODE_ENV` other than `production`. Both default off. Auth is restricted to `admin` and `super_admin`; an in-memory per-admin rate limit is applied. Request bodies are capped at 4 KiB. The status endpoint requires the run ID and original source fields returned by POST, verifies run provenance, and checks for the expected unexpired artifact metadata after success.
- Required B2 configuration names are `ONEVUE_ACTIONS_ENABLED`, `ONEVUE_BUILDER_REPOSITORY_OWNER`, `ONEVUE_BUILDER_REPOSITORY_NAME`, `ONEVUE_BUILDER_WORKFLOW_PATH`, `ONEVUE_BUILDER_WORKFLOW_REF`, `ONEVUE_GITHUB_APP_ID`, `ONEVUE_GITHUB_APP_INSTALLATION_ID`, `ONEVUE_GITHUB_APP_PRIVATE_KEY`, and `ONEVUE_ACTIONS_API_TIMEOUT_MS`. The extra temporary gate is `ONEVUE_ACTIONS_STAGING_HARNESS_ENABLED`. Keep all of these in an isolated local/staging environment; do not set the harness gate or Actions provider flag in production.
- Source visibility and commit resolution for this harness are anonymous and public-only; it does not fall back to legacy GitHub read/provisioning credentials. The Actions client receives only validated source identity and fixed backend configuration.
- Local use: configure the private builder and a rotated least-privilege GitHub App in a non-production backend; set both flags true there; start the backend in development mode. Send a POST to `/api/admin/templates/staging/dispatch` with an admin session and JSON `{"repositoryUrl":"https://github.com/OWNER/REPO","sourceCommitSha":"<40-character-commit-sha>","framework":"react-vite"}`. A queued/running response includes `runId`, GitHub `htmlUrl`, and `statusUrl`; inspect the run at `htmlUrl` and poll `statusUrl` with the same admin session. `COMPLETED` requires a verified successful run and the expected unexpired artifact metadata. A 204 dispatch response without a run ID returns `DISPATCHED` without a poll URL; no run ID is invented. Failed/cancelled runs remain explicit states. Disable by setting both flags false or removing them; production mode always disables the harness.
- Request example (use a non-production admin session; never put GitHub App credentials in this request):

  ```http
  POST /api/admin/templates/staging/dispatch
  Authorization: Bearer <admin-session-token>
  Content-Type: application/json

  {"repositoryUrl":"https://github.com/OWNER/REPO","sourceCommitSha":"<40-character-commit-sha>","framework":"react-vite"}
  ```

  Poll the returned `statusUrl` with the same admin session using `GET`. The URL includes the run ID and validated public source correlation fields.
- This remains a temporary synchronous dispatch-and-first-verification harness, not B3: it has no durable job record, deduplication, recovery or retry reconciliation. Its status endpoint polls a specific run reference and is rate-limited in process memory, so it is not a multi-instance job service. It does not download/import artifacts or verify their contents (B4). A GitHub-hosted runner has outbound network access; no network isolation is claimed. Mocked tests do not verify actual GitHub execution.

## Not implemented or not verified

The asynchronous MongoDB job state machine, externally provisioned private builder repository, secure artifact importer, and frontend polling/cancel/retry integration are not deployed by this change. The local staging workflow/client are not wired into the synchronous submission route. The existing synchronous OCI pipeline remains in place. No Actions execution flag is enabled, and no production build provider is activated.

The required builder repository and organization configuration are external to this checkout. This environment has no verified GitHub App installation, Actions write/read permissions, trusted workflow, runner network-egress policy, or staging repository. The source-secret scanner is also not configured as a mandatory ingestion gate. Those are go/no-go requirements; do not enable a hosted build provider until each is implemented and tested.

Published template isolation also remains unverified. Serving submitted JavaScript from the application origin would allow it to reach same-origin browser data. Deployment must use a separate origin with appropriate cookie, CSP, and sandbox controls before publication can be enabled.

## Required next gates

1. Create and harden the dedicated private builder repository; pin every third-party action to a full commit SHA and keep OneVue credentials out of the untrusted build job.
2. Configure a least-privilege GitHub App and confirm required organization plan, runner, timeout, concurrency, cost, and network-egress controls.
3. Add durable async job persistence, atomic claims/leases/recovery, audited dispatch and reconciliation, and a centrally fixed workflow reference.
4. Add a maintained secret scanner and secure artifact extraction/provenance verification before storage or catalog mutation.
5. Add frontend status recovery and verify isolated-origin template delivery.
6. Run adversarial staging tests and record evidence for every gate before any production feature flag can be enabled.

## Verification notes — Phase B1 stabilization

- `node --test tests/github_ingestion.test.js`: **34 passed, 0 failed**.
- `node --test tests/template_submission_workflow.test.js`: **64 passed, 0 failed** (includes admin submission route error mapping).
- The route error-mapping test verifies 422 for private/unknown visibility, 429 for rate limiting, and 503 for GitHub API unavailability; each mock asserts no commit or archive request follows a failed visibility check.
- Related tests (`admin_integration`, `template_build`, `template_build_isolation`, `template_lifecycle`, `template_storage`): **55 passed, 3 failed**. Two build tests assert POSIX slash suffixes against Windows paths. The symlink validation test is blocked by sandbox `EPERM` creating a symlink. These are platform/environment limitations and unrelated to the B1 source policy.
- Frontend `npm test`: **32 passed, 0 failed**. This is the current script result; the earlier recorded baseline was 19/0 with a different test set.
- `npx tsc --noEmit`: **passed** (exit 0).
- Focused ESLint on `github-ingestion.ts`, `template-submission.ts`, and the submit route: **failed with 42 existing `@typescript-eslint/no-explicit-any` errors**. No new `any` usage was added for B1. The unused `validateCommitSha` import in `template-submission.ts` was removed.
- `git diff --check`: **passed** (only existing LF/CRLF warnings were printed).
- Full backend `node --test tests/*.test.js`: **started but did not complete**. Integration suites attempted the configured remote MongoDB SRV and reported `querySrv ETIMEOUT`; dependent suites were cancelled. The run was stopped after repeated external timeouts, so there is no complete full-suite aggregate to report.
- Previous focused baseline: backend **160 passed / 19 failed**, frontend **19 passed / 0 failed**. The prior post-change workflow result (**86/10**) is superseded by the stabilized workflow run (**64/0**). The earlier focused baseline already contained Windows filesystem and sandbox-related failures.
