# Browser regression inventory · Phase 4

The [baseline 50595519854](https://github.com/vv3607527-creator/venky-code/actions/runs/50595519854) tested `039e2537` with `browser-complete`. The [Phase 3 strict run 50636101891](https://github.com/vv3607527-creator/venky-code/actions/runs/50636101891) tested `a8c9ef4` with `regression`. Both selected four Chromium shards and four WebKit shards on Ubuntu 24.04. Job logs report the following executed counts.

| Lane | Baseline passed | Phase 3 passed | Net change |
| --- | ---: | ---: | ---: |
| Chromium shard 1 | 228 | 229 | +1 |
| Chromium shard 2 | 228 | 229 | +1 |
| Chromium shard 3 | 228 | 228 | 0 |
| Chromium shard 4 | 228 | 228 | 0 |
| WebKit shard 1 | 164 | 165 | +1 |
| WebKit shard 2 | 164 | 164 | 0 |
| WebKit shard 3 | 164 | 164 | 0 |
| WebKit shard 4 | 162 | 163 | +1 |
| Website Chrome | 48 | 0 | -48 |
| Website WebKit | 48 | 0 | -48 |
| Sanitizer Chrome + WebKit | 48 | 0 | -48 |
| Visual and responsive comparison | 6 | 0 | -6 |
| **Pass total** | **1716** | **1570** | **-146** |
| Expected WebKit skip | 1 | 1 | 0 |
| Reference-image generation (excluded from pass total) | 2 | 0 | -2 |

The net difference is **150 omitted test executions minus four added executions**. The added cases are `tests/terminal.spec.ts` — “answers the cursor position query emitted before the shell returns its terminal ID” and `tests/ui.spec.ts` — “keeps the inspector view picker open when conversation history loads”, each executed in Chromium and WebKit. Comparing the commits shows no test file removal and no deleted test declaration. Board and simulator fixtures were modified for readiness. All five Playwright configuration blobs (desktop, WebKit, website, sanitizer and visual) are identical between the two commits.

The Chromium configuration discovers 85 named spec files. WebKit has 59 unique named spec files (two repeat entries) and a pre-existing title filter. Both runs use these same discovery rules, four shards per browser and a single expected WebKit skip for reduced-transparency CDP emulation. The older complete mode allowed one retry for desktop tests; its observed first-attempt pass count had no retries. The strict mode disabled retries. The website Chrome profile matrix uses Ubuntu 24.04 and WebKit uses macOS 15. Each has desktop, mobile and reduced-motion profiles. The sanitizer and visual lanes run on Ubuntu 24.04. There were no additional platform or browser changes. The older workflow's extras-job conditions included `browser-complete` and `browser-extras`, while the `regression` selection triggered the desktop shards alone. Thus the omission was a lane-selection coverage gap and the four extras jobs are restored to the strict regression condition.

## Exact omitted executions

Each website row ran once under each of six profiles — `chrome-desktop`, `chrome-mobile`, `chrome-reduced-motion`, `webkit-desktop`, `webkit-mobile`, and `webkit-mobile-reduced-motion`. This is the 96-execution website set.

| File | Test title | Executions |
| --- | --- | ---: |
| `website/tests/landing.spec.ts` | hero, supported harnesses, and complete page have valid resources and responsive layout | 6 |
| `website/tests/landing.spec.ts` | preview disclosures, privacy details, and comparison remain clear before download | 6 |
| `website/tests/landing.spec.ts` | download and source links go to GitHub, open safely, and fetch nothing until clicked | 6 |
| `website/tests/landing.spec.ts` | the open-source section explains the license, privacy and building from source | 6 |
| `website/tests/landing.spec.ts` | the site makes only same-origin requests and hosts no checkout, account or downloads | 6 |
| `website/tests/landing.spec.ts` | scroll follows all four story chapters and manual controls remain selected until scrolling | 6 |
| `website/tests/landing.spec.ts` | model pickers select providers, dismiss outside, and return keyboard focus | 6 |
| `website/tests/landing.spec.ts` | task peeks, worker updates, and both diff layouts respond to controls | 6 |
| `website/tests/landing.spec.ts` | quick look opens both active threads and returns to the list | 6 |
| `website/tests/landing.spec.ts` | scenery switches real images and honors reduced motion | 6 |
| `website/tests/landing.spec.ts` | server-rendered hero and feature copy remain visible without JavaScript | 6 |
| `website/tests/landing.spec.ts` | what’s new scenes play on screen and rest under reduced motion | 6 |
| `website/tests/pages.spec.ts` | changelog lists every release, newest first, with dates and working anchors | 6 |
| `website/tests/pages.spec.ts` | privacy policy says VENKY Code collects nothing, with a contents rail | 6 |
| `website/tests/pages.spec.ts` | license page carries LICENSE word for word, including the fork credit, and the agent permissions note | 6 |
| `website/tests/pages.spec.ts` | reading pages are complete without JavaScript | 6 |

Each sanitizer row ran once under each of Chrome and WebKit, as shown in the [baseline sanitizer log](https://github.com/vv3607527-creator/venky-code/actions/runs/50595519854/job/156118573709). This is the 48-execution sanitizer set.

| File | Test title | Executions |
| --- | --- | ---: |
| `tests/agent-input.spec.ts` | agent input preserves typed answers while tools and tokens stream and across task switches | 2 |
| `tests/approval-modes.spec.ts` | offers Approve for me to Claude Code and keeps it with the task | 2 |
| `tests/agent-input.spec.ts` | agent input sends choices and secret answers and clears native cancellations | 2 |
| `tests/approval-modes.spec.ts` | shows Approve for me as unavailable instead of another mode on a harness without it | 2 |
| `tests/agent-input.spec.ts` | agent input retries failed replies and keeps submissions attached to their original task | 2 |
| `tests/agent-input.spec.ts` | agent input renders primitive integration forms and refuses unsupported schemas | 2 |
| `tests/approval-modes.spec.ts` | describes Plan mode investigation for Claude Code | 2 |
| `tests/agent-input.spec.ts` | agent input opens URL requests only on an explicit click and requires separate confirmation | 2 |
| `tests/agent-input.spec.ts` | agent input remains available in the board panel and disappears when work stops | 2 |
| `tests/generative-ui.spec.ts` | a table sorts, a chart draws and tabs switch with the keyboard | 2 |
| `tests/generative-ui.spec.ts` | buttons and forms fill the composer for the user to send | 2 |
| `tests/agent-input.spec.ts` | questions render Markdown with workspace images, charts, drawings and safe HTML views | 2 |
| `tests/markdown.spec.ts` | enriched markdown › renders CommonMark and GitHub extensions | 2 |
| `tests/markdown.spec.ts` | enriched markdown › shows task lists, admonitions and aligned tables | 2 |
| `tests/generative-ui.spec.ts` | custom views are sanitized, scoped and only fill the composer | 2 |
| `tests/markdown.spec.ts` | enriched markdown › typesets inline and display math, but leaves prices alone | 2 |
| `tests/generative-ui.spec.ts` | invalid specs fall back to their source, unknown types to their data, open fences wait | 2 |
| `tests/markdown.spec.ts` | enriched markdown › never turns agent text into markup, scripts or loaded media | 2 |
| `tests/markdown.spec.ts` | enriched markdown › chips only real cited links, and a streaming link shows its label at once with no URL syntax | 2 |
| `tests/markdown.spec.ts` | enriched markdown › keeps local file links as workspace paths | 2 |
| `tests/generative-ui.spec.ts` | stats, tree, diff, code and checklist render as labelled, copyable views | 2 |
| `tests/markdown.spec.ts` | enriched markdown › the parser runs under the app CSP, which needs wasm-unsafe-eval @csp-probe | 2 |
| `tests/generative-ui.spec.ts` | details collapse, follow-up directives become chips, code blocks copy and mermaid shows its source | 2 |
| `tests/sanitizer.spec.ts` | missing sanitized fragments produce inert fallbacks | 2 |

The six visual comparisons ran once each in WebKit; baseline generation for the first two titles is a separate operation and is excluded from the measured comparison count.

| File | Test title | Executions |
| --- | --- | ---: |
| `scripts/qa/surfaces.spec.ts` | desktop preview dark | 1 |
| `scripts/qa/surfaces.spec.ts` | desktop preview light | 1 |
| `scripts/qa/surfaces.spec.ts` | website only, touch WebKit 375x667 | 1 |
| `scripts/qa/surfaces.spec.ts` | website only, touch WebKit 430x932 | 1 |
| `scripts/qa/surfaces.spec.ts` | website only, touch WebKit 768x1024 | 1 |
| `scripts/qa/surfaces.spec.ts` | website only, touch WebKit 1024x1366 | 1 |

**Total omitted measured executions: 150.** No source test restoration is needed for these cases. The workflow condition is the coverage fix.

## Phase 4 results

The [restored strict regression](https://github.com/vv3607527-creator/venky-code/actions/runs/50639198563) at `45fd1b8` completed all 12 jobs: **1,720 first-attempt passes, one expected skip, zero failures, zero retries, zero flaky cases**. All eight desktop shards emitted actual per-test JSON identities. Chromium passed 914, WebKit passed 656 with one skip, website Chrome and WebKit passed 48 each, sanitizer passed 48, and the six visual comparisons passed. The two reference-generation checks also passed separately and are excluded from the denominator.

The first run used relative output names for the extras reports, which resulted in those inventory-print steps being skipped despite successful test runs. The [extras-only retest](https://github.com/vv3607527-creator/venky-code/actions/runs/50639527517) at `505a99f` uses absolute runner-temp JSON paths. All four jobs passed again and printed the 150 exact identities with one attempt per execution. These repeats are evidence for inventory completeness and are not added to the 1,720 aggregate.

The [execution ledger](qa-browser-inventory.tsv) contains 1,721 unique browser/project/file/title combinations. Phase 4 columns are from actual Playwright reports and job logs. Earlier desktop columns are reconstructed from the unchanged test discovery configs, source-level test declaration comparison, and published shard totals because the historical dot reporter did not retain per-case identities. The historical extras set is verified from the exact website source/profile matrix and sanitizer and visual job logs. The two new test definitions are marked as undiscovered in the baseline. The ledger reconciles 1,716 historical passes, one skip, 1,570 Phase 3 passes and one skip, and 1,720 Phase 4 passes and one skip.

| Scope | Baseline passed | Phase 3 passed | Phase 4 passed |
| --- | ---: | ---: | ---: |
| Desktop Chromium | 912 | 914 | 914 |
| Desktop WebKit | 654 | 656 | 656 |
| Website Chrome | 48 | 0 | 48 |
| Website WebKit | 48 | 0 | 48 |
| Sanitizer (both engines) | 48 | 0 | 48 |
| Candidate visual/mobile comparison | 6 | 0 | 6 |
| Total | 1,716 | 1,570 | 1,720 |
| Expected WebKit skip | 1 | 1 | 1 |

No source test was removed to achieve this result. The strict workflow now prints the actual execution inventory and validates its count against the Playwright totals, in addition to enforcing the normal test exit status.

## Phase 5 candidate

The [strict candidate run](https://github.com/vv3607527-creator/venky-code/actions/runs/50644538099) at [a1c0231](https://github.com/vv3607527-creator/venky-code/commit/a1c023145818cb38b572c91d7afcfee546b0d2d8) tested all 12 jobs. Each job emitted its actual per-test JSON inventory. Compared the ordered title components, spec paths, lanes, and project names after normalizing reporter paths to repository-relative paths. The comparison found **1,721 unique execution records in each phase, zero identity differences and zero outcome differences**. The two visual reference-generation tests passed and remain outside the candidate count.

| Phase 5 scope | First-attempt passes | Failures | Expected skips | Retried / flaky |
| --- | ---: | ---: | ---: | ---: |
| Desktop Chromium, four Ubuntu shards | 914 | 0 | 0 | 0 / 0 |
| Desktop WebKit, four Ubuntu shards | 656 | 0 | 1 | 0 / 0 |
| Website Chrome, three Ubuntu profiles | 48 | 0 | 0 | 0 / 0 |
| Website WebKit, three macOS profiles | 48 | 0 | 0 | 0 / 0 |
| Sanitizer on Chromium and WebKit | 48 | 0 | 0 | 0 / 0 |
| Candidate visual and responsive comparisons | 6 | 0 | 0 | 0 / 0 |
| **Total** | **1,720** | **0** | **1** | **0 / 0** |

The unchanged WebKit skip is the native appearance/reduced-transparency case requiring the Chromium DevTools Protocol. The [execution ledger](qa-browser-inventory.tsv) now records the Phase 5 result alongside the earlier three inventories. Later Phase 5 commits update hosted diagnostics only and do not change browser suites, application source, manifests or dependency resolution.

## Phase 5 follow-up

The [strict browser regression](https://github.com/vv3607527-creator/venky-code/actions/runs/50739892566) at [9ae2f15](https://github.com/vv3607527-creator/venky-code/commit/9ae2f15dbaa31913bca81d6d862104722f69c778) completed all 12 jobs. The ledger matches the identities and outcomes of all 1,721 Phase 5 records. The only additions are `tests/ui.spec.ts` — “Go to anything keeps the project dialog plate visible after switching from the command palette” in Chromium and WebKit. The two visual reference-generation tests passed outside these candidate counts.

| Scope | Phase 5 passes | Follow-up passes | Follow-up expected skips |
| --- | ---: | ---: | ---: |
| Desktop Chromium | 914 | 915 | 0 |
| Desktop WebKit | 656 | 657 | 1 |
| Website Chrome | 48 | 48 | 0 |
| Website WebKit | 48 | 48 | 0 |
| Sanitizer | 48 | 48 | 0 |
| Candidate visual and responsive comparisons | 6 | 6 | 0 |
| **Total** | **1,720** | **1,722** | **1** |

The [preceding strict run](https://github.com/vv3607527-creator/venky-code/actions/runs/50737840115) reported 1,721 passes, one failed WebKit tool-activity test, and the expected skip. The clock setup tried to pause at a virtual timestamp that had already elapsed by the time the command ran. The test now schedules that target 30 virtual seconds ahead before starting any tool activity. All assertions stayed intact and the [focused WebKit check](https://github.com/vv3607527-creator/venky-code/actions/runs/50739892565) passed three repetitions. The full rerun finished with zero failures, retries or flaky cases. [Updated execution ledger](qa-browser-inventory.tsv)

## Phase 6 final candidate

The [complete strict final regression](https://github.com/vv3607527-creator/venky-code/actions/runs/50751907841) at workflow commit `260919131df509f769c03ba7ad455225075a4728` tested application source `df8e00bad371766f406dfee0e5782ca33601894f`. All 12 jobs passed. The actual TEST_INVENTORY records were keyed by lane, project, repository-relative file and ordered title; TEST_TOTAL matched the inventory in each job. Comparison to the 1,723 Phase 5 follow-up identities found zero additions, removals, duplicate keys or outcome differences. All passing tests passed on their first attempt. The unchanged appearance/reduced transparency case requiring Chromium DevTools remained the single expected WebKit skip.

| Job/lane | Pass | Expected skip | Fail | Retried/flaky |
| --- | ---: | ---: | ---: | ---: |
| Desktop Chromium | 915 | 0 | 0 | 0 |
| Desktop WebKit | 657 | 1 | 0 | 0 |
| Website Chromium | 48 | 0 | 0 | 0 |
| Website WebKit | 48 | 0 | 0 | 0 |
| Sanitizer both engines | 48 | 0 | 0 | 0 |
| Candidate visual | 6 | 0 | 0 | 0 |
| **Total** | **1,722** | **1** | **0** | **0** |

The two reference images were generated separately from pinned reference source and excluded from the candidate denominator. The execution ledger adds the observed Phase 6 result column to all 1,723 historical identities. [Ledger](qa-browser-inventory.tsv) · [Phase 6 report](qa-phase6.md)

## Phase 7 browser regression

The [strict run](https://github.com/vv3607527-creator/venky-code/actions/runs/52453321225) at `55851711` returned failure. Eleven jobs passed. GitHub [cancelled the macOS 15 ARM64 website job](https://github.com/vv3607527-creator/venky-code/actions/runs/52453321225/job/162264586489) without assigning a host. The [Intel macOS 15 fallback](https://github.com/vv3607527-creator/venky-code/actions/runs/52455740881) at `aa77ca47` used the same website lock, Playwright profiles and zero retries. All 48 website WebKit cases passed. This recovers browser coverage across two runs. It leaves that specific ARM64 host result unavailable.

Each job's TEST_TOTAL equalled the count of TEST_INVENTORY records. Matching lane, project, repository-relative path and ordered titles against the [ledger](qa-browser-inventory.tsv) produced 1,723 distinct matches, zero additions, omissions, duplicates or changed outcomes. No retries, unexpected failures or flaky cases. Every pass was on the first attempt. The appearance and reduced-transparency test in `tests/ui.spec.ts` needs Chromium DevTools and remains the one expected WebKit skip. The two visual reference images do not count as comparisons.

| Engine and suite | First-attempt passes | Expected skips |
| --- | ---: | ---: |
| Desktop Chromium, four shards | 915 | 0 |
| Desktop WebKit, four shards | 657 | 1 |
| Website Chrome | 48 | 0 |
| Website WebKit on Intel | 48 | 0 |
| Sanitizer across both engines | 48 | 0 |
| Visual comparisons | 6 | 0 |
| **Total** | **1,722** | **1** |

## Phase 7 follow-up at c4938c3

The [strict twelve-job run](https://github.com/vv3607527-creator/venky-code/actions/runs/52506603059) used the same product code and lockfiles as the seven verified development packages. Reconciliation of TEST_TOTAL with TEST_INVENTORY recovered all 1,723 original identities. The extra ledger column `phase7_c4938c3_strict` records this run alone. It preserves the two first-attempt failures even though both affected locations passed the subsequent [focused recheck](https://github.com/vv3607527-creator/venky-code/actions/runs/52509121375).

| Result | First-attempt passes | Expected skips | Unexpected failures |
| --- | ---: | ---: | ---: |
| Chromium desktop | 914 | 0 | 1 |
| WebKit desktop | 656 | 1 | 1 |
| Website, sanitizer and visual | 150 | 0 | 0 |
| Total | 1,720 | 1 | 2 |

- [Chromium](https://github.com/vv3607527-creator/venky-code/actions/runs/52506603059/job/162441665011) measured 336.4 ms against a strict limit below 250 ms in the 500-task conversation. [Two cases](https://github.com/vv3607527-creator/venky-code/actions/runs/52509121375/job/162450093656) selected by `tests/concurrency.spec.ts:109` passed on recheck.
- [WebKit](https://github.com/vv3607527-creator/venky-code/actions/runs/52506603059/job/162441665029) did not find the composer within five seconds in the update reminder test. [One case](https://github.com/vv3607527-creator/venky-code/actions/runs/52509121375/job/162450093368) at `tests/agent-updates.spec.ts:72` passed on recheck.

The original thresholds still apply. The focused reruns demonstrate intermittent results. They do not convert the later full run into a pass. Investigate timing and startup under comparable load before release.
