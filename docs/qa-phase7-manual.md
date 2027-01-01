# Phase 7 physical-device, isolation, and distribution kit

This guide covers the manual verification steps that cannot be completed on standard headless GitHub-hosted runners. Pair it with [the Phase 7 verification report](qa-phase7.md) for the exact candidate SHA, fresh seven-target package download links, byte counts, SHA-256 checksums, expiry timestamps, and automated CI results.

> **Protection boundary — do not overwrite existing installations.**
> - On **Windows 11 x64**, the existing VENKY Code installation (previously reported as `0.3.52`) and its per-user app data directory MUST remain untouched. Do **not** upgrade, reinstall, uninstall, migrate, or clear data on that installation without explicit owner approval.
> - On **Vivo T1 5G (Android 14)**, the existing VENKY Code app (`ai.venky.mobile`) and its accounts, storage, cache, and relay connection MUST remain untouched. Do **not** sideload the Phase 6 or Phase 7 APK onto the device's existing profile.
> - Do **not** reset GitHub OAuth sign-in, device pairing, relay state, or production environment variables during QA.

## 1. Read-only inspection of the existing Windows installation (no launch or upgrade)

Run only read-only checks from PowerShell on the user's Windows 11 x64 laptop before authorizing any interactive testing:

```powershell
# Locate installed executable and version metadata without launching or modifying anything
$paths = @(
  "$env:LOCALAPPDATA\VENKY Code\VENKY Code.exe",
  "$env:LOCALAPPDATA\Programs\VENKY Code\VENKY Code.exe"
)
foreach ($p in $paths) {
  if (Test-Path -LiteralPath $p) {
    Get-Item -LiteralPath $p | Select-Object FullName, Length, LastWriteTimeUtc
    (Get-Item -LiteralPath $p).VersionInfo | Select-Object ProductName, FileVersion, ProductVersion, CompanyName
    Get-AuthenticodeSignature -LiteralPath $p | Select-Object Status, SignerCertificate
  }
}

# Check per-user app data directory existence only (do not read secrets or modify files)
$dataDir = "$env:APPDATA\ai.venky.desktop"
if (Test-Path -LiteralPath $dataDir) {
  Get-ChildItem -LiteralPath $dataDir -Name
}

# Check uninstall registry entry (read-only)
Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue |
  Where-Object { $_.DisplayName -match 'VENKY' } |
  Select-Object DisplayName, DisplayVersion, Publisher, InstallLocation
```

**Why version verification matters:** source inspection confirmed a critical updater difference between `0.3.52` and `0.3.53`:

- `0.3.52` (`d6bc940`): `plugins.updater.endpoints` still pointed to `https://github.com/aicodeking/pandacode/releases/latest/download/latest.json` with upstream public key `378D4FF0CB8C4F81`.
- `0.3.53` (`47ad804`, current `main`): `plugins.updater.endpoints` points to `https://github.com/vv3607527-creator/venky-code/releases/latest/download/latest.json` with VENKY Code's dedicated key `2168A22AA1DE146D`.

If the laptop still runs `0.3.52`, its auto-updater points to the upstream PandaCode repository and will not trust `vv3607527-creator/venky-code` signatures. Record the installed version and do **not** trigger an update or overwrite until explicitly approved.

## 2. Record format and isolation rules

For every manual row, record: UTC date, exact source SHA, downloaded file name, byte count, SHA-256, OS version, architecture, device model, app version, and result (`PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`). Attach only synthetic evidence (no tokens, private projects, pairing codes, or account details).

- **Windows isolation:** Use a separate disposable local standard Windows account solely for QA (only if explicitly approved). Current-user NSIS installation and `%APPDATA%\ai.venky.desktop` stay isolated per Windows account.
- **Android isolation:** Development APKs use the normal package ID `ai.venky.mobile` and an ephemeral `CN=Android Debug` key. Android refuses in-place upgrades across mismatched signing keys and risks disturbing existing data. Use a separate approved disposable Android device or isolated Android profile only.
- **Source vs emulator vs device:** Never mark a physical-device row `PASS` based on source review, unit tests, or emulator runs.

## 3. Windows 11 x64 and ARM64 isolated checklist

