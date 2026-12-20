---
name: venky-cross-platform-qa
description: Test, debug and maintain VENKY Code on GitHub-hosted runners. Use for Windows, macOS, Linux, Android, iPhone or iPad compatibility, visual regressions, performance, dependency maintenance and release-candidate verification.
---

# VENKY Code cloud QA

Read [the lab guide](../../../docs/qa-lab.md) and review the target ref, changed paths, CI history and open fixes. Use read-only metadata commands with Git optional locks disabled. Keep user work intact. Work on a dedicated cloud branch using the GitHub API. Never clone, build, install dependencies, fetch artifacts, save logs or clean storage on the user's PC.

Use `bash .agents/skills/venky-cross-platform-qa/scripts/run.sh LANE --check` for a zero-write preflight, then replace the flag with `--dispatch` for an authorized run. Set QA_REF to the branch. Inspect the branch workflow first. Require a public repository, standard hosted labels, available free storage and no paid service. Never change visibility or spending controls. Check running jobs before requesting another run. Use individual lanes first.

- For UI regressions run visual plus chromium or webkit. Review pixel counts, layout assertions and ready times. Compare the same device and engine. Keep failures visible and never regenerate expected images from the candidate.
- For desktop library coverage use native. Use extras-rust, tools-rust and sim-rust for the reviewed opt-ins. Never run the entire ignored set. Check [the inventory](../../../docs/qa-exclusions.md) before adding a test. Keep provider calls to metadata and synthetic inputs.
- For native behavior distinguish fresh builds from pinned candidate checks. Use windows-pty for PowerShell, Command Prompt, workspace identity, file writes, Git and bounded shutdown on Server 2022 x64 and Windows 11 ARM64. ConPTY needs a response to the startup cursor-position query even on a headless worker. On old Windows, keep draining output while closing the pseudoconsole. Use final paths for working-directory identity when Windows reports an 8.3 alias.
- Use windows-ui-x64 or windows-ui-arm for a fresh, architecture-specific installer and workspace run. Require the owned app window to have foreground focus before sending input. If the same hosted image refuses focus after diagnosis, record install, launch and uninstall separately from keyboard interaction. Use the native PTY results to assess the shell and workspace independently.
- Use xcode-rust for all four reviewed simulator tests on the standard Xcode 27 runner. Record the Xcode build, runtime build, boot stages, AXe results, CoreDevice display discovery and precise failing assertion. Pair the Duo with the selected Xcode runtime and keep the assertions intact. The simulator and safari-pwa lanes independently verify branded Safari on iPhone and iPad. Use mac-arm and mac-intel for fresh ad-hoc development builds. Developer ID, notarization and Gatekeeper distribution are separate checks. Never publish, tag or merge for verification.
- For mobile use mobile then android or android-tablet. Use companion and safari-pwa for Connect and simulator for the website. Separate the offline demo, fixture TLS and simulator loopback from any authorized HTTPS staging evidence. Require a real installation and relaunch before claiming Home Screen coverage. Preserve web distribution and never add a native iOS build without authorization.
- For maintenance use inventory, audit, patch-preview and the existing release SBOM evidence. Try updating the parent within its declared SDK range when upstream removes an affected dependency. Check every remaining path with npm explain and keep the audit gate active. Get approval for major upgrades. Use fixtures only. Never use real credentials, private screenshots or live billable agents.

Use QA_PREVIOUS with recheck to rerun failed locations from an earlier full regression. Use QA_CASES with diagnose to reproduce a short list of Chrome tests. Run evidence after captures to inspect only synthetic images on a disposable runner. A successful OCR job verifies basic image quality only.

Inspect failed steps and the first actionable error. Reproduce on the same runner class. Make the smallest supported change, run the failed check and adjacent tests, then rebuild affected targets. Stop on a reproducible external blocker, unresolved authorization or a paid requirement. Record unresolved failures. Run dashboard last.

Report each platform with version and commit, UTC time, environment and architecture, build, launch, install, tests passed/failed/skipped, evidence link and expiry, performance, known issue, fix and rerun. Use PASS, FAIL, PARTIAL, BLOCKED and NOT TESTED. Report storage and billing limits separately.
