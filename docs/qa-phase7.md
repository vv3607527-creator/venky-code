# VENKY Code — Phase 7 final cross-platform verification and release readiness

**Executive verdict: BLOCKED for production release (READY FOR ISOLATED PHYSICAL QA — non-Mac desktop & Android; Mac DMGs ON HOLD).** As of **2 January 2027 UTC**, all seven fresh **`0.3.54-RC`** development QA packages from immutable commit [`8c2823fbabbeeecd5ad305a890afd251a0ac99e7`](https://github.com/vv3607527-creator/venky-code/commit/8c2823fbabbeeecd5ad305a890afd251a0ac99e7) ([Draft PR #8](https://github.com/vv3607527-creator/venky-code/pull/8)) built cleanly on attempt 1 on standard free GitHub-hosted runners ([run 53279649401](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401), `verify-development` PASS, expiring **`2027-01-07T09:43:57Z–09:54:32Z`**) with **0 / 0 / 0 / 0** npm vulnerabilities across all four lockfiles (two overrides awaiting owner sign-off). Both ad-hoc macOS DMGs remain **ON HOLD (`TEST-ONLY`)** due to `syspolicy_check` `Internal Xprotect Error`. Competing `qa-development` run [`53250020501`](https://github.com/vv3607527-creator/venky-code/actions/runs/53250020501) (`6978870`) is a `0.3.53` baseline and **not** `0.3.54-RC`. Superseded `52510976529` (`4b3cbf2`) and baseline `52503511373` (`73165ad`, [Draft PR #7](https://github.com/vv3607527-creator/venky-code/pull/7)) are preserved intact below. No production release, merge, deployment, signing purchase, cache/artifact deletion, or existing-device modification occurred.

## Integrated `0.3.54-RC` verification ([Draft PR #8](https://github.com/vv3607527-creator/venky-code/pull/8), `8c2823f`)

Updated **2 January 2027 UTC**. Branch `codex/phase7-integrated-0.3.54-rc` (`8c2823fbabbeeecd5ad305a890afd251a0ac99e7`, `isDraft: true`, `MERGEABLE`, **146 changed files, `+8164 / -2150`** off `main` `47ad804`) combines PR #5 (`4dcaed0`), Draft PR #7 (`c4938c3`, incl. PR #6 `413c365`), PR #9 test/doc reconciliations (`ba7cb2f`), and the Jan 1 `mobile/package-lock.json` security patches (`8c2823f`, `git diff --stat ba7cb2f 8c2823f`: **2 files**, `docs/qa-security.md` + `mobile/package-lock.json`, `+20 / -34`). All changes remain unmerged and undeployed (`https://venky-code.vercel.app/` still serves the 487-byte root Vite SPA; `/connect/`, `/privacy/`, `/support/`, `/license/`, and `/changelog/` all return HTTP `404`).

### Latest 7/7 `0.3.54-RC` QA packages ([run 53279649401](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401), `2027-01-02 UTC`, `verify-development` PASS)

Built from immutable commit `8c2823fbabbeeecd5ad305a890afd251a0ac99e7` (`2027-01-02T09:39:49Z`–`09:55:20Z`, attempt **1**, zero reruns, zero queue cancellations, **9 assigned / 31 total jobs**, `3599s` = `59.98` job-min) on standard public runners with zero signing secrets and **0 B** written to Actions cache. Retention: **5 days** (GitHub login required). Total package payload: **`346,191,257` bytes**; total ZIP payload: **`313,820,269` bytes**. Verified by `verify-development` (job [`165004106688`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/job/165004106688)). Do **not** install these development packages over existing Windows `0.3.52` or Vivo T1 5G apps.

| Target | Filename · Signing / hold status | Package B | ZIP B | Package SHA-256 | ZIP SHA-256 | Artifact / expires UTC |
| --- | --- | ---: | ---: | --- | --- | --- |
| Windows x64 (`windows-x86_64`) | `VENKY-Windows-x64-setup.exe` · Unsigned NSIS (`NotSigned`) | 16,844,025 | 16,830,486 | `cfd277ebc957a1dcf57a6f05e72084791fb3a3c79684cb1ebea3942542d38cd1` | `517f36e091bfc9350151fecae284224bd20e4158d1ec5f7f7e228b21b09e9d85` | [18459140010](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18459140010) · `2027-01-07T09:43:57Z` |
| Windows ARM64 (`windows-aarch64`) | `VENKY-Windows-arm64-setup.exe` · Unsigned NSIS (`NotSigned`) | 15,596,230 | 15,582,315 | `7a7b80ab7cdfa9e1f18a1ce161deda0c75a9c5c980061fc6640df44bce34bbde` | `dae6851033e380c79e3789bcf341dfdfb2bab1f7e6b74da990d3fa873027d36a` | [18458237408](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18458237408) · `2027-01-07T09:46:26Z` |
| Android ARM64 (`android-arm64`) | `VENKY-Android-arm64-development.apk` · `CN=Android Debug` (v2 only, `arm64-v8a`) | 52,709,310 | 23,255,917 | `fb7f2fa0f42cf0fa5343c4f435b5f3dd9a854cd37e48ea9da3cc965ef26ad9ad` | `0831a123b3df1cbc5e2586b7c23a0c736b8e18655928aaebbd7ec3d506a499d0` | [18459127444](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18459127444) · `2027-01-07T09:54:32Z` |
| Linux x64 (`linux-x86_64`) | `VENKY-Linux-x86_64.AppImage` · Unsigned AppImage (ELF x86-64) | 104,798,712 | 103,513,149 | `429ce91aeab030cb9cff045d924ac7908b7bf6b5050a343d2e2a2b0ad5409a2a` | `785dbbcdc6260ff7dac6bde4ba80a904647e6fd2f31f7a51a5d25aa1bc5caae1` | [18458797188](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18458797188) · `2027-01-07T09:45:41Z` |
| Linux ARM64 (`linux-aarch64`) | `VENKY-Linux-aarch64.AppImage` · Unsigned AppImage (ELF AArch64) | 99,572,232 | 98,690,582 | `8221973afdff24790d9ae69caac878c1b83c76541037646db4909f9ae189c34c` | `b521d99ddef3755715d04648cdc5ac872199f0b129931bafcc48476ce006fce5` | [18457703823](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18457703823) · `2027-01-07T09:45:55Z` |
| macOS Intel (`darwin-x86_64`) | `VENKY-macOS-x64.dmg` · Ad-hoc (`TeamIdentifier=not set`), `Internal Xprotect Error` / `rejected` — **ON HOLD** | 28,993,997 | 28,534,896 | `60b7045a2bf96bbed269d6636217cd32ebf1a5ddfc1f65a401a118195fa2bfe8` | `f83d932bb088dfb72233896145eb85ad34d3d61bd1d1bdd0cb7ffdf885479d4f` | [18458288976](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18458288976) · `2027-01-07T09:53:47Z` |
| macOS Apple Silicon (`darwin-aarch64`) | `VENKY-macOS-arm64.dmg` · Ad-hoc (`TeamIdentifier=not set`), `Internal Xprotect Error` / `rejected` — **ON HOLD** | 27,676,751 | 27,412,924 | `8286de713ebd37be68f78143deb218e348765be4a8a5c504d499eb447a2d4535` | `33128273fb5aa71b89ae12c07128fd45dfe6aab0577f9b73834c75fc0622c75b` | [18458338824](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401/artifacts/18458338824) · `2027-01-07T09:45:04Z` |

`53279649401` runner breakdown (`9` assigned jobs, `3599s` = `59.98` min): `development-apk` (`164999191460`, `884s` / `14.73m`), `platforms / select` (`164999191893`, `3s` / `0.05m`), `verify (windows)` (`164999228969`, `279s` / `4.65m`), `verify (windows-arm)` (`164999228898`, `436s` / `7.27m`), `verify (linux)` (`164999228939`, `361s` / `6.02m`), `verify (linux-arm)` (`164999228926`, `380s` / `6.33m`), `verify (mac-arm)` (`164999228907`, `342s` / `5.70m`), `verify (mac-intel)` (`164999228921`, `901s` / `15.02m`), and `verify-development` (`165004106688`, `13s` / `0.22m`). Four synthetic screenshots (`2,762,760` B, exp `2027-01-03`): `18457309556` (`windows`, `857,955` B), `18457703947` (`windows-arm`, `249,809` B), `18458013672` (`linux`, `833,362` B), `18459365063` (`linux-arm`, `821,634` B).

**Competing baseline — DO NOT use as `0.3.54-RC`:** [`53250020501`](https://github.com/vv3607527-creator/venky-code/actions/runs/53250020501) (`qa-development` on `codex/phase7-verification-47ad804` @ `69788707a4bb99c02b73a7342e4559118b3f8e29`, `2027-01-02T04:46:10Z`–`05:00:25Z`, `success`, attempt `1`, `9` assigned / `30` total jobs, `3356s` = `55.93` min, `11` artifacts: `7` `qa-package-*` exp `2027-01-07T04:50:22Z–04:58:53Z` + `4` `synthetic-*` exp `2027-01-03T04:51:09Z–04:53:26Z`) is a **competing `0.3.53` baseline**, NOT `0.3.54-RC` (`git diff --stat 6978870 8c2823f`: **135 files changed, `+8940 / -4071`**).

### Automated suite results on `8c2823f` (and unchanged `ba7cb2f` lanes, 1–2 January 2027 UTC)

All seven `ci.yml` cache-free lanes dispatched on `8c2823f` on **2 January 2027 UTC** succeeded on attempt **1** (`19` assigned jobs, `6948s` = `115.80` job-min, zero reruns, zero queue cancellations).

| Date / SHA | Lane | Run | Assigned / total (`filter=all`) | Elapsed | Result |
| --- | --- | --- | --- | ---: | --- |
| Jan 2 · `8c2823f` | `qa-development` | [53279649401](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401) | 9 / 31 | `3599s` (`59.98m`) | **PASS (attempt 1)** — Fresh 7/7 packages verified by `verify-development` (`165004106688`); Mac DMGs **ON HOLD** (`Internal Xprotect Error`) |
| Jan 2 · `8c2823f` | `audit` | [53279655179](https://github.com/vv3607527-creator/venky-code/actions/runs/53279655179) | 3 / 25 | `163s` (`2.72m`) | **PASS (attempt 1)** — `advisories.mjs`: `.`/`mobile`/`website`/`relay` all `0/0/0/0/0`; `npm audit --omit=dev` `0`; `No Zod in mobile production npm graph`; Grype `0.121.0 --fail-on high` reports only `glib 0.18.5 GHSA-wrw7-89jp-8q8g Medium 0.20.0` (jobs: `Dependency audit` `11s`, `audit` `35s`, `inventory` `117s`) |
| Jan 2 · `8c2823f` | `android-both` | [53279660911](https://github.com/vv3607527-creator/venky-code/actions/runs/53279660911) | 2 / 26 | `1985s` (`33.08m`) | **PASS (emulators, attempt 1)** — `tablet` (`994s`) & `phone` (`991s`); both `mobile-no-demo` `2/2`, Sign In verified with zero demo controls ×3, cold restart clean (synthetic artifacts `18458612919` `248,192` B, `18459615044` `184,889` B exp `2027-01-03T09:56:29–30Z`) |
| Jan 2 · `8c2823f` | `companion` | [53279666370](https://github.com/vv3607527-creator/venky-code/actions/runs/53279666370) | 1 / 25 | `121s` (`2.02m`) | **PASS (attempt 1)** — `mobile-no-demo` on `mobile/pwa/dist`: `3/3`; `scripts/qa/companion.mjs`: `10/10` (`0` fail/skip) |
| Jan 2 · `8c2823f` | `windows-pty` | [53279673979](https://github.com/vv3607527-creator/venky-code/actions/runs/53279673979) | 2 / 26 | `598s` (`9.97m`) | **PASS (attempt 1)** — `windows-2022` (`272s`) & `windows-11-arm` (`326s`): both `terminal_cwd_accepts_the_canonical_workspace` `1/1` + `windows_conpty::` `3/3` |
| Jan 2 · `8c2823f` | `site-linux` | [53279681020](https://github.com/vv3607527-creator/venky-code/actions/runs/53279681020) | 1 / 25 | `179s` (`2.98m`) | **PASS (attempt 1)** — GTK WebKit (Xvfb) `45 passed (1.9m)` + no-JS headless WebKit `6 passed (12.0s)` = **51 passed** |
| Jan 2 · `8c2823f` | `native-mac26` | [53279687680](https://github.com/vv3607527-creator/venky-code/actions/runs/53279687680) | 1 / 25 | `303s` (`5.05m`) | **PASS (attempt 1)** — `1,435 passed; 0 failed; 61 ignored` (`51.79s`) |
| Jan 2 · `8c2823f` | `deploy-connect.yml` (`target=all`, `dry_run=true`) | **Not dispatched** | 0 | `0s` | **BLOCKED (pre-merge)** — `HTTP 404`: `workflow deploy-connect.yml not found on the default branch` (`contents/.github/workflows/deploy-connect.yml?ref=main` = `HTTP 404`; absent from `gh workflow list --all`). Cannot cloud-dispatch until PR #8 merges to `main`. |
| Jan 1 · `8c2823f` | `ci` (`8/merge`) | [53085164529](https://github.com/vv3607527-creator/venky-code/actions/runs/53085164529) | 3 / 25 | `263s` (`4.38m`) | **PASS** — `Dependency audit (high+)` (`0` vulns across all 4 locks), `npm test` **173/173**, `test:release` **76/76**, `selector.test.mjs` **1/1**, Linux Rust **`1,428 passed; 0 failed; 58 ignored`** (`27.12s`) |
| Jan 1 · `8c2823f` | `mobile` | [53085161174](https://github.com/vv3607527-creator/venky-code/actions/runs/53085161174) | 2 / 26 | `163s` (`2.72m`) | **PASS** — `relay` **22/22**, `mobile` **142/142**, `ZOD_SCHEMA_AND_FORMAT_PASSED`, `REACT_HOOKS_DIAGNOSTICS_PASSED`, Expo config `venky 58.0.0`, Android + iOS Metro demo guards **3/3** each (no rerun needed Jan 2) |
| Jan 1 · `8c2823f` | `audit` | [53085158573](https://github.com/vv3607527-creator/venky-code/actions/runs/53085158573) | 3 / 25 | `164s` (`2.73m`) | **PASS** — cleared the three Jan 1 `mobile/` advisories caught by `53084057786` |
| Jan 1 · `ba7cb2f` | `regression` | [53084074442](https://github.com/vv3607527-creator/venky-code/actions/runs/53084074442) | 12 / 33 | `5413s` (`90.22m`) | **PASS (attempt 1, 12/12 green)** — Chromium `916`, WebKit `657 + 1 expected skip`, site Chrome `51`, site WebKit `51`, sanitizer `48`, visual `6` (+ `2` expected-image gen) = **`1,729 passed, 1 expected skip, 0 flaky, 0 failures`** (no rerun needed Jan 2: zero desktop/website/test changes in `ba7cb2f..8c2823f`) |
| Jan 1 · `ba7cb2f` | `safari-pwa` | [53084071669](https://github.com/vv3607527-creator/venky-code/actions/runs/53084071669) | 1 / 25 | `560s` (`9.33m`) | **PASS (attempt 1, both devices)** — iOS 26.2 `iPhone 17 Pro` (`/layout-iPhone-ok?width=402&height=714`) & `iPad Pro 13-inch (M5)` (`/layout-iPad-ok?width=1032&height=1290`) (no rerun needed Jan 2: zero `mobile/pwa/` changes in `ba7cb2f..8c2823f`) |
| Jan 1 · `ba7cb2f` | `sim-headless` | [53084077418](https://github.com/vv3607527-creator/venky-code/actions/runs/53084077418) | 4 / 28 | `3088s` (`51.47m`) | **FAIL (external AXe 2.4.1 / hosted runner instability)** — shell probe `axe button home` failed outside Rust with exact `Error: Input stopped.` (see below); `resolver-2` timed out (`exit=124`) in Duo job |
| Jan 1 · `ba7cb2f` | `ci` (`8/merge`) | [53084057786](https://github.com/vv3607527-creator/venky-code/actions/runs/53084057786) | 3 / 25 | `272s` (`4.53m`) | **FAIL (superseded by `8c2823f`)** — `Dependency audit (high+)` surfaced Jan 1 `mobile/` advisories patched in `8c2823f` |

### Key 2 January 2027 UTC technical reconciliations

- **Rust `glib@0.18.5` (`GHSA-wrw7-89jp-8q8g` / `RUSTSEC-2024-0429`, medium) & `webkit2gtk@2.0.2`:** crates.io/OSV confirmed **no compatible `glib 0.18.x` or `webkit2gtk 2.x` fix exists** (`glib 0.18.5` 2023-12-30; `webkit2gtk 2.0.2` 2025-12-16 pins `glib ^0.18.0`; advisory fixed in `0.20.0+`). Zero `VariantStrIter` occurrences exist in `src-tauri/src/`. A fix exists only via a semver-major gtk-rs bump (`tauri@2.13.0`/`2.13.1`, `wry@0.58.0`–`0.58.3` → `webkit2gtk ^3` [`3.0.0`/`3.1.0`], `gtk ^0.19.0`, `glib ^0.22.0` [latest `0.22.11`], `gio ^0.22.0`, `gdk ^0.19.0`, `soup3 ^0.9`, `javascriptcore-rs ^2`, `libappindicator@0.10.0`), which breaks `src-tauri/Cargo.toml:66-68` (`webkit2gtk = "2"`, `cairo-rs = "0.18"`, `gio = "0.18"`). See [qa-security.md](qa-security.md).
- **`live_agent_loop_sees_points_and_acts` — NO code bug on `8c2823f`:** `src-tauri/src/simulator/tools.rs:244-260` selects the device (246), gets `screen` (248), calls `look` (249), `button: home` (256), `describe` (257; asserts `"Settings"` at 258), then `tap_label: "Settings"` (259) → `src-tauri/src/simulator.rs:566-573` (`axe(&["tap", "--label", label, "--wait-timeout", "2", "--udid", udid], QUICK)?` at line 570; `QUICK = 20s` at line 25; `simulator.rs:143-144` passes AXe stderr verbatim). `duo.rs` is not involved (`duo::active(&[])` is `None`). Smoking gun: in [`53084077418`](https://github.com/vv3607527-creator/venky-code/actions/runs/53084077418) (`ba7cb2f`, `2027-01-01T04:02:14Z`), the shell readiness probe `axe button home --udid "$id"` (`scripts/qa/tool-tests.sh:249`) failed *outside Rust* with the **exact same `AXe 2.4.1` error** (`Error: Input stopped. Some input may have been sent; it was not repeated. Read the screen before trying again.`), alongside `AXe first load exit=1` and `resolver-2` `exit=124` in the Duo job. In `52699118209` (`f8a6517`, `2026-12-30`), `AXe 2.4.1` (released `2026-12-27`; `staging-main-221` exists as of `2027-01-01`, latest tagged release still `v2.4.1`) ran after `SIMULATOR_SETTLE attempt=1 exit=124 duration=120s`, a 16 s `home-button` probe, and panicked at line 259 after `74.90 s` total. `--wait-timeout 2` / `QUICK=20s` leave tight margin on slow hosted runners, but the failure string is hosted `AXe 2.4.1` / Xcode 27.2 HID instability rather than a Rust logic defect.
- **Live Vercel probe (`2027-01-02T09:38–09:40Z`) & Connect architecture correction:** `https://venky-code.vercel.app/` returned `HTTP 200` (`content-length: 487`, serving desktop Vite SPA `/assets/index-BCBzCP57.js` + `<div id="app"></div>`, **not** Astro `website/dist/`). `/connect/`, `/privacy/`, `/support/`, `/license/`, and `/changelog/` all returned **`HTTP 404`**. Crucially, `vercel.json` + `website/vercel.json` deploy Astro `website/dist/` (5 pages) and do **not** serve `/connect/`. `mobile/pwa/gateway.mjs:1,33-35` + `mobile/pwa/wrangler.jsonc:19-24` require a **dedicated HTTPS origin** (`env.ORIGIN`, exact `https://host`, no trailing slash) serving `/connect/` with `ASSETS`, `RELAY` service binding to `venky-relay`, `LIMIT`, and `GITHUB_CLIENT_ID` (dedicated subdomain e.g. `connect.<domain>`, its `*.workers.dev` URL, or an explicit Vercel reverse-proxy rule).
- **GitHub Actions secrets/variables currently configured (names only, `2027-01-02`):** only `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (`2026-12-24`); **zero** Actions variables. All deploy and OS signing secrets remain unset (see [qa-phase7-manual.md §7](qa-phase7-manual.md#7-production-signing-release-gate-and-rollback)).
- **`aicodeking/pandacode` audit (`8c2823f`):** **0 unrequested release, updater, or code URLs remain.** `src-tauri/tauri.conf.json:69-71` points to `vv3607527-creator/venky-code` (pubkey `2168A22AA1DE146D`), `website/src/lib/distribution.ts:4` points to `vv3607527-creator/venky-code`, and `website/src/pages/changelog.astro:45` uses `project.allReleases`. Remaining `aicodeking` hits are solely fork/license attributions, attribution tests, and historical/diagnostic docs.

### Fresh 7/7 `0.3.54-RC` QA packages ([run 52510976529](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529), `verify-development` PASS)

**Historical snapshot (superseded by [`53279649401`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401) on `8c2823f` above; expiring `2027-01-03T11:34:26Z–11:52:38Z`).** Built from immutable commit `4b3cbf2f4abf96bd54aedaad46281d2303a87382` on standard public runners with zero signing secrets and zero Actions cache writes (attempt 2 after rerunning `mac-arm`, which had been cancelled in queue before runner assignment on attempt 1). Retention: **5 days** (GitHub login required). Total ZIP payload: **`313,807,482` bytes**. Do **not** install these development packages over existing Windows `0.3.52` or Vivo T1 5G apps.

| Target | File / signing status | Package bytes | ZIP bytes | Package SHA-256 | Artifact / expires UTC |
| --- | --- | ---: | ---: | --- | --- |
| Windows x64 | `VENKY-Windows-x64-setup.exe` · Unsigned NSIS (`NotSigned`) | 16,828,185 | 16,814,654 | `7216fda21ffcc95fbbec4a128e256d45a49af66312038dec6ba282d653bc7766` | [18141185904](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529/artifacts/18141185904) · `2027-01-03T11:34:26Z` |
| Windows ARM64 | `VENKY-Windows-arm64-setup.exe` · Unsigned NSIS (`NotSigned`) | 15,599,365 | 15,585,459 | `d3fc3a566ead0adae06e33fea3f0e69724d33f91e8dda4ee714a8fde0e549756` | [18140872635](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529/artifacts/18140872635) · `2027-01-03T11:35:30Z` |
| Android ARM64 phone/tablet | `VENKY-Android-arm64-development.apk` · Android Debug (APK v2, `arm64-v8a`) | 52,709,310 | 23,255,908 | `d1247c2b1dfe051559323192af5e8e5e1a600b4eda6bc463e7c81aa291288dbd` | [18142046082](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529/artifacts/18142046082) · `2027-01-03T11:46:18Z` |
| Linux x64 | `VENKY-Linux-x86_64.AppImage` · Unsigned AppImage (ELF x86-64) | 104,798,712 | 103,513,125 | `7789269e6c1d0e555c099280865902673dbe22d6f416c1cac1770e0489ca1a3f` | [18140448825](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529/artifacts/18140448825) · `2027-01-03T11:35:10Z` |
| Linux ARM64 | `VENKY-Linux-aarch64.AppImage` · Unsigned AppImage (ELF AArch64) | 99,572,232 | 98,690,550 | `03abe405c01913387627a2e584dbd41d93b10e188401b0d06ebee7146937aaef` | [18141590460](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529/artifacts/18141590460) · `2027-01-03T11:35:32Z` |
| macOS Intel | `VENKY-macOS-x64.dmg` · Ad-hoc development DMG (Gatekeeper rejected; **ON HOLD**) | 28,993,993 | 28,534,866 | `a78311bd271b619d73c7f65ae0ca378ec7b5bb42a9ee860ded77a53eff78d805` | [18141366517](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529/artifacts/18141366517) · `2027-01-03T11:44:07Z` |
| macOS Apple Silicon | `VENKY-macOS-arm64.dmg` · Ad-hoc development DMG (Gatekeeper rejected; **ON HOLD**) | 27,676,740 | 27,412,920 | `21b4124910e240c414b539a6f5b701ad7ab550cfeefd2b5c64d3ad6845273fe2` | [18141233268](https://github.com/vv3607527-creator/venky-code/actions/runs/52510976529/artifacts/18141233268) · `2027-01-03T11:52:38Z` |

### Automated suite results on `4b3cbf2` (historical)

| Suite | Run | Result |
| --- | --- | --- |
| `ci` (`8/merge`) | [52507324684](https://github.com/vv3607527-creator/venky-code/actions/runs/52507324684) | **PASS** — `Dependency audit (high+)`, `npm test` **173/173**, `test:release` **76/76** (incl. `mobile-no-demo.test.mjs`), `selector.test.mjs` **1/1**, 5-page Astro build, Linux Rust **1,428 passed / 0 failed / 58 ignored** + strict Clippy |
| `audit` | [52510980232](https://github.com/vv3607527-creator/venky-code/actions/runs/52510980232) | **PASS** — **0 / 0 / 0 / 0** npm vulnerabilities (`.`, `mobile` full & `--omit=dev`, zero Zod in prod, `website`, `relay`) + Rust Grype `0.121.0 --fail-on high` (requires owner approval for the two overrides in [qa-security.md](qa-security.md)) |
| `mobile` | [52507360281](https://github.com/vv3607527-creator/venky-code/actions/runs/52507360281) | **PASS** — `relay` **22/22**, `mobile` **142/142**, Expo config `venky 58.0.0`, Android & iOS Metro demo guards **3/3** each |
| `companion` | [52507367934](https://github.com/vv3607527-creator/venky-code/actions/runs/52507367934) | **PASS** — `pwa/dist` demo guard **3/3**, **10/10** companion fixtures |
| `android-both` | [52510983835](https://github.com/vv3607527-creator/venky-code/actions/runs/52510983835) | **PASS (emulators, attempt 2)** — API 33 phone (`1080×1920`, passed on rerun after empty UI dump on attempt 1) & API 35 tablet (`1600×2560`, `expo@58.1.5` + `supportsTablet: true`) Sign In with zero demo controls across cold restart |
| `windows-pty` | [52510987179](https://github.com/vv3607527-creator/venky-code/actions/runs/52510987179) | **PASS** — `windows-2022` `1+3`, `windows-11-arm` `1+3` |
| `site-linux` | [52510990765](https://github.com/vv3607527-creator/venky-code/actions/runs/52510990765) | **PASS** — WebKit GTK `45` + no-JS `6` = **51 passed** |
| `regression` + `recheck` | [52515019238](https://github.com/vv3607527-creator/venky-code/actions/runs/52515019238) · [52517386824](https://github.com/vv3607527-creator/venky-code/actions/runs/52517386824) | **1,728 passed, 1 expected WebKit skip, 0 flaky, 1 transient timing failure** (`tests/goal-workflow.spec.ts:89`), which passed on `recheck` (**8/8** jobs green, `1 passed in 8.1s`). Includes `site-browser (webkit)` on `macos-15` (**51/51** pass). |
| `safari-pwa` | [52515022458](https://github.com/vv3607527-creator/venky-code/actions/runs/52515022458) | **PARTIAL / RUNNER QUEUE CANCELLED** — attempt 1 (`macos-15`, `11.92` min) passed **iPhone 17 Pro** (`402×714`, manifest + SW + layout OK) and timed out before `/layout-iPad-ok` on iPad (no `/layout-iPad-failed`). Attempt 2 (`companion`) was cancelled after queueing `15` min without runner assignment (`2026-12-29T12:17:04Z → 12:32:06Z`, `steps: []`). **Later superseded by complete both-device pass [`53084071669`](https://github.com/vv3607527-creator/venky-code/actions/runs/53084071669) (`ba7cb2f`, `2027-01-01`).** |

### `0.3.54-RC` (`4b3cbf2`) runner usage & storage snapshot (historical)

- **Latest-attempt assigned jobs (`4b3cbf2`, 11 runs):** **43 assigned jobs, `213.73` elapsed job-minutes** (`52510976529` breakdown: `ubuntu-24.04` 17.65 min / 3 jobs, `ubuntu-22.04` 6.35 min / 1, `ubuntu-24.04-arm` 6.77 min / 1, `macos-15` 4.15 min / 1, `macos-15-intel` 15.70 min / 1, `windows-2022` 5.98 min / 1, `windows-11-arm` 7.17 min / 1).
- **Superseded failed attempt-1 executions (`filter=all`):** `52510976529` `verify-development` (`0.77` min) + `52510983835` `android (phone)` (`17.17` min) + `52515022458` `companion` (`11.92` min) = **3 executions, `29.86` min**. Total `4b3cbf2` assigned runner execution: **46 job executions, `243.59` elapsed job-minutes** (combined with prior Phase 7 `452.58` min below = **`696.17` elapsed job-minutes across `128` assigned executions**; see §8 for full Jan 2 grand total).
- **Storage snapshot (`2026-12-29T12:44Z`):** `36` active caches (`11,572,166,319` bytes), `87` active artifacts (`2,348,771,293` bytes). **Additional purchases: ₹0** (billing API still returns `HTTP 403`).

### Reconciliation update (`2027-01-01 UTC` · PR #9 & Dec 30 Xcode results)

- **Post-update CI & live site check (`2027-01-01T03:38Z`):** Docs-only commit `ee7ed09` passed [CI run 52523543616](https://github.com/vv3607527-creator/venky-code/actions/runs/52523543616) (`Rust check and tests`, `Typecheck, unit tests, website`, `Dependency audit (high+)`, `3/25` assigned jobs, `1100s` = `18.33` job-min). Live `https://venky-code.vercel.app/` still served the 487-byte desktop Vite SPA shell and `/connect/` returned HTTP `404`. Repo storage snapshot then: `33` active caches (`11,014,352,467` bytes), `61` active artifacts.
- **Reconciled from [Draft PR #9](https://github.com/vv3607527-creator/venky-code/pull/9) (`6978870`):**
  - Ported `tests/board.spec.ts` (`50efbe4`, seeds completed task before navigation) and `tests/agent-traces.spec.ts` (`6978870`, explicit clock pause & scheduled fold step) — original assertions and deadlines untouched. On PR #9, strict 12-job regression ([52546864980 attempt 3](https://github.com/vv3607527-creator/venky-code/actions/runs/52546864980/attempts/3)) achieved **1,722 first-attempt passes, 1 expected skip, 0 flakes, 0 failures** (1,723 identities).
  - Ported `scripts/qa/dashboard.mjs` stale demo-text correction (`6f3747f`).
  - Recorded **`glib@0.18.5`** medium Rust advisory (`GHSA-wrw7-89jp-8q8g`, blocked by `webkit2gtk@2.0.2` requiring `^0.18.0`), explicit **`@expo/fingerprint@0.22.0` vs `minimatch@11.0.23`** declared-range mismatch (`^10.2.6`), and **`syspolicy_check` `Internal Xprotect Error`** on ad-hoc Mac DMGs (`52503511373`, `52510976529`, and now `53279649401`) in [qa-security.md](qa-security.md).
  - PR #9 also notes that the existing Windows `0.3.52` installation was inspected read-only on the owner's machine in a separate session (not directly accessible from this cloud VM; Vivo T1 5G and live relay remain untouched).
- **Dec 30 Xcode 27 simulator verification (3 of 4 original cases PASSED; assertions untouched):**
  - `src-tauri/src/simulator.rs`, `duo.rs`, and `stream.rs` on PR #8 already contain the exact `c4e4dc2` Duo overlap/display-selection fixes (from `eff6135`) plus `prepare_hosted_duo_helper`.
  - **PASS — `live_duo_taps_by_label_and_point_on_the_inner_display`** ([52565915163 job 163078642157](https://github.com/vv3607527-creator/venky-code/actions/runs/52565915163/job/163078642157), `6978870`, Device Hub, Xcode 27.1 / iOS 27.1): **108.08 s**.
  - **PASS — `live_duo_folds_shows_both_displays_and_taps_the_inner_one`** ([52699178762](https://github.com/vv3607527-creator/venky-code/actions/runs/52699178762), `c4e4dc2`, headless Xcode 27.1 / iOS 27.1): **134.70 s** — all 10 cycles passed, **Open** folded in `2.56 s` / first frame `3.52 s` (`< 4 s`), **Closed** folded in `1.58 s` / first frame `2.20 s` (`< 4 s`).
  - **PASS — `live_booted_simulator_answers_every_call`** ([52699118209 job 163109459950](https://github.com/vv3607527-creator/venky-code/actions/runs/52699118209/job/163109459950), `f8a6517`, headless Xcode 27.2 / iOS 27.2): **36.83 s**.
  - **OPEN — `live_agent_loop_sees_points_and_acts`** ([52699118209](https://github.com/vv3607527-creator/venky-code/actions/runs/52699118209), `f8a6517`, headless Xcode 27.2 / iOS 27.2): failed at `src/simulator/tools.rs:259:87` with `AXe tap: Error: Input stopped. Some input may have been sent; it was not repeated. Read the screen before trying again.` (confirmed external `AXe 2.4.1` / runner HID instability on `2027-01-01` via [`53084077418`](https://github.com/vv3607527-creator/venky-code/actions/runs/53084077418) — no code bug on `8c2823f`).
- **QA script refinements ported (no test assertions/deadlines weakened):** clean post-boot settling & AXe warm-up from `f8a6517` into `scripts/qa/tool-tests.sh` (without duplicating blocks), `sim-*` wrapper timeout `25 → 42` min in `.github/workflows/ci.yml`, and cold-load poll loop `50 → 90` s in `scripts/qa/safari.sh` (internal 15 s SW timeout unchanged).

---

## 1. Verified GitHub and branch state (baseline PR #7 / `73165ad`)

Inspection date: **29 December 2026 UTC**. Repository: [`vv3607527-creator/venky-code`](https://github.com/vv3607527-creator/venky-code) (`public`).

| Item | Verified state |
| --- | --- |
| `main` SHA | `47ad8049e02330388fad899f03a9ec5d47ac00bf` (tagged `v0.3.53`, published release created `2026-12-24T16:36:41Z`) |
| Commit `425a1a97f20d7e4b8d75198aae641caaf7af954f` | **Included in `main`** (`git merge-base --is-ancestor` confirmed) |
| PR #3 (`codex/venky-cross-platform-qa` → `main`) | **Already MERGED** on `2026-12-24T15:33:56Z` (51 commits; merge commit `47ad804`; includes PR #4 `80129fb` merged `2026-12-24T15:33:47Z`) |
| PR #4 (`feat/remove-demo-and-finish-installers` → `codex/venky-cross-platform-qa`) | **Already MERGED** on `2026-12-24T15:33:47Z` |
| PR #5 (`feat/production-completion-0.3.54`, `4dcaed0`) | **OPEN** (4 commits ahead of `main`, 0 behind, 100 files; NOT merged) |
| PR #6 (`codex/guard-companion-no-demo`, `413c365`) | **OPEN** (1 commit ahead of `main`, 0 behind, 4 files; NOT merged) |
| Commit `413c365506e2399f04a436f8f25fc4b441725708` | **NOT in `main`** (open PR #6); **included** as ancestor of `codex/phase7-verification-47ad804` and `codex/phase7-final-verification` |
| Prior Phase 7 branch (`codex/phase7-verification-47ad804`) | `73165ad04fca77c32cb28fb3f9d996daab5a48f2` (13 commits ahead of `main`, 0 behind) |
| Development branch (`codex/phase7-final-verification`) | Branched from `codex/phase7-verification-47ad804` (`73165ad` candidate SHA + Phase 7 documentation commit; NOT merged) |

```text
* (docs tip) (codex/phase7-final-verification) docs: finalize Phase 7 report, manual kit, platform support, security, and skill
* 73165ad (origin/codex/phase7-verification-47ad804) qa: align bundle checks and recover native coverage on standard macOS 26
* aa77ca4 qa: verify the public Android bundle and add standard Intel WebKit fallback
* 6a13fd0 qa: run the native dependency scan alongside npm audits
* 6435af5 fix: use patched rustls 0.23.47 compatible with the existing provider and strict Clippy
* 18047f1 qa: compile the real Duo helper before boot and check service readiness independently
* 5c767ae qa: check the embedded Android bundle in the downloaded ARM64 build
* b6f7f23 fix(security): update rustls and cookie within locked release series
* efb0a76 qa: isolate development packaging from release credentials and verify downloaded archives
* 325be63 qa: check source and exported companions, SVG selectors and ARM64 keyboard ownership
* 5585171 fix(security): patch node-forge and test approved website selector overrides from PR #5
* b3d2e7a qa: pair phone and Duo runtimes and verify selected device readiness
* eff6135 fix(simulator): use the selected Duo display and overlap hinge discovery
* 413c365 (origin/codex/guard-companion-no-demo, PR #6) Guard companion builds against legacy demo mode and retire stale Android QA instructions
| * 4dcaed0 (origin/feat/production-completion-0.3.54, PR #5) fix(qa): match updated unconfigured sign-in copy and retry transient Gradle failures
| * 61c16e0 chore(qa): add safe data-preserving USB Android verification scripts
| * 644259e fix: store restart notices outside messages table and fix draft search test
| * f4f7b68 feat: harden production gates, fix Connect/PWA/website/audits, enable iPadOS, prepare 0.3.54
|/
* 47ad804 (tag: v0.3.53, origin/main) Merge pull request #3 (includes PR #4 80129fb & 425a1a9)
```

`v0.3.53` was already published prior to this execution (`2026-12-24T16:36:41Z`). It was **not** altered, re-tagged, or republished.

## 2. Existing installation protection and live-site verification

No local Windows laptop or Vivo T1 5G phone is attached to this remote Linux cloud VM; therefore physical inspection and interactive checks on those devices are recorded honestly as **BLOCKED** pending owner execution using [qa-phase7-manual.md](qa-phase7-manual.md).

### Windows 11 x64 (previously reported `0.3.52`)

- **Device check status:** **BLOCKED** (no direct access to user laptop; read-only PowerShell verification script provided in [qa-phase7-manual.md](qa-phase7-manual.md#1-read-only-inspection-of-the-existing-windows-installation-no-launch-or-upgrade)). Existing installation and `%APPDATA%\ai.venky.desktop` remain untouched.
- **CRITICAL updater finding verified by source:**
  - `0.3.52` (`d6bc940`) `src-tauri/tauri.conf.json` still pointed `plugins.updater.endpoints` to `https://github.com/aicodeking/pandacode/releases/latest/download/latest.json` with upstream minisign key `378D4FF0CB8C4F81`.
  - `0.3.53` (`47ad804`, `main`) `src-tauri/tauri.conf.json` points `plugins.updater.endpoints` to `https://github.com/vv3607527-creator/venky-code/releases/latest/download/latest.json` with VENKY Code's dedicated key `2168A22AA1DE146D`.
  - Both `0.3.52` and `0.3.53` use identifier `ai.venky.desktop`, productName `VENKY Code`, and current-user NSIS installation.
- **Residual PandaCode URLs on `main` (`47ad804`):** `website/src/lib/distribution.ts` and `website/src/pages/changelog.astro` still reference `github.com/aicodeking/pandacode` release URLs (PR #5 fixes these; PR #5 is open and unmerged). Legitimate license attribution references in `LICENSE`, `src/about-settings.ts`, `website/src/pages/license.astro`, and `packages/npx/LICENSE` remain intentionally intact per the PandaCode License.

### Android (Vivo T1 5G, Android 14)

- **Physical-device status:** **BLOCKED** (existing installation untouched; no APK installed on phone; no storage, account, or relay altered).
- **Source & package evidence (distinct from physical-device testing):**
  - **A. Verified by source code:** Package ID `ai.venky.mobile`, `versionCode: 1`, `versionName: "1.0.0"`. Zero occurrences of `demo` in `mobile/` source/config (`app.json`, `app.config.ts`, `eas.json`, `src/`, `pwa/`). Demo mode is completely removed; sign-in requires build-time `EXPO_PUBLIC_VENKYCODE_RELAY_URL` (strict `https://host`) and `EXPO_PUBLIC_VENKYCODE_GITHUB_CLIENT_ID`.
  - **B. Verified by automated tests:** `scripts/release/mobile-no-demo.test.mjs` AST scanner + false-positive assertions + `VENKY_QA_BUNDLE` binary/JS checks pass in CI and locally (`npm run test:release`, `companion`, `mobile`, `build-android.sh`, and `verify-packages.py`). Published `v0.3.53` APK (`52,718,446` B, SHA-256 `f636855d...`) passed [published-android run 52455744967](https://github.com/vv3607527-creator/venky-code/actions/runs/52455744967) (`arm64-v8a`, `ai.venky.mobile`, `CN=Android Debug` v2 signature, zero legacy demo markers in `assets/index.android.bundle`).
  - **C. Verified by emulator:** Android API 33 phone (`1080×1920`, [run 52453728951](https://github.com/vv3607527-creator/venky-code/actions/runs/52453728951)) and API 35 tablet (`1600×2560`, [run 52453296035](https://github.com/vv3607527-creator/venky-code/actions/runs/52453296035) tablet job) both passed Sign In screen with zero demo controls across resume and cold restart.
  - **D. Verified by actual physical device:** **NOT TESTED / BLOCKED.** Emulator results do not certify physical Vivo T1 5G hardware.

### Live web deployment (`https://venky-code.vercel.app`)

- Read-only HTTP check (`2026-12-29T10:40:07Z`): `GET /` returned `HTTP/2 200` serving the **487-byte root Vite desktop SPA shell** (`/assets/index-BCBzCP57.js`) instead of the static Astro marketing site (`website/dist/`). `GET /connect/` returned **HTTP `404`**. Root `vercel.json` is absent on `main` (prepared in open PR #5; not merged or deployed).

## 3. Demo-mode regression safeguard

Commit `413c365506e2399f04a436f8f25fc4b441725708` (PR #6) added `scripts/release/mobile-no-demo.test.mjs`, and `codex/phase7-verification-47ad804` (`325be63`, `73165ad`) upgraded it to a TypeScript AST scanner plus built-bundle checker:

- Scans `app.config.ts`, `app.json`, `eas.json`, `package.json`, `src/**`, and `pwa/**` (shared Android, iOS, and web companion).
- Matches legacy activation flags/helpers (`EXPO_PUBLIC_VENKYCODE_DEMO`, `BUILD_DEMO`, `buildDemo`, `demoAtStart`, `DEMO_FILE`, `readDemo`, `demo-on`, `enterDemo`, `leaveDemo`, `seedDemo`, `demoCall`, `demo-host`), `demo: true` property assignments, and UI controls (`Explore the demo`, `Exploring the demo`, `Leave demo`), while ignoring comments and benign uses (verified by 9 positive regression fixtures and 4 negative false-positive fixtures).
- Inspects compiled Hermes/JS/HTML bundles when `VENKY_QA_BUNDLE` is set (`companion` checks `mobile/pwa/dist`, `mobile` checks both Android and iOS Metro exports, and `verify-packages.py` inspects `assets/index.android.bundle` inside the downloaded ARM64 APK).
- Runs automatically on push/PR CI inside `npm run test:release` (`Typecheck, unit tests, website` job in `.github/workflows/ci.yml`), inside `scripts/qa/build-android.sh`, and in `mobile` / `companion`.

## 4. Fresh Phase 7 QA packages (7/7 verified)

[Run 52503511373 (`qa-development`)](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373) built and independently verified all seven development packages from immutable commit `73165ad04fca77c32cb28fb3f9d996daab5a48f2` on standard public runners with zero signing secrets and zero Actions cache writes. Retention: **5 days**.

Each ZIP contains the package binary, `.sha256` sidecar, and `provenance.txt` (`source_commit=73165ad04fca77c32cb28fb3f9d996daab5a48f2`). Download requires a signed-in GitHub session.

| Target | File / signing status | Package bytes | ZIP bytes | Package SHA-256 | Artifact / expires UTC |
| --- | --- | ---: | ---: | --- | --- |
| Windows x64 | `VENKY-Windows-x64-setup.exe` · Unsigned NSIS (`NotSigned`) | 16,763,630 | 16,750,071 | `c0f6a20eb56ac14159312bff56e1f21f40d97f9bfa42a200822263907458380e` | [18137272163](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/artifacts/18137272163) · `2027-01-03T10:48:48Z` |
| Windows ARM64 | `VENKY-Windows-arm64-setup.exe` · Unsigned NSIS (`NotSigned`) | 15,576,825 | 15,562,912 | `6fc10d57038fc5c714e78dcf48925d458ab7e1c7e71b3f064ce69bb88c41358a` | [18136862590](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/artifacts/18136862590) · `2027-01-03T10:49:56Z` |
| Android ARM64 phone/tablet | `VENKY-Android-arm64-development.apk` · Android Debug (APK v2, `arm64-v8a`) | 52,718,450 | 23,264,573 | `a15825590b319ee977fcc7dda1d91eba54f3629703a42e6153b45f1f0fa6f54c` | [18136719356](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/artifacts/18136719356) · `2027-01-03T10:55:52Z` |
| Linux x64 | `VENKY-Linux-x86_64.AppImage` · Unsigned AppImage (ELF x86-64) | 104,782,328 | 103,493,363 | `7ddae1913f6665bbab4e90ffa0ffcb7e471e319d8261e432e0306185b8756df5` | [18138400600](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/artifacts/18138400600) · `2027-01-03T10:48:59Z` |
| Linux ARM64 | `VENKY-Linux-aarch64.AppImage` · Unsigned AppImage (ELF AArch64) | 99,584,520 | 98,695,182 | `de00c1779c471df6a677f94fede0199f75d980a4ce16a2fd41634737471e57d6` | [18138670149](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/artifacts/18138670149) · `2027-01-03T10:49:49Z` |
| macOS Intel | `VENKY-macOS-x64.dmg` · Ad-hoc development DMG (Gatekeeper rejected) | 28,956,749 | 28,500,568 | `4cfe9307443f3cae58dac9b51326ba6711b33c93ec7e877552e6995178731b75` | [18137194379](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/artifacts/18137194379) · `2027-01-03T10:55:09Z` |
| macOS Apple Silicon | `VENKY-macOS-arm64.dmg` · Ad-hoc development DMG (Gatekeeper rejected) | 27,641,490 | 27,372,350 | `1fa520aa0eaafefc4e89f64311c0c0397fe678c93cefd0fbbd9f05d4381c1630` | [18137261537](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373/artifacts/18137261537) · `2027-01-03T10:46:12Z` |

`verify-development` independently downloaded all 7 ZIPs, matched exact GitHub ZIP sizes and SHA-256 digests, checked archive entry lists and `provenance.txt`, verified binary headers (`MZ`, `\x7fELF` machine `62`/`183`, `koly` DMG trailer), verified APK `arm64-v8a`-only libraries, confirmed `ai.venky.mobile` (`versionCode='1'`, `versionName='1.0.0'`, `compileSdkVersion='37'`), confirmed `CN=Android Debug` v2 signature, and scanned `assets/index.android.bundle` for all 6 legacy demo markers. **Note:** macOS builds are explicitly `TEST-ONLY` (`Developer ID=no`, `stapled ticket=no`, `Gatekeeper=no`); these are **not** production-signed packages. (Earlier partial 6/7 run `52456682838` at `aa77ca4` was superseded by `52503511373` because `mac-arm` was cancelled before runner assignment.)

## 5. Automated testing summary

| Suite | Commit / run | Result |
| --- | --- | --- |
| Root `ci` (`web`) | `6435af5` · [52455405284](https://github.com/vv3607527-creator/venky-code/actions/runs/52455405284) | **PASS** — Typecheck + Vite build, 169/169 Node tests, 65/65 release-tool tests (incl. `mobile-no-demo.test.mjs`), 1/1 `website/selector.test.mjs`, 5-page Astro build |
| Root `ci` (`rust` Linux) | `6435af5` · [52455405284](https://github.com/vv3607527-creator/venky-code/actions/runs/52455405284) | **PASS** — `cargo test --locked --lib`: **1,421 passed, 0 failed, 58 ignored**; strict `cargo clippy --all-targets -- -D warnings` passed |
| Local VM checks | `73165ad` (2026-12-29) | **PASS** — `relay`: `tsc` + 17/17; `website`: `selector.test.mjs` 1/1 + 5-page build; `mobile`: `tsc` + 132/132 + `expo lint` + `expo config`; `scripts/release`: 50/50; `packages/npx`: 15/15; `tests/branding.test.mjs`: 4/4 (note: root `npm ci` blocked locally by npm 12 `EALLOWREMOTE` on `xlsx` remote tarball; covered in CI Node 22) |
| `mobile` + `relay` CI | `73165ad` · [52457366027](https://github.com/vv3607527-creator/venky-code/actions/runs/52457366027) | **PASS** — `relay` 17/17; `mobile` 132/132, Expo config `venky 58.0.0`, Android + iOS Metro bundle demo guard 3/3 each |
| `companion` CI | `73165ad` · [52457385708](https://github.com/vv3607527-creator/venky-code/actions/runs/52457385708) | **PASS** — `pwa/dist` demo guard 3/3, 10/10 companion gateway/offline/TLS fixture checks |
| `safari-pwa` CI | `5c767ae` · [52454803664](https://github.com/vv3607527-creator/venky-code/actions/runs/52454803664) | **PASS** — iPhone 17 Pro (`402×714`) and iPad Pro 13-inch M5 (`1032×1290`) branded Safari loopback entry, layout, and screenshots (real standalone Home Screen install untested) |
| `native-mac26` CI | `73165ad` · [52457350260](https://github.com/vv3607527-creator/venky-code/actions/runs/52457350260) | **PASS** — `macos-26`: **1,428 passed, 0 failed, 61 ignored** |
| `windows-pty` CI | `b3d2e7a` · [52453222244](https://github.com/vv3607527-creator/venky-code/actions/runs/52453222244) | **PASS** — PowerShell & Command Prompt cwd/edit/Git/shutdown on both `windows-2022` x64 (1+3 passed) and `windows-11-arm` ARM64 (1+3 passed) |
| `android` phone / tablet | `efb0a76` [52453728951](https://github.com/vv3607527-creator/venky-code/actions/runs/52453728951) · `5585171` [52453296035](https://github.com/vv3607527-creator/venky-code/actions/runs/52453296035) | **PASS (emulators)** — API 33 phone (`1080×1920`) and API 35 tablet (`1600×2560`) Sign In with zero demo controls across resume & cold restart (earlier phone job on `5585171` failed Gradle in 22 s before `build-android.sh` retry was added) |
| Strict browser `regression` | `5585171` [52453321225](https://github.com/vv3607527-creator/venky-code/actions/runs/52453321225) + `aa77ca4` [52455740881](https://github.com/vv3607527-creator/venky-code/actions/runs/52455740881) + [52455894831](https://github.com/vv3607527-creator/venky-code/actions/runs/52455894831) | **PARTIAL as single run / 1,723 identities covered** — 11/12 jobs in `52453321225` passed (1,674 expected + 1 deliberate WebKit skip, 0 failed, 0 flaky); `site-browser (webkit)` on `macos-15` was cancelled before runner assignment; Intel fallback `site-webkit-intel` passed 48/48 and `site-linux` passed 42+6/48 |
| Security `audit` + Grype | `6a13fd0` · [52455536314](https://github.com/vv3607527-creator/venky-code/actions/runs/52455536314) + local live audits | **PASS high gate** — root `0`, relay `0`, website `0` (overrides), mobile `4 moderate / 0 high`, Rust Grype `0.121.0 --fail-on high` pass. See [qa-security.md](qa-security.md). |

Note: GitHub Actions cache usage is `10,898,667,239` bytes (above the 10 GB repo soft threshold), so `.agents/skills/venky-cross-platform-qa/scripts/run.sh` properly restricts dispatches to cache-free lanes (`qa-development`, `mobile`, `companion`, `native-mac26`, `dashboard`). No existing caches or artifacts were deleted.

## 6. Remaining Windows and Xcode blockers (assertions preserved)

No test assertion, timeout, or threshold was weakened.

- **Windows ARM64 foreground keyboard ([run 52453459718](https://github.com/vv3607527-creator/venky-code/actions/runs/52453459718), `325be63`):** **INFRASTRUCTURE BLOCKED.** Hosted `windows-11-arm` reported `Focus unavailable. App session 2, probe session 2, foreground PID 3700. No keyboard input sent.` `arm-desktop.cs` + `window.ps1` now verify active desktop and GUI queue ownership before sending any keystroke. Native ConPTY (`windows-pty` `52453222244`) passed, and stock ARM64 NSIS install/launch/uninstall passed in `52503511373`. Interactive ARM64 keyboard testing requires a real interactive desktop.
- **Xcode `xcode-27` simulator automation (4 exact cases, assertions intact):** **BLOCKED / PARTIAL.**
  - `live_booted_simulator_answers_every_call` ([sim-phone-isolated 52456483863](https://github.com/vv3607527-creator/venky-code/actions/runs/52456483863), `aa77ca4`): `SIMULATOR_PROBE settings-accessibility exit=1 duration=20s` stopped execution before the original assertion (`inventory`, `springboard`, `screenshot`, `settings-launch`, `home-button`, `accessibility` all exited `0`).
  - `live_agent_loop_sees_points_and_acts` ([sim-headless 52453218912](https://github.com/vv3607527-creator/venky-code/actions/runs/52453218912), `b3d2e7a`): readiness probes `inventory`, `springboard`, `screenshot` timed out (`exit=124`) and `settings-accessibility` failed (`exit=1`); stopped before assertion (`52456483863` cancelled before start).
  - `live_duo_folds_shows_both_displays_and_taps_the_inner_one` ([sim-duo-headless 52455193301](https://github.com/vv3607527-creator/venky-code/actions/runs/52455193301), `18047f1`): readiness probes passed; completed cycles 0–9, then `Open: folded in 4.80072375s, first frame after 6.46196225s` failed the **original 4-second assertion** (`src/simulator/duo.rs:633:13`).
  - `live_duo_taps_by_label_and_point_on_the_inner_display` ([sim-duo-headless 52455193301](https://github.com/vv3607527-creator/venky-code/actions/runs/52455193301), `18047f1`): readiness probes passed; panicked at `src/simulator/duo.rs:579:62` with `AXe describe-ui operation timed out`. (The earlier Button-role misclassification fix `96d3230` remains unit-covered.)

## 7. Authentication, pairing, and production signing readiness

- **Auth & relay architecture (verified by source & tests):** GitHub OAuth **device flow** (`POST /login/device/code` with empty `scope=`, polling `/login/oauth/access_token`) — no redirect URI or embedded client secret on desktop/mobile. Relay (`relay/`) verifies the GitHub token against `/applications/{client_id}/token` using `GITHUB_CLIENT_SECRET`, stores devices (max 10) per account Durable Object, issues 30-day HMAC-SHA256 relay tokens (`TOKEN_TTL_SECONDS`), refreshes under 7 days, supports `DELETE /v1/account` and `DELETE /v1/devices/:id`. Rate limits: `20/s`, burst `100`, max frame `256 KiB`.
- **Pairing & E2EE:** Scoped grants in `connect-grants.json` (0600): `pending`, `view`, `control`, `full`, `blocked`. Single-use pairing codes expire in 10 minutes with max 5 wrong guesses. Payloads use X25519 + XChaCha20-Poly1305 end-to-end encryption.
- **Secret storage:** Desktop uses 0600 `connect-secrets.json` (never macOS Keychain to avoid unsigned-update re-prompts). Mobile uses `expo-secure-store` (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`). Web companion (`mobile/pwa/`) keeps private key in memory only and uses `__Host-` `HttpOnly` `Secure` cookies via `mobile/pwa/gateway.mjs`.
- **Production environment gaps (`2027-01-02T09:38–09:40Z`):** No deployed relay URL or OAuth client ID is baked into the QA packages; `https://venky-code.vercel.app/` serves the 487-byte desktop SPA instead of Astro `website/dist/`, and `/connect/`, `/privacy/`, `/support/`, `/license/`, and `/changelog/` all return `HTTP 404`. `vercel.json` deploys Astro `website/dist/` (5 pages) and does **not** serve `/connect/`; `venky-connect` (`mobile/pwa/gateway.mjs`, `wrangler.jsonc`) requires a dedicated HTTPS `ORIGIN`.
- **Signing gaps (`2027-01-02`):** Only `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (`2026-12-24`) are configured; **0** Actions variables exist. Windows Authenticode (`WINDOWS_CERT_*`), macOS Developer ID + notarization (`APPLE_*`, 6 secrets), permanent Android release keystore (`ANDROID_KEYSTORE_*`), Cloudflare/Vercel deploy secrets, and `NPM_TOKEN` remain unset. See [qa-phase7-manual.md §7](qa-phase7-manual.md#7-production-signing-release-gate-and-rollback).

## 8. Resource usage and financial report

Exact `filter=all` assigned-job accounting across Phase 7 runs (excluding unassigned queue cancellations):

| Scope | Runs | Assigned jobs (`filter=all`) | Elapsed job-minutes | Additional purchases |
| --- | ---: | ---: | ---: | --- |
| Prior Phase 7 branch (`codex/phase7-verification-47ad804`, `2026-12-29T04:53–06:14Z`) | 35 | 73 | 397.30 min | ₹0 |
| Baseline 7-target `qa-development` ([52503511373](https://github.com/vv3607527-creator/venky-code/actions/runs/52503511373), `73165ad`, `2026-12-29T10:43–10:56Z`) | 1 | 9 | 55.28 min | ₹0 |
| Integrated `0.3.54-RC` `4b3cbf2` (`2026-12-29`, 43 latest + 3 superseded attempt-1) | 11 | 46 | 243.59 min | ₹0 |
| Docs CI `ee7ed09` ([52523543616](https://github.com/vv3607527-creator/venky-code/actions/runs/52523543616), `2026-12-29`) | 1 | 3 | 18.33 min | ₹0 |
| Jan 1 `ba7cb2f` + `8c2823f` (`53084057786`, `53084071669`, `53084074442`, `53084077418`, `53085158573`, `53085161174`, `53085164529`) | 7 | 28 | 165.38 min | ₹0 |
| Jan 2 `8c2823f` cache-free refresh (`53279649401`–`53279687680`, attempt 1, 0 reruns) | 7 | 19 | 115.80 min | ₹0 |
| **Total Phase 7 measured (above 62 runs)** | **62** | **178** | **995.68 min** | **₹0** |
| *Excluded competing `0.3.53` baseline:* [`53250020501`](https://github.com/vv3607527-creator/venky-code/actions/runs/53250020501) (`6978870`, `2027-01-02T04:46–05:00Z`) | *1* | *9 (of 30)* | *55.93 min* | *₹0* |

Baseline `52503511373` runner breakdown: `ubuntu-24.04` 13.03 min (3 jobs), `ubuntu-22.04` 5.93 min (1 job), `ubuntu-24.04-arm` 6.83 min (1 job), `macos-15` 3.27 min (1 job), `macos-15-intel` 12.70 min (1 job), `windows-2022` 6.13 min (1 job), `windows-11-arm` 7.38 min (1 job). (Latest `53279649401` breakdown is recorded above under `Latest 7/7`.)

**Repository storage snapshot (`2027-01-02T09:58Z`):**
- **Actions cache:** **`33` active caches (`11,014,352,467` bytes)** — unchanged from the Jan 1 baseline (**`0 B` written** by all Jan 2 cache-free lanes; still above the 10 GB soft threshold, nothing deleted).
- **Active artifacts:** **`57` artifacts (`1,850,725,823` bytes)** — up from `44` / `1,533,709,713` B (delta **`+13` artifacts / `+317,016,110` B** = `53279649401` 11 artifacts `316,583,029` B [7 packages `313,820,269` B + 4 `synthetic-*` `2,762,760` B exp `2027-01-03`] + `53279660911` 2 `synthetic-android-*` `433,081` B exp `2027-01-03T09:56:29–30Z`).
- Prior baseline snapshot (`2026-12-29T10:57Z`): `41` active caches (`10,898,667,239` B), `72` active artifacts (`2,031,710,972` B, incl. `313,639,019` B for the 7 `52503511373` ZIPs).

**Billing limitation:** `GET /users/vv3607527-creator/settings/billing/actions` returned **`HTTP 403 (Resource not accessible by integration)`** (re-verified `2027-01-02 UTC`). Standard GitHub-hosted runners on public repositories incur no per-minute charge per GitHub policy, and **no** paid services, subscriptions, or certificates were purchased — however, account-level billing/invoice status could not be independently verified.

## 9. Readiness verdict and next owner actions

| Track | Verdict (`2027-01-02 UTC`) | Reason |
| --- | --- | --- |
| Development build readiness | **READY (non-Mac & Android) / Mac ON HOLD** | All 7/7 packages built on attempt 1 from `8c2823f` ([`53279649401`](https://github.com/vv3607527-creator/venky-code/actions/runs/53279649401), exp `2027-01-07T09:43:57Z–09:54:32Z`); both ad-hoc Mac DMGs **ON HOLD** (`Internal Xprotect Error`) |
| Automated test & audit readiness | **PASS (with 2 overrides & 1 medium Rust note)** | `0/0/0/0` npm across all 4 locks (`53279655179` + Jan 2 local); `android-both`, `companion`, `windows-pty`, `site-linux`, `native-mac26` (`1,435/0/61`), `mobile`, `safari-pwa` (`ba7cb2f`), and 12/12 `regression` (`ba7cb2f`, `1,729` pass / `1` skip) green; `glib@0.18.5` has no compatible `0.18.x`/`webkit2gtk 2.x` patch |
| Physical-device QA readiness | **READY (isolated only; NOT TESTED on hardware)** | Downloadable Windows/Linux/Android packages + [manual kit](qa-phase7-manual.md) ready; Vivo T1 5G & Windows `0.3.52` untouched |
| Authentication & live web readiness | **BLOCKED** | `deploy-connect.yml` returns `HTTP 404` on `main` pre-merge; `venky-code.vercel.app` serves 487 B Vite SPA with `/connect/`, `/privacy/`, `/support/`, `/license/`, `/changelog/` all `404`; `venky-connect` needs dedicated HTTPS `ORIGIN`; relay/OAuth/Vercel secrets unset |
| Production signing readiness | **BLOCKED** | Only Tauri updater signing secrets configured (`2026-12-24`); Authenticode, Apple Developer ID/notarization, permanent Android keystore, and `NPM_TOKEN` unset |
| Production release readiness | **BLOCKED** | PR #8 override sign-off & merge, Mac XProtect hold, physical QA, ARM64 keyboard, local Mac `live_agent_loop_sees_points_and_acts` check, live relay/PWA/website deploy, and signing remain open |

**Next actions requiring owner decision/access** (full copy-paste commands in [qa-phase7-manual.md §8](qa-phase7-manual.md#8-copy-paste-owner-action-runbook-2-january-2027-utc)):
1. **Approve overrides & merge Draft PR #8 (`8c2823f` → `main`):** review `@expo/fingerprint@0.22.0 → minimatch@^11.0.23` (vs `^10.2.6`), `svgo@4.1.0` selector overrides, and `glib@0.18.5` (`GHSA-wrw7-89jp-8q8g`); run `gh pr ready 8 && gh pr merge 8 --merge`.
2. **Read-only Windows `0.3.52` check** on the laptop (no launch/upgrade; `0.3.52` updater points to `aicodeking/pandacode`).
3. **Vivo T1 5G isolated QA** using `scripts/qa/verify-android-usb.*` (read-only first; isolated profile only for `A01`–`A11`).
4. **Deploy Connect & Website (post-merge):** GitHub OAuth App (Device Flow) → `venky-relay` Worker + secrets (`GET /health` `200`, unauth `DELETE /v1/account` `401`) → `venky-connect` Worker on dedicated HTTPS `ORIGIN` (`/connect/`) → Vercel Astro `website/dist/` (`vercel.json`) → `deploy-connect.yml` dry-run then live → `VENKYCODE_*` / `EXPO_PUBLIC_VENKYCODE_*` vars.
5. **Provision signing secrets** (`release.yml` fails closed; `scripts/release/init-android-keystore.sh` for Android; Apple Developer ID also needed to resolve `Internal Xprotect Error`).
6. **Real interactive Windows ARM64 keyboard test** (`W01`–`W12`, physical keys) on artifact `18458237408`.
7. **Local Apple Silicon Mac Xcode 27 test** for `live_agent_loop_sees_points_and_acts` (+ optional Gmail check) and optional cache pruning later if you choose to bring Actions cache under 10 GB.

