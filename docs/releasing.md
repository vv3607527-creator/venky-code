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
and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`; without them the installers still build but
the release updates nobody. When `TAURI_SIGNING_PRIVATE_KEY` is set, `release.yml`
requires `.sig` files for all six desktop targets before writing `latest.json` so a
partial build never silently drops a platform. The matching rotated Ed25519 minisign
public key is in `src-tauri/tauri.conf.json` and mirrored as `PUBKEY` in
`packages/npx/installer.mjs`.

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
CycloneDX inventory to Grype. Windows NSIS and updater archives are scanned as
files. Scanners can miss statically linked or bundled code. A successful inventory
does not guarantee every dependency was identified.

- `<asset>.cdx.json` contains the detected components.
- `*.findings.json` records package versions, advisory IDs, severities and fixes.
- `venky-npm.cdx.json` and `venky-rust.cdx.json` describe the desktop lockfiles.
  They include build dependencies and do not prove that a package ships.
- `SBOM-COVERAGE.json` and `SBOM-COVERAGE.md` include digests and scanner results.
  An empty or missing inventory is incomplete. An unpacked inventory without
  Rust metadata remains partial even if Grype can scan other components.

Review the coverage and findings before distribution. Vulnerability counts are
advisory. The native verification jobs must succeed for publication.

Keep Actions pinned by commit and Syft, Grype and cargo-auditable pinned by
version and SHA-256. Update each platform checksum with the version. Run
`npm run test:release` when changing the helpers.

## `npx venky`

`packages/npx` is the `venky` npm package: it downloads the latest release asset
(the updater file and its `.sig`), verifies the signature against the public key in
`tauri.conf.json` and installs it; on macOS it then runs the app with `--local-sign`.
The `npm` job in `release.yml` publishes it on tag runs with the release version, using
the repository secret `NPM_TOKEN` (an npm automation token); without it the job warns
and skips. If the update key is ever rotated, update `PUBKEY` in
`packages/npx/installer.mjs` (a test compares it with `tauri.conf.json`).

## Homebrew

The tap [vv3607527-creator/homebrew-venky](https://github.com/vv3607527-creator/homebrew-venky)
updates itself: every 3 hours it reads the latest release and its `.sha256` files and
commits the new version, so a release needs no step here and no secret in this
repository. To pick up a release sooner, run its `update` workflow by hand. Asset names
are part of the cask and formula, so renaming a macOS or Linux asset breaks the tap. See
[homebrew.md](homebrew.md).

## 1. Prepare the version

Work on `main` (or land your branch there first) with a clean, reviewed tree.

```sh
release_version=X.Y.Z
npm run release:version -- "$release_version"
```

This updates `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`,
`src-tauri/Cargo.toml`, the `venky` entry in `src-tauri/Cargo.lock`, and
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

## Distribution signing

Until platform certificates are configured, `release.yml` can publish clearly
labeled **preview / unsigned** releases:

- **macOS:** builds carry an ad-hoc signature and are not notarized. When
  `ALLOW_UNSIGNED_MACOS=true` is set in `release.yml`, `scripts/release/check-macos.sh`
  emits a `::warning::` and writes `PREVIEW / UNSIGNED (ad-hoc)` to the job
  summary instead of failing the publish gate. Once Developer ID credentials are
  configured, the check enforces a valid Developer ID signature, notarization
  ticket and Gatekeeper acceptance on each final DMG. Keep Gatekeeper enabled.
- **Windows:** unsigned by default (SmartScreen shows an unknown-publisher warning).
  When `WINDOWS_CERT_PFX` (base64 `.pfx`) and `WINDOWS_CERT_PASSWORD` are set,
  `scripts/release/build.mjs` signs the Windows binaries/installer with Authenticode
  (cleaning up the temporary `.pfx` afterward), and `check-windows.ps1` records
  the `Get-AuthenticodeSignature` status (`Signed` vs `NotSigned`) in the job summary.
- **Linux:** AppImages are unsigned by default (verified via `.sha256` checksums
  and Tauri minisign `.sig` files when `TAURI_SIGNING_PRIVATE_KEY` is configured).
- **Android:** when `ANDROID_KEYSTORE_*` secrets are absent, the `android` job
  builds `VENKY-Android-arm64.apk` with a generated debug/development key for
  preview sideloading only. Provide all four keystore secrets below for stable
  release signing and in-place upgrades.

To ship Developer ID signed and notarized macOS builds, add these repository
secrets (Settings → Secrets and variables → Actions):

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

Optional Windows Authenticode and Android release keystore secrets:

| Secret | Value |
| --- | --- |
| `WINDOWS_CERT_PFX` | Base64 of the Windows Authenticode `.pfx` certificate |
| `WINDOWS_CERT_PASSWORD` | Export password for `WINDOWS_CERT_PFX` |
| `ANDROID_KEYSTORE_BASE64` | Base64 of the Android release `.jks` / `.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | Password for the Android keystore |
| `ANDROID_KEY_ALIAS` | Key alias inside the Android keystore |
| `ANDROID_KEY_PASSWORD` | Password for the Android key alias |

## Sources

When this guide and the implementation disagree, trust the code:
[release workflow](../.github/workflows/release.yml),
[CI workflow](../.github/workflows/ci.yml),
[version setter](../scripts/release/set-version.mjs),
[build script](../scripts/release/build.mjs),
[shared targets](../scripts/release/common.mjs).
