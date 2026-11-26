# OneVue private builder staging package

This directory is a transfer package. It is not an enabled or configured GitHub repository. Create a new private repository owned by the platform team, then copy the contents of this directory (including `.github/`) to that repository's root. Do not copy workflows from application/source repositories.

## Repository controls before enabling Actions

1. Protect `main`: require reviewed pull requests, require CODEOWNERS review for `.github/workflows/**` and `scripts/**`, restrict direct pushes and administration, and prevent force pushes/deletion.
2. In Actions settings, allow only approved actions and require actions to be pinned to full commit SHAs. Keep `GITHUB_TOKEN` read-only. Permit only this central `workflow_dispatch` workflow for the backend integration.
3. Use ephemeral isolated runners, enforce concurrency and spend limits, and set an explicit network-egress policy. GitHub-hosted runners have outbound network access; this workflow does not provide network isolation.
4. Do not add production secrets, app credentials, or OneVue tokens to this repository or to the untrusted build job. The GitHub App is used by the backend to dispatch and inspect runs.
5. Require platform review for all builder changes, including action pin updates. Confirm the full-SHA pins against official action releases before updating them.

## GitHub App and backend configuration

Install a GitHub App only on the private builder repository. Grant repository **Actions: write** and **Contents: read**. Actions write is used to dispatch; run and artifact metadata are read through the Actions API. The backend's B1 public-source check remains separate and fails closed. Do not grant source repository access, administration, checks write, or contents write.

Set these backend environment variables in a staging environment:

```text
ONEVUE_ACTIONS_ENABLED=false
ONEVUE_BUILDER_REPOSITORY_OWNER=<private builder owner>
ONEVUE_BUILDER_REPOSITORY_NAME=<private builder repository>
ONEVUE_BUILDER_WORKFLOW_PATH=.github/workflows/build-template.yml
ONEVUE_BUILDER_WORKFLOW_REF=main
ONEVUE_GITHUB_APP_ID=<App ID>
ONEVUE_GITHUB_APP_INSTALLATION_ID=<installation ID>
ONEVUE_GITHUB_APP_PRIVATE_KEY=<private key; newlines may be escaped as \n>
ONEVUE_ACTIONS_API_TIMEOUT_MS=15000
```

Keep the feature flag false until branch protection, App installation and permissions, runner restrictions, review, and staging evidence are complete. Do not put real credentials in `.env.example` or commit them.

## Staging acceptance

Use a disposable public test repository with a committed npm lockfile and one supported shape (React + Vite or Create React App). Dispatch a known full commit SHA from the staging backend and verify the returned run ID, builder repository/workflow/ref, event, correlation title, and run attempt. In the runner log, check `Verified source checkout HEAD: <sha>` matches the requested commit. On success, inspect the final artifact's `manifest.json` and validate `checksums.sha256` against every `dist/` file.

Also verify private, inaccessible, or rate-limited source rejection; wrong SHA; malformed/missing lockfile; lifecycle scripts; build timeout; malformed/oversized output; symlinks; artifact expiry; and network timeout after dispatch (which must be treated as ambiguous and reconciled, not blindly retried). Confirm the source build receives no OneVue credential and no secrets. Record evidence and owner/date in the migration status before considering activation.

This package does not implement durable async job state, retry/reconciliation, artifact download/import, scanning, storage, or frontend polling. Those belong to later phases. No real GitHub repository or dispatch has been configured from this checkout.
