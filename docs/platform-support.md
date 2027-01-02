# Desktop platform support

## Phase 7 current readiness (updated 2 January 2027 UTC)

Integrated `0.3.54-RC` candidate ([Draft PR #8](https://github.com/vv3607527-creator/venky-code/pull/8), `codex/phase7-integrated-0.3.54-rc`, **`8c2823fbabbeeecd5ad305a890afd251a0ac99e7`**, unmerged off `main` `47ad804` / `v0.3.53`). All six desktop packages and one Android ARM64 APK were freshly built on attempt 1 and independently verified by `verify-development` in [run 53279649401](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401) (5-day retention, expiring **`2027-01-07T09:43:57Z–09:54:32Z`**; supersedes `52510976529` expiring `2027-01-03T11:34:26Z–11:52:38Z`). Competing `qa-development` run [`53250020501`](https://github.com/vv3607527-creator/venky-code/actions/runs/53250020501) (`6978870`) is a `0.3.53` baseline and **not** `0.3.54-RC`. [Exact checksums, URLs, and full report](qa-phase7.md) · [Superseded `4b3cbf2` table](qa-phase7.md#fresh-77-0354-rc-qa-packages-run-52510976529-verify-development-pass) · [Baseline PR #7 table](qa-phase7.md#4-fresh-phase-7-qa-packages-77-verified) · [Manual isolation kit](qa-phase7-manual.md) · [Security audit](qa-security.md).

| Platform | `0.3.54-RC` package (`53279649401`, `8c2823f`) | Functional evidence and remaining limit |
| --- | --- | --- |
| Windows x64 (`windows-2022`) | PASS unsigned NSIS (`NotSigned`), verified `MZ` header | `windows-pty` ([`53279673979`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279673979), `1/1` + `3/3`) & prior PR #9 foreground workspace (`52559375484`) passed on disposable hosts; existing Windows 11 x64 laptop (reported `0.3.52`, updater pointing to `aicodeking/pandacode`) untouched. Physical laptop QA blocked. |
| Windows 11 ARM64 (`windows-11-arm`) | PASS unsigned NSIS (`NotSigned`), verified `MZ` header | `windows-pty` ([`53279673979`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279673979), `1/1` + `3/3`) & prior PR #9 loopback WebView2 (`52559375484`) passed. Hosted foreground keyboard remained blocked (`WWAHost` owns session 2 focus queue). Physical ARM64 keyboard QA blocked. |
| Linux x64 (`ubuntu-22.04`) | PASS unsigned AppImage (ELF x86-64) | Prior native X11/Xvfb workspace & Git checks passed; `glib@0.18.5` medium advisory (`GHSA-wrw7-89jp-8q8g` / `RUSTSEC-2024-0429`; **no compatible `glib 0.18.x` / `webkit2gtk 2.x` fix**, only via semver-major `tauri@2.13.x` / `webkit2gtk ^3` / `glib ^0.22` bump breaking `Cargo.toml:66-68`). Bare-metal desktop/Wayland/portals untested. |
| Linux ARM64 (`ubuntu-24.04-arm`) | PASS unsigned AppImage (ELF AArch64) | Prior native X11/Xvfb workspace & Git checks passed; same `glib@0.18.5` medium finding (zero `VariantStrIter` in `src-tauri/src/`). Bare-metal desktop/Wayland/portals untested. |
| macOS Intel (`macos-15-intel`) | **ON HOLD** ad-hoc DMG (`TeamIdentifier=not set`, `TEST-ONLY`) | `Developer ID=no`, `stapled ticket=no`, `Gatekeeper=rejected`, and `syspolicy_check` reported fatal `Internal Xprotect Error` (no file named). Pending Developer ID signing, notarization, or Apple diagnostic review. |
| macOS Apple Silicon (`macos-15`) | **ON HOLD** ad-hoc DMG (`TeamIdentifier=not set`, `TEST-ONLY`) | Same `Internal Xprotect Error` hold. `native-mac26` ([`53279687680`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279687680)): **`1,435 passed; 0 failed; 61 ignored`**. **3 of 4** Xcode 27 simulator cases passed across Dec 30 runs (`live_duo_taps` `52565915163`, `live_duo_folds` `52699178762` Open `3.52 s` / Closed `2.20 s` `< 4 s`, `live_booted` `52699118209`); `live_agent_loop_sees_points_and_acts` remains open (no Rust code bug on `8c2823f` — shell probe in `53084077418` hit identical `AXe 2.4.1` `Error: Input stopped.` outside Rust). |
| Android ARM64 (`ai.venky.mobile`) | PASS APK v2 (`CN=Android Debug`, `arm64-v8a`), 0 legacy demo markers | `android-both` ([`53279660911`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279660911), attempt 1) passed API 33 phone (`1080×1920`) and API 35 tablet (`1600×2560`, `expo@58.1.5` + `supportsTablet: true`) with `mobile-no-demo` `2/2` and clean cold restart. Physical Vivo T1 5G (Android 14) untouched and **NOT TESTED / BLOCKED**. |
| iPhone / iPad Safari PWA | `companion` ([`53279666370`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279666370)) `10/10` + `mobile-no-demo` `3/3`; `safari-pwa` ([`53084071669`](https://github.com/vv3607527-creator/venky-code/actions/runs/53084071669), `ba7cb2f`) PASS both | Both iOS 26.2 `iPhone 17 Pro` (`402×714`) and `iPad Pro 13-inch (M5)` (`1032×1290`) passed on attempt 1 (zero `mobile/pwa/` changes since `ba7cb2f`). Physical Home Screen install & live auth blocked: `venky-code.vercel.app/` serves 487 B Vite SPA (`/connect/`, `/privacy/`, `/support/`, `/license/`, `/changelog/` all HTTP `404`), and `venky-connect` requires a **dedicated HTTPS `ORIGIN`** (not Vercel `website/dist/`). |

**Production verdict: BLOCKED.** `0` npm vulnerabilities across all 4 lockfiles (`53279655179` + Jan 2 local) require explicit owner approval for two overrides (`@expo/fingerprint@0.22.0 → minimatch@^11.0.23` outside `^10.2.6`; `svgo@4.1.0` selector overrides). `deploy-connect.yml` dry-run cannot run until PR #8 merges (`HTTP 404` on `main`), only Tauri updater signing secrets are configured, and physical device QA / Mac XProtect hold remain open. Keep existing Windows and Android installations untouched.

## Release status (as of 2026-12-25)

- **Published `v0.3.53` (`47ad804`):** public **preview** release with unsigned/ad-hoc desktop
  installers, debug-signed `VENKY-Android-arm64.apk`, signed updater `.sig` / `latest.json`, and
  live Homebrew tap (`vv3607527-creator/homebrew-venky`). The `v0.3.53` `npm` job failed (`venky`
  package collision + `setup-node` placeholder `NODE_AUTH_TOKEN`).
- **Unreleased `0.3.54` candidate PR:** adds fail-closed production release gates (`release.yml`),
  manual QA previews (`.github/workflows/preview.yml`), manual Connect/companion/website deploys
  (`.github/workflows/deploy-connect.yml`), `npx venky-code` rename (**pending npm publication**),
  and native iPadOS enablement (`supportsTablet: true`, **pending real iPad build and device verification**).

## Phase 6 historical readiness (`0.3.52` / `df8e00b`)

Historical Phase 6 candidate `df8e00bad371766f406dfee0e5782ca33601894f`; QA workflow `260919131df509f769c03ba7ad455225075a4728`. All six desktop packages and one Android ARM64 package were retained for five days from the [package run](https://github.com/vv3607527-creator/venky-code/actions/runs/50751827023) (expiring `2026-12-26 07:34–07:43 UTC`). All are development packages; download the exact matching platform only. [Checksums and expiry](qa-phase6.md#physical-device-qa-packages).

| Platform | Phase 6 package | Functional evidence and remaining limit |
| --- | --- | --- |
| Windows Server 2022 x64 | PASS unsigned NSIS, fresh install/responsive window/uninstall | Prior native foreground workspace workflow passed. Windows 11 x64 physical laptop untested. |
| Windows 11 ARM64 | PASS unsigned NSIS, fresh install/responsive window/uninstall | Prior ConPTY and loopback native workspace/edit/Git passed. Foreground HWND blocked in hosted session 2; actual physical keyboard, shortcuts and UI unverified. |
| Ubuntu 22.04 x64 / Ubuntu 24.04 ARM64 | PASS unsigned AppImages, Xvfb launch | Native project, terminal and Git prior runs passed, Ubuntu x64 corrected dialog fix. Physical X11/XWayland and native Wayland limits below. |
| Fedora 44 / Debian 13 x64 | Earlier AppImage container workflow passed | Bare-metal desktop and system portals untested. |
| macOS Intel / Apple Silicon | PASS ad-hoc DMG integrity, architecture, development launch and normal quit | Gatekeeper rejected each; no Developer ID or staple. Native Xcode Duo role/tap, stable input and frame checks remain blocked pending healthy interactive host; four-second assertion intact. |
| Android ARM64 phone/tablet | PASS build, app ABI and APK v2 debug signature | One package supports both form factors. Earlier x86_64 emulator demo passes are separate (demo mode removed in `ee645d7`). Physical Vivo Android 14 and tablet installation, auth/resume and actual pairing untested. |
| iPhone / iPad Safari PWA | Prior synthetic gateway, offline shell and branded Safari passed | Actual physical standalone install/cold restart and approved staging live auth untested; no deployed public URL. |

All production release claims remain blocked by the remaining physical/native, website/relay deployment, npm publish, and signing requirements. [Manual kit](qa-phase6-manual.md) includes exact device checklists and owner approval boundaries.

VENKY Code has six desktop architecture targets across three operating systems plus Android ARM64. Each [GitHub Release](https://github.com/vv3607527-creator/venky-code/releases)
carries one installer per target, built by `.github/workflows/release.yml`
(see [releasing](releasing.md)). Windows and Linux builds are still previews:
CI builds them and checks that the packaged app starts, but interactive desktop
validation is incomplete.

| Target | Platform requirements | Release asset |
| --- | --- | --- |
| `darwin-aarch64` | Apple silicon, macOS 12 or later | `VENKY-macOS-arm64.dmg` containing `VENKY Code.app` |
| `darwin-x86_64` | Intel Mac, macOS 12 or later | `VENKY-macOS-x64.dmg` containing `VENKY Code.app` |
| `windows-x86_64` | x64 Windows 10 version 1809 or later, or Windows 11 | `VENKY-Windows-x64-setup.exe` (current-user NSIS installer) |
| `windows-aarch64` | Windows 11 on ARM (arm64) | `VENKY-Windows-arm64-setup.exe` (current-user NSIS installer, native arm64) |
| `linux-x86_64` | x64 Ubuntu 22.04 or a compatible newer distribution, glibc 2.35+, graphical X11 or XWayland session | `VENKY-Linux-x86_64.AppImage` built on Ubuntu 22.04 |
| `linux-aarch64` | arm64 Ubuntu 24.04 or a compatible newer distribution, glibc 2.39+, graphical X11 or XWayland session | `VENKY-Linux-aarch64.AppImage` built on Ubuntu 24.04 |
| `android-arm64` | Android ARM64 (`arm64-v8a`, package ID `ai.venky.mobile`) | `VENKY-Android-arm64.apk` (production requires release keystore; `preview.yml` emits `VENKY-Android-arm64-development.apk`; demo mode removed) |

Other architectures are not release targets, but you can try building them
from source with `npm run tauri build`. On iOS and iPadOS, native iPadOS is enabled
in config (`supportsTablet: true` in `mobile/app.json`, **pending real build and
device verification**), and there is no App Store release yet: use
TestFlight/EAS/Xcode (once configured with Apple credentials and `eas init`) or the
companion PWA (`mobile/pwa/`). Demo mode has been removed on Android and iOS
(`ee645d7`); connecting requires a configured Connect relay and GitHub OAuth app.

## Unsigned builds (preview workflows only from `0.3.54+`)

The published `v0.3.53` release and manual `.github/workflows/preview.yml` runs are
unsigned or ad-hoc signed. Starting in the `0.3.54` candidate PR, production
`release.yml` fails closed unless all OS signing secrets are configured (see
[releasing](releasing.md#distribution-signing-and-workflows)):

- **macOS:** an unsigned preview build has an ad-hoc signature and is not notarized,
  and **Open Anyway** in **System Settings → Privacy & Security** does not always
  clear ad-hoc builds. Run `xattr -dr com.apple.quarantine "/Applications/VENKY Code.app"`
  once instead.
- **Windows:** without Authenticode signing secrets, SmartScreen may show an
  unknown-publisher warning. Choose **More info → Run anyway**.
- **Linux:** mark the AppImage executable (see below).
- **Android:** `v0.3.53` and `preview.yml` (`VENKY-Android-arm64-development.apk`) are
  signed with a generated debug/development key for preview sideloading only (they
  cannot upgrade in place once a release keystore is adopted).

Each asset has a `.sha256` file beside it so you can check the download.

## Native runtimes and dependencies

The interface uses the platform webview: WKWebView on macOS, WebView2 on Windows,
and WebKitGTK on Linux. VENKY Code adds no Electron, resident Node server, or bundled
Chromium runtime. Windows and Linux integration dependencies are conditional
Cargo dependencies; they do not enter the Mac build. The AppImage includes core
GTK and WebKitGTK 4.1 libraries, so its package size should be assessed separately.
It also bundles `xdg-open` to open external links in the user's configured
desktop browser.

AppKit Liquid Glass and vibrancy are Mac-only window materials. Windows and
Linux retain their native window controls; the app's wallpaper opacity and blur
settings are shared UI features, not a promise of equivalent native materials.

Windows uses Microsoft's Evergreen WebView2 runtime. The installer downloads the
bootstrapper only if the runtime is missing, which requires internet access; it
does not bundle a fixed WebView2 runtime. The integrated terminal uses ConPTY,
which sets the Windows 10 version 1809 minimum.

`scripts/release/appimage.mjs` strips the Ubuntu build host's bundled Wayland
libraries from the AppImage so newer host Mesa EGL stacks can load. On older Tauri
AppImages whose GTK hook forces `export GDK_BACKEND=x11`, the script rewrites it to
`export GDK_BACKEND="${GDK_BACKEND:-x11}"` so users can override it; on Tauri CLI
2.12 builds, the hook leaves `GDK_BACKEND` commented out and is kept unchanged so
GTK selects the backend natively. X11 or XWayland remains the validated session;
native Wayland without XWayland has not been validated yet. Core GTK/WebKit
libraries are bundled and do not require a separate manual install for the AppImage.

Mark the downloaded AppImage executable before opening it. Some distributions
also require FUSE 2 (`libfuse2` on Ubuntu 22.04). Where FUSE is unavailable,
AppImage supports extract-and-run:

```sh
chmod +x ./VENKY-Linux-x86_64.AppImage   # or VENKY-Linux-aarch64.AppImage
APPIMAGE_EXTRACT_AND_RUN=1 ./VENKY-Linux-x86_64.AppImage
```

Linux GLM key storage requires an unlocked desktop Secret Service. If it is
unavailable, configure `ZAI_API_KEY` in the app's environment.

## Coding tools and shortcuts

Install Git and at least one supported provider CLI on the machine, and sign in
using that CLI's normal flow. VENKY Code does not include provider plans,
provider binaries, or their optional Node/runtime dependencies. Each CLI's own
platform requirements still apply. Build contributors also need Node.js 22+, Rust,
and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for their
host, including the Windows C++ build tools or Linux development libraries
(see [CONTRIBUTING.md](../CONTRIBUTING.md)).

The interface uses Command shortcuts on Mac and Control shortcuts on Windows
and Linux. The quick launcher's default is Command/Control + Shift + Space and
can be changed in Settings.

Linux global shortcuts use an X11 backend. In a Wayland session, XWayland may
allow registration without making the shortcut work outside XWayland apps;
behavior depends on the desktop. If only the global-shortcut backend cannot
initialize, VENKY Code still opens and explains the limitation in launcher settings;
this does not remove the graphical X11/XWayland requirement. Use
**Settings → Quick launcher → Open** to open the panel manually. This is not a
Wayland portal implementation.

## Validation

CI (`.github/workflows/ci.yml`) typechecks, runs the unit tests, builds the
website and runs `cargo check`, `cargo test --lib` and strict Clippy on Linux.
The release workflow builds each installer on its native runner and, on Windows
and Linux, installs or launches the packaged app and checks that it stays alive
for a fixed interval (`scripts/release/ci-startup-smoke.mjs`). Staying alive
proves only that the process did not exit: it does not prove the webview
rendered, the window accepted input, or a provider turn completed. Browser
fixtures on a Mac do not establish native Windows/Linux compatibility either.

### Recording validation results

Keep build results separate from interactive checks. Mark unrun checks as
**Not run**:

```text
Commit / artifact SHA-256 / target:
CI run / native tests / Clippy / package build:
Startup probe: command, environment, duration, exit/log result:
Interactive OS / display session / webview version:
Manual checks: passed items, failures, and items not run:
```

### Hosted compatibility matrix · Phase 5

Each result applies to the named runner and scope. Authentication means real test-account sign-in rather than the synthetic fixtures. [Full audit and manual procedures](qa-phase5.md)

| Environment | Build | Install | Launch | Functional | Authentication | Distribution | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Windows Server 2022 x64 | Passed | Passed | Passed | Passed | Approval required | Partially verified | Fresh NSIS, foreground keyboard, workspace, terminal, edit, Git and uninstall. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538170/job/156272150137) |
| Windows 11 x64 client | Not tested | Not tested | Not tested | Not tested | Approval required | Not tested | Standard x64 runner uses Server 2022. |
| Windows 11 ARM64 | Passed | Passed | Passed | Partially verified | Approval required | Partially verified | Native workspace, PowerShell, edit, Git and uninstall via loopback WebView2. Stock NSIS install and launch passed. Native foreground remained infrastructure blocked. [Candidate](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538170/job/156272150069) · [Interactive task](https://github.com/vv3607527-creator/venky-code/actions/runs/50645580273/job/156275337719) |
| Ubuntu 22.04 x64 | Passed | Passed | Passed | Passed | Approval required | Partially verified | Fresh x64 AppImage. The X11 keyboard opened Settings and the project form on the first attempt. Native shell, tracked edit and Git status passed in the opened project. Native Wayland and full desktop portals are outside this run. [Follow-up](https://github.com/vv3607527-creator/venky-code/actions/runs/50738067158/job/156566790856) · [Earlier failure](https://github.com/vv3607527-creator/venky-code/actions/runs/50647412432/job/156281082994) |
| Ubuntu 24.04 ARM64 | Passed | Passed | Passed | Passed | Approval required | Partially verified | Fresh AppImage with workspace, terminal, tracked edit and Git under Xvfb. Native Wayland and physical portal integration untested. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538170/job/156272150077) |
| Fedora 44 x64 | Partially verified | Partially verified | Passed | Passed | Approval required | Partially verified | The fresh Ubuntu x64 AppImage passed the full workflow in a Fedora container without runtime network access. RPM, host portals and Wayland untested. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538170/job/156272150135) |
| Debian 13 x64 | Partially verified | Partially verified | Passed | Passed | Approval required | Partially verified | The fresh Ubuntu x64 AppImage passed the full workflow in a Debian container without runtime network access. DEB, host portals and Wayland untested. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538170/job/156272150135) |
| macOS 15 Intel | Passed | Partially verified | Passed | Partially verified | Approval required | Infrastructure blocked | Fresh DMG integrity, read-only mount, x86_64 slice, ad-hoc signature and launch passed. Gatekeeper rejected distribution. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50645698224/job/156275746990) |
| macOS 15 Apple Silicon | Passed | Partially verified | Passed | Partially verified | Approval required | Infrastructure blocked | Fresh DMG integrity, read-only mount, arm64 slice, ad-hoc signature and launch passed. Gatekeeper rejected distribution. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50645698099/job/156275718421) |
| Android phone · API 33 x86_64 emulator | Passed | Passed | Passed | Passed | Approval required | Not tested | Offline synthetic workspace, persisted demo mode on cold restart and uninstall. Physical ARM64 devices untested. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538140/job/156272035615) |
| Android tablet · API 35 x86_64 emulator | Passed | Passed | Passed | Passed | Approval required | Not tested | Tablet-only retry passed offline workspace, persisted demo mode on cold restart and uninstall. The first Gradle build failed before testing. [Initial job](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538140/job/156272035843) · [Retry](https://github.com/vv3607527-creator/venky-code/actions/runs/50644739387/job/156272653209) |
| iPhone PWA · iOS 26.4 Safari simulator | Passed | Approval required | Passed | Partially verified | Approval required | Approval required | Native Safari confirmed visible loopback entry, manifest, layout and worker. Physical install, standalone app relaunch and isolated live account remain open. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50646683000/job/156278774855) |
| iPad PWA · iOS 26.4 Safari simulator | Passed | Approval required | Passed | Partially verified | Approval required | Approval required | Native Safari confirmed visible loopback entry, manifest, layout and worker. Physical install, standalone app relaunch and isolated live account remain open. [Job](https://github.com/vv3607527-creator/venky-code/actions/runs/50646683000/job/156278775067) |

The [10 isolated PWA tests](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538291) exercise HTTPS, installation metadata, responsive layout, offline restart and synthetic auth and relay behavior. The [native Xcode follow-up](qa-phase5.md#native-xcode-follow-up) records the distinct simulator automation results.

### Hosted compatibility matrix · Phase 4

The statuses apply to the exact environment and scope named in each row. Installation means a native NSIS install, an emulator APK install, a development DMG packaging and mount, an AppImage launch path, or an actual PWA Home Screen installation as applicable. The evidence below identifies where the tested operation covers only part of that scope. Live authentication means an account or provider sign-in outside the fixtures. [QA dashboard](qa-results.md#phase-4)

| Platform and environment | Build | Installation | Launch | Functional testing | Live authentication | Distribution readiness | Evidence and scope |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Windows x64 · Server 2022 | Passed | Passed | Passed | Passed | Approval required | Partially verified | Unsigned NSIS; workspace opening, terminal, tracked edit, Git and uninstall passed. SmartScreen and Windows 11 x64 remain unverified. [Desktop](https://github.com/vv3607527-creator/venky-code/actions/runs/50634214007) · [PTY](https://github.com/vv3607527-creator/venky-code/actions/runs/50601435508) |
| Windows x64 · Windows 11 | Not tested | Not tested | Not tested | Not tested | Approval required | Not tested | The free hosted x64 evidence uses Windows Server 2022. |
| Windows ARM64 · Windows 11 | Passed | Passed | Passed | Passed | Approval required | Partially verified | The fresh disposable ARM64 build verified native workspace opening, descendant PowerShell, canonical cwd, a tracked edit, Git status and uninstall through loopback WebView2. The stock build also passed install, launch and uninstall. Global keyboard foreground automation remains unverified. [ARM64 retest](https://github.com/vv3607527-creator/venky-code/actions/runs/50642029636) · [Native PTY](https://github.com/vv3607527-creator/venky-code/actions/runs/50601435508) |
| Ubuntu 22.04 x64 · X11 | Passed | Passed | Passed | Passed | Approval required | Partially verified | Pinned AppImage plus workspace, terminal, edit and Git under Xvfb. Native Wayland and current-source installer are unverified. [Candidate](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099) · [Linux UI](https://github.com/vv3607527-creator/venky-code/actions/runs/50600443797) |
| Ubuntu 24.04 ARM64 · X11 | Passed | Passed | Passed | Passed | Approval required | Partially verified | Pinned ARM64 AppImage plus workspace, terminal, edit and Git under Xvfb. Native Wayland and current-source installer are unverified. [Candidate](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099) · [Linux UI](https://github.com/vv3607527-creator/venky-code/actions/runs/50600443797) |
| Fedora 44 x64 · Xvfb container | Partially verified | Partially verified | Passed | Passed | Approval required | Partially verified | Ubuntu-built AppImage in a Fedora userspace with runtime networking off. Bare-metal portals and RPM are untested. [Linux UI](https://github.com/vv3607527-creator/venky-code/actions/runs/50600443797) |
| Debian 13 x64 · Xvfb container | Partially verified | Partially verified | Passed | Passed | Approval required | Partially verified | Ubuntu-built AppImage in a Debian userspace with runtime networking off. Bare-metal portals and DEB are untested. [Linux UI](https://github.com/vv3607527-creator/venky-code/actions/runs/50600443797) |
| macOS 15 Intel | Passed | Partially verified | Passed | Partially verified | Approval required | Infrastructure blocked | Local ad-hoc development app window and normal quit. DMG checksum, mount and bundle signature passed. No installed quarantined release launch. Gatekeeper rejected the package. [Intel](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245203) |
| macOS 15 Apple Silicon | Passed | Partially verified | Passed | Partially verified | Approval required | Infrastructure blocked | Same packaging and fresh development launch results. The opt-in Xcode simulator checks are tracked separately below. [Apple Silicon](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245104) |
| Android phone · API 33 x86_64 emulator | Passed | Passed | Passed | Passed | Approval required | Not tested | Offline development APK, recorded task and approval interactions, background/resume and uninstall. Physical ARM phones and Store distribution untested. [Phone](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245160/job/156255466028) |
| Android tablet · API 35 x86_64 emulator | Passed | Passed | Passed | Passed | Approval required | Not tested | Same native fixture checks on the tablet profile at 1600 × 2560. Physical ARM tablets and Store distribution untested. [Tablet](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245160/job/156255465669) |
| iPhone PWA · iOS 26.2 Safari simulator | Passed | Approval required | Passed | Partially verified | Approval required | Approval required | Loopback Safari tab and worker, responsive layout, isolated HTTPS/standalone and OAuth fixtures. Physical Safari and installed offline relaunch are pending. [Safari](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245188) · [Fixtures](https://github.com/vv3607527-creator/venky-code/actions/runs/50640124350) |
| iPad PWA · iOS 26.2 Safari simulator | Passed | Approval required | Passed | Partially verified | Approval required | Approval required | Loopback Safari tab and worker, responsive layout, isolated HTTPS/standalone and OAuth fixtures. Physical Safari and installed offline relaunch are pending. [Safari](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245188) · [Fixtures](https://github.com/vv3607527-creator/venky-code/actions/runs/50640124350) |

The macOS development tests exercise the built app through Launch Services. Unsigned here means no Developer ID identity, with an ad-hoc Mach-O signature. Production macOS distribution requires an authorized Developer ID Application certificate, Hardened Runtime, a secure timestamp, Apple notarization, a stapled ticket and assessment of a quarantined distribution copy on matching machines. Distribution jobs may only proceed after authorization and valid credentials. [Apple notarization requirements](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution/) · [Developer ID certificates](https://developer.apple.com/help/account/certificates/create-developer-id-certificates/)

The iPhone Duo and other native macOS simulator automation cases use Xcode and AXe. Their input and fold results are independent of the two successfully tested Safari simulator PWA targets. See the [case-by-case simulator record](qa-results.md#simulator-cases).

### Hosted compatibility matrix · Phase 3

See the [Phase 3 QA report](qa-results.md#phase-3) for failures, retests and the scope of each result.

| Platform | Scope and result | Run and commit |
| --- | --- | --- |
| Windows Server 2022 x64 | PASS · Fresh unsigned NSIS install, native workspace opening, shell, tracked edit, Git status, uninstall. PowerShell and Command Prompt independently passed. Windows 11 x64 remains unverified. | [Desktop UI](https://github.com/vv3607527-creator/venky-code/actions/runs/50634214007) · [66a6a88](https://github.com/vv3607527-creator/venky-code/commit/66a6a88fd0f3a63d9477fe70032f098ae302d68b) · [PTY](https://github.com/vv3607527-creator/venky-code/actions/runs/50601435508) · [fcd9598](https://github.com/vv3607527-creator/venky-code/commit/fcd9598981cf1c3d1ea97d588394d6525f167ee0) |
| Windows 11 ARM64 | PARTIAL · Install, responsive window and uninstall passed. Both native shells and workspace/Git fixtures passed. Interactive desktop keyboard checks blocked by runner foreground focus. | [Desktop UI](https://github.com/vv3607527-creator/venky-code/actions/runs/50601045771/job/156135853622) · [1ce8213](https://github.com/vv3607527-creator/venky-code/commit/1ce82138e27b6547928db67d6012fb0c2b7589e8) · [PTY](https://github.com/vv3607527-creator/venky-code/actions/runs/50601435508) · [fcd9598](https://github.com/vv3607527-creator/venky-code/commit/fcd9598981cf1c3d1ea97d588394d6525f167ee0) |
| Ubuntu 22.04 x64 / Ubuntu 24.04 ARM64 | PASS · Pinned AppImage workspace, terminal, tracked edit and Git status. Current source library and Clippy passed separately. | [Linux matrix](https://github.com/vv3607527-creator/venky-code/actions/runs/50600443797) · [a5fa94d](https://github.com/vv3607527-creator/venky-code/commit/a5fa94d4dec281b711e19d2009942f6b65ed718d) · [Pinned AppImage](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099) · [d6bc940](https://github.com/vv3607527-creator/venky-code/commit/d6bc940ff6137db68a2b67f2c495d2590ed6f244) · [Source CI](https://github.com/vv3607527-creator/venky-code/actions/runs/50636161674) · [cbdb32e](https://github.com/vv3607527-creator/venky-code/commit/cbdb32ebc16c6f2c8a9d1520f72dea9355f17df9) |
| Fedora 44 / Debian 13 x64 | PASS · Pinned AppImage synthetic workspace sequence under Xvfb with runtime networking disabled. Wayland and full desktop portals remain unverified. | [Linux matrix](https://github.com/vv3607527-creator/venky-code/actions/runs/50600443797) · [a5fa94d](https://github.com/vv3607527-creator/venky-code/commit/a5fa94d4dec281b711e19d2009942f6b65ed718d) · [Pinned AppImage](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099) · [d6bc940](https://github.com/vv3607527-creator/venky-code/commit/d6bc940ff6137db68a2b67f2c495d2590ed6f244) |
| macOS 15 Intel / Apple silicon | PARTIAL · Fresh ad-hoc development bundles verified, displayed a window and quit normally. Developer ID, notarization and Gatekeeper distribution are blocked. | [Intel](https://github.com/vv3607527-creator/venky-code/actions/runs/50599970253/job/156132475346) · [3318891](https://github.com/vv3607527-creator/venky-code/commit/33188911fbe95698dd15514ed1d6907ccb564868) · [Apple silicon](https://github.com/vv3607527-creator/venky-code/actions/runs/50599967165/job/156132455283) · [3318891](https://github.com/vv3607527-creator/venky-code/commit/33188911fbe95698dd15514ed1d6907ccb564868) |
| iOS 26.2 iPhone / iPad Safari | PASS · Connect entry, manifest, layout and active worker on iPhone 17 Pro and iPad Pro 13-inch M5. Nine isolated companion checks also passed. Live sign-in, hosted HTTPS and actual installation remain on hold. | [Safari](https://github.com/vv3607527-creator/venky-code/actions/runs/50633767948/job/156238256874) · [1710aa5](https://github.com/vv3607527-creator/venky-code/commit/1710aa5d052c21af48690120b4d616776cd1c1e9) · [Fixture TLS and browser](https://github.com/vv3607527-creator/venky-code/actions/runs/50634192560) · [66a6a88](https://github.com/vv3607527-creator/venky-code/commit/66a6a88fd0f3a63d9477fe70032f098ae302d68b) |
| Xcode 27.1 native iPhone / Duo automation | FAIL · Four opt-in tests executed. Independent simulator inventory, SpringBoard and accessibility timed out. Matched Duo booted and switched displays several times, then timed out. Xcode 26.2 control also reproduced native input/discovery failures. | [Matched runtime](https://github.com/vv3607527-creator/venky-code/actions/runs/50633929161/job/156238793164) · [18eff19](https://github.com/vv3607527-creator/venky-code/commit/18eff195721611190cf442a1687513f9eabe3de2) · [Control](https://github.com/vv3607527-creator/venky-code/actions/runs/50636161585) · [cbdb32e](https://github.com/vv3607527-creator/venky-code/commit/cbdb32ebc16c6f2c8a9d1520f72dea9355f17df9) |
| Android API 33 x64 emulator | PASS · Offline development APK build, phone launch, bundled fixture interactions and uninstall. This run covers the phone profile. | [Android](https://github.com/vv3607527-creator/venky-code/actions/runs/50600851444/job/156135207010) · [e5d19ed](https://github.com/vv3607527-creator/venky-code/commit/e5d19ed6921cca9dfae9d25206e463211aa938e6) |

### Manual native smoke checks

Use the packaged artifact on a real desktop session or an interactive VM. Record
the exact OS and artifact for each result; do not infer Windows 10 behavior from
a Windows Server runner, or Linux desktop behavior from Xvfb.

| Check | Evidence to record |
| --- | --- |
| Install and launch | Window visibly renders and accepts input; close/reopen preserves settings. Windows installs WebView2 when absent. Linux launches with FUSE and with extract-and-run; record X11 or XWayland. |
| Workspace and terminal | Open a Git project, inspect files/diffs, create a worktree, run and resize the terminal, then close it. Include a path with spaces. |
| Providers and persistence | Discover each provider being advertised on that OS. With a signed-in CLI, stream a small turn, handle approval, stop, restart the app, and resume the same task. Note any provider not tested. |
| Concurrent work | Run separate tasks and a team, inspect worker output, cancel them, and confirm their child processes exit. |
| Embedded browser | Open a local port, navigate back/forward/reload, select an element, and attach a readable screenshot. |
| Launcher and input | Open manually and with the configured shortcut, change the shortcut, inspect an active task, dismiss/refocus, and use platform keyboard shortcuts. Record Wayland limits instead of claiming universal global access. |
| Credentials | Check GLM store-unavailable messaging and environment fallback if GLM is included in the test. |

Record unrun native checks and known limitations alongside each preview's
results, even if CI packaging succeeds. Complete these checks before claiming
stable support. Reports from real machines are welcome as
[GitHub issues](https://github.com/vv3607527-creator/venky-code/issues).
