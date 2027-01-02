# Phase 7 dependency review

## Integrated `0.3.54` preview candidate (`codex/phase7-integrated-0.3.54-rc`, updated 2 January 2027 UTC)

Combining PR #5 (`4dcaed0`), PR #7 (`c4938c3`, which includes PR #6 `413c365`), PR #9 reconciliations (`ba7cb2f`), and the Jan 1 mobile lockfile patches (`8c2823fbabbeeecd5ad305a890afd251a0ac99e7`) resolves all npm advisories across all four lockfiles **and** retains the `node-forge@1.6.0` and `rustls@0.23.47` / `cookie@0.18.4` fixes:

- **Desktop root (`.`), Relay (`relay/`), Website (`website/`), and Mobile (`mobile/`):** **0 npm vulnerabilities** (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`) verified by [Jan 2 CI audit run 53279655179](https://github.com/vv3607527-creator/venky-code/actions/runs/53279655179) (`8c2823f`, `advisories.mjs` total `0`, `npm audit --omit=dev` `0`, `No Zod in mobile production npm graph`), prior [audit run 52510980232](https://github.com/vv3607527-creator/venky-code/actions/runs/52510980232) (`4b3cbf2`), and **local `npm audit --package-lock-only --json --audit-level=info` on `2027-01-02 UTC`** (exit `0` across `.`, `mobile/` full, `mobile/ --omit=dev`, `relay/`, `website/`). Jan 1 patches verified resolved in `mobile/package-lock.json` (`mobile/package.json` unchanged) after `ci` `53084057786` surfaced three new advisories:
  - `js-yaml`: `4.3.2 → 4.3.3` (high, `GHSA-2xrw-5p2q-h55j`).
  - `minimatch`: `11.0.23 → 11.0.33` + `@isaacs/nonrecursive-glob-match` `1.1.11 → 1.1.15`, and stale dev-only nested `node_modules/@typescript-eslint/typescript-estree/node_modules/minimatch@11.0.19` deduplicated onto hoisted `11.0.33` (`^11.0.1`) (moderate, `GHSA-p9q2-3w37-w9wr`, `GHSA-69rp-mmxg-f33g`). Note: the ESLint dev stack (`eslint@9.39.5`, `@eslint/config-array@0.21.2`, `@eslint/eslintrc@3.3.7`, `eslint-plugin-import@2.32.0`, `eslint-plugin-react@7.37.5`) retains nested `minimatch@3.1.5` (`dev=true`).
  - `ua-parser-js`: `0.7.41 → 0.7.42` and nested `fbjs/node_modules/ua-parser-js` `1.0.41 → 1.0.42` (moderate, `GHSA-xmcr-vgrj-vxj8`). `node-forge@1.6.0` and `zod@4.6.7` (dev-only) remain verified.
- **Overrides requiring explicit owner approval before merging to `main` (declared vs resolved major jumps):**
  - `mobile/package.json`: `"@expo/fingerprint": { "minimatch": "^11.0.23" }` — `@expo/fingerprint@0.22.0` (`dev=false`, via `expo@58.1.5`) declares `minimatch: ^10.2.6`, resolved to `node_modules/minimatch@11.0.33` (removes `glob` completely from `mobile/`). Outside its declared semver range; requires explicit owner sign-off.
  - `website/package.json`: `"svgo": { "css-select": "7.0.0", "css-what": "8.1.0" }` and `"css-select": { "css-what": "8.1.0", "domutils": "4.1.2" }` — `svgo@4.1.0` (`dev=false`, via `astro@7.4.7`) declares `css-select: ^6.0.0`, `css-what: ^7.0.0`; resolved `css-select@7.0.0` (declares `css-what: ^8.0.0`, `domutils: ^4.0.2`), `css-what@8.1.0`, `domutils@4.1.2` (verified by `website/selector.test.mjs`).
- **Rust (`src-tauri/Cargo.lock`):** `rustls@0.23.47`, `cookie@0.18.4`, `tauri@2.12.7`, `wry@0.57.4`, `tao@0.37.3`, `libappindicator@0.9.0`, `webkit2gtk@2.0.2`, `glib@0.18.5`, `gio@0.18.4`, `gtk@0.18.2`, `gdk@0.18.2`, `soup3@0.5.0`, `javascriptcore-rs@1.1.2`. Passed Grype `0.121.0 --fail-on high` in [run 53279655179](https://github.com/vv3607527-creator/venky-code/actions/runs/53279655179) (`8c2823f`) and [run 52510980232](https://github.com/vv3607527-creator/venky-code/actions/runs/52510980232) (`4b3cbf2`).
  - **Open medium Rust finding (unsuppressed, `2027-01-02` crates.io/OSV verification):** `glib@0.18.5` ([`GHSA-wrw7-89jp-8q8g`](https://github.com/advisories/GHSA-wrw7-89jp-8q8g) / `RUSTSEC-2024-0429`, `glib::VariantStrIter` unsoundness, affects `>=0.15.0, <0.20.0`, fixed in `0.20.0+`). Zero `VariantStrIter` occurrences exist in `src-tauri/src/`. **No compatible `glib 0.18.x` or `webkit2gtk 2.x` fix exists**: newest `glib 0.18.*` is `0.18.5` (2023-12-30); newest `webkit2gtk 2.*` is `2.0.2` (2025-12-16, pins `glib ^0.18.0`). A fix exists **only via a semver-major gtk-rs bump**: `tauri@2.13.0` (2026-11-28) / `2.13.1` (2026-12-12) and `wry@0.58.0`–`0.58.3` (2026-12-30) moved Linux deps to `webkit2gtk ^3` (`3.0.0` / `3.1.0` → `gtk ^0.19.0`, `glib ^0.22.0` [latest `0.22.11`], `gio ^0.22.0`, `gdk ^0.19.0`, `soup3 ^0.9`, `javascriptcore-rs ^2`) and `libappindicator@0.10.0` (`gtk ^0.19`), which **breaks `src-tauri/Cargo.toml:66-68`** (`webkit2gtk = "2"`, `cairo-rs = "0.18"`, `gio = "0.18"`). Tracked as a major migration, not a drop-in patch.
- **macOS Gatekeeper / XProtect hold:** On both ad-hoc development DMGs in `52503511373` (`73165ad`), `52510976529` (`4b3cbf2`), and **`53279649401` (`8c2823f`)** (Intel and Apple Silicon, `TeamIdentifier=not set`), `syspolicy_check distribution` reported both `Notary Ticket Missing` and fatal `Internal Xprotect Error` (`One or more files in your application triggered an Xprotect error.`), with no specific file named (`rejected`). Both macOS packages remain **ON HOLD / TEST-ONLY** until Developer ID signing, notarization, or Apple diagnostic review clarifies the cause.
- **Upstream URL & GitHub Actions secrets hygiene (`2027-01-02`):** **0 unrequested `aicodeking/pandacode` release/updater/code URLs remain** on `8c2823f` (`src-tauri/tauri.conf.json:69-71` → `vv3607527-creator/venky-code` pubkey `2168A22AA1DE146D`; `website/src/lib/distribution.ts:4`; `website/src/pages/changelog.astro:45`); remaining hits are solely license/fork attributions, attribution tests, and historical/diagnostic docs. Only **2** Actions secrets exist (names only: `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, `2026-12-24`) and **0** Actions variables; zero secrets were printed or committed.

