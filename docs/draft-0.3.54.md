# UNRELEASED / DRAFT — Production readiness, strict release gates, iPadOS config, and Connect hardening (0.3.54)

> **Status: UNRELEASED / DRAFT.** Stored at `docs/draft-0.3.54.md` (outside `releases/*.md`) so
> `tests/release-dates.test.mjs` and `website/src/lib/changelog.ts` do not treat it as a published
> release. Move it to `releases/0.3.54.md` only after running `npm run release:version 0.3.54` and
> passing all production release gates. Previous published preview release:
> [`v0.3.53`](https://github.com/vv3607527-creator/venky-code/releases/tag/v0.3.53) (`47ad804`).

## Planned changes (in `0.3.54` candidate PR)

### Release gates, packaging, and CI
- **Fail-closed production releases (`.github/workflows/release.yml`):** preflight checks require all signing secrets (`APPLE_*`, `WINDOWS_CERT_PFX`/`WINDOWS_CERT_PASSWORD`, `ANDROID_KEYSTORE_*`), `TAURI_SIGNING_PRIVATE_KEY*`, `VENKYCODE_RELAY_URL`, `VENKYCODE_GITHUB_CLIENT_ID`, and `NPM_TOKEN` (unless `NPM_TRUSTED_PUBLISHING=true`). Removes default unsigned/ad-hoc macOS and debug-key Android fallbacks, requires `latest.json` and all `.sig` files, uses `https://timestamp.digicert.com`, enables `QA_DISTRIBUTION_DETAILS=true`, scans `VENKY-Android-arm64.apk` in the blocking `sbom` job, and adds optional `venky-release` dispatch when `HOMEBREW_TAP_TOKEN` is set.
- **Separated manual workflows:** `.github/workflows/preview.yml` (manual unsigned/ad-hoc QA builds + `VENKY-Android-arm64-development.apk`, never publishes a release or npm package) and `.github/workflows/deploy-connect.yml` (manual `relay/`, `mobile/pwa/`, and `website/` deploys).
- **npm installer renamed to `venky-code` (`packages/npx/`):** `venky` is already owned by an unrelated maintainer on npm. Adds streaming download size cap, `.sha256` verification alongside minisign `.sig`, and fixes the `setup-node` placeholder `NODE_AUTH_TOKEN` bug from `v0.3.53`. **Status: pending npm publication — not yet operational.**
- **Android keystore generator:** interactive local script `scripts/release/init-android-keystore.sh` (`umask 077`, never commits keystores).
- **Version sync & CI audit:** `scripts/release/set-version.mjs` syncs `mobile/package.json`, `mobile/app.json`, and `packages/npx/package.json`; `.github/workflows/ci.yml` adds automatic `npm audit --audit-level=high` across root, `relay/`, `mobile/`, and `website/`.

### Desktop core
- **Account deletion (`remote_delete_account`):** deletes the Connect relay account and revokes all devices, verifies `{ ok: true }`, and wipes local `connect-secrets.json`.
- **Restart reconciliation notice:** startup recovery records interrupted background work (tools, subagents, team workers) so agents know what died after a restart.
- **Startup stop cancellation:** per-session cancellation handle allows `stop_session` to cancel launches before `state.agents` registration and clean up child process groups.
- **Sidebar `failed` status ring/indicator:** derives explicit `failed` state from runtime status alongside Active, Needs review, and Completed.
- **Cross-thread search UI (`search_tasks`):** parameterized SQLite search across visible threads wired as a Threads mode in the inspector Search tab (default Files search unchanged).

### Connect relay, web companion, and mobile
- **Relay (`relay/`):** adds `GET /health`, clears in-memory rate buckets on `DELETE /v1/account`, and tightens token `gen` validation to non-negative integers.
- **Desktop Connect URL validation (`src-tauri/src/remote/config.rs`):** enforces `https://host[:port]` without unexpected path, query, or fragment.
- **Web companion (`mobile/pwa/`):** adds `wrangler.jsonc` (`venky-connect`), `GET /connect/api/health`, `POST /connect/api/account/delete`, `Content-Type` media-type parsing and streaming body cap, maskable icon + web-app meta tags, and client support for streaming events, approvals/questions, `task.start`, and Delete account.
- **Native iPadOS & tablet config (`mobile/`):** sets `supportsTablet: true`, adds responsive tablet split view, validates OAuth `clientId` charset, aligns Support URL to `https://venky-code.vercel.app/support`, and replaces developer-only unconfigured sign-in hints with end-user copy.

### Website, security, and docs
- **Vercel routing (`vercel.json`):** routes `venky-code.vercel.app` builds to `website/dist` (instead of the desktop Vite shell).
- **Content & attribution fixes:** removes stale demo-mode copy from `website/src/pages/support.astro`, repoints download links to `vv3607527-creator/venky-code`, replaces the legacy PandaCode demo mobile preview image, updates `AGENTS.md` (PandaCode License, schema `user_version` 31 `remote_cursors`, `ai.venky.mobile` IDs, demo removal), and aligns App Store / Google Play metadata, export compliance, Guideline 4.8 notes, and screenshot disqualification lists.

## Remaining owner-only blockers before tagging `v0.3.54`

- Configure GitHub Actions signing secrets: `APPLE_*`, `WINDOWS_CERT_PFX`, `WINDOWS_CERT_PASSWORD`, and `ANDROID_KEYSTORE_*` (via `scripts/release/init-android-keystore.sh`).
- Configure `NPM_TOKEN` (or npm OIDC trusted publishing) and verify `npx venky-code` after publishing.
- Create GitHub OAuth App (Device Flow), deploy `relay/` (`venky-relay`) and optionally `mobile/pwa/` (`venky-connect`), verify `GET /health` (`200`) and `DELETE /v1/account` (`401`), and set `VENKYCODE_RELAY_URL` / `VENKYCODE_GITHUB_CLIENT_ID`.
- Redeploy `https://venky-code.vercel.app` from root `vercel.json` and confirm `/privacy` and `/support#delete` return HTTP 200.
- Apple App Store: enroll/confirm Developer Program, run `eas init`, populate `ascAppId` / `appleTeamId`, set `EXPO_PUBLIC_VENKYCODE_*`, provision live isolated test GitHub account + paired desktop, recapture **all** screenshots (including **iPad 13"** for `supportsTablet: true`) and replace `live-activity-lock-screen.png`, fill `[OWNER REQUIRED]` contact fields in `docs/app-store/metadata.md`, and verify ANSSI/France + BIS export compliance with counsel.
- Google Play: supply release keystore, service account key, live reviewer account/desktop, regenerated 1024 × 500 feature graphic, and complete the **12-tester / 14-day closed test**.
- Complete physical device QA (Windows 11 x64/ARM64, Vivo T1 5G, ARM64 tablet, iPhone/iPad standalone PWA, Fedora/Debian bare metal) and interactive Apple Silicon Xcode simulator checks.

## Attribution

This is a fork of [PandaCode](https://github.com/aicodeking/pandacode), distributed under the MIT-based [PandaCode License](../LICENSE). Copyright (c) 2026 PandaCode contributors.