Verify architecture (`Settings → System → About`), download only the matching ZIP from [qa-phase7.md](qa-phase7.md#fresh-77-0354-rc-qa-packages-run-52510976529-verify-development-pass) (or [baseline PR #7 table](qa-phase7.md#4-fresh-phase-7-qa-packages-77-verified)), extract to a new folder, and validate hash, length, and signature:

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\VENKY-Windows-x64-setup.exe'
Get-Item -LiteralPath '.\VENKY-Windows-x64-setup.exe' | Select-Object Name, Length
Get-AuthenticodeSignature -LiteralPath '.\VENKY-Windows-x64-setup.exe' | Select-Object Status
```

Expect `NotSigned` for unsigned QA builds. Create a disposable scratch repository in the isolated QA account:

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
| W01 | Install in isolated QA account, launch from Start | Responsive rendered workspace; no crash; record unsigned publisher status. |
| W02 | Press `Ctrl+,`; adjust a harmless appearance setting; set updates to Off for QA; press `Esc`; reopen | Setting persisted; dialog dismisses and focus returns. |
| W03 | Press `Ctrl+K`; filter for Open project; enter the scratch path or browse; confirm | Project form and glass plate render; scratch workspace opens with exact path. |
| W04 | Create a new task in the scratch project; switch task and project | Task appears; active workspace remains correct. |
| W05 | Press `Ctrl+J` to open terminal; run `Get-Location`, `git status --short`, `Get-Content sample.txt`; type with physical keys; resize and toggle `Ctrl+J` | Canonical cwd matches scratch path; empty status; content `before`; prompt intact. |
| W06 | Run `Set-Content sample.txt after` and `Set-Content new.txt temporary`; inspect in Files tab and edit/save if editor enabled | Updated content shown; untracked file visible; no errors. |
| W07 | Open Changes tab; compare with `git status --short` and `git diff -- sample.txt` | UI matches Git (`M sample.txt`, `?? new.txt`). |
| W08 | Test `Ctrl+F` in thread, `Ctrl+Shift+Space` launcher, `Esc`, `Alt+Tab` away and back, repeat shortcuts | Focused QA window owns keyboard queue; no keystrokes leak to other windows. |
| W09 | With an approved disposable no-cost provider fixture only: read-only prompt, Standard/Plan, deny and approve a write, stop and retry | Streams correctly, denial blocks write, approval modifies only scratch. Otherwise record `BLOCKED`. |
| W10 | Minimize/restore, quit from app menu, confirm exit, relaunch from Start | No hung process; task, setting, workspace, and file state restored. |
| W11 | Cancel invalid path in picker; reopen scratch; run `Get-Item missing-qa-file` then a valid command | Clear error; app remains responsive and terminal recovers. |
| W12 | Quit QA app and uninstall only the isolated QA copy via Windows Settings | QA binary removed; primary account installation and data unchanged. |

**ARM64-specific requirement:** Standard hosted ARM64 runners failed foreground keyboard ownership (`Focus unavailable. App session 2, probe session 2, foreground PID 3700. No keyboard input sent.`). On a real interactive Windows 11 ARM64 desktop, complete `W01`–`W12` with a physical keyboard (no CDP), recording architecture, foreground HWND/PID ownership, keyboard layout, Windows session ID, and WebView2 runtime version.

## 4. Android ARM64 isolated checklist (disposable device/profile only)

Do **not** execute on the Vivo T1 5G's existing installation. Confirm ARM64 architecture and verify `VENKY-Android-arm64-development.apk` SHA-256 before transferring only the APK.

| ID | Action | Expected / record |
| --- | --- | --- |
| A01 | Sideload verified APK in isolated device/profile and launch; revoke Install unknown apps permission afterward | Installs and renders without Metro server; record `CN=Android Debug` key status. |
| A02 | Inspect navigation, touch targets, system Back, rotation policy, and software keyboard | No clipped controls; orientation matches declared policy. |
| A03 | Offline / unconfigured state check | Clearly reports Connect is unconfigured/unavailable with **no** demo mode button, sample tasks, or mock host. |
| A04 | Home for 30 s, return via Recents, lock/unlock, reopen | Clean resume without crash. |
| A05 | Force stop via Android Settings and relaunch | Cold restart returns cleanly to unconfigured/signed-out Sign In screen with zero demo controls. |
| A06 | Airplane mode: reopen, navigate, attempt connection, restore network | Clear offline message; UI stays responsive; recovers cleanly. |
| A07 | (Approval required) Isolated staging sign-in, select disposable desktop, pair with fresh 10-minute single-use code and minimum scope (`view` or `control`) | Only approved disposable host/workspace visible; no private account data. |
| A08 | (Approval required) Open synthetic task, test permitted action, verify denied action is blocked (`view` cannot send; `control` cannot start/merge) | Desktop and phone stay synchronized; scope enforced. |
| A09 | (Approval required) Background during run, resume, force stop, relaunch, disconnect/reconnect | Valid session restores, presence updates, no duplicate replay. |
| A10 | (Approval required) Logout and revoke test device on desktop; retry stale pairing code | Stale code/token rejected; zero access retained. |
| A11 | Uninstall only the isolated QA APK | Disposable copy removed; existing user installation untouched. |

For ARM64 Android tablets, use the same APK and additionally verify landscape/portrait, split-screen, and external keyboard navigation.

## 5. Isolated staging authentication and iPhone/iPad Safari PWA checklist (approval required)

**Current live-site blocker:** `https://venky-code.vercel.app/` currently serves the root Vite desktop bundle (487 bytes) and `https://venky-code.vercel.app/connect/` returns HTTP `404`. Complete an approved isolated staging deployment before running `C01`–`C08`.

Prerequisites (do **not** reuse production accounts or credentials):
- Disposable GitHub account and GitHub OAuth App with Device Flow enabled (no client secret needed on clients; relay holds `GITHUB_CLIENT_SECRET` only for `/applications/{client_id}/token` app-verification).
- Isolated Cloudflare Worker relay (`relay/`) with `SESSION_SECRET` (≥ 32 chars), `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and rate limiters.
- Dedicated HTTPS origin serving `mobile/pwa/dist/` under `/connect/` via `mobile/pwa/gateway.mjs` with `__Host-` `HttpOnly` `Secure` cookies and WebSocket proxy to the relay.
- Staging-configured desktop and mobile builds built with `VENKYCODE_RELAY_URL` and `VENKYCODE_GITHUB_CLIENT_ID`.

| ID | Step | Expected |
| --- | --- | --- |
| C01 | Start GitHub device flow, cancel once; retry and complete on isolated GitHub account; test expired code | Cancelled/expired codes never create a session; valid approval stores only relay token. |
| C02 | Enable remote control on disposable desktop; issue pairing code (10 min / max 5 tries); test wrong, expired, replayed, and valid code | Only valid single-use code succeeds; wrong guesses exhaust code after 5 tries. |
| C03 | Verify task list, message text, diff, `view`/`control`/`full` scopes, approval/denial, stop, disconnect/reconnect | E2EE payloads match desktop; unauthorized methods refused; no replay. |
| C04 | Force stop Android and relaunch; logout on Android; revoke device on desktop; revoke OAuth grant | Revoked session/token refused immediately; fresh sign-in required. |
| C05 | On real iPhone and iPad Safari, open staging `https://.../connect/`; verify TLS, manifest, responsive layout; Share → Add to Home Screen; close Safari and launch icon | Standalone window without Safari toolbar; proper icon and layout. Record OS/model separately. |
| C06 | Open once online, terminate standalone app, enable airplane mode, reopen icon | Cached app shell opens offline; authenticated actions unavailable; no stale replay. |
| C07 | Sign in and pair web app with fresh code; test task; terminate and reopen; sign out and revoke device | Web key is memory-only so reload requires re-authentication; logout and revocation work. |
| C08 | Remove QA Home Screen icon, test-origin browser data, and revoke test device | Cleanly removed; primary accounts untouched. |

## 6. Interactive Apple Silicon Mac simulator procedure

On hosted `xcode-27` runners (30 December 2026 UTC), **3 of 4** original cases passed with all assertions unchanged (`live_duo_taps_by_label_and_point_on_the_inner_display` in `52565915163`, `live_duo_folds_shows_both_displays_and_taps_the_inner_one` in `52699178762` with Open `3.52 s` / Closed `2.20 s` `< 4 s`, and `live_booted_simulator_answers_every_call` in `52699118209`). **`live_agent_loop_sees_points_and_acts`** remains open (`AXe tap: Error: Input stopped.` at `src/simulator/tools.rs:259:87`). Execute on an authorized local Apple Silicon Mac (macOS 26.6+, Xcode 27.1+, matching iOS 27.1 Duo runtime and ordinary iPhone runtime, AXe installed, Accessibility and Screen Recording granted to Terminal):

1. Build cleanly: `npm ci --no-audit && npm run build && cargo test --locked --manifest-path src-tauri/Cargo.toml --lib --no-run`.
2. Capture inventory: `xcodebuild -version`, `xcrun simctl list runtimes`, `xcrun simctl list devicetypes`, `xcrun simctl list -j`, `axe --version`.
3. Create disposable simulators (`xcrun simctl create "VENKY QA phone" ...`, `xcrun simctl create "VENKY QA Duo" ...`), export `VENKY_QA_SIMULATOR=<UDID>`, boot with `xcrun simctl boot` and `xcrun simctl bootstatus -b`, and open Simulator / Device Hub visibly.
4. Run bounded independent probes (30–60 s each; boot up to 240 s) before running assertions:
   ```bash
   xcrun simctl list devices booted -j
   xcrun simctl spawn "$VENKY_QA_SIMULATOR" launchctl print system/com.apple.SpringBoard
   xcrun simctl io "$VENKY_QA_SIMULATOR" screenshot /tmp/venky-qa-phone.png
   axe describe-ui --udid "$VENKY_QA_SIMULATOR"
   axe button home --udid "$VENKY_QA_SIMULATOR"
   # Duo-only display and CoreDevice probes:
   xcrun simctl io "$VENKY_QA_SIMULATOR" screenshot --display=primary /tmp/venky-qa-duo.png
   xcrun devicectl device info displays --device "$VENKY_QA_SIMULATOR" --json-output -
   ```
5. Execute all four unchanged exact cases (do **not** relax the 4 s fold limit or Button/General assertions):
   ```bash
   cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::tests::live_booted_simulator_answers_every_call -- --ignored --exact --test-threads=1 --nocapture
   cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::tools::tests::live_agent_loop_sees_points_and_acts -- --ignored --exact --test-threads=1 --nocapture
   cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::duo::tests::live_duo_folds_shows_both_displays_and_taps_the_inner_one -- --ignored --exact --test-threads=1 --nocapture
   cargo test --locked --manifest-path src-tauri/Cargo.toml --lib simulator::duo::tests::live_duo_taps_by_label_and_point_on_the_inner_display -- --ignored --exact --test-threads=1 --nocapture
   ```
6. Shut down only the newly created QA simulators. Never reset existing user simulators.

## 7. Production signing, release gate, and rollback

| Platform | Required owner credentials / infrastructure | Paid account required? |
| --- | --- | --- |
| Windows x64 / ARM64 | Trusted Authenticode cert (`WINDOWS_CERT_PFX`, `WINDOWS_CERT_PASSWORD`) + RFC 3161 timestamping | Yes (CA code-signing certificate or HSM signing service) |
| macOS Intel / Apple Silicon | Developer ID Application `.p12`, password, identity, App Store Connect API key (`APPLE_*`) + notarization & stapling (also needed to resolve the fatal `Internal Xprotect Error` diagnostic reported by `syspolicy_check` on ad-hoc DMGs) | Yes (Apple Developer Program membership) |
| Android ARM64 | Permanent PKCS12/JKS keystore (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) | Keystore itself is free; Play Store listing requires one-time Google Play Console fee (optional if sideloading) |
| iOS / iPadOS PWA | HTTPS origin + `relay/` + `mobile/pwa/gateway.mjs` + GitHub OAuth App | No Apple membership needed for PWA (native iOS App Store/TestFlight requires Apple Developer Program) |
| Linux x64 / ARM64 | Ed25519 Tauri updater minisign key (`TAURI_SIGNING_PRIVATE_KEY`) + `.sha256` sidecars | No |

**Rollback rule:** Keep prior verified signed releases and `latest.json`. If a QA build fails, stop and uninstall only the isolated QA copy. If a future production release fails, pause rollout and ship a forward repair release from a known-good signed commit rather than downgrading updater signatures or unsigned artifacts. Preserve schema and user data compatibility across upgrades.
