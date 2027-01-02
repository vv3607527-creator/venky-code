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

Verify architecture (`Settings → System → About`), download only the matching ZIP from [latest `8c2823f` run `53279649401`](qa-phase7.md#latest-77-0354-rc-qa-packages-run-53279649401-2027-01-02-utc-verify-development-pass) (expires **`2027-01-07T09:43:57Z–09:54:32Z`**; do **not** use competing `0.3.53` baseline `53250020501`). Preserved older tables: [superseded `4b3cbf2` run `52510976529`](qa-phase7.md#fresh-77-0354-rc-qa-packages-run-52510976529-verify-development-pass) · [baseline PR #7 table](qa-phase7.md#4-fresh-phase-7-qa-packages-77-verified). Extract to a new folder and validate hash, length, and signature:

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

**Current live-site & architecture blocker (`2027-01-02T09:38–09:40Z`):** `https://venky-code.vercel.app/` serves the root Vite desktop bundle (`HTTP 200`, `487` bytes, `/assets/index-BCBzCP57.js`, **not** Astro `website/dist/`), and `/connect/`, `/privacy/`, `/support/`, `/license/`, and `/changelog/` all return **`HTTP 404`**. Crucially, root `vercel.json` + `website/vercel.json` deploy Astro `website/dist/` (5 static pages) and do **not** serve `/connect/`. Per `mobile/pwa/gateway.mjs:1,33-35` and `mobile/pwa/wrangler.jsonc:19-24`, `venky-connect` requires a **dedicated HTTPS origin** (`env.ORIGIN`, exact `https://host`, no trailing slash) serving `/connect/` with `ASSETS`, `RELAY` service binding to `venky-relay`, `LIMIT`, and `GITHUB_CLIENT_ID` (either a dedicated subdomain e.g. `connect.<domain>`, its `*.workers.dev` URL, or an explicit reverse-proxy rule on Vercel). Complete an approved isolated staging deployment before running `C01`–`C08`.

Prerequisites (do **not** reuse production accounts or credentials):
- Disposable GitHub account and GitHub OAuth App with Device Flow enabled (no client secret needed on clients; relay holds `GITHUB_CLIENT_SECRET` only for `/applications/{client_id}/token` app-verification).
- Isolated Cloudflare Worker relay (`relay/`, `venky-relay`) with `SESSION_SECRET` (≥ 32 chars), `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and rate limiters.
- Dedicated HTTPS origin serving `mobile/pwa/dist/` under `/connect/` via `venky-connect` (`mobile/pwa/gateway.mjs` + `mobile/pwa/wrangler.jsonc`) with `__Host-` `HttpOnly` `Secure` cookies and WebSocket proxy to `RELAY` (`venky-relay`).
- Staging-configured desktop and mobile builds built with `VENKYCODE_RELAY_URL` / `VENKYCODE_GITHUB_CLIENT_ID` (desktop) and `EXPO_PUBLIC_VENKYCODE_RELAY_URL` / `EXPO_PUBLIC_VENKYCODE_GITHUB_CLIENT_ID` (mobile).

| ID | Step | Expected |
| --- | --- | --- |
| C01 | Start GitHub device flow, cancel once; retry and complete on isolated GitHub account; test expired code | Cancelled/expired codes never create a session; valid approval stores only relay token. |
| C02 | Enable remote control on disposable desktop; issue pairing code (10 min / max 5 tries); test wrong, expired, replayed, and valid code | Only valid single-use code succeeds; wrong guesses exhaust code after 5 tries. |
| C03 | Verify task list, message text, diff, `view`/`control`/`full` scopes, approval/denial, stop, disconnect/reconnect | E2EE payloads match desktop; unauthorized methods refused; no replay. |
| C04 | Force stop Android and relaunch; logout on Android; revoke device on desktop; revoke OAuth grant | Revoked session/token refused immediately; fresh sign-in required. |
| C05 | On real iPhone and iPad Safari, open staging `https://<connect-host>/connect/`; verify TLS, manifest, responsive layout; Share → Add to Home Screen; close Safari and launch icon | Standalone window without Safari toolbar; proper icon and layout. Record OS/model separately. |
| C06 | Open once online, terminate standalone app, enable airplane mode, reopen icon | Cached app shell opens offline; authenticated actions unavailable; no stale replay. |
| C07 | Sign in and pair web app with fresh code; test task; terminate and reopen; sign out and revoke device | Web key is memory-only so reload requires re-authentication; logout and revocation work. |
| C08 | Remove QA Home Screen icon, test-origin browser data, and revoke test device | Cleanly removed; primary accounts untouched. |

## 6. Interactive Apple Silicon Mac simulator procedure

On hosted `xcode-27` runners (30 December 2026 UTC), **3 of 4** original cases passed with all assertions unchanged (`live_duo_taps_by_label_and_point_on_the_inner_display` in `52565915163`, `live_duo_folds_shows_both_displays_and_taps_the_inner_one` in `52699178762` with Open `3.52 s` / Closed `2.20 s` `< 4 s`, and `live_booted_simulator_answers_every_call` in `52699118209`). **`live_agent_loop_sees_points_and_acts`** remains open (`AXe tap: Error: Input stopped.` at `src-tauri/src/simulator/tools.rs:259` → `src-tauri/src/simulator.rs:566-573`, `QUICK=20s` at line 25, stderr passthrough at lines 143–144; `duo.rs` not involved). **No Rust code bug exists on `8c2823f`:** in [`53084077418`](https://github.com/vv3607527-creator/venky-code/actions/runs/53084077418) (`ba7cb2f`, `2027-01-01T04:02:14Z`), the shell readiness probe `axe button home --udid "$id"` (`scripts/qa/tool-tests.sh:249`) hit the exact same `AXe 2.4.1` error *outside Rust* (`latest tagged release still v2.4.1`). Execute on an authorized local Apple Silicon Mac (macOS 26.6+, Xcode 27.1+, matching iOS 27.1 Duo runtime and ordinary iPhone runtime, AXe installed, Accessibility and Screen Recording granted to Terminal):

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

GitHub Actions secret/variable inventory as of **2 January 2027 UTC** (names only): **configured:** `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (`2026-12-24`); **0 Actions variables**. Everything else below is **unset** (`release.yml` fails closed without them).

| Platform / service | Required owner credentials / infrastructure | Current status (`2027-01-02`) | Paid account required? |
| --- | --- | --- | --- |
| Linux x64 / ARM64 (updater) | Ed25519 Tauri updater minisign key (`TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`) + `.sha256` sidecars | **Configured (`2026-12-24`)** | No |
| Windows x64 / ARM64 | Trusted Authenticode cert (`WINDOWS_CERT_PFX`, `WINDOWS_CERT_PASSWORD`) + RFC 3161 timestamping | Unset | Yes (CA code-signing certificate or HSM signing service) |
| macOS Intel / Apple Silicon | Developer ID Application `.p12`, password, identity, App Store Connect API key (`APPLE_*`, 6 secrets) + notarization & stapling (also needed to resolve fatal `Internal Xprotect Error` on ad-hoc DMGs) | Unset | Yes (Apple Developer Program membership) |
| Android ARM64 | Permanent PKCS12/JKS keystore (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`; helper `scripts/release/init-android-keystore.sh`) | Unset | Keystore itself is free; Play Store listing requires one-time fee (optional if sideloading) |
| Connect relay & PWA | Cloudflare (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`), Worker secrets (`SESSION_SECRET` ≥ 32 chars, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`), dedicated HTTPS `ORIGIN`, GitHub OAuth App (Device Flow) | Unset | Free tier works (`venky-relay` + `venky-connect`); no Apple membership needed for PWA |
| Website (Vercel) & build vars | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`; Actions vars `VENKYCODE_RELAY_URL`, `VENKYCODE_GITHUB_CLIENT_ID` | Unset | Free tier works |
| npm CLI (`venky-code`) | `NPM_TOKEN` (or `NPM_TRUSTED_PUBLISHING=true`), optional `HOMEBREW_TAP_TOKEN` | Unset | No |

**Rollback rule:** Keep prior verified signed releases and `latest.json`. If a QA build fails, stop and uninstall only the isolated QA copy. If a future production release fails, pause rollout and ship a forward repair release from a known-good signed commit rather than downgrading updater signatures or unsigned artifacts. Preserve schema and user data compatibility across upgrades.

## 8. Copy-paste owner action runbook (2 January 2027 UTC)

Execute these steps on your own machines/accounts in order. Do **not** commit secrets or overwrite existing Windows `0.3.52` or Vivo T1 5G installs.

### Step 1 — Approve overrides & merge Draft PR #8 (`8c2823f` → `main`)

Review the two out-of-range overrides documented in [qa-security.md](qa-security.md) (`mobile/package.json` `@expo/fingerprint@0.22.0 → minimatch@^11.0.23` vs `^10.2.6`; `website/package.json` `svgo@4.1.0 → css-select@7.0.0 / css-what@8.1.0 / domutils@4.1.2`), plus the unfixable-in-range `glib@0.18.5` medium finding (`GHSA-wrw7-89jp-8q8g`). Once satisfied:

```sh
gh pr ready 8 --repo vv3607527-creator/venky-code
gh pr merge 8 --repo vv3607527-creator/venky-code --merge
```

### Step 2 — Read-only Windows `0.3.52` check (no launch/upgrade)

Run the read-only PowerShell block in [§1](#1-read-only-inspection-of-the-existing-windows-installation-no-launch-or-upgrade) on the Windows 11 x64 laptop (PR #9 noted an earlier separate-session read-only inspection; reconfirm version before any future isolated test). Expect `0.3.52`'s updater to point to `aicodeking/pandacode`.

### Step 3 — Vivo T1 5G isolated Android inspection / QA

On a host with `adb` connected (read-only first; never install over the existing profile):

```sh
bash scripts/qa/verify-android-usb.sh
# Windows PowerShell alternative:
# powershell -File scripts\qa\verify-android-usb.ps1
```

For an approved isolated profile/disposable ARM64 device only, download `VENKY-Android-arm64-development.apk` from [run `53279649401`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18459127444) (exp `2027-01-07T09:54:32Z`), verify SHA-256 `fb7f2fa0f42cf0fa5343c4f435b5f3dd9a854cd37e48ea9da3cc965ef26ad9ad`, and run `A01`–`A11` ([§4](#4-android-arm64-isolated-checklist-disposable-deviceprofile-only)).

### Step 4 — Deploy Connect relay, dedicated `/connect/` origin, and Astro website (after PR #8 merges)

1. Create a GitHub OAuth App with **Enable Device Flow** checked (record `CLIENT_ID` and `CLIENT_SECRET`).
2. Add repository secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) and Actions variables (`VENKYCODE_RELAY_URL`, `VENKYCODE_GITHUB_CLIENT_ID`).
3. Provision Worker runtime secrets on `venky-relay` (`relay/`):
   ```sh
   cd relay
   openssl rand -base64 48 | npx --yes wrangler@4.151.0 secret put SESSION_SECRET
   npx --yes wrangler@4.151.0 secret put GITHUB_CLIENT_ID
   npx --yes wrangler@4.151.0 secret put GITHUB_CLIENT_SECRET
   ```
4. Configure `ORIGIN` (exact `https://<connect-host>`, no trailing slash) and `GITHUB_CLIENT_ID` on `venky-connect` (`mobile/pwa/wrangler.jsonc`), either on a dedicated subdomain (e.g. `connect.<domain>`), its `*.workers.dev` URL, or behind an explicit reverse-proxy rule on Vercel.
5. After PR #8 is on `main`, run the dry-run gate first (it returned `HTTP 404` pre-merge):
   ```sh
   gh workflow run deploy-connect.yml --repo vv3607527-creator/venky-code --ref main -f target=all -f dry_run=true
   # Only after dry-run passes and secrets/ORIGIN are ready:
   gh workflow run deploy-connect.yml --repo vv3607527-creator/venky-code --ref main -f target=all -f dry_run=false
   ```
6. Smoke-check live endpoints (no auth tokens needed):
   ```sh
   RELAY_URL="https://<your-relay-host>"
   CONNECT_URL="https://<your-connect-host>"
   curl -fsS "$RELAY_URL/health"                                   # expect HTTP 200 {"ok":true}
   curl -sS -o /dev/null -w "%{http_code}\n" -X DELETE "$RELAY_URL/v1/account"  # expect 401
   curl -sS -o /dev/null -w "%{http_code}\n" "$CONNECT_URL/connect/"            # expect 200
   curl -sS -o /dev/null -w "%{http_code}\n" https://venky-code.vercel.app/privacy/ # expect 200 (Astro)
   ```
7. Rebuild desktop/mobile release candidates with `VENKYCODE_RELAY_URL`/`VENKYCODE_GITHUB_CLIENT_ID` (and `EXPO_PUBLIC_VENKYCODE_RELAY_URL`/`EXPO_PUBLIC_VENKYCODE_GITHUB_CLIENT_ID`).

### Step 5 — Provision production signing secrets (`release.yml` fails closed)

Generate the permanent Android keystore locally (keep the backup offline):

```sh
bash scripts/release/init-android-keystore.sh
```

Populate `APPLE_*` (6 secrets), `WINDOWS_CERT_PFX` + `WINDOWS_CERT_PASSWORD`, `ANDROID_KEYSTORE_*` (4 secrets), and `NPM_TOKEN` (or `NPM_TRUSTED_PUBLISHING=true`) in GitHub repository secrets. (`TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` are already set.) Then follow [docs/releasing.md](releasing.md) to tag `v0.3.54` only when ready.

### Step 6 — Real interactive Windows ARM64 keyboard test

In an isolated standard account on real Windows 11 ARM64 hardware, download `VENKY-Windows-arm64-setup.exe` from [artifact `18458237408`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18458237408) (exp `2027-01-07T09:46:26Z`, SHA-256 `7a7b80ab7cdfa9e1f18a1ce161deda0c75a9c5c980061fc6640df44bce34bbde`), and run `W01`–`W12` ([§3](#3-windows-11-x64-and-arm64-isolated-checklist)) with physical keys.

### Step 7 — Local Apple Silicon Mac Xcode 27 simulator test (+ optional Gmail check)

On a local Apple Silicon Mac (macOS 26.6+, Xcode 27.1+, AXe installed, Accessibility & Screen Recording granted), run the four unchanged exact commands in [§6](#6-interactive-apple-silicon-mac-simulator-procedure) — focusing on `live_agent_loop_sees_points_and_acts`. Optionally verify your Gmail inbox for any GitHub/Apple/Cloudflare notices outside this cloud VM.