## Compatibility assessment before testing (PR #7 standalone)

The initial [inventory](https://github.com/vv3607527-creator/venky-code/actions/runs/52452194080) and [failing high gate](https://github.com/vv3607527-creator/venky-code/actions/runs/52452190743) at `413c365` found three high and seven moderate npm entries. The same four locks are on main at `47ad804`.

- Mobile. Expo CLI 58.1.18 and @expo/code-signing-certificates 0.0.7 both accept node-forge ^1.4.0. Move only its lock entry from 1.4.5 to 1.6.0 with the registry integrity value. The engine floor and license are unchanged. No Expo SDK, React Native, Zod or Android signing changes. Test clean installs, lint diagnostics, Metro exports, mobile/relay interoperability and both Android profiles. The certificate handling advisories affect tooling. A production dependency classification alone does not establish reachability in packaged apps.
- Website. With owner approval, test the exact website manifest and lock from [PR #5](https://github.com/vv3607527-creator/venky-code/pull/5) at `4dcaed0`. Astro stays 7.4.7 and SVGO stays 4.1.0. Even Astro 7.5.4 declares SVGO ^4.1.0. SVGO declares css-select ^6 and css-what ^7. The overrides force css-select 7.0.0 and css-what 8.1.0 outside those ranges. css-select 7 accepts domutils 4.1.2 and css-what 8.1.0. The Node >=20.19 requirement fits Astro's >=22.23.4. The lock also changes boolbase, dom-serializer, domelementtype, domhandler, entities and nth-check. ESM loading, selector parsing, matching, serialization and style inlining could break at build time. Require an SVG fixture through SVGO itself, a complete Astro build, both website engines, the full browser matrix and the unchanged high gate. Keep the override under review until SVGO supports the patched dependency graph. Do not deploy this experiment.
- No forced mobile overrides or major SDK changes. Do not use the audit tool's proposed Expo 52 or Astro 5 downgrade. A failure blocks release even if a local reproduction succeeds.

## Phase 7 standalone disposition (PR #7, `73165ad`, 29 December 2026 UTC)

**High/critical audit gate: PASSED (`--audit-level=high` / Grype `--fail-on high`). Four moderate mobile entries remained on standalone PR #7 (resolved in the integrated branch above via PR #5's `expo@58.1.5` + scoped `minimatch` override).** Verified in CI ([audit run 52455536314](https://github.com/vv3607527-creator/venky-code/actions/runs/52455536314) at `6a13fd0`, [CI run 52455405284](https://github.com/vv3607527-creator/venky-code/actions/runs/52455405284) at `6435af5`) and reproduced locally with live registry lockfile audits (`npm audit --package-lock-only --json`) on `codex/phase7-final-verification` (`73165ad`).

| Graph | Info | Low | Moderate | High | Critical | Status |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Desktop root (`.`) | 0 | 0 | 0 | 0 | 0 | Clean (note: `xlsx@https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` is a remote tarball; npm 12 rejects remote tarballs by default with `EALLOWREMOTE`, whereas CI uses Node 22/24 npm) |
| Relay (`relay/`) | 0 | 0 | 0 | 0 | 0 | Clean |
| Website (`website/`) | 0 | 0 | 0 | 0 | 0 | Clean under PR #5 selector overrides (`svgo` → `css-select@7.0.0`, `css-what@8.1.0`, `domutils@4.1.2`); verified by `website/selector.test.mjs`, 5-page Astro build, Chrome/Intel WebKit/Linux WebKit |
| Mobile (`mobile/`, full) | 0 | 0 | 4 | 0 | 0 | `node-forge` patched `1.4.5 → 1.6.0` (cleared high); `zod@4.6.7` remains dev-only (`--omit=dev` has zero Zod paths); 4 moderate entries remain |
| Mobile (`mobile/`, `--omit=dev`) | 0 | 0 | 4 | 0 | 0 | Same 4 moderate tooling-chain entries; no live runtime exploit path demonstrated |
| Rust (`src-tauri/Cargo.lock`, Grype 0.121.0) | — | — | — | 0 | 0 | Passed `--fail-on high` after updating `rustls 0.23.45 → 0.23.47` and `cookie 0.18.2 → 0.18.4` |

### Disposition breakdown (fixed / inherited / accepted / unresolved)

- **Fixed in Phase 7 branch (not yet merged to `main`):**
  - `mobile/package-lock.json`: `node-forge 1.4.5 → 1.6.0` (commit `5585171`), clearing the 7 new high certificate-handling advisories (`GHSA-4f24-j528-49r3`, `GHSA-8vcw-c7rf-mfwq`, `GHSA-v27q-xm59-5w47`, `GHSA-j9p8-jr9h-jf4f`, `GHSA-9qhm-wq3j-j774`, `GHSA-q5xr-2c22-5qfr`, `GHSA-cr65-7wx4-q5vw`) within `^1.4.0`.
  - `src-tauri/Cargo.lock`: `cookie 0.18.2 → 0.18.4` (commit `b6f7f23`) and `rustls 0.23.45 → 0.23.47` (commit `6435af5`), passing Grype `0.121.0 --fail-on high`, Linux `cargo test --lib` (1,421 passed), `native-mac26` (1,428 passed), and strict Clippy.
  - `website/package.json` & `website/package-lock.json`: adopted PR #5's scoped overrides (`css-select@7.0.0`, `css-what@8.1.0`, `domutils@4.1.2`, commit `5585171`), clearing `css-what`/`css-select`/`svgo`/`astro` moderate entries; covered by `website/selector.test.mjs` and static Astro builds. Keep these overrides flagged for removal once upstream `svgo` supports `css-select@7` / `css-what@8`.
- **Fixed earlier (on `main` via PR #3):** `katex@0.18.2` (low), `@expo/cli@58.1.18` (removed CLI Zod edge), `zod@4.6.7` (high, dev-only), `astro@7.4.7` (direct advisories), `@typescript-eslint/*@8.76.0`.
- **Inherited & unresolved on standalone PR #7 (resolved in integrated `0.3.54` preview via PR #5 override):**
  1. `mobile/glob@13.0.7` (moderate: `GHSA-qxr8-q827-836c` `>=13.0.5 <=14.0.5`, plus via `minimatch`; fix starts at `14.0.6`).
  2. `mobile/minimatch@10.2.6` (moderate: `GHSA-g3hv-75wg-m249` `>=7.0.0 <11.0.1`, `GHSA-c859-jr93-m5j4` `>=7.4.0 <=11.0.7`; fix starts at `11.0.8`).
  3. `mobile/@expo/fingerprint@0.21.6` (inherited via `minimatch`; npm suggests breaking `expo@52.0.49` downgrade).
  4. `mobile/expo@58.0.19` (inherited via `@expo/fingerprint`; stays on SDK 58).
- **Accepted / suppressed:** None suppressed. No audit threshold was lowered, and no major SDK downgrade or unverified `--force` change was applied.

### Lockfile integrity and compatibility note

- `relay/`, `website/`, and `mobile/` all install cleanly from committed lockfiles.
- `main` (`47ad804`) does **not** yet include the Phase 7 `node-forge`, `rustls`/`cookie`, or `website`/`mobile` override commits until PR review and merge.

---

## Pre-0.3.54 baseline audit (2026-12-25, HEAD `47ad804`)

Read-only `npm audit --package-lock-only --json` executed on 2026-12-25 found:
- **Desktop root (`.`):** **0** vulnerabilities
- **Relay (`relay/`):** **0** vulnerabilities
- **Mobile (`mobile/`):** **4 moderate** (`glob@13.0.7`, `minimatch@10.2.6`, `@expo/fingerprint@0.21.6`, `expo@58.0.19`; 0 low/high/critical)
- **Website (`website/`):** **2 high, 3 moderate** (`domutils@3.2.2` high, `css-select@6.0.0` high, `css-what@7.0.0` mod, `svgo@4.1.0` mod, `astro@7.4.7` mod) — newly surfaced high advisories compared with the December 21 run (`50739263094`)
- **Rust (`src-tauri/Cargo.lock`):** v0.3.53 lockfile scan reported 3 Med / 3 Low (`cookie 0.18.2`, `glib 0.18.5`, `rustls 0.23.45`).

---

## Historical Phase 6 disposition (`0.3.52` / `df8e00b`)

**High-severity audit gate passed. Release readiness remains BLOCKED.** The source candidate `df8e00bad371766f406dfee0e5782ca33601894f` retains the same manifests and lockfiles as the [21 December follow-up audit](https://github.com/vv3607527-creator/venky-code/actions/runs/50739263094). Phase 6 reviewed the audit logs, parent version constraints and the previous isolated compatible update experiments. No supported update resolves the remaining eight moderate package entries on this graph. No forced upgrade, override, advisory suppression or gate weakening occurred.

| Remaining npm entry | Constraint and observed exposure |
| --- | --- |
| Mobile glob 13.0.7 | Expo CLI/Metro/fingerprint use glob 13; patches start in 14.0.6. Build and project discovery inputs reaching ignore-pattern processing can trigger the advisory. |
| Mobile minimatch 10.2.6 | Glob and fingerprint require 10.x; patches start at 11.0.1 and 11.0.8. Malformed or expansive patterns are relevant to build tooling. |
| Mobile @expo/fingerprint 0.21.6 | Inherited minimatch; 0.21.10 removed one glob edge but retained the affected minimatch and cleared no audit rows. |
| Mobile expo 58.0.19 | Inherited fingerprint. Retain SDK 58 and CLI 58.1.18. |
| Website css-what 7.0.0 | CSS selector parsing and depth/escaping advisories require 8.1.0; current parents constrain 7.x. |
| Website css-select 6.0.0 | Inherited css-what. |
| Website svgo 4.1.0 | Inherits selector dependencies. SVG processing during the website build is the relevant input surface. |
| Website astro 7.4.7 | Inherits SVGO. Tested website emits static output. |

The four mobile moderate entries remain in the production npm classification as well; this classification alone does not prove the vulnerable build and fingerprint code is shipped or reachable in the Android runtime. No live exploit or runtime path was demonstrated. The website emits static pages, so the recorded exposure is build-time SVG/CSS transformation; runtime server rendering is not part of the tested website. Desktop and relay npm audits were clean, with zero high or critical across all four areas. Zod 4.6.7 is development-only, KaTeX and direct Astro findings remain cleared. Any changes beyond approved parent ranges require owner review and requalification. The detailed historical advisory links and experiments follow.

## Historical Phase 3 review (20 December 2026 UTC)

**At this historical checkpoint, release was blocked.** Phase 3 cleared the Expo CLI finding. That audit reported one high-severity Zod finding in the mobile development toolchain. [Baseline inventory](https://github.com/vv3607527-creator/venky-code/actions/runs/50587764923) reported 16 affected package entries. [A fresh registry inventory](https://github.com/vv3607527-creator/venky-code/actions/runs/50593415305) found **11 entries** after the lock repair and QR dependencies. Desktop has one low, mobile has two high and four moderate, website has four moderate and relay has zero. The [high-severity gate](https://github.com/vv3607527-creator/venky-code/actions/runs/50593025866) failed as intended. The totals include parents that inherit a child's advisory. They do not represent 11 independent vulnerabilities.

[Approved mobile lock repair](https://github.com/vv3607527-creator/venky-code/commit/609a3dab8f9f581e6467782f246d5f7c24a303c8) moved TypeScript ESLint from 8.72.0 to 8.76.0. Only the parser subtree gained minimatch 11.0.19. Existing minimatch 10.2.6 and Zod 3.25.76 stayed in place. Glob 13.0.7 removed the cancellation advisory. Five moderate entries disappeared. [Mobile and relay regression](https://github.com/vv3607527-creator/venky-code/actions/runs/50588454121) and [post-QR mobile tests](https://github.com/vv3607527-creator/venky-code/actions/runs/50593117136) passed. No force fix, global override or severity threshold change was used.

## Baseline paths and disposition

Each row gives one observed dependency chain. Advisory ranges describe the affected leaf package. Follow inherited rows down to that leaf. Exposure assessments describe the input and execution context. They do not prove exploitability or rule it out. The lockfiles and audit outputs are the evidence for the affected versions.

| Area and severity | Installed at baseline | Observed path | Advisory and affected range | Exposure and action |
|---|---|---|---|---|
| desktop · low | `katex@0.16.47` | `katex` | [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7) `>=0.11.0 <0.18.2` | Needs existing prototype pollution and untrusted math input to affect rendering. Patched from 0.18.2. npm recommends breaking 0.19.1. Hold for renderer and sanitation regression tests. |
| mobile · high | `@expo/cli@58.1.15` | `expo` → `@expo/cli` | via `zod` | Inherits the Zod finding through the CLI. Cleared in Phase 3 by updating the CLI within the supported Expo range. |
| mobile · moderate | `@expo/fingerprint@0.21.6` | `expo` → `@expo/fingerprint` | via `minimatch` | Build fingerprints consume path patterns. The underlying matcher requires 11.0.8 or later for both issues. No verified compatible parent upgrade. |
| mobile · moderate | `@typescript-eslint/eslint-plugin@8.72.0` | `eslint-config-expo` → `@typescript-eslint/eslint-plugin` | via `@typescript-eslint/type-utils`<br>via `@typescript-eslint/utils` | **Cleared** at 8.76.0. The parser now uses its own matcher for linting untrusted source trees. |
| mobile · moderate | `@typescript-eslint/parser@8.72.0` | `eslint-config-expo` → `@typescript-eslint/parser` | via `@typescript-eslint/typescript-estree` | **Cleared** at 8.76.0. The parser now uses its own matcher for linting untrusted source trees. |
| mobile · moderate | `@typescript-eslint/type-utils@8.72.0` | `eslint-config-expo` → `@typescript-eslint/eslint-plugin` → `@typescript-eslint/type-utils` | via `@typescript-eslint/typescript-estree`<br>via `@typescript-eslint/utils` | **Cleared** at 8.76.0. The parser now uses its own matcher for linting untrusted source trees. |
| mobile · moderate | `@typescript-eslint/typescript-estree@8.72.0` | `eslint-config-expo` → `@typescript-eslint/parser` → `@typescript-eslint/typescript-estree` | via `minimatch` | **Cleared** at 8.76.0. The parser now uses its own matcher for linting untrusted source trees. |
| mobile · moderate | `@typescript-eslint/utils@8.72.0` | `eslint-config-expo` → `eslint-plugin-expo` → `@typescript-eslint/utils` | via `@typescript-eslint/typescript-estree` | **Cleared** at 8.76.0. The parser now uses its own matcher for linting untrusted source trees. |
| mobile · moderate | `expo@58.0.19` | `expo` | via `@expo/fingerprint` | Inherits the fingerprint path. The proposed jump back to SDK 52 would change the native stack. Held. |
| mobile · moderate | `glob@13.0.6` | `expo` → `@expo/cli` → `glob` | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) `>=9.0.0 <13.0.7`<br>[GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) `>=13.0.5 <=14.0.5`<br>[GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) `<=14.0.5`<br>via `minimatch` | Updated to 13.0.7 for cancellation. Two ignore-pattern issues remain through 14.0.5, plus the matcher chain. Untrusted globs could increase work or include unintended paths. |
| mobile · moderate | `minimatch@10.2.6` | `eslint` → `minimatch` | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) `>=7.0.0 <11.0.1`<br>[GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) `>=7.4.0 <=11.0.7` | Pattern expansion may consume resources or misinterpret literals. Both fixes need at least 11.0.8. Unrelated 10.x consumers remain pinned. |
| mobile · high | `zod@3.25.76` | `expo` → `@expo/cli` → `zod` | [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) `<4.6.6` | Oversized constrained arrays can exhaust memory. First patched version 4.6.6. Still present in the lint toolchain. See Phase 3 below. |
| website · moderate | `astro@7.3.3` | `astro` | [GHSA-mh32-jxcr-mh9f](https://github.com/advisories/GHSA-mh32-jxcr-mh9f) `<=7.4.4`<br>[GHSA-r3h5-4585-7x3w](https://github.com/advisories/GHSA-r3h5-4585-7x3w) `>=5.14.3 <=7.4.6`<br>via `svgo` | Dynamic tags must remain trusted. The image path issue concerns a Node image service. The tested site generates static output. 7.4.7 clears both direct ranges but changes multiple dependency majors and retains the SVG path. |
| website · moderate | `css-select@6.0.0` | `astro` → `svgo` → `css-select` | via `css-what` | Selector parsing inherits css-what risk while optimizing SVG. Needs an upstream release admitting the corrected parser. |
| website · moderate | `css-what@7.0.0` | `astro` → `svgo` → `css-what` | [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4) `>=3.0.0 <8.1.0`<br>[GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942) `>=2.0.0 <8.1.0`<br>[GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff) `>=3.0.0 <8.1.0` | Untrusted selectors can alter CSS or exhaust the stack. All three ranges end at 8.1.0, a major update. |
| website · moderate | `svgo@4.1.0` | `astro` → `svgo` | via `css-select`<br>via `css-what` | Build-time issue when processing untrusted SVG or selector input. Keep reviewed site assets and await compatible css-select and css-what upgrades. |

The [7.4.7 preview](https://github.com/vv3607527-creator/venky-code/actions/runs/50593415305) and [broader website preview](https://github.com/vv3607527-creator/venky-code/actions/runs/50587996090) both retained four website entries. The narrow attempt changed devalue 5 → 6, es-module-lexer 2 → 3, obug 2 → 3 and p-queue 9 → 10, among others. Neither preview was applied. Review these transitive changes separately before upgrading. Avoid accepting external SVG, tag names or matcher patterns in build jobs.

## Phase 3 disposition

The [first CLI version without Zod](https://github.com/vv3607527-creator/venky-code/actions/runs/50600338025) was 58.1.18. The disposable preview used Expo 58.0.19's existing CLI range. Clean install, Expo config generation, lint and typecheck passed. The [58.1.26 preview](https://github.com/vv3607527-creator/venky-code/actions/runs/50600124400) also removed the Expo CLI entry and changed more transitive packages. The [committed lock repair](https://github.com/vv3607527-creator/venky-code/commit/d79bdd7e4f60bf82aa3a9fdf6b120bc70e372a7f) uses 58.1.18 and keeps Zod 3.25.76. Expo replaced its internal DevTools Zod schemas with JSON schemas and moved the remaining optional MCP dependency to its extension. [Expo change](https://github.com/expo/expo/pull/52599)

The remaining high entry is [GHSA-mrhx-c7xc-m3w5 / CVE-2023-54404](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). The preview's `npm explain zod` confirmed both paths in the mobile graph:

- `eslint-config-expo@58.0.4 → eslint-plugin-react-hooks@7.1.1 → zod@3.25.76`
- `eslint-config-expo@58.0.4 → eslint-plugin-react-hooks@7.1.1 → zod-validation-error@4.0.2 → zod@3.25.76` (peer dependency)

The repaired lock marks Zod as development-only. Its remaining exposure is lint and React compiler validation of project inputs on development and CI workers. The native app and companion runtime graphs have no dependency on these lint packages. The mobile and relay checks passed 141 and 17 tests respectively. The offline Android build, install, use and uninstall passed. The high-severity audit still fails and reports the residual Zod entry. [Mobile and relay](https://github.com/vv3607527-creator/venky-code/actions/runs/50600565995) · [Android](https://github.com/vv3607527-creator/venky-code/actions/runs/50600851444) · [Audit](https://github.com/vv3607527-creator/venky-code/actions/runs/50600566010)

### Zod migration on hold

The advisory lists 4.6.6 as the first patched release. The React Hooks lint plugin still depends on Zod, and the registry exposed no patched 3.x package. The plugin and its validation-error helper allow either major. An approved migration would target that lint path and keep the Expo SDK fixed. Compare dependency paths, validation errors and supported lint rules. Require clean installs, lint, Expo config and Metro export, mobile and relay tests, and a full audit.

## Phase 4 disposition

The clean [audit](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245199) at `45fd1b8` and the [explicit v3-only retest](https://github.com/vv3607527-creator/venky-code/actions/runs/50639534254) at `505a99f` reproduce the baseline: desktop 1 low, mobile 4 moderate and 1 high, relay 0, website 4 moderate. These are ten affected package entries (some are inherited). Neither the original lock nor any app dependency was changed.

| Finding | Evidence and decision |
| --- | --- |
| GHSA-mrhx-c7xc-m3w5 / CVE-2023-54404 | High (CVSS 8.2), every Zod version below 4.6.6. Latest published v3 is 3.25.76, the already resolved version. Versions 4.6.6 and later are patched; 4.6.7 was available in the registry. |
| Exploit condition | A caller validates an attacker-controlled sufficiently large array, particularly many invalid elements, without imposing an effective size/issue bound. The array parser accumulates validation errors, potentially exhausting process memory. |
| Development dependency chain | `eslint-config-expo@58.0.4 → eslint-plugin-react-hooks@7.1.1 → zod@3.25.76`, also through `zod-validation-error@4.0.2` (peer). The hooks plugin declares `^3.25.0 || ^4.0.0`. |
| Production exposure | `npm ls zod --omit=dev --all` returned an empty tree and `npm audit --omit=dev --json` reported zero high or critical entries in mobile, four moderate entries. This limits the observed Zod exposure to lint/compiler processing on developer or CI inputs. |
| Expo CLI regression | `expo@58.0.19 → @expo/cli@58.1.18` has no Zod path. The earlier inherited high finding remains cleared. |
| Compatible remediation | The constrained disposable v3 lock-only experiment resolved 3.25.76 and the high audit still failed. The override-generated audit reported inherited parent entries too. No patched compatible v3 was found. No override was applied to the repository. |

The first lock-only registry experiment inadvertently resolved Zod 4.6.7 because the parent accepts both majors. This occurred only in the ephemeral runner's temporary lockfile after the clean audit. It did not install that version or change the PR's dependency files. The corrected probe explicitly restricts v3 and asserts the resulting major. The high gate remains failing on the actual committed lock.

### Approval required for the migration

1. Obtain explicit approval for a Zod 4 dependency update. Keep Expo SDK 58 and CLI 58.1.18 fixed. In a disposable branch pin only the deduplicated development Zod version to 4.6.6 or a later reviewed patched v4 and check the full lockfile diff.
2. Check the plugin's documented v3/v4 range, the helper's peer range, actual import sites and supported React Hooks rules. In particular compare issue/error formatting, array validation and schema APIs. Run lint on known good and invalid synthetic hook/compiler specimens and verify identical expected diagnostics. Exercise oversized-array bounds on synthetic, bounded input without stressing a shared runner.
3. Require clean mobile install, typecheck, lint, Expo config, Metro export, 141+ mobile and 17+ relay tests, PWA build and ten isolated companion checks, Android phone/tablet checks, and the full audit. Confirm no Zod in the production graph, no return of the Expo CLI advisory and no new high or critical findings.
4. Roll back by reverting only the approved dependency and lockfile change to the existing lock at `802a3c8` (Zod 3.25.76). Re-run the same checks and preserve the known failing high gate. Do not suppress the advisory, force-fix Expo or publish during verification.

The finding categories in the existing baseline table remain open as applicable: KaTeX (low), glob/minimatch and inherited Expo/fingerprint (moderate), Zod (high), and Astro/SVG/CSS selector processing (moderate). The existing prior compatible fixes remain committed. No live input, credentials or production distribution were used.

## Phase 5 disposition

The original audit included ten affected package entries: desktop KaTeX (low), mobile Zod (high) and four mobile moderate entries, plus four website moderate entries. Several are inherited from the same leaf advisory. The website's direct Astro advisories were already included in its inherited package count.

| npm audit area | Phase 4 low / moderate / high | Phase 5 low / moderate / high | What changed |
| --- | ---: | ---: | --- |
| Desktop | 1 / 0 / 0 | 0 / 0 / 0 | KaTeX 0.18.2 clears [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7). The renderer build and checks exercised the existing call sites. |
| Mobile | 0 / 4 / 1 | 0 / 4 / 0 | Zod 4.6.7 clears [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) / CVE-2023-54404. |
| Relay | 0 / 0 / 0 | 0 / 0 / 0 | No package advisory reported. |
| Website | 0 / 4 / 0 | 0 / 4 / 0 | Astro 7.4.7 clears the direct [dynamic-tag](https://github.com/advisories/GHSA-mh32-jxcr-mh9f) and [Node image service](https://github.com/advisories/GHSA-r3h5-4585-7x3w) findings. The remaining Astro row is inherited from SVGO. |
| **Total** | **1 / 8 / 1** | **0 / 8 / 0** | No critical entries in either audit. |

[Final four-area audit](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538179) · [Isolated Zod review](https://github.com/vv3607527-creator/venky-code/actions/runs/50643963368/job/156270265250) · [Independent KaTeX, Astro and Expo range experiments](https://github.com/vv3607527-creator/venky-code/actions/runs/50644253435/job/156271153163)

### Verified Zod migration

The isolated branch generated the exact Zod lock metadata from the npm registry. The only mobile lock changes were Zod's version, tarball URL and integrity. The lint plugin remained `eslint-plugin-react-hooks@7.1.1` with `^3.25.0 || ^4.0.0`; the `zod-validation-error@4.0.2` peer range already admitted v4. The tests parse a valid schema and check structured issues and formatted errors for invalid input. ESLint is exercised with positive and negative Hooks rule fixtures, then project lint, typecheck, Expo config, Metro export and the mobile and relay suites. Expo stayed at 58.0.19 and CLI at 58.1.18. The clean graph has one dev-only Zod copy and no production mobile Zod path. The Expo CLI's prior inherited high finding is still cleared. [Zod commit](https://github.com/vv3607527-creator/venky-code/commit/b1191358eef9d75dfd298790a0375eb97e5eabc8)

KaTeX changed independently in [ee2125e](https://github.com/vv3607527-creator/venky-code/commit/ee2125ead6853f90cafdd0285eda85e9e9b4f77e). Astro changed independently in [a1c0231](https://github.com/vv3607527-creator/venky-code/commit/a1c023145818cb38b572c91d7afcfee546b0d2d8). Astro stayed within the existing v7 contract. Its upstream dependency graph moved internal packages including devalue, es-module-lexer, obug, p-queue, tinyclip and unifont across majors. The clean website build and full website/browser matrix cover VENKY Code's use of that graph. Revert a single change if it regresses, and rerun the areas it affects. Reverting Zod reintroduces the high finding. The audit gate stays active.

### Eight remaining moderate package entries

| Entry | Observed chain and compatible remediation status |
| --- | --- |
| Mobile `glob@13.0.7` | `@expo/cli@58.1.18`, `@expo/metro-config@58.0.20` and `@expo/fingerprint@0.21.6` declare `^13.0.0`. The latest v13 is 13.0.7. Both [glob ignore advisories](https://github.com/advisories/GHSA-qxr8-q827-836c) are fixed at 14.0.6. [Second glob advisory](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| Mobile `minimatch@10.2.6` | Glob 13 and fingerprint declare 10.x. Latest 10.x is 10.2.6. [The pattern expansion fix](https://github.com/advisories/GHSA-g3hv-75wg-m249) starts at 11.0.1 and [the escaping fix](https://github.com/advisories/GHSA-c859-jr93-m5j4) at 11.0.8. |
| Mobile `@expo/fingerprint@0.21.6` | Inherits minimatch. A disposable update to 0.21.10 removed fingerprint's direct glob edge but retained minimatch 10.x and did not clear any audit row. CLI and Metro still retained glob 13. The patch was left out of the committed lock. |
| Mobile `expo@58.0.19` | Inherits the fingerprint entry. The audit's SDK 52 suggestion falls outside the authorized SDK constraint. |
| Website `css-what@7.0.0` | Three advisories are fixed at 8.1.0. Both current parents declare 7.x. [Depth limit](https://github.com/advisories/GHSA-4x64-245j-54h4) · [Escaping](https://github.com/advisories/GHSA-2xp8-p559-r942) · [Selector parsing](https://github.com/advisories/GHSA-9j36-46c5-8qff) |
| Website `css-select@6.0.0` | Inherits css-what. SVGO declares css-select 6.x. |
| Website `svgo@4.1.0` | Inherits both CSS entries. Registry latest was 4.1.0. It still depends on css-select 6.x and css-what 7.x. |
| Website `astro@7.4.7` | Inherits SVGO only after the direct remediation. The site's tested configuration emits static pages. The residual dependency is used in the site build. |

The owner selected the supported parent ranges for the remaining advisories. No out-of-range overrides or force fixes were applied. Verify the next supported parent releases against this table. Build inputs that reach matcher or SVG transformations remain the relevant exposure for the residual findings.

### Follow-up audit

The [follow-up audit](https://github.com/vv3607527-creator/venky-code/actions/runs/50739263094) confirmed four moderate mobile entries and four moderate website entries, with zero findings in desktop and relay. Zod 4.6.7 is still confined to the mobile development graph, and Expo CLI 58.1.18 has no Zod edge. All supported ranges and dependency lockfiles match the Phase 5 candidate. No force fix or override was applied.
