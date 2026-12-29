# Phase 7 physical-device, isolation, and distribution kit

This guide covers the manual verification steps that cannot be completed on standard headless GitHub-hosted runners. Pair it with [the Phase 7 verification report](qa-phase7.md) for the exact candidate SHA, fresh seven-target package download links, byte counts, SHA-256 checksums, expiry timestamps, and automated CI results.

> **The existing Windows app and the entire Vivo phone are protected.** This guide grants no authorization to install, launch, change settings, update, uninstall, clear data, change accounts, issue pairing codes or reset the relay. Do not use a second profile on either device. Restrict interaction to separate disposable hardware after explicit owner approval. Never post a secret or personal screenshot.
>
> Hold both development DMGs pending investigation of the fatal internal XProtect error. Do not disable or override security controls.

## 1. Read-only inspection of the existing Windows installation (no launch or upgrade)

The Windows inspection has already been completed. A repeat check may use these read-only PowerShell queries. Do not open the app, read database contents, print personal paths or invoke the updater.

```powershell
$exe = Join-Path $env:LOCALAPPDATA 'VENKY Code\venky.exe'
if (Test-Path -LiteralPath $exe -PathType Leaf) {
  $item = Get-Item -LiteralPath $exe
  $item | Select-Object Length, LastWriteTimeUtc
  $item.VersionInfo | Select-Object ProductName, FileVersion, ProductVersion
  (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash
}
foreach ($root in @($env:LOCALAPPDATA, $env:APPDATA)) {
  Test-Path -LiteralPath (Join-Path $root 'ai.venky.desktop') -PathType Container
}
Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue |
  Where-Object { $_.DisplayName -eq 'VENKY Code' } |
  Select-Object DisplayName, DisplayVersion, Publisher
```

