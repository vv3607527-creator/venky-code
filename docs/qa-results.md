# VENKY Code verification report

19 December 2026 UTC · Desktop 0.3.52 · Companion 1.0.0

The QA branch starts from [d6bc940 on draft PR #2](https://github.com/vv3607527-creator/venky-code/pull/2) because that revision included the complete candidate source, its checksums and cross-platform release tooling. The separate local `sync-remaining-source` checkout at ea1ca83 was left unchanged. This report covers only the commits linked below. No merge, production deployment, version bump, signing change or release occurred.

**Release readiness is BLOCKED.** The dependency audit is red, Apple distribution has no approved signing identity or notarization ticket, and authenticated device coverage is incomplete. See [setup and maintenance](qa-lab.md), [cost controls](qa-cost.md), [the project skill](../.agents/skills/venky-cross-platform-qa/SKILL.md) and the [dashboard history](https://github.com/vv3607527-creator/venky-code/actions/workflows/ci.yml?query=branch%3Acodex%2Fvenky-cross-platform-qa+dashboard). The dashboard is a manual snapshot in the run summary.

## Platform matrix

PASS applies to the stated check. PARTIAL indicates narrower coverage than the requested platform. FAIL marks an observed failure. BLOCKED identifies a missing prerequisite. NOT TESTED means no execution. All machines were disposable standard GitHub-hosted runners. A working development build does not imply release approval.

| Environment | Result | Observed scope and evidence |
| --- | --- | --- |
| Windows 11 x64 target | PARTIAL | [Windows Server 2022 x64](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/job/155698268871) built an unsigned NSIS installer, verified architecture, registration, responsiveness at two intervals and uninstall. [App window](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/artifacts/17299105402) at 1044×788. Exact Windows 11 x64 NOT TESTED. |
| Windows 11 ARM64 | PASS | [Hosted ARM64](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/job/155698268842) built NSIS, installed, launched, checked responsiveness and uninstalled. [App window](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/artifacts/17298509688) at 1044×788. |
| macOS 15 Intel | PARTIAL | [Intel x64](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/job/155698268817) compiled and packaged a development app, verified the signature and DMG, observed an on-screen window and confirmed normal termination. Distribution BLOCKED. |
| macOS 15 Apple Silicon | PARTIAL | [Apple ARM64](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/job/155698268844) passed the development lifecycle. Both Mac builds reported no Developer ID, no stapled ticket and failed Gatekeeper distribution assessment. No bypass or downloaded DMG launch. |
| Ubuntu 22.04 x64 | PASS | [AppImage](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/job/155698268924) mapped a process-owned X11 window on Xvfb. [App window](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/artifacts/17298623893) at 1440×940. |
| Ubuntu 24.04 ARM64 | PASS | [AppImage](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/job/155698268811) passed the same X11 startup checks. [App window](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186/artifacts/17297924263) at 1440×940. |
| Fedora 44 x64 | PARTIAL | [Candidate in container](https://github.com/vv3607527-creator/venky-code/actions/runs/50458658794/job/155692945839) opened under Xvfb as a non-root user with runtime networking disabled. |
| Debian 13 x64 | PARTIAL | [Candidate in container](https://github.com/vv3607527-creator/venky-code/actions/runs/50458658794/job/155692945858) passed the same test after using a container init process and bounded shutdown. Both distributions share an Ubuntu kernel. |
| Android phone | PARTIAL | [API 33 x86_64](https://github.com/vv3607527-creator/venky-code/actions/runs/50457396494/job/155688941420) installed a debug-key APK via ADB, launched, received a swipe, backgrounded, resumed and uninstalled. [Phone capture](https://github.com/vv3607527-creator/venky-code/actions/runs/50457396494/artifacts/17297757976) at 1080×1920. The combined job failed when the second emulator lost KVM access. |
| Android tablet | PARTIAL | [API 35 x86_64](https://github.com/vv3607527-creator/venky-code/actions/runs/50459060482/job/155694183011) passed the same lifecycle on its own VM. [Tablet capture](https://github.com/vv3607527-creator/venky-code/actions/runs/50459060482/artifacts/17297929704) measured 1600×1920. Requested 1600×2560 is unverified. The workflow now separates the two measurements. |
| iPhone and iPad Safari | PARTIAL | [Xcode simulators](https://github.com/vv3607527-creator/venky-code/actions/runs/50459973568) opened the product website on iPhone SE (3rd generation) and iPad (10th generation). Both returned HTTP 200 and reported a rendered heading, visible document and no horizontal overflow at 375×549 and 820×1094 CSS pixels. [Safari captures](https://github.com/vv3607527-creator/venky-code/actions/runs/50459973568/artifacts/17299090321). |
| iOS and iPadOS companion PWA | BLOCKED | No installable companion web entry was identified in this ref. The Astro product website and the portrait-oriented Expo companion with iOS tablet support disabled serve different purposes. The intended PWA source or URL is required. No native iOS build or distribution change. |

The [six fresh desktop jobs](https://github.com/vv3607527-creator/venky-code/actions/runs/50460337186) used 00d00f4 and fast QA compiler settings. A [later Apple Silicon rebuild](https://github.com/vv3607527-creator/venky-code/actions/runs/50461141255) at 5993488 also launched and quit normally with the simulator performance changes. The [pinned candidate checks](https://github.com/vv3607527-creator/venky-code/actions/runs/50458658794) reused the optimized d6bc940 builds and completed all eight jobs. [Existing installer and SBOM downloads](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099) have a scheduled expiry of 2 January 2027 UTC. New development binaries stayed on ephemeral runners because a public artifact would expose them. Screenshot links above are for one day only, through 20 December UTC at their respective upload times. Recreate them through the manual lanes after expiry.

### Performance observations

| Process or action | Sample | Interpretation |
| --- | --- | --- |
| Ubuntu x64 / ARM64 | 212,480 / 230,592 KiB RSS, 3.8% / 4.0% CPU | Main process after 16 / 15 seconds. |
| Windows x64 / ARM64 | 40,312 / 45,052 KiB working set, 0.344 / 0.438 CPU seconds | Cumulative CPU time of the main process. |
| macOS Intel / ARM64 | 65,564 / 97,824 KiB RSS, 0.0% CPU | Single development app process sample after 29 / 14 seconds. |
| Android phone / tablet | 3,131 / 2,917 ms to start, 69,618 / 76,551 KiB PSS after resume | ADB activity and memory observations on separate VMs. |
| WebKit preview | 1,607 / 787 ms | Two composer-ready samples. Cache and startup state can affect the difference. |

These are individual observations. They exclude many helper processes and cannot establish performance trends. Use matched hosts, versions, fixtures and repeated samples before drawing comparisons.

## Functional checks and repairs

- **PASS** [Frontend and site](https://github.com/vv3607527-creator/venky-code/actions/runs/50460679435) at 8972536 compiled TypeScript, built the production frontend and Astro site, and passed 169 Node tests and 57 release tests. [Linux Rust and Clippy](https://github.com/vv3607527-creator/venky-code/actions/runs/50457671896) at 6b682e8 recorded 1,416 passed and 58 ignored. Ignored live integration tests do not count as passes.
- **PASS** [Companion and relay](https://github.com/vv3607527-creator/venky-code/actions/runs/50456276403) passed 141 mobile and 17 relay tests, typechecks, lint and a synthetic interoperability check. [A stale mobile fixture](https://github.com/vv3607527-creator/venky-code/actions/runs/50455368749) disagreed with both implementations. A disposable harness using the desktop Rust reader accepted the current message before the expected fixture was corrected. Production encryption, authentication and trust logic were unchanged.
- **PASS** [Sanitizer and browser regressions](https://github.com/vv3607527-creator/venky-code/actions/runs/50457482572) passed 42 cases across Chrome and WebKit. A dependency update surfaced [a nullable sanitizer result](https://github.com/vv3607527-creator/venky-code/actions/runs/50456276405). Three rendering paths now fail closed or show inert content. Streaming Markdown shows an unfinished link label without exposing its temporary href as text. The launcher now renders current activity labels and refreshes them when the turn ends.
- **PASS** [Visual comparisons](https://github.com/vv3607527-creator/venky-code/actions/runs/50459759759) passed six candidate cases after two reference cases. The pinned d6bc940 source supplied independent expectations for workspace and Settings at 1440×940 in both themes, with a 0.2% difference limit. Mobile website checks used touch, rotation, overflow, offline DOM retention and reconnection at four viewport pairs. [Twelve synthetic images](https://github.com/vv3607527-creator/venky-code/actions/runs/50459759759/artifacts/17297484553) are retained for one day.
- **PASS** [Hosted image inspection](https://github.com/vv3607527-creator/venky-code/actions/runs/50460985193) reviewed 20 captures across eight groups. The earlier [image review](https://github.com/vv3607527-creator/venky-code/actions/runs/50459647609) caught a near-blank Settings screenshot despite a matching reference. Both builds now wait for the General tab, panel and Back button. Subsequent OCR found Settings, the Safari headline and app-specific terms on the native windows. Luminance, OCR and geometry checks cannot guarantee that every control is legible or every visual detail is correct.
- **PARTIAL** Software-rendered 3D devices sometimes delayed input on shared CPUs. The renderer now avoids a duplicate frame request from orbit updates and limits expensive shadow and texture work on identified software renderers. The device geometry and input mapping are unchanged. [An isolated Chrome check](https://github.com/vv3607527-creator/venky-code/actions/runs/50460890477) passed both the drag and rapid-pose tests with the original 150 ms lag ceiling. No physical GPU performance conclusion follows.
- **PARTIAL** Android profile setup now uses a consistent emulator home and preflight check. The two profiles run on separate VMs after the single-host KVM failure. The tablet passed independently. The combined lane has not been verified end to end since the split. The screenshot-dimension reporting change postdates these APK runs.
- **PARTIAL** GitHub Actions reports a Node 20 deprecation warning for existing pinned actions running under Node 24. Review supported action upgrades separately. No major dependency upgrade was authorized.

## Browser regression history

The [original full browser run](https://github.com/vv3607527-creator/venky-code/actions/runs/50457067882) at c5e61fb **FAILED**. Chrome recorded 795 passed and 116 failed. The configured WebKit subset recorded 566 passed, 87 failed and one skipped. These suites exercise the Vite preview with simulated IPC. The simulator, VM and platform-specific examples use fixtures.

Several checks assumed writable macOS paths or macOS keyboard labels on Ubuntu. Screenshots now use per-test output locations. The VM and simulator fixtures identify their intended host OS explicitly. Other repairs cover stale search data, task restoration, readiness of menu controls, streaming and live tool labels. [The intermediate rerun](https://github.com/vv3607527-creator/venky-code/actions/runs/50460676811) exposed further timing failures. Each retry maps the old definitions to their current locations. Ambiguous definitions rerun the whole file, so retry totals can exceed the original failed count. Results from different revisions must never be added together as one green full run.

At 5993488 the [Chrome retry](https://github.com/vv3607527-creator/venky-code/actions/runs/50461104985) reported 127 passed and two failed. The [WebKit retry](https://github.com/vv3607527-creator/venky-code/actions/runs/50461107840) reported 95 passed and one failed. Both detected inconsistent sampling during a streamed reply. Chrome also recorded a 196.4 ms worst delay against the 150 ms rapid pose limit.

The scroll test now controls the preview reply, checks position at paint, and waits for the simulated wheel to settle before continuing the stream. It requires multiple samples and preserves the two-pixel bounds. [Chrome](https://github.com/vv3607527-creator/venky-code/actions/runs/50461546319) passed all three repetitions. [WebKit](https://github.com/vv3607527-creator/venky-code/actions/runs/50461549510) passed twice and failed once during initial fixture loading. No post-fix run of the entire suite has passed.

## Dependency audit

**FAIL**. The [initial audit](https://github.com/vv3607527-creator/venky-code/actions/runs/50455707157) returned 32 package entries across four npm trees including three critical. Scoped lockfile updates reduced the [subsequent audit](https://github.com/vv3607527-creator/venky-code/actions/runs/50457110716) to 16 entries with zero critical. The counts include affected dependents and may refer to the same advisory.

| Tree | Low | Moderate | High | Follow-up |
| --- | ---: | ---: | ---: | --- |
| Desktop | 1 | 0 | 0 | KaTeX update was marked breaking. Review separately. |
| Mobile | 0 | 9 | 2 | Zod and its dependent Expo CLI, plus transitive glob packages. |
| Website | 0 | 4 | 0 | Astro and selector dependency findings remain open. |
| Relay | 0 | 0 | 0 | No npm findings in this scan. |

`mobile/package-lock.json` resolves `@expo/cli 58.1.15` and `zod 3.25.76`. GitHub's [Zod advisory CVE-2023-54404](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) describes excessive memory use during validation and lists 4.6.6 as patched. Runtime reachability in the installed companion was not established. The [ephemeral preview](https://github.com/vv3607527-creator/venky-code/actions/runs/50455869075) suggested crossing from major 3 to 4. **Owner decision — hold the upgrade.** No Zod 4 migration, forced repair or audit suppression was applied. Keep this check red pending an approved compatibility review. Audit evidence covers npm trees only. Candidate SBOMs provide inventory and do not certify vulnerability-free native dependencies.

## Coverage limits

The preview, unit and Rust suites exercise settings, themes, models, chats, tool events, terminals, project navigation, workspace files, Git and GitHub flows, remote state, relay handling, updates and persistence with differing levels of isolation. Passing fixture tests demonstrate behavior only for the tested inputs.

- **BLOCKED** Physical Apple and Android devices, authenticated GitHub or relay sessions, real QR camera pairing, billable providers, live coding agents and external deployment integrations require suitable hardware, test identities or separately authorized capacity.
- **NOT TESTED** PWA install and Add to Home Screen, standalone mode, service-worker offline relaunch, device keyboard and safe areas, foreground recovery of a live authenticated session, end-to-end terminal control and file edits on a paired phone. Website rotation and reconnection checks cover only the public site.
- **NOT TESTED** Full Wayland desktops, production Mac installation and uninstall, permission dialogs, native menu interactions on each host, exhaustive shell or MCP providers, update installation, long-running leak tests and Windows 11 x64. The current release setup produces AppImage, NSIS and DMG. No DEB or RPM support was added. Container portal, accessibility and graphics warnings limit what X11 startup can establish.
- **PARTIAL** No paid resource, new payment method, scheduled workload or additional cloud host was enabled. The repository remained public. A repository-level check measured 6,648,478,192 cache bytes and 528,842,700 active artifact bytes. These figures are storage observations, independent of the account's invoice. No application build, dependency install, artifact or screenshot retrieval, project copy, file move, deletion or storage cleanup took place on the laptop.
