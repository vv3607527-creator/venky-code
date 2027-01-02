# Releasing VENKY Code

VENKY Code releases are GitHub Releases on
[vv3607527-creator/venky-code](https://github.com/vv3607527-creator/venky-code/releases). There
are no private servers: pushing a `vX.Y.Z` tag runs
[`.github/workflows/release.yml`](../.github/workflows/release.yml), which builds
the desktop installers on GitHub-hosted runners and attaches them to a
release whose notes come from `releases/X.Y.Z.md`.

Instructions for agents: a request to write or review release instructions does
not authorize a release. Ship only what the user asked for, and preserve their
uncommitted work.

## Release assets

| Target | Runner / Rust target | Asset |
| --- | --- | --- |
| `darwin-aarch64` | `macos-15` / `aarch64-apple-darwin` | `VENKY-macOS-arm64.dmg` |
| `darwin-x86_64` | `macos-15-intel` / `x86_64-apple-darwin` | `VENKY-macOS-x64.dmg` |
| `windows-x86_64` | `windows-2022` / `x86_64-pc-windows-msvc` | `VENKY-Windows-x64-setup.exe` |
| `windows-aarch64` | `windows-11-arm` / `aarch64-pc-windows-msvc` | `VENKY-Windows-arm64-setup.exe` |
| `linux-x86_64` | `ubuntu-22.04` / `x86_64-unknown-linux-gnu` | `VENKY-Linux-x86_64.AppImage` |
| `linux-aarch64` | `ubuntu-24.04-arm` / `aarch64-unknown-linux-gnu` | `VENKY-Linux-aarch64.AppImage` |
| `android-arm64` | `ubuntu-24.04` / Android `arm64-v8a` | `VENKY-Android-arm64.apk` |

Each asset has a `NAME.sha256` file beside it (`sha256sum` format). Asset names
do not contain the version, so
`https://github.com/vv3607527-creator/venky-code/releases/latest/download/<asset>`
always serves the newest build. The Intel Mac build runs natively on
`macos-15-intel` because `build.mjs` refuses to cross-build. The Android ARM64
companion APK (`ai.venky.mobile`) is built by the `android` job in `release.yml`
and attached alongside the six desktop installers; there is no demo mode on mobile.

## Automatic updates

Installed desktop copies update themselves from GitHub Releases with Tauri's
updater (`src/app-updates.ts` with `DESKTOP_UPDATES_ENABLED = true`,
`updater:default` in `src-tauri/capabilities/default.json`, and `plugins.updater`
in `src-tauri/tauri.conf.json`). Each release also carries:

- `VENKY-macOS-arm64.app.tar.gz`, `VENKY-macOS-x64.app.tar.gz` and a `.sig` for each platform's update file
  (Windows and Linux update from their installer and AppImage), signed with the
  update key;
- `latest.json`, written by `scripts/release/updater-manifest.mjs`, naming the version,
  notes and each platform's file and signature.

Settings → About → Updates is Automatic (install when idle and no agent works), Notify
me (check, then ask with Install and restart / Later in the header) or Off; the old
`on`/`off` preference maps to Automatic/Off. On Linux a run without `APPIMAGE` (an
unpacked AppImage or a package) is never installed over: `app_update_install_supported`
returns false and the app only reports new versions.

The app reads `releases/latest/download/latest.json`, so publishing a release is what
ships the update. Signing needs two repository secrets, `TAURI_SIGNING_PRIVATE_KEY`
and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. In production tag runs (`release.yml`,
`0.3.54+`), missing updater secrets, missing `.sig` files, or a failure to generate
`latest.json` **fails closed** instead of silently publishing an un-updatable release.
The matching rotated Ed25519 minisign public key is in `src-tauri/tauri.conf.json`
and mirrored as `PUBKEY` in `packages/npx/installer.mjs`.

**Keep the private key safe.** Installed apps accept only updates signed by it. If it
is lost, existing installs can no longer update and people must reinstall a build with
a new key; if it leaks, rotate it the same way (as done for this fork's release key).
The maintainer's copy lives outside the repository (never commit it). Update
downloads need the release to be publicly readable, so automatic updates work against
the public repository's published releases.

## SBOMs and scan coverage

The Release workflow checks the final installer assets on fresh GitHub-hosted runners.
Windows jobs verify the native executable and a responsive window, run the NSIS
uninstaller and check removal of the executables and user registration. Linux jobs
run the AppImage under Xvfb using its extract-and-run mode and verify a visible
window belonging to the packaged executable.

Linux and macOS CI builds use cargo-auditable to embed Rust dependency metadata.
Each native job checks the final asset checksum and runs Syft on the mounted
application inside the read-only DMG or on the extracted AppImage filesystem.
The central `sbom` job checks the asset digest again before passing the resulting
CycloneDX inventory to Grype, and (starting in the `0.3.54` candidate PR) also
depends on `android` to scan `VENKY-Android-arm64.apk` and fails closed on SBOM
errors (no `continue-on-error: true`). Windows NSIS and updater archives are scanned
as files. Scanners can miss statically linked or bundled code. A successful inventory
does not guarantee every dependency was identified.

- `<asset>.cdx.json` contains the detected components.
- `*.findings.json` records package versions, advisory IDs, severities and fixes.
- `venky-npm.cdx.json` and `venky-rust.cdx.json` describe the desktop lockfiles.
  They include build dependencies and do not prove that a package ships.
- `SBOM-COVERAGE.json` and `SBOM-COVERAGE.md` include digests, scanner results, and
  npm coverage status for `mobile/`, `website/`, `relay/`, and `packages/npx/`.
  An empty or missing inventory is incomplete. An unpacked inventory without
  Rust metadata remains partial even if Grype can scan other components.

Review the coverage and findings before distribution. Vulnerability counts are
advisory. The native verification jobs must succeed for publication.

Keep Actions pinned by commit and Syft, Grype and cargo-auditable pinned by
version and SHA-256. Update each platform checksum with the version. Run
`npm run test:release` when changing the helpers.

## `npx venky-code` (pending npm publication)

`packages/npx` is the **`venky-code`** npm package (renamed from `venky` in the
`0.3.54` PR because `venky` is already owned by an unrelated maintainer on npm).
**It is not yet published or operational** until `NPM_TOKEN` (or npm OIDC trusted
publishing via `NPM_TRUSTED_PUBLISHING=true`) is configured and the package is
published.

When published, it downloads the latest release asset (the updater file and its
`.sig`), enforces a streaming download size cap, verifies the minisign signature
against the public key in `tauri.conf.json` (plus the `.sha256` sidecar when
present), and installs it; on macOS it then runs the app with `--local-sign`.
The `npm` job in `release.yml` checks `secrets.NPM_TOKEN` explicitly (fixing the
`v0.3.53` bug where `actions/setup-node` injected a placeholder `NODE_AUTH_TOKEN`
that bypassed the skip guard and triggered a 404 publish attempt with a provenance
log entry) and fails closed on production tags if publishing credentials are absent.
If the update key is ever rotated, update `PUBKEY` in `packages/npx/installer.mjs`
(a test compares it with `tauri.conf.json`).

## Homebrew

The tap [vv3607527-creator/homebrew-venky](https://github.com/vv3607527-creator/homebrew-venky)
updates itself: every 3 hours it reads the latest release and its `.sha256` files and
commits the new version. When `HOMEBREW_TAP_TOKEN` is configured in this repository,
`release.yml` also sends a `venky-release` `repository_dispatch` after `publish` so
the tap updates immediately (otherwise it warns without failing `publish` and the
3-hour cron picks up the release). Asset names are part of the cask and formula, so
renaming a macOS or Linux asset breaks the tap. See [homebrew.md](homebrew.md).

## 1. Prepare the version

Work on `main` (or land your branch there first) with a clean, reviewed tree.

```sh
release_version=X.Y.Z
npm run release:version -- "$release_version"
```

This updates `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`,
`src-tauri/Cargo.toml`, the `venky` entry in `src-tauri/Cargo.lock`,
`packages/npx/package.json`, `mobile/package.json`, `mobile/app.json`, and
records today's date in `website/src/data/release-dates.json` (the website's
`/changelog` uses it). Versions are plain numeric SemVer; prerelease suffixes
are rejected.

Write `releases/X.Y.Z.md` with the user-facing changes and known limitations.
The release workflow appends an "Installing" section with the platform-specific
instructions, so do not repeat those.

## 2. Check

Run what CI runs, plus the browser suites for any UI change:

```sh
npm run build          # typecheck + frontend bundle (tests read dist/)
npm test
npm run test:release
cargo test --manifest-path src-tauri/Cargo.toml
npx playwright test    # or a focused subset; see AGENTS.md
```

## 3. Tag and push

```sh
git add -A package.json package-lock.json src-tauri/tauri.conf.json src-tauri/Cargo.toml \
  src-tauri/Cargo.lock website/src/data/release-dates.json "releases/$release_version.md"
git commit -m "chore: release $release_version"
git tag "v$release_version"
git push origin main "v$release_version"
```

The workflow refuses a tag that does not match the version in
`tauri.conf.json`, and a missing or empty `releases/X.Y.Z.md`. Never move a
published tag; fix problems in a higher version.

To try the build without publishing, run the workflow manually (Actions →
Release → Run workflow) and leave **publish** unchecked: the installers are kept
as workflow artifacts for 14 days. Checking **publish** on a manual run creates
the release and the `vX.Y.Z` tag at the selected commit.

## 4. Watch and verify

```sh
gh run list --workflow release.yml --limit 5
gh run watch RUN_ID
gh release view "v$release_version"
```

The Windows and Linux jobs install or launch the packaged app on the runner and
check that it stays alive (`scripts/release/ci-startup-smoke.mjs`). That proves
only that it did not exit; it does not prove the window rendered. Before calling
a release stable, try each installer on a real machine and note which platforms
were not tested (see [platform support](platform-support.md)).

If a build fails after the tag was pushed, fix it on `main`, bump to the next
patch version, and tag again. If only the publish job failed, re-run it from the
Actions page; the build artifacts are reused.

## Local builds

On each native OS, after `npm ci`:

```sh
npm run release:build            # builds the host's target
# or: node scripts/release/build.mjs darwin-aarch64|darwin-x86_64|windows-x86_64|windows-aarch64|linux-x86_64|linux-aarch64
```

The script checks that all version files agree, runs `tauri build` for the
target, verifies the macOS signature and disk image, and copies the installer to
`release/X.Y.Z/<asset>` with its `.sha256`. It uploads nothing. On macOS, set
`CI=true` to skip the DMG Finder styling step, which needs Automation access.
For a quick unpackaged build, `npm run tauri build` is enough.

On Linux it also needs `mksquashfs` (`squashfs-tools`). The script rebuilds the
finished AppImage without the Wayland libraries linuxdeploy copied from the
Ubuntu 22.04 build host: those older copies stop newer Mesa EGL stacks from
loading and leave WebKit's web process with a blank window (Tauri issue #15665).
In `apprun-hooks/linuxdeploy-plugin-gtk.sh`, it rewrites the legacy forced line
`export GDK_BACKEND=x11` to `export GDK_BACKEND="${GDK_BACKEND:-x11}"` so users
can choose Wayland, allows Tauri CLI 2.12's commented-out hook (with active
`export GTK_DATA_PREFIX="$APPDIR"`) unchanged, and fails the build if the hook
is missing or sets an unrecognized `GDK_BACKEND`.
The image keeps its runtime and is signed again after the rebuild when update
signing is configured, so publish the asset `build.mjs` produces rather than the
raw `tauri build` output.

## Distribution signing and workflows

Starting in the `0.3.54` candidate PR, production releases and unsigned QA previews
are strictly separated:

- **Production release (`.github/workflows/release.yml`):** fails closed in `prepare`
  if any required secret or variable is missing: `APPLE_CERTIFICATE`,
  `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_API_KEY`,
  `APPLE_API_ISSUER`, `APPLE_API_PRIVATE_KEY`, `WINDOWS_CERT_PFX`,
  `WINDOWS_CERT_PASSWORD`, `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `TAURI_SIGNING_PRIVATE_KEY`,
  `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, `VENKYCODE_RELAY_URL`,
  `VENKYCODE_GITHUB_CLIENT_ID`, and `NPM_TOKEN` (unless `NPM_TRUSTED_PUBLISHING=true`).
  `QA_DISTRIBUTION_DETAILS=true` is enabled for macOS verification, `https://timestamp.digicert.com`
  is used for Windows Authenticode timestamps, and `sbom` scans the Android APK too.
  (The earlier published `v0.3.53` preview release predates these hard gates.)
- **Manual QA preview (`.github/workflows/preview.yml`):** `workflow_dispatch` only.
  Builds unsigned/ad-hoc desktop installers and `VENKY-Android-arm64-development.apk`
  with explicit `VENKY_ALLOW_UNSIGNED=true` / `ALLOW_UNSIGNED_MACOS=true`, retains
  artifacts for 5 days, and **never** creates a GitHub Release, writes `latest.json`,
  or publishes to npm.
- **Manual Connect/web deploy (`.github/workflows/deploy-connect.yml`):**
  `workflow_dispatch` only. Deploys `relay/` (`venky-relay`), `mobile/pwa/`
  (`venky-connect`), and/or `website/` (Vercel CLI) when owner credentials are
  configured (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `VERCEL_TOKEN`,
  `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`). Fails closed when a selected target lacks
  its required secrets.

Per-platform signing behavior:

- **macOS:** production `release.yml` enforces Developer ID signature, notarization
  ticket, and Gatekeeper acceptance (`QA_DISTRIBUTION_DETAILS=true`). Ad-hoc signing
  is permitted only in `preview.yml` (`ALLOW_UNSIGNED_MACOS=true`). Keep Gatekeeper
  enabled.
- **Windows:** production `release.yml` requires `WINDOWS_CERT_PFX` (base64 `.pfx`)
  and `WINDOWS_CERT_PASSWORD`; `check-windows.ps1` fails on `NotSigned` outside
  explicit preview mode. `preview.yml` emits unsigned installers.
- **Linux:** AppImages are checksum-verified via `.sha256` and minisign-signed via
  `.sig` when `TAURI_SIGNING_PRIVATE_KEY` is configured (no GPG/cosign signing yet).
- **Android:** generate a permanent PKCS12 release keystore locally on your own
  machine using `scripts/release/init-android-keystore.sh` (interactive, `umask 077`,
  never commits the keystore, prints SHA-256 fingerprint and `gh secret set` commands).
  Production `release.yml` requires all four `ANDROID_KEYSTORE_*` secrets; `preview.yml`
  emits debug-signed `VENKY-Android-arm64-development.apk`.

Required macOS Developer ID and notarization secrets (Settings → Secrets and variables → Actions):

| Secret | Value |
| --- | --- |
| `APPLE_CERTIFICATE` | Base64 of the Developer ID Application `.p12` |
| `APPLE_CERTIFICATE_PASSWORD` | Its export password |
| `APPLE_SIGNING_IDENTITY` | `Developer ID Application: Name (TEAMID)` |
| `APPLE_API_KEY` | App Store Connect API key ID |
| `APPLE_API_ISSUER` | Its issuer ID |
| `APPLE_API_PRIVATE_KEY` | Contents of the `AuthKey_*.p8` file |

When `APPLE_CERTIFICATE` is set, `scripts/release/ci-apple.mjs` imports it into
a temporary keychain (restoring the previous keychain search list on cleanup),
and `build.mjs` requires notarization credentials and checks the result with
`stapler` and `spctl`. Locally, export `APPLE_SIGNING_IDENTITY` plus either
`APPLE_API_KEY`, `APPLE_API_ISSUER` and `APPLE_API_KEY_PATH`, or `APPLE_ID`,
`APPLE_PASSWORD` and `APPLE_TEAM_ID`.

Required Windows Authenticode, Android release keystore, and optional Homebrew secrets:

| Secret | Value |
| --- | --- |
| `WINDOWS_CERT_PFX` | Base64 of the Windows Authenticode `.pfx` certificate |
| `WINDOWS_CERT_PASSWORD` | Export password for `WINDOWS_CERT_PFX` |
| `ANDROID_KEYSTORE_BASE64` | Base64 of the Android release `.jks` / `.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | Password for the Android keystore |
| `ANDROID_KEY_ALIAS` | Key alias inside the Android keystore |
| `ANDROID_KEY_PASSWORD` | Password for the Android key alias |
| `HOMEBREW_TAP_TOKEN` | Optional PAT to send `venky-release` dispatch to `homebrew-venky` |

## Sources

When this guide and the implementation disagree, trust the code:
[release workflow](../.github/workflows/release.yml),
[preview workflow](../.github/workflows/preview.yml),
[deploy-connect workflow](../.github/workflows/deploy-connect.yml),
[CI workflow](../.github/workflows/ci.yml),
[version setter](../scripts/release/set-version.mjs),
[build script](../scripts/release/build.mjs),
[Android keystore helper](../scripts/release/init-android-keystore.sh),
[shared targets](../scripts/release/common.mjs).