Compare with [the recorded digest and updater observations](qa-phase7.md#2-existing-installation-protection-and-live-site-verification). The executable contains a legacy PandaCode endpoint. Its embedded frontend disables update operations. Startup can write application state. No runtime update check is implied.

On the Vivo, the owner can inspect App info without opening VENKY Code. Record the version and profile, and only if the app is already visible, whether the screen indicates sign-in, missing configuration, demo or an existing connection. An offline computer alone cannot distinguish those states. Do not sign in, re-pair, enable USB debugging or install an APK.

## 2. Record format and isolation rules

For every manual row, record: UTC date, exact source SHA, downloaded file name, byte count, SHA-256, OS version, architecture, device model, app version, and result (`PASS`, `FAIL`, `BLOCKED`, or `NOT RUN`). Attach only synthetic evidence (no tokens, private projects, pairing codes, or account details).

- **Windows isolation:** Use a separate disposable Windows machine with a standard test account and prior approval. Current-user NSIS installation and `%APPDATA%\ai.venky.desktop` stay isolated per Windows account.
- **Android isolation:** Development APKs use the normal package ID `ai.venky.mobile` and an ephemeral `CN=Android Debug` key. Android refuses in-place upgrades across mismatched signing keys and risks disturbing existing data. Use a separate approved disposable Android device without an existing installation in any profile.
- **Source vs emulator vs device:** Never mark a physical-device row `PASS` based on source review, unit tests, or emulator runs.

## 3. Windows 11 x64 and ARM64 isolated checklist

Verify architecture (`Settings → System → About`), download only the matching ZIP from [qa-phase7.md](qa-phase7.md#4-fresh-phase-7-qa-packages-77-verified), extract to a new folder, and validate hash, length, and signature:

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
| W12 | Quit the disposable QA app and record the result. | Verify shutdown. Any later removal requires separate approval. |

**ARM64-specific requirement:** Standard hosted ARM64 runners failed foreground keyboard ownership (`Focus unavailable. App session 2, probe session 2, foreground PID 3700. No keyboard input sent.`). On a real interactive Windows 11 ARM64 desktop, complete `W01`–`W12` with a physical keyboard (no CDP), recording architecture, foreground HWND/PID ownership, keyboard layout, Windows session ID, and WebView2 runtime version.

## 4. Android ARM64 isolated checklist (disposable device only)

Never use the Vivo for these steps. Confirm ARM64 architecture and verify `VENKY-Android-arm64-development.apk` SHA-256 before transferring only the APK.

| ID | Action | Expected / record |
| --- | --- | --- |
| A01 | Sideload verified APK in isolated device and launch; revoke Install unknown apps permission afterward | Installs and renders without Metro server; record `CN=Android Debug` key status. |
| A02 | Inspect navigation, touch targets, system Back, rotation policy, and software keyboard | No clipped controls; orientation matches declared policy. |
| A03 | Offline / unconfigured state check | Clearly reports Connect is unconfigured/unavailable with **no** demo mode button, sample tasks, or mock host. |
| A04 | Home for 30 s, return via Recents, lock/unlock, reopen | Clean resume without crash. |
| A05 | Force stop via Android Settings and relaunch | Cold restart returns cleanly to unconfigured/signed-out Sign In screen with zero demo controls. |
| A06 | Airplane mode: reopen, navigate, attempt connection, restore network | Clear offline message; UI stays responsive; recovers cleanly. |
| A07 | (Approval required) Isolated staging sign-in, select disposable desktop, pair with fresh 10-minute single-use code and minimum scope (`view` or `control`) | Only approved disposable host/workspace visible; no private account data. |
| A08 | (Approval required) Open synthetic task, test permitted action, verify denied action is blocked (`view` cannot send; `control` cannot start/merge) | Desktop and phone stay synchronized; scope enforced. |
| A09 | (Approval required) Background during run, resume, force stop, relaunch, disconnect/reconnect | Valid session restores, presence updates, no duplicate replay. |
| A10 | (Approval required) Logout and revoke test device on desktop; retry stale pairing code | Stale code/token rejected; zero access retained. |
| A11 | Record final status and stop. | Keep the disposable package intact pending removal approval. |

For ARM64 Android tablets, use the same APK and additionally verify landscape/portrait, split-screen, and external keyboard navigation.

## 5. Isolated staging authentication and iPhone/iPad Safari PWA checklist (approval required)

**Current live-site blocker:** `https://venky-code.vercel.app/` currently serves the root Vite desktop bundle (487 bytes) and `https://venky-code.vercel.app/connect/` returns HTTP `404`. Complete an approved isolated staging deployment before running `C01`–`C08`.

Prerequisites (do **not** reuse production accounts or credentials):
- An existing owner-approved GitHub test account and a separate OAuth App with Device Flow enabled (no client secret needed on clients; relay holds `GITHUB_CLIENT_SECRET` only for `/applications/{client_id}/token` app-verification).
- Isolated Cloudflare Worker relay (`relay/`) with `SESSION_SECRET` (≥ 32 chars), `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and rate limiters.
- Dedicated HTTPS origin serving `mobile/pwa/dist/` under `/connect/` via `mobile/pwa/gateway.mjs` with `__Host-` `HttpOnly` `Secure` cookies and WebSocket proxy to the relay.
- Staging desktop builds use `VENKYCODE_RELAY_URL` and `VENKYCODE_GITHUB_CLIENT_ID`. For native mobile use their `EXPO_PUBLIC_` equivalents. Check the registered client and callback allowlist privately. GitHub Device Flow does not submit a redirect URI. Keep host Full access off unless explicitly approved for a dedicated test.

| ID | Step | Expected |
| --- | --- | --- |
| C01 | Start GitHub device flow, cancel once; retry and complete on isolated GitHub account; test expired code | Cancelled/expired codes never create a session; valid approval stores only relay token. |
| C02 | Enable remote control on disposable desktop; issue pairing code (10 min / max 5 tries); test wrong, expired, replayed, and valid code | Only valid single-use code succeeds; wrong guesses exhaust code after 5 tries. |
| C03 | Verify task list, message text, diff, `view`/`control`/`full` scopes, approval/denial, stop, disconnect/reconnect | E2EE payloads match desktop; unauthorized methods refused; no replay. |
| C04 | Force stop Android and relaunch; logout on Android; revoke device on desktop; revoke OAuth grant | Revoked session/token refused immediately; fresh sign-in required. |
| C05 | On real iPhone and iPad Safari, open staging `https://.../connect/`; verify TLS, manifest, responsive layout; Share → Add to Home Screen; close Safari and launch icon | Standalone window without Safari toolbar; proper icon and layout. Record OS/model separately. |
| C06 | Open once online, terminate standalone app, enable airplane mode, reopen icon | Cached app shell opens offline; authenticated actions unavailable; no stale replay. |
| C07 | Sign in and pair web app with fresh code; test task; terminate and reopen; sign out and revoke device | Web key is memory-only so reload requires re-authentication; logout and revocation work. |
| C08 | Record the isolated staging outcome and stop. | Do not remove user data or change production devices. |

## 6. Interactive Apple Silicon Mac simulator procedure

Hosted `xcode-27` runners reproduced both service timeouts (`AXe describe-ui operation timed out`) and simulator fold slowdown (`Open: folded in 4.80s, first frame after 6.46s` vs the original 4 s assertion). Execute on an authorized local Apple Silicon Mac (macOS 26.6+, Xcode 27.1+, matching iOS 27.1 Duo runtime and ordinary iPhone runtime, AXe installed, Accessibility and Screen Recording granted to Terminal):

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

### Apple distribution review

Keep both DMGs on hold. On authorized hardware, first review the [Intel](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/job/162431220914) and [Apple silicon](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/job/162431220868) distribution diagnostics, the exact package hash and macOS security updates. Check each app using Apple's distribution assessment tools. Retain a redacted diagnostic if the internal XProtect error recurs. Escalate unresolved results to Apple before testing on hardware. Do not change quarantine attributes, Gatekeeper or XProtect settings.

## 7. Production signing, release gate, and rollback

| Platform | Required owner credentials / infrastructure | Paid account required? |
| --- | --- | --- |
| Windows x64 / ARM64 | Trusted Authenticode cert (`WINDOWS_CERT_PFX`, `WINDOWS_CERT_PASSWORD`) + RFC 3161 timestamping | A trusted certificate or signing service may cost money |
| macOS Intel / Apple Silicon | Developer ID Application `.p12`, password, identity, App Store Connect API key (`APPLE_*`) + notarization & stapling | Yes (Apple Developer Program membership) |
| Android ARM64 | Permanent PKCS12/JKS keystore (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) | Keystore itself is free; Play Store listing requires one-time Google Play Console fee (optional if sideloading) |
| iOS / iPadOS PWA | HTTPS origin + `relay/` + `mobile/pwa/gateway.mjs` + GitHub OAuth App | No Apple membership needed for PWA (native iOS App Store/TestFlight requires Apple Developer Program) |
| Linux x64 / ARM64 | Ed25519 Tauri updater minisign key (`TAURI_SIGNING_PRIVATE_KEY`) + `.sha256` sidecars | No |

Verify Android version-code progression and key lineage before any distribution review. Native iOS distribution also requires the team's certificates, matching app and extension profiles, entitlements and App Store Connect access. Apple membership typically has a fee unless waived. No credential should be sent in chat.

**Rollback rule:** Keep prior verified signed releases and `latest.json`. If a QA build fails, stop, retain evidence and leave the device unchanged. If a future production release fails, pause rollout and ship a forward repair release from a known-good signed commit rather than downgrading updater signatures or unsigned artifacts. Preserve schema and user data compatibility across upgrades.
