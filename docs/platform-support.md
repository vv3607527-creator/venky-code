# Desktop platform support

VENKY Code is built for three targets. Each [GitHub Release](https://github.com/aicodeking/pandacode/releases)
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

Other architectures are not release targets, but you can try building them
from source with `npm run tauri build`.

## Unsigned builds

Release builds are unsigned unless the maintainers configure signing secrets
(see [releasing](releasing.md#optional-signing)).

- **macOS:** an unsigned build has an ad-hoc signature. The first time you open
  it, macOS may say it cannot verify the app. Open **System Settings → Privacy &
  Security** and choose **Open Anyway**.
- **Windows:** SmartScreen may show an unknown-publisher warning. Choose
  **More info → Run anyway**.
- **Linux:** mark the AppImage executable (see below).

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

The Linux AppImage's GTK launch hook selects the X11 backend. A graphical X11
session or XWayland within a Wayland desktop is required; native Wayland without
XWayland is unsupported. Core GTK/WebKit libraries are bundled and do not require
a separate manual install for the AppImage.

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
[GitHub issues](https://github.com/aicodeking/pandacode/issues).
