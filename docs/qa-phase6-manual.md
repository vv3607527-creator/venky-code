# Phase 6 physical-device and distribution kit

**Historical packages only.** The [original Phase 6 run](https://github.com/vv3607527-creator/venky-code/actions/runs/50751827023) built `df8e00bad371766f406dfee0e5782ca33601894f`. Its Android APK includes demo mode. Rerunning the same job still uses that source. For current QA, use a fresh build from a reviewed revision containing [the removal](https://github.com/vv3607527-creator/venky-code/commit/ee645d76). Verify the source SHA in the archive, checksum and signing status before distributing it. Desktop and Android Connect need matching approved staging configuration for live tests.

## Record and isolate

Write the date, exact source SHA, downloaded file name, byte size, SHA-256, OS version, architecture, test device, app version and result for each numbered row. Use PASS only after observing the expected result, FAIL with the first failing step and error, BLOCKED when a prerequisite is missing, and NOT RUN for untouched rows. Attach only synthetic evidence without tokens, private projects, pairing codes or account details.

Do not install over an existing VENKY Code copy or open a real project. Windows uses current-user installation and per-user app data: use a fresh local standard Windows account solely for QA if you explicitly approve creating one; otherwise stop if VENKY Code is installed or its app data exists. On Android, check Settings → Apps across profiles for every VENKY Code installation. With authorized ADB, use `adb -d shell pm list packages -u --user <id> venky` for each accessible profile. Include test and legacy IDs as well as `ai.venky.mobile`. A different package ID can install a second copy. Never uninstall existing software or clear existing data. Screenshots and logs should show only the scratch project. No repository clone, SDK, local build, or downloading other platform archives is necessary on the laptop.

## Windows 11 x64 laptop

In Settings → System → About verify System type is 64-bit x64. Download only Windows x64 ZIP, extract to a new folder, then compare the listed SHA-256 to the installer and its sidecar:

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\VENKY-Windows-x64-setup.exe'
Get-Item -LiteralPath '.\VENKY-Windows-x64-setup.exe' | Select-Object Name,Length
Get-AuthenticodeSignature -LiteralPath '.\VENKY-Windows-x64-setup.exe' | Select-Object Status
```

Expected digest and byte count must match the package table. An unsigned installer reports NotSigned. If approval is given to run this exact development package, use the normal current-user installer; if Windows blocks it by policy, report BLOCKED. WebView2 Evergreen may be installed by NSIS only if absent (requires owner consent and internet). No global policy changes. Quit any running QA instance. Keep only the expanded installer until verification is complete.

Create a disposable workspace using PowerShell in the isolated account (Git must already be installed; no installation is required for other tests):

```powershell
$qa = Join-Path $env:TEMP ('VENKY QA ' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $qa
git -C "$qa" init
Set-Content -LiteralPath (Join-Path $qa 'sample.txt') -Value 'before'
git -C "$qa" add sample.txt
git -C "$qa" -c user.name=QA -c user.email=qa@example.invalid commit -m 'QA baseline'
$qa
```

| ID | Action | Expected / record |
| --- | --- | --- |
| W01 | Install, launch from Start, inspect window and title | Responsive rendered workspace; no crash; record unsigned publisher status. |
| W02 | Open Settings with Ctrl+Comma; choose a harmless appearance setting; set updates to Off for the QA account; close with Esc. Reopen and verify. | Setting retained; dialog dismisses and keyboard focus returns. |
| W03 | Press Ctrl+K. Filter for Open project, press Enter, enter the printed scratch path or browse to it. Confirm. | Project form and plate visible; project name/path correct; no other project opened. |
| W04 | Create a new task in the QA project; switch between task and project. | Task appears and correct workspace remains selected. |
| W05 | Ctrl+J to open terminal. Run `Get-Location`, `git status --short`, `Get-Content sample.txt`; type in terminal with physical keys and press Enter. Resize terminal and use Ctrl+J twice. | Path matches scratch workspace (canonical path), empty status before edit, text before, output and prompt intact. |
| W06 | In terminal run `Set-Content sample.txt after` and `Set-Content new.txt temporary`; open Files inspector, open sample.txt, and examine content. If file editor supports editing, use it to change sample to after-ui and save; otherwise use terminal to edit. | sample shows changed content, new file exists, no errors. Record actual edit route. |
| W07 | Open Changes; run `git status --short` and `git diff -- sample.txt` in terminal. | Modified tracked sample.txt and untracked new.txt, diff from before; UI agrees. |
| W08 | Press Ctrl+F in conversation; test Ctrl+Shift+Space launcher, dismiss with Esc; click different windows, return with Alt+Tab, repeat keyboard shortcuts. | Focused QA app receives input; launcher behavior documented; no keystrokes go to another app. |
| W09 | With the approved isolated no-cost agent/provider fixture only, send a read-only prompt to show sample.txt. Exercise Standard and Plan, request a write to new.txt, deny once and approve once; stop a long synthetic task and retry. | Output streams, approvals reflect choice, denial cannot write, approval affects only scratch, stop responsive and retry succeeds. Otherwise mark BLOCKED; signed-out messaging can be tested without logging in. |
| W10 | Minimize and restore, switch away, return; close app from its menu, confirm exit, relaunch from Start. | No hidden window/frozen input; persisted task, setting, workspace and file changes restored. |
| W11 | Attempt to open an invalid path from file picker, cancel, reopen scratch; run `Get-Item missing-qa-file` and then a valid command. | Clear failure; app stays responsive and valid workspace/terminal recovers. |
| W12 | Quit all QA tasks, then Settings → Apps → Installed apps → VENKY Code → Uninstall in the isolated QA account. | QA executable removed; verify other accounts and existing projects unchanged. Leave scratch data unless you explicitly elect to remove it. |

For Windows 11 ARM64 use the matching ARM64 installer on an actual interactive ARM64 desktop. Complete W01–W12 with the real keyboard, no CDP. Record architecture, active window and PID (foreground window should belong to VENKY Code), keyboard layout, Windows session and WebView2 version. The failure of foreground ownership on hosted session 2 is not a pass. Do not send system keys to an unfocused program. If no interactive ARM64 machine, record BLOCKED.

## Vivo T1 5G (Android 14)

**Existing app check.** Open only the installed copy and read Settings → Account or the sign-in screen. A relay connection and online computer indicate live mode. If a legacy build says “Exploring the demo”, use Settings → Leave demo only when the owner requests it. A missing Connect configuration is a separate issue. Keep existing sessions and data intact. Skip the installation, restart, account and removal steps below on personal installations.

**Fresh test on an approved, isolated device.** Record model, Android version and ARM64 support. Stop if any VENKY Code installation or retained app data is present. Verify the actual APK filename, signer and SHA-256 against that run’s evidence with `Get-FileHash -Algorithm SHA256 -LiteralPath '<extracted APK path>'`. Transfer only the verified APK. Never remove a previous installation to resolve a signing conflict.

| ID | Action | Expected / record |
| --- | --- | --- |
| A01 | Tap APK in Files; if necessary explicitly allow Install unknown apps for that specific source, install and launch. Revoke that permission after installation. | Android package installer completes, VENKY Code renders without Metro server; if system blocks the install, report BLOCKED. |
| A02 | Inspect the sign-in screen, touch targets and system Back. Rotate if permitted. | Screen fits a 1080-class phone, controls are visible and orientation follows app policy. |
| A03 | Check the signed-out screen before connecting. | Configured builds offer GitHub sign-in. Unconfigured builds explain the missing configuration. Neither offers demo controls or sample tasks. |
| A04 | Tap Home, wait 30 seconds, return using Recents. Lock, unlock and reopen. | The same signed-out screen returns without a crash or demo controls. |
| A05 | Settings → Apps → VENKY Code → Force stop. Reopen. | The fresh process shows sign-in or the configuration message without demo controls or sample tasks. |
| A06 | Airplane mode; reopen, navigate and attempt a connection. Restore network. | Clear offline/unavailable state, responsive controls and recoverable connectivity. |
| A07 | Under separate staging approval, authenticate, select test desktop, pair using typed fresh code and minimum scope (see below). Inspect Inbox, Computers, Settings and keyboard navigation. | Tabs and keyboard work. Only selected isolated host and temporary workspace visible; no private account data. |
| A08 | Open desktop's synthetic task; review, send one approved fixture prompt, approve/deny, stop and refresh. | Desktop and phone agree; denied scope is enforced, no duplicate send. Native mobile is a controller; editing and terminal commands execute on desktop. |
| A09 | Background while fixture runs, resume, force stop and relaunch; disconnect network and reconnect. | Device session restored where valid, presence refreshes, no replay of interrupted operations. |
| A10 | Logout and revoke test Android device on desktop, retry connection using stale code. | Stale pairing rejected, no further task access. |
| A11 | Uninstall only this freshly installed QA app via Settings → Apps; optionally remove transferred QA APK. | QA app removed, source app/account unchanged. |

For an ARM64 Android tablet use the same APK and checklist. Add portrait/landscape, split-screen if OS supports it, touch targets, software and external keyboard, dialog visibility and recreation on resize. Record viewport and model. No physical tablet is available to the owner now.

## Isolated live authentication and iPhone/iPad Safari (approval required)

Prerequisites: owner-approved disposable GitHub identity and OAuth app (device flow), isolated relay, dedicated HTTPS origin with the reviewed /connect/ gateway, approved staging-configured desktop and mobile builds, and an isolated temporary desktop project. See [companion architecture and gateway requirements](qa-companion.md) and [Connect protocols](remote-access.md). Current downloadable packages have empty build-time connection settings; they can test installation and offline UI without credentials. Prepare staging only after the owner approves infrastructure, data and login scope. No real credentials or production deployment in Phase 6.

| ID | Step | Expected |
| --- | --- | --- |
| C01 | Initiate sign-in on staging, cancel once; issue new device flow and allow in isolated browser. Try expired code and retry. | Cancellation/expiry cannot create a session; successful flow returns the isolated identity. |
| C02 | Enable remote control on disposable desktop; generate minimum-scope code, pair phone and verify hostname/device key. Try wrong, expired and replayed code. | Only one correct pairing succeeds; rejected codes grant no access. |
| C03 | Verify task list, synthetic task text, diff, approve/deny, stop, scope restrictions; disconnect and reconnect. | Events match desktop; no unauthorized task/files, no replay. |
| C04 | Force stop Android and reopen; verify authenticated session persists or requires valid reauth. Logout on Android; revoke the device on desktop and revoke OAuth authorization in the isolated account. | Revoked session cannot reconnect; fresh explicit login required. |
| C05 | On both an iPhone and iPad, open staging https://.../connect/ in *Safari*. Verify certificate, entry, manifest and responsive layout. Share → Add to Home Screen (enable Open as Web App if displayed), name and Add. Close Safari; tap icon. | Separate standalone window without Safari toolbar, correct icon, layout and touch/back behavior. Record OS/model separately. |
| C06 | Open once online, terminate standalone app, enable airplane mode and tap icon again. | Cached shell appears on cold offline restart; authenticated task data/actions unavailable; no stale replay. Restore network. |
| C07 | Sign in and pair each installed web app with a fresh code; toggle background and test task. Terminate and reopen; then sign out and revoke stale Web devices from desktop. | Web key is memory-only, so full reload requires authentication again; expired cookies/revoked devices fail; logout and desktop revocation work. |
| C08 | Remove only the QA Home Screen icon and browser app data scoped to test origin, if explicitly approved. | Test app removed and associated test device revoked. |

## Interactive Mac simulator procedure (for an authorized Apple Silicon Mac)

Use a clean checkout of the candidate on that Mac, Xcode 27.1+ on macOS 26.6+ with matching iOS 27.1 Duo runtime, an ordinary iPhone runtime, Git, Node, Rust, and approved AXe installed via its published instructions. Record OS/Xcode/runtime/AXe versions. Enable Accessibility and Screen Recording for the testing terminal in System Settings with permission. Ensure Simulator/Device Hub is visible in a logged-in graphical session. Keep existing simulator data intact.

1. Build candidate assets from the committed lock (`npm ci --no-audit && npm run build`), compile once with `cargo test --locked --manifest-path src-tauri/Cargo.toml --lib --no-run`.
2. List inventory using `xcodebuild -version`, `xcrun simctl list runtimes`, `xcrun simctl list devicetypes`, `xcrun simctl list -j`, `axe --version`. Pick compatible runtime and device type IDs from this list.
3. Create one temporary device for each case with `xcrun simctl create "VENKY QA phone" "$TYPE" "$RUNTIME"` (use name VENKY QA Duo for Duo). Export only returned new UDID as `VENKY_QA_SIMULATOR`. Boot with `xcrun simctl boot "$VENKY_QA_SIMULATOR"` and `xcrun simctl bootstatus "$VENKY_QA_SIMULATOR" -b`. Open installed Simulator/Device Hub. Confirm this disposable device is on Home and responsive.
4. Before assertions, time each independent probe. Use a 30–60 second bounded command deadline (boot up to 240 seconds). On failure capture exit code, elapsed time and bounded CoreSimulator/CoreDevice logs, and stop the case instead of running assertions on an unhealthy environment.

```bash
xcrun simctl list devices booted -j
xcrun simctl spawn "$VENKY_QA_SIMULATOR" launchctl print system/com.apple.SpringBoard
# ordinary phone
xcrun simctl io "$VENKY_QA_SIMULATOR" screenshot /tmp/venky-qa-phone.png
axe describe-ui --udid "$VENKY_QA_SIMULATOR"
axe button home --udid "$VENKY_QA_SIMULATOR"
# Duo: explicit cover screenshot and display identity
xcrun simctl io "$VENKY_QA_SIMULATOR" screenshot --display=primary /tmp/venky-qa-duo.png
xcrun devicectl device info displays --device "$VENKY_QA_SIMULATOR" --json-output -
```

5. Verify native UI tree and input manually, including Settings launch from Home, back to Home, screenshot changes, and active display discovery for Duo. On Duo use the native helper path from the pinned code (AXe cannot reach inner display). Confirm the tree includes `Button "Settings"` at the actual icon center. Run the exact case on its matching fresh healthy device using the names below. Record actual assertion, result and timing; do not alter tests or the original four-second limit.

```bash
cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::tests::live_booted_simulator_answers_every_call -- --ignored --exact --test-threads=1 --nocapture
cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::tools::tests::live_agent_loop_sees_points_and_acts -- --ignored --exact --test-threads=1 --nocapture
cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::duo::tests::live_duo_folds_shows_both_displays_and_taps_the_inner_one -- --ignored --exact --test-threads=1 --nocapture
cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::duo::tests::live_duo_taps_by_label_and_point_on_the_inner_display -- --ignored --exact --test-threads=1 --nocapture
```

| Test | PASS criterion from existing assertions |
| --- | --- |
| Ordinary live smoke | All calls including Home, swipe, screenshots and successive frames answer. |
| Agent loop | Coordinates and label actions change real UI and Settings/General visible. |
| Duo fold | Ten cycles, both display selections, first open/closed frame within original 4 s, inner Settings interaction. |
| Duo tap | Native accessibility Button role, icon center in original expected region, actual label tap and actual coordinate tap each change inner screenshot and open Settings/General. |

Record the baseline healthy probe and failing assertion together. A repeated independent service timeout is an infrastructure blocker. An assertion failure with healthy probes requires application investigation. Shutdown only your newly created QA device; delete it only if separately authorized. No existing simulator is reset.

## Release preparation (procedure only)

- **Windows:** obtain an owner-approved trusted Authenticode code-signing identity and protected signing service or hardware key. On authorized Windows build host sign the final NSIS installer (and application executable before bundling) with Microsoft SignTool SHA-256 and RFC 3161 timestamp using the approved CA timestamp endpoint. Verify with `signtool verify /pa /all /v <file>` and `Get-AuthenticodeSignature`. Rebuild/re-sign updater artifacts as needed, verify chain and clean quarantined install on x64 and ARM64. Optional Authenticode signing (`WINDOWS_CERT_PFX`, `WINDOWS_CERT_PASSWORD`) is wired into `release.yml`, but builds remain unsigned until an approved certificate is supplied. No purchase here.
- **macOS:** follow [repository signing](releasing.md#distribution-signing). Owner supplies Developer ID Application and notarization credentials through protected secret configuration; temporary CI keychain, Hardened Runtime, secure timestamp. Verify `codesign --verify --deep --strict`, inspect entitlements and target slices; use `xcrun notarytool submit ... --wait`, inspect result, `xcrun stapler staple` and `xcrun stapler validate`; assess app with `spctl --assess --type execute --verbose=4` after mounting quarantined DMG on Intel and Apple Silicon. Keep Gatekeeper enabled.
- **Android:** release APK/AAB signing supports optional `ANDROID_KEYSTORE_*` secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) in `release.yml` and `ci.yml`, with package ID `ai.venky.mobile`, monotonically increasing version code and final configured Connect values. Verify `apksigner verify --verbose --print-certs`, inspect ABI, digest and supported OS. Sideload only the APK from a trusted authorized distribution URL; enable source-specific permission temporarily. Test upgrade on isolated fixture with same release signature and app ID. Generated debug/QA keys cannot establish future upgrades; no store submission.
- **iOS/iPadOS PWA:** build using locked root/mobile packages and `node mobile/pwa/build.mjs`; serve generated assets on an explicitly approved HTTPS gateway under `/connect/` (`mobile/pwa/wrangler.jsonc`, `venky-connect`) with manifest and worker scope, secure cookies, and required staging bindings; perform C01–C08 then verify production distribution separately. Native iOS/iPadOS (`supportsTablet: true`) App Store submission prep is tracked in [docs/app-store/SUBMITTING.md](app-store/SUBMITTING.md), pending Apple Developer membership, EAS setup (`eas init`), live paired review desktop, recaptured screenshots, and physical device verification.
- **Linux:** use native x64 and ARM64 builds, validate SHA-256 and native architecture, run on X11/XWayland using `chmod +x` and direct launch, then `APPIMAGE_EXTRACT_AND_RUN=1` when FUSE unavailable; test Ubuntu x64/ARM64, Fedora and Debian. Native Wayland without XWayland and distro-specific DEB/RPM are outside the tested path.
- **Release gate:** green full regression and CI, audit threshold, reviewed remaining moderate risks, physical and interactive device checklists, signing/notarization, fresh package checksums and SBOM/provenance, update signing and rollback rehearsal, reviewed release notes, owner approval. Only then follow [releasing.md](releasing.md) to version, tag and publish. Never run those commands during QA.
- **Rollback:** before publishing retain previous signed installers, checksums, manifest and test backup. If candidate fails during QA, stop, keep evidence, uninstall only isolated QA copy and return to prior known-good package. For released software, pause further rollout, notify users, approve a new repair release from a reviewed known-good source; never distribute an older unsigned or downgraded artifact via updater. Preserve app data and migration compatibility; restore backups only with consent, and test schema recovery in an isolated copy. Revoke any compromised signing/relay credentials through approved process. No rollback, tag, merge or release has been executed here.
