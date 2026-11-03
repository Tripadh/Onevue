# Runtime Validation Report

**Generated**: 2026-11-03  
**Target**: `D:\company\Onevue`

## Summary

| Step | Status | Exit Code | Details |
|---|---|---:|---|
| Startup / browser probe | FAIL | n/a | Login rendered, but the browser reported `ReferenceError: getQrImageUrl is not defined` in `frontend/services/visiting-card.js:1323`. |
| Visiting Card integration suite | PASS | 0 | 25 tests passed; includes auth, draft saving, publishing, public snapshot, unpublishing, uploads, QR endpoint, and card ownership. |
| Frontend suite | PASS | 0 | 27 tests passed. |
| Frontend route contract suite | FAIL | 1 | 10 passed, 1 failed. The service export test fails on the same `getQrImageUrl` reference error. |
| Backend TypeScript check | PASS | 0 | `npx tsc --noEmit`. |
| Browser QR/export parity | UNVERIFIED | n/a | The frontend service initialization error blocked Studio/public/export flows. |

**Overall**: FAIL — the frontend runtime defect and failed route contract test prevent a successful end-to-end verification.

## Environment

- Docker: unavailable; `Get-Command docker` returned no command.
- Node.js: available; `v22.18.0`.
- Browser: the integrated Chromium browser loaded the local frontend and reported the runtime error above.
- Integration database: the Visiting Card integration suite ran against the configured database; Docker was not available.

## Test Evidence

| Check | Result |
|---|---|
| Generate PNG QR from the QR endpoint and decode with `jsQR` | Decoded URL exactly matched the supplied `https://onevue.id/card/test` payload. This confirms endpoint payload encoding, not QR parity across UI and exports. |
| Upload distinct logos to Card A and Card B | Both uploads returned HTTP 200. Card A retained `A-logo.png` and its original key after Card B received `B-logo.png`; each card had one separate asset reference. |
| Cross-user upload | Integration test 5.4 passed; another user's card was rejected. |
| Invalid upload | Invalid file fixture was rejected with HTTP 400. |
| Malformed QR URL | Saving a `javascript:` QR target returned HTTP 400 with “QR payload must use http or https.” |
| Unpublished card exposure | Integration tests confirmed the public-card endpoint returns HTTP 404 before publishing and after unpublishing. |
| Published snapshot integrity | Integration test 3.4 passed; editing the draft did not change the active published snapshot. |
| Editing, saving, publishing | Covered by passing Visiting Card integration tests, including save, publish, and specific-card flows. |
| Studio/public QR and PNG/PDF parity | Not verified: frontend service initialization fails before those flows can run. |

## Issues Found

| # | Severity | Description |
|---|---|---|
| 1 | High | `getQrImageUrl` is declared inside `uploadAsset` but referenced from the service's top-level export. Loading the service throws a `ReferenceError`, blocking Visiting Card UI flows and exports. |
| 2 | Medium | Studio QR gating checks `cardData.status === 'published'`; the card data uses `publicationStatus`. The QR eligibility check therefore does not match the card model. |

## Diff Review and File Count

The implementation report listed six relevant paths but reported seven changed files. The seventh relevant path is `backend/app/api/student/card/route.ts`, which adds saved QR target validation. The six listed paths plus that route make seven relevant implementation paths.

At the time of the verification diff review, Git reported 21 modified tracked paths and 12 untracked paths (33 paths total), including work outside the Visiting Card verification scope. This report is an additional verification artifact and does not change application source.

`git diff --check` completed successfully.
