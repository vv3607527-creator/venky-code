# Cross-platform verification · 20 December 2026 UTC

The [Phase 3 QA report](qa-results.md#phase-3) records newer runs. This report remains the Phase 2 baseline.

**Release blocked.** Two high-severity audit entries remain in the Expo CLI and Zod chain. Live account verification remains on hold by owner decision. The signed Apple distribution and some native interactions remain open. This report applies to the linked commits on [QA PR #3](https://github.com/vv3607527-creator/venky-code/pull/3).

## Changes

- Built a separate web companion entry with standalone metadata, icons, offline shell and an HTTPS gateway adapter. Added the host-specific one-time QR to desktop Settings and manual pairing to the native companion.
- Made reconnected web sessions wait for fresh presence and added staged and unstaged file diffs. The tests cover wrong-host QR rejection and confirm interrupted sends do not repeat.
- Cleared five moderate package entries with the approved TypeScript ESLint update and isolated matcher. The advisory report contains the Zod migration proposal on hold.
- Corrected desktop dependency discovery, website chapter selection after user scroll, WebKit origin-loss testing and the diagnostic test selector.
- Added native workspace and terminal checks, sanitized screenshot summaries and a record of every skipped or ignored test.

## Regression

[Consolidated browser run](https://github.com/vv3607527-creator/venky-code/actions/runs/50595519854) at [039e253](https://github.com/vv3607527-creator/venky-code/commit/039e25378885aa9cab3933e62d99eb7219e11b9e) completed all **12 jobs** with **1,716 first-attempt passes, one expected WebKit skip, zero failures and zero retries used**. The total includes 912 desktop Chromium cases, 654 desktop WebKit cases, 96 website cases, 48 approval and sanitizer cases and six visual cases. Two visual reference-generation cases are excluded. The site fix and origin-loss test are included. Later commits changed the native test tooling, native simulator screen lookup and documentation.

[Integration CI](https://github.com/vv3607527-creator/venky-code/actions/runs/50596645779) passed 169 Node unit tests, 57 release tests and 1,417 Linux Rust tests with 58 default ignores. TypeScript, Clippy and the Astro site build completed. [Explicit WebKit diagnostics](https://github.com/vv3607527-creator/venky-code/actions/runs/50594444737) passed all three requested cases without retries after removing the title filter for explicit locations.

## Desktop evidence

[Six native Rust jobs](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238) at [6e4f5c9](https://github.com/vv3607527-creator/venky-code/commit/6e4f5c9ee892340e3fed4a7f56cf52428a3c3f8a) ran compiled library tests. [The candidate matrix](https://github.com/vv3607527-creator/venky-code/actions/runs/50588381747) at [4c843e8](https://github.com/vv3607527-creator/venky-code/commit/4c843e840837772623ced0b21f40fe5683ffbc06) reused [0.3.52 from d6bc940](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099). All eight verification jobs completed, including policy evaluation on Mac. The earlier [six development builds](https://github.com/vv3607527-creator/venky-code/actions/runs/50474033331) remain the packaging evidence. Those binaries predate the QR change. Nothing here establishes installation of a newly packaged Phase 2 build.

| Platform | Native library passed / ignored | Observed application behavior | Sample |
|---|---|---|---|
| macOS 15 Intel | [1,423 / 60](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238/job/156094674510) | [Development launch and quit](https://github.com/vv3607527-creator/venky-code/actions/runs/50474033331/job/155741333423). [Debug window captured](https://github.com/vv3607527-creator/venky-code/actions/runs/50593415268/job/156112082700) before the scratch signing failure. | 67,588 KiB RSS at 23 s, 0.0% CPU |
| macOS 15 Apple silicon | [1,423 / 60](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238/job/156094674717) | [Development launch and quit](https://github.com/vv3607527-creator/venky-code/actions/runs/50474033331/job/155741333501). [Debug window captured](https://github.com/vv3607527-creator/venky-code/actions/runs/50593415268/job/156112082875) before subsequent opt-in failures. | 102,208 KiB RSS at 16 s, 0.0% CPU |
| Windows Server 2022 x64 | [1,324 / 58](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238/job/156094674757) | [NSIS install, responsive window, Settings via keyboard and uninstall](https://github.com/vv3607527-creator/venky-code/actions/runs/50588381747/job/156096655471). Windows 11 x64 remains open. The [terminal retest](https://github.com/vv3607527-creator/venky-code/actions/runs/50596718073) observed a different folder on Server 2022. The focused [ConPTY rerun](https://github.com/vv3607527-creator/venky-code/actions/runs/50597758869) started its x64 test but did not return a result. The stalled job was cancelled. | 28,084 KiB working set, 0.297 CPU s |
| Windows 11 ARM64 | [1,324 / 58](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238/job/156094674760) | [Install, responsive window and uninstall](https://github.com/vv3607527-creator/venky-code/actions/runs/50588381747/job/156096655484). Foreground focus was unavailable, so the runner sent no keystrokes. The separate ConPTY fixture timed out. | 30,056 KiB working set, 0.344 CPU s |
| Ubuntu 22.04 x64 | [1,416 / 58](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238/job/156094674702) | [AppImage Settings](https://github.com/vv3607527-creator/venky-code/actions/runs/50588381747/job/156096655435). [Settings, project, terminal, tracked edit and Git status](https://github.com/vv3607527-creator/venky-code/actions/runs/50595519176/job/156118680277) after increasing OCR contrast and scale. | 161,760 KiB RSS, 1.4% CPU |
| Ubuntu 24.04 ARM64 | [1,416 / 58](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238/job/156094674699) | [Settings, project, terminal, tracked edit and Git status](https://github.com/vv3607527-creator/venky-code/actions/runs/50595009577/job/156117051332) | 202,320 KiB RSS, 1.6% CPU |
| Fedora 44 x64 | Ubuntu host only | [Same AppImage sequence in container](https://github.com/vv3607527-creator/venky-code/actions/runs/50595009577/job/156117051323). Desktop portal FUSE mount warnings remain. | 205,096 KiB RSS, 2.0% CPU |
| Debian 13 x64 | Ubuntu host only | [Same AppImage sequence in container](https://github.com/vv3607527-creator/venky-code/actions/runs/50595009577/job/156117051313) | 212,016 KiB RSS, 1.6% CPU |

The Linux tests use Xvfb and a temporary Git checkout. After checking the app window and Settings navigation they open a project via Ctrl+K and a terminal via Ctrl+J. They require a command to run in the expected directory, change a tracked file and produce a matching Git status. This supersedes a weak OCR check that could match the word “terminal” in a prompt to open a project. Container results share the Ubuntu host kernel. AppImage extraction and process exit do not exercise a distro package manager.

Timing and memory samples reflect different runners and process boundaries. Windows values are cumulative CPU seconds. Linux and Mac sample main-process RSS and CPU. Webview children can add memory. These are individual observations. Measuring a trend would require repeated comparable samples.

### Functional scope

| Capability | Evidence and limits |
|---|---|
| File explorer, workspaces and editing | Native Rust checks cover bounded directory and file access, worktrees and search. Linux UI checks write through a real shell. Browser fixtures cover editor interactions. Native editor save coverage remains open across desktop OSes. |
| Terminal and source control | Four Linux UI targets and native shell tests cover command dispatch, Git state, process lifecycle and cancellation. The isolated Jujutsu test creates and edits a temporary repo. GitHub parsers and preview workflows run with fixtures. No account-wide GitHub user access. |
| Providers, agents and MCP | [CLI checks](https://github.com/vv3607527-creator/venky-code/actions/runs/50594560654) read catalogs, negotiate metadata and exercise a synthetic saved-login fixture. The Rust test `claude_and_kimi_fixture_processes_invoke_the_authenticated_native_bridge` exercises the MCP bridge with fixture processes. No live model request, billable inference or real provider authorization. |
| Settings, permissions, shortcuts and data | Scoped window evidence covers the behavior identified above. Native tests exercise restricted modes, grant expiry, guessed codes, file boundaries and SQLite. The temporary database opened twice at schema 31. Real user data upgrades and OS privacy prompts remain untested. |
| Connectivity and recovery | [Seven loopback benchmark tests](https://github.com/vv3607527-creator/venky-code/actions/runs/50587756923) cover Connect RPC, history, image transfer, task start, first event, reconnect and local encryption cost. The mobile fixture adds dropped-socket recovery and checks that a send occurs once. No public staging session. |

## Mobile and web companion

[Mobile and relay checks](https://github.com/vv3607527-creator/venky-code/actions/runs/50593117136) at [49cadb0](https://github.com/vv3607527-creator/venky-code/commit/49cadb0d927246ecfa781ed403e649ecc6c9b872) passed 141 mobile and 17 relay tests, typechecks, mobile lint and the synthetic message interoperability check. [Eight dedicated companion checks](https://github.com/vv3607527-creator/venky-code/actions/runs/50593117176) passed separately in the gateway, Chromium and WebKit fixtures. These are outside the main browser count.

| Profile | Actual exercise | Measurement |
|---|---|---|
| Android API 33 phone | [1080×1920 emulator](https://github.com/vv3607527-creator/venky-code/actions/runs/50593233253/job/156111530996) | 3,227 ms cold launch, 69,544 KiB PSS after resume |
| Android API 35 tablet | [1600×2560 emulator](https://github.com/vv3607527-creator/venky-code/actions/runs/50593233253/job/156111530745) | 4,187 ms cold launch, 94,295 KiB PSS after resume |
| iPhone Safari | [Xcode simulator](https://github.com/vv3607527-creator/venky-code/actions/runs/50593117304/job/156111184914) | HTTP 200, visible heading, enabled entry and no horizontal overflow at 375×549 CSS pixels |
| iPad Safari | [Xcode simulator](https://github.com/vv3607527-creator/venky-code/actions/runs/50593117304/job/156111184914) | Same probes at 820×1094 CSS pixels |

Both Android jobs at [f47edeb](https://github.com/vv3607527-creator/venky-code/commit/f47edeb4a9c86d6c6c5b8b6825f43c969e6dd37c) built disposable test-key APKs on separate runners, installed, launched, navigated the offline inbox, opened a tool approval, backgrounded and resumed the task, denied the request, confirmed the simulated reply and uninstalled. No provider tool ran. Native pairing accepts a typed code. The web tests use generated QR images and a synthetic encrypted peer.

The [new companion entry and deployment prerequisites](qa-companion.md) describe standalone metadata, icons, offline shell, same-origin gateway, pairing, task actions and read-only changed-file review. The simulator used loopback Safari. The owner kept live verification blocked. No public URL, authenticated staging account, real camera, physical device, Add to Home Screen installation, standalone launch or real desktop-to-phone task was verified. Remote shell execution and arbitrary edits are outside the current mobile protocol.


## Opt-in and security

Of the 58 common names, **27 passed separately, 4 failed and 27 did not execute**. See the [test register](qa-exclusions.md). The scratch signing fixture passed on Xcode 27.1 and failed on both macOS 15 hosts. Downloaded DMG distribution remains blocked by the absence of Developer ID and notarization evidence. The [Xcode 27.1 rerun](https://github.com/vv3607527-creator/venky-code/actions/runs/50596646969) validated the new profile parser and both ordinary iPhone tests passed their initial screen-capture assertions. Four opt-in tests still failed during accessibility inspection, touch input or Duo device discovery. The iPhone Duo booted successfully. The Linux parser regression also passed.

The registry inventory moved from 16 to 11 affected package entries, including two high, eight moderate and one low. The high-severity gate remains red. See the [security report](qa-security.md) and [audit run](https://github.com/vv3607527-creator/venky-code/actions/runs/50593025866).

## Evidence and budget

The [screenshot review](qa-images.md) retains dimensions, recognizable landmarks, provenance and expiration dates. Candidate installer artifacts are scheduled to expire on **2 January 2027 UTC**. See [candidate build evidence](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099) and [free-tier boundaries](qa-cost.md).

All execution used standard GitHub-hosted runners in the already-public repository. Only in-memory metadata and source reads were handled by the laptop. The latest repository snapshot showed 8,393,194,308 cache bytes across 27 entries and 548,893,911 active artifact bytes among 69 listed entries. [GitHub documents free standard compute for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions). The credential can read repository usage, while account-level billing remains unavailable. The verified compute basis is free and no paid services were enabled.

The dedicated staging tests need separate authorization and remain blocked by owner decision. PR #3 remains open for review.
