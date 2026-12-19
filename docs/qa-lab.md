# VENKY Code cloud QA

Use the [CI dispatcher](../.github/workflows/ci.yml) on a reviewed branch of the public repository. All lab jobs use standard GitHub-hosted machines. No schedules, publication, deployment, signing keys or provider logins are required. Manual verification never calls the release workflow.

## Operating the lab

1. Confirm the ref and recent changes in GitHub. Check visibility, storage, active jobs and [billing](https://github.com/settings/billing). Stop if a run might be billable. Keep the working copy untouched. Use a new cloud branch for repairs.
2. Use an existing authorized GitHub CLI session. The following example sends metadata only. No checkout, local build, SDK, artifact download or emulator is needed.

   ```powershell
   $repo = 'vv3607527-creator/venky-code'
   $ref = 'codex/venky-cross-platform-qa'
   gh api "repos/$repo" --jq .visibility
   gh api "repos/$repo/actions/cache/usage"
   gh api "repos/$repo/actions/artifacts?per_page=100" --jq '[.artifacts[] | select(.expired==false) | .size_in_bytes] | add'
   gh api "repos/$repo/actions/workflows/ci.yml/dispatches" -f "ref=$ref" -f "inputs[lab]=visual" -F return_run_details=true
   ```
3. Change the lane to match the affected area. The dispatch response links to Actions. While this branch is unmerged, the default branch's web form may omit the lane picker. The [project skill](../.agents/skills/venky-cross-platform-qa/SKILL.md) includes a Bash helper for environments where the files already exist. Use the API above on storage-constrained machines. The skill becomes discoverable when Codex opens a workspace containing this branch.
4. Review the first failing step. Inspect annotations, test counts, console diagnostics, performance samples, screenshot diffs and crash evidence on GitHub. Keep the failed run. Reproduce under the same label, apply a minimal patch, rerun the failing lane and adjacent suites, then verify new builds. A timeout or an unavailable simulator is a coverage gap. Never relax a threshold to claim success.
5. Dispatch `dashboard` last. Open the run summary. It reads the latest 100 manual CI runs on that branch and the newest 100 artifacts. It lists last green runs, timestamps, architecture, job logs, elapsed time, available test counts, recent performance samples and retained evidence. Historical results belong to their linked commits. A missing metric is unknown. Compare like-for-like hosts and workloads and repeat before treating a timing change as a regression.

## Selective jobs

| Input | Work and limits |
| --- | --- |
| ci / web | Existing build, TypeScript, Node, release tests and Astro website. ci also runs Linux Rust tests and Clippy. Existing automatic CI skips documentation-only changes. |
| browser-complete | Run the four Chrome and four WebKit application shards, approval and sanitizer cases in both engines, all six website profiles, and pinned visual comparisons. Each website profile uses the built site on runner loopback. Chrome runs on Ubuntu and the website WebKit profiles use standard macOS 15. Playwright mobile viewports simulate a device. They cannot establish performance on a phone. The aggregate run keeps images on ephemeral machines. Use this lane for a complete browser gate. |
| browser-extras / site-browser | The first runs the website, sanitizer, approval and visual checks without the application shards. The second runs only the website. The README screenshot generator creates promotional assets and is separate from the browser gate. |
| regression / chromium / webkit | Both engines or one, split into four shards per engine. Existing full Chrome suite or configured WebKit subset on Ubuntu with preview IPC. These simulate agent runs, threads, terminals, files, GitHub, remote control and other desktop operations. No real agents are charged. The Chrome shard containing the simulator uses a single worker. The full application jobs disable screencast tracing to avoid competing with input latency measurements. Failure screenshots remain on the runner. |
| recheck / retry-chrome / retry-webkit | Add `-f 'inputs[previous]=RUN_ID'` to the dispatch command with the numeric ID of a prior regression run. Each job checks the branch and source workflow, then reruns failed test locations for the selected engine. The job refuses incomplete failure summaries. The selector follows unchanged test definitions after line shifts. It reruns the entire file when a line is ambiguous. Use a full regression after larger changes. The retry selector targets the application shards. Run the other checks through browser-extras or their individual lanes. The new result does not replace the original run. |
| diagnose / diagnose-webkit | Supply `-f 'inputs[locations]=tests/simulator.spec.ts:80'` or up to 30 space-separated Chrome or WebKit locations from the selected ref. A single case runs three times on a single worker to expose timing drift. Verify the test names and count. |
| evidence | Review the newest short-lived synthetic captures per group on this branch. A hosted runner checks dimensions, grayscale range, blank frames and a set of crash indicators. Only approved OCR words appear. Check input run IDs and missing groups separately. |
| sanitizer | Both browser engines, approval modes, rich questions, custom views, Markdown and missing sanitized fragments. |
| visual | WebKit workspace and Settings in both themes. The reference is built separately from d6bc940 on the same runner. The candidate cannot update it. Pixel difference ceiling is 0.2%. Also checks touch navigation, overflow, orientation, offline DOM retention and reconnection on the website at 375×667, 430×932, 768×1024 and 1024×1366 plus rotations. Offline reload is unverified. |
| simulator | System browser on installed Xcode iPhone and iPad simulators. Checks a loopback website response and a runner-only page probe for a rendered heading, visible document and no horizontal overflow. Saves JPEGs. No native iOS app or provisioning. |
| mobile | Mobile and relay typechecks, tests and mobile lint. A disposable Rust crate uses the desktop source and dependency lock to open a deterministic mobile frame. No real device keys. |
| avd / android / android-tablet / android-both | Use avd to preflight API 33 without building. android-both builds each profile in a separate hosted VM to isolate KVM and AVD state. Expo SDK 58 Android prebuild and Gradle on Ubuntu. x86_64 development APK with generated test key. API 33 phone or API 35 tablet via KVM, ADB launch, swipe, background and resume, memory and uninstall. Compare the actual image dimensions with the requested screen size. No production signing, store submission or native iOS build. |
| candidate / debian / fedora | Recheck the pinned [0.3.52 candidate](https://github.com/vv3607527-creator/venky-code/actions/runs/50429187099). Download happens only on runners. For new candidates review origin, source SHA, workflow path, success, version, digest and expiry before updating the constants in qa-desktop.yml and dashboard.mjs. Expired assets require a new authorized candidate. |
| desktop / linux / linux-arm / windows / windows-arm / mac-intel / mac-arm | Build the selected development installers from the dispatch ref with fast QA compiler settings. Validate checksums and run platform checks. The hosted Mac opens only the developer app just built in that job using ordinary Launch Services. Fresh Windows and Ubuntu runs capture only the verified app window, with single-process CPU and memory samples. Downloaded DMGs only receive distribution checks. Never override Gatekeeper. |
| audit / patch-preview | npm audit fails at high severity. Outdated packages are advisory. Preview mutates ephemeral lockfiles only and may suggest major transitive changes. Review every version and retain the original audit failure until fixed. Use the previous candidate SBOM for historical native dependency coverage. |
| all | Expensive manual combination. Prefer individual lanes. Separate dashboard, pinned candidate, tablet and patch-preview jobs remain opt-in. |

## Maintenance and evidence

The [workflow history](https://github.com/vv3607527-creator/venky-code/actions/workflows/ci.yml?query=branch%3Acodex%2Fvenky-cross-platform-qa) includes earlier failures. The dashboard reports the latest attempt by lane. An old failed single-platform lane can coexist with a newer passing matrix job. Compare the commit and job URLs in [the verification report](qa-results.md). A fresh manual snapshot is required after new results. No web server runs continuously.

For a startup failure, inspect the last successful lifecycle event and process exit status. Check X11 window ownership and loader messages on Linux, registration and NSIS exit codes on Windows, and Launch Services, code signature and Gatekeeper results on macOS. On Android inspect the bounded crash excerpt on a missing process and the resumed activity. Keep private diagnostic dumps and Playwright traces off public artifact storage. Only recreate crashes with isolated fixtures. Check the release notes and dependency changes between the last passing revision and the first failure.

The [desktop verifier](../.github/workflows/qa-desktop.yml) reuses scripts/release. Production packaging, optimized builds, signing, provenance and release approval remain separate. Fresh development binaries stay on ephemeral runners because public Actions artifacts are visible to repository readers. Only synthetic screenshots are retained for one day. Public reports may include only synthetic fixtures and aggregate measurements. Never include personal accounts, project files, runner environment dumps or private crash data in evidence. Existing public candidate assets keep their original expiry.

GitHub-hosted Linux and Windows environments use clean machines. The two distribution containers use a non-root account with runtime networking disabled. They share Ubuntu's kernel. Xvfb verifies X11 and cannot prove a complete Wayland desktop or portal integration. AppImage, NSIS and DMG are the supported packages here. DEB and RPM are outside the existing release configuration.

The repository contains an Expo companion and an Astro product site. There is no identified installable iOS PWA entry in this tree. An authorized PWA source or URL is required for Add to Home Screen, standalone mode, service-worker cache, offline relaunch, safe-area, real keyboard, pairing and authenticated mobile workflows. Preserve sideloading and the current distribution policy. Never substitute the desktop preview or website for the companion.

For a failure record the target and source, environment, first failing assertion, minimal reproduction, user impact, suspected cause, patch, rerun URL, remaining risk and owner decision. Distinguish PASS for a verified scope, FAIL for an observed failure, PARTIAL for incomplete coverage, BLOCKED for an unavailable prerequisite and NOT TESTED for unexecuted work.

See [cost controls](qa-cost.md) and [verification results](qa-results.md).