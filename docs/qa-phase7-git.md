# Phase 7 Git graph and review scope

The snapshot on 29 December 2026 UTC is based on GitHub. [Main](https://github.com/vv3607527-creator/venky-code/commit/47ad8049e02330388fad899f03a9ec5d47ac00bf) was `47ad8049e02330388fad899f03a9ec5d47ac00bf`. The read-only laptop checkout at ea1ca83 was clean and 277 commits behind main. The working copy was never switched or updated.

| PR | Head | Ahead / behind main | Status at inspection |
| --- | --- | --- | --- |
| [#1](https://github.com/vv3607527-creator/venky-code/pull/1) | [ea1ca83a28ca](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...ea1ca83a28ca394f66519091f19be138b4712e20) | 0 / 277 | Merged into main at 2026-12-15T16:20:27Z |
| [#2](https://github.com/vv3607527-creator/venky-code/pull/2) | [d6bc940ff613](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...d6bc940ff6137db68a2b67f2c495d2590ed6f244) | 0 / 269 | Merged into main at 2026-12-24T15:33:57Z |
| [#3](https://github.com/vv3607527-creator/venky-code/pull/3) | [80129fb62f37](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...80129fb62f37f2ee427e2b9df79c941fab1cad87) | 0 / 1 | Merged into main at 2026-12-24T15:33:56Z |
| [#4](https://github.com/vv3607527-creator/venky-code/pull/4) | [7fc0da369bf4](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...7fc0da369bf47c1482f01c40e7f602f45d228dfb) | 0 / 2 | Merged into codex/venky-cross-platform-qa at 2026-12-24T15:33:47Z |
| [#5](https://github.com/vv3607527-creator/venky-code/pull/5) | [4dcaed09c53e](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...4dcaed09c53e3ccae788b8a164f172254b56a810) | 4 / 0 | Open |
| [#6](https://github.com/vv3607527-creator/venky-code/pull/6) | [413c365506e2](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...413c365506e2399f04a436f8f25fc4b441725708) | 1 / 0 | Open |
| [#7](https://github.com/vv3607527-creator/venky-code/pull/7) | [c4938c3ab76e](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...c4938c3ab76edbb1d2c698420fd45a01bf72019e) | 14 / 0 | Open draft |
| [#8](https://github.com/vv3607527-creator/venky-code/pull/8) | [ee7ed090fce6](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...ee7ed090fce67d35aa0652de87798d261714b60a) | 20 / 0 | Open draft |

## Ancestry

GitHub lists **275 commits and 205 changed files** for [PR #3](https://github.com/vv3607527-creator/venky-code/pull/3). The PR commits endpoint returned only 250. A paginated [base-to-head comparison](https://github.com/vv3607527-creator/venky-code/compare/97ffcc55954573194d56cdc0c56edc45791e4ad8...80129fb62f37f2ee427e2b9df79c941fab1cad87) yielded 100, 100 and 75 distinct commits, reconciling the complete history. The first change was 5e9d8e4. The final head merged PR #4 at 80129fb. PR #3 was merged nine seconds later. [425a1a97f20d7e4b8d75198aae641caaf7af954f](https://github.com/vv3607527-creator/venky-code/compare/425a1a97f20d7e4b8d75198aae641caaf7af954f...47ad8049e02330388fad899f03a9ec5d47ac00bf) is an ancestor of main with four subsequent commits. [413c365506e2399f04a436f8f25fc4b441725708](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e02330388fad899f03a9ec5d47ac00bf...413c365506e2399f04a436f8f25fc4b441725708) is ahead of main and shared by the Phase 7 branches. A CI result does not establish a merge.

```text
97ffcc5 ... 425a1a9 ────────────────────────── 80129fb (#3 head)
                └── ee645d7 (demo removed) ─ 7fc0da3 (#4) ┘     │
97ffcc5 ─────────────────────────────────────────────────── 47ad804 (main)
                                                             ├─ f4f7b68 ... 4dcaed0 (#5)
                                                             └─ 413c365 (#6) ... 73165ad (QA packages)
                                                                                   └─ c4938c3 (#7)
4dcaed0 + c4938c3 ─────────────────────────── 4b3cbf2 ... ee7ed09 (#8)
```

The review branch `codex/phase7-verification-47ad804` started with PR #6 and added changes for simulator behavior, verification and dependencies. The website lock and manifest match the overrides approved from #5. That PR has four commits and 127 changed files. The broader release changes were excluded. The separate #7 branch picked up all 13 commits through 73165ad and added a documentation commit. This follow-up builds on #7 to avoid duplicating its code. See the [incremental diff](https://github.com/vv3607527-creator/venky-code/compare/c4938c3...codex/phase7-verification-47ad804) and [comparison against main](https://github.com/vv3607527-creator/venky-code/compare/47ad804...codex/phase7-verification-47ad804). Neither #7 nor #8 was edited. This evidence does not certify #8's separate mobile, release, deployment or dependency changes.

[Main CI](https://github.com/vv3607527-creator/venky-code/actions/runs/51615865808) passed. [Release](https://github.com/vv3607527-creator/venky-code/actions/runs/51615887841) published [v0.3.53](https://github.com/vv3607527-creator/venky-code/releases/tag/v0.3.53) and later failed during npm publication. The existing release had 45 assets at inspection. No release retry was requested. The [December 27](https://github.com/vv3607527-creator/venky-code/blob/504a13fc4baa8147f7ee365b54b32407b06b582d/docs/qa-hosted-2026-12-27.md) and [December 28](https://github.com/vv3607527-creator/venky-code/blob/e99ae8afc2a851e5f525867c237a80201c8066f2/docs/qa-hosted-fixes-2026-12-28.md) reports belong to other experiments. The [#7 CI](https://github.com/vv3607527-creator/venky-code/actions/runs/52506067407) passed. Its [strict browser run](https://github.com/vv3607527-creator/venky-code/actions/runs/52506603059) had two failures and the [focused recheck](https://github.com/vv3607527-creator/venky-code/actions/runs/52509121375) passed. The separate [#8 CI](https://github.com/vv3607527-creator/venky-code/actions/runs/52523543616) passed at ee7ed09 after [browser](https://github.com/vv3607527-creator/venky-code/actions/runs/52515019238) and [Safari](https://github.com/vv3607527-creator/venky-code/actions/runs/52515022458) failures on 4b3cbf2. Its [focused recheck](https://github.com/vv3607527-creator/venky-code/actions/runs/52517386824) is limited to selected cases.

## All 69 branch tips before this follow-up

Each link opens the fixed comparison with main. Reverse the endpoints for the commits missing from a branch. This table preserves the earlier review branch at 73165ad, before the reporting changes.

| Branch | Tip and commit list | Ahead | Behind |
| --- | --- | ---: | ---: |
| `codex/arm-control-value-4dcaed0` | [fbe0e4aade](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...fbe0e4aadee9) | 8 | 0 |
| `codex/arm-expand-terminal-4dcaed0` | [036a4464b1](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...036a4464b110) | 9 | 0 |
| `codex/arm-focused-keyboard-check-4dcaed0` | [c785acf378](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...c785acf37815) | 18 | 0 |
| `codex/arm-idle-qa-4dcaed0` | [a3e464017b](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...a3e464017b58) | 7 | 0 |
| `codex/arm-stock-controls-4dcaed0` | [7c5f91fa83](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...7c5f91fa8377) | 7 | 0 |
| `codex/arm-verify-input-target-4dcaed0` | [2ebeaa49af](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...2ebeaa49af8f) | 10 | 0 |
| `codex/duo-final-mac-keyboard-4dcaed0` | [1de6e97b75](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...1de6e97b75a4) | 17 | 0 |
| `codex/duo-frame-ledger-4dcaed0` | [0e326799ab](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...0e326799ab84) | 7 | 0 |
| `codex/duo-native-units-4dcaed0` | [04d1b2cf2c](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...04d1b2cf2c9d) | 5 | 0 |
| `codex/duo-on-demand-qa-4dcaed0` | [6ea39d106d](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...6ea39d106d4f) | 8 | 0 |
| `codex/duo-opening-sweep-4dcaed0` | [e06cfe03b6](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...e06cfe03b603) | 10 | 0 |
| `codex/duo-overlap-discovery-4dcaed0` | [c4e4dc2d6c](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...c4e4dc2d6c31) | 11 | 0 |
| `codex/duo-prebuilt-fold-4dcaed0` | [414c366584](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...414c3665842b) | 9 | 0 |
| `codex/duo-regression-ledger-4dcaed0` | [81bfebd586](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...81bfebd586ae) | 6 | 0 |
| `codex/duo-reopen-settle-4dcaed0` | [330c56f95d](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...330c56f95d7c) | 10 | 0 |
| `codex/fix-duo-display-capture-4dcaed0` | [222d446a41](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...222d446a41ed) | 5 | 0 |
| `codex/fix-duo-fold-and-frame-4dcaed0` | [af731c4633](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...af731c4633d9) | 6 | 0 |
| `codex/guard-companion-no-demo` | [413c365506](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...413c365506e2) | 1 | 0 |
| `codex/hosted-fixes-report-4dcaed0` | [e99ae8afc2](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...e99ae8afc2a8) | 8 | 0 |
| `codex/mac-ax-owned-qa-4dcaed0` | [0777d08e50](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...0777d08e509c) | 10 | 0 |
| `codex/mac-command-q-validation-4dcaed0` | [ec0b30f7d4](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...ec0b30f7d499) | 19 | 0 |
| `codex/mac-hit-test-qa-4dcaed0` | [1c5d967573](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...1c5d967573e4) | 9 | 0 |
| `codex/mac-key-focus-qa-4dcaed0` | [be3a27cbc5](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...be3a27cbc538) | 8 | 0 |
| `codex/mac-search-focus-4dcaed0` | [2f067acc0f](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...2f067acc0f6b) | 11 | 0 |
| `codex/mac-session-control-4dcaed0` | [f3a1df8cba](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...f3a1df8cbabe) | 6 | 0 |
| `codex/mac-session-keys-4dcaed0` | [d52bdec4cd](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...d52bdec4cd0c) | 12 | 0 |
| `codex/mac-xcui-keyboard-4dcaed0` | [fd5e8b3116](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...fd5e8b3116ce) | 13 | 0 |
| `codex/mac-xcui-native-4dcaed0` | [90e3cfffaf](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...90e3cfffaf2d) | 16 | 0 |
| `codex/mac-xcui-project-4dcaed0` | [fb626c53c0](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...fb626c53c04a) | 14 | 0 |
| `codex/mac-xcui-snapshot-4dcaed0` | [ee332a814b](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...ee332a814b49) | 15 | 0 |
| `codex/macos-15-intel-comparison-4dcaed0` | [9026871edf](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...9026871edfcb) | 20 | 0 |
| `codex/phase5-axe-control` | [30c8a5cdd4](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...30c8a5cdd4ca) | 1 | 29 |
| `codex/phase5-security-preview` | [88e3111a11](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...88e3111a114c) | 2 | 33 |
| `codex/phase5-windows-focus` | [95baceddb0](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...95baceddb0e9) | 1 | 29 |
| `codex/phase7-final-verification` | [c4938c3ab7](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...c4938c3ab76e) | 14 | 0 |
| `codex/phase7-integrated-0.3.54-rc` | [ee7ed090fc](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...ee7ed090fce6) | 20 | 0 |
| `codex/phase7-verification-47ad804` | [73165ad04f](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...73165ad04fca) | 13 | 0 |
| `codex/qa-arm-desktop-4dcaed0` | [9a86aceecc](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...9a86aceeccd1) | 6 | 0 |
| `codex/qa-arm-keyboard-4dcaed0` | [d0e9a6c990](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...d0e9a6c99093) | 5 | 0 |
| `codex/qa-axe-phone-4dcaed0` | [f8a6517af0](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...f8a6517af0f7) | 6 | 0 |
| `codex/qa-duo-fold271-4dcaed0` | [5403a07df1](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...5403a07df106) | 7 | 0 |
| `codex/qa-duo-resolver-4dcaed0` | [744f1176d5](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...744f1176d5a8) | 6 | 0 |
| `codex/qa-duo-tap271-4dcaed0` | [f0bf513bc9](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...f0bf513bc998) | 7 | 0 |
| `codex/qa-headless-wayland-4dcaed0` | [c67b05bc5c](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...c67b05bc5c1b) | 5 | 0 |
| `codex/qa-ios262-apple-4dcaed0` | [fe811abdaf](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...fe811abdaf21) | 5 | 0 |
| `codex/qa-ipad262-4dcaed0` | [ffe34cfb4c](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...ffe34cfb4c73) | 6 | 0 |
| `codex/qa-iphone-safari-4dcaed0` | [e863e1f74b](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...e863e1f74bc3) | 5 | 0 |
| `codex/qa-linux-61c16e0` | [f25ba6ca31](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...f25ba6ca3126) | 4 | 0 |
| `codex/qa-mac26-independent-4dcaed0` | [4e0911fe20](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...4e0911fe2080) | 7 | 0 |
| `codex/qa-mac-chords-4dcaed0` | [d8a7939664](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...d8a7939664e4) | 6 | 0 |
| `codex/qa-mac-input-4dcaed0` | [e3ef886da4](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...e3ef886da4db) | 5 | 0 |
| `codex/qa-results-4dcaed0` | [504a13fc4b](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...504a13fc4baa) | 5 | 0 |
| `codex/qa-safari-intel-61c16e0` | [952ea950bf](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...952ea950bfcb) | 4 | 0 |
| `codex/qa-xcode272-4dcaed0` | [e190f1acbf](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...e190f1acbf9e) | 5 | 0 |
| `codex/venky-cross-platform-qa` | [80129fb62f](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...80129fb62f37) | 0 | 1 |
| `codex/verify-mac-intel-porcelain-4dcaed0` | [18fd5b257c](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...18fd5b257c93) | 21 | 0 |
| `feat/production-completion-0.3.54` | [4dcaed09c5](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...4dcaed09c53e) | 4 | 0 |
| `main` | [47ad8049e0](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...47ad8049e023) | 0 | 0 |
| `release-candidate/0.3.52-fedora-arm64-license` | [a1844ce1ca](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...a1844ce1cafa) | 5 | 279 |
| `release-candidate/0.3.52-fedora-arm64` | [906b56cf82](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...906b56cf823f) | 3 | 279 |
| `release-candidate/0.3.52` | [67f5c12794](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...67f5c1279424) | 1 | 279 |
| `sync-remaining-source` | [ea1ca83a28](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...ea1ca83a28ca) | 0 | 277 |
| `test/compare-platform-clippy` | [84e63851af](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...84e63851afab) | 1 | 275 |
| `test/desktop-dependency-evidence` | [df9a7f3a7c](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...df9a7f3a7cb3) | 2 | 273 |
| `test/git-argument-path-platform` | [d6bc940ff6](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...d6bc940ff613) | 0 | 269 |
| `test/venky-expo-simulator` | [525a557f9e](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...525a557f9e61) | 2 | 275 |
| `test/venky-windows-regression` | [87f031d34b](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...87f031d34bc5) | 3 | 274 |
| `test/verify-venky-packages` | [f38fb0b8a6](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...f38fb0b8a612) | 2 | 273 |
| `tools/github-storage-audit` | [a10738052f](https://github.com/vv3607527-creator/venky-code/compare/47ad8049e023...a10738052f76) | 1 | 276 |
