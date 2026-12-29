# Zero-additional-cost operating boundary

See the [28 December usage and job ledger](qa-hosted-fixes-2026-12-28.md#cloud-usage) for the isolated Duo, Mac, Windows ARM64 and regression checks.

Reviewed on 20 December 2026. Recheck before changing the account, repository, trigger, runner or artifact policy. No credit card, external trial, account registration, paid device farm, Codespace, larger runner, signing program or additional hosting is part of this lab.

| Service | What is available and how the lab treats it |
| --- | --- |
| [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and [standard labels](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) | The repository was already public. Standard public Windows, Ubuntu and macOS compute is free. Larger runners may incur charges even for public projects. Keep public-only guards, manual selection, job limits and per-ref concurrency. Never extrapolate this to private repos. Check billing, included usage, hard limits, storage and payment status before any private work. |
| Actions storage | The cache allowance is 10 GB per repo. The repository started at 4,959,916,547 bytes in 18 caches and 521,869,752 bytes of existing active artifacts. These are repository snapshots, not a billing ledger. The paid cache configuration endpoint required a payment method and was left untouched. Use summaries and short-lived scoped images only. Do not increase limits or remove older work. No recurring jobs were added. |
| [Codespaces](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces) | Personal GitHub Free includes 120 core-hours and 15 GB-month. Larger machines consume time faster, stopped environments still use storage, and excess usage can be billed. Not used. |
| [Firebase Test Lab quotas](https://firebase.google.com/docs/test-lab/usage-quotas-pricing) | Spark allows up to five physical executions daily. No authorized project with a verified remaining quota was found. [Retirement](https://firebase.google.com/docs/test-lab/migrate-faq) is scheduled for 30 September 2027. No upload, enrollment or migration. |
| [BrowserStack open source](https://www.browserstack.com/open-source) | Access depends on program acceptance. No approved allocation was established. |
| [BrowserStack](https://www.browserstack.com/support/faq/plans-pricing/plans/what-do-i-get-with-a-free-trial) | A limited trial is offered. No continuing free real-device allowance was established for this account. |
| [Sauce Labs](https://saucelabs.com/sign-up) and [open source support](https://saucelabs.com/doc/support-policy) | Trial access is temporary. Open source programs require eligibility. No existing approved allocation was identified. |
| [Appetize](https://primary.appetize.io/pricing) | The listed Free plan offers 30 minutes per month. This is hosted virtualization. No account was provisioned and no private app was uploaded. |
| [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) | Apache 2.0 runner on existing public infrastructure. [WebKit differs from branded Safari](https://playwright.dev/docs/browsers). Emulation does not verify a physical keyboard, camera, sensors or platform installation. |
| [Xcode Simulator](https://developer.apple.com/documentation/safari-developer-tools/installing-xcode-and-simulators) | Included with Xcode on eligible Macs. Use only the hosted image's official installed runtimes and web browser. No Developer Program membership needed for these checks. |
| [Android Emulator](https://developer.android.com/studio/run/emulator-acceleration) | Use the SDK tools and KVM available to GitHub-hosted Linux VMs. No EAS cloud build, Play Console or physical device service is required. |
| Ubuntu, Debian, Fedora and Xvfb | Use the included Ubuntu runner and disposable distribution containers only on Actions. No extra VM rental. Container network is disabled during application checks. |

Use the API preflight and dashboard in [the lab guide](qa-lab.md). If free operation cannot be verified, stop the affected lane and report BLOCKED. Retained evidence must exclude live credentials, private logs and unreleased binaries. No automatically triggered lab or external notification is required.

## Phase 4 usage

GitHub Actions job timestamps through the final verification runs on 20 December 2026 UTC show **291.6 elapsed job-minutes across 67 completed jobs in 28 runs**. This includes the Phase 4 manual verification runs and the branch's automatic PR CI runs through `5e72820`, including elapsed cancelled and failed jobs when timestamps were available. Skipped jobs and the final reporting-only dashboard run are excluded. Parallel jobs each consume elapsed time. These totals are resource usage and are not a billing ledger.

| Standard hosted label | Jobs | Elapsed minutes |
| --- | ---: | ---: |
| `macos-15` | 4 | 21.9 |
| `macos-15-intel` | 1 | 6.9 |
| `ubuntu-22.04` | 10 | 24.7 |
| `ubuntu-24.04` | 27 | 130.5 |
| `ubuntu-latest` | 10 | 6.1 |
| `windows-11-arm` | 3 | 21.8 |
| `xcode-27` | 12 | 79.7 |

The repository reported **8,583,864,058 bytes in 29 caches** and **558,157,608 bytes in 74 active artifacts**. Six active Phase 4 artifacts total 5,425,160 bytes and contain synthetic visuals. This is current repository metadata, separate from account storage accrual. The account billing usage endpoint returned HTTP 404 and reported the missing OAuth `user` scope. No billing access was added, so an itemized invoice or net account charge could not be inspected.

Additional authorized expenditure was **₹0**. The runner evidence uses public standard GitHub-hosted compute. No larger runners, paid device farms, signing purchases, deployments or billing-limit changes were used. [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) · [Standard runner labels](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) · [Repository Actions history](https://github.com/vv3607527-creator/venky-code/actions)

## Phase 5 usage

Phase 5 used **428.4 elapsed job-minutes** across **76 completed jobs in 35 runs**, including the recorded cancelled and failed attempts. These totals add job start-to-completion intervals from GitHub Actions metadata on standard public runners, count parallel jobs separately and exclude skipped jobs and reporting-only work after the measurement. The cancelled Xcode case ran 40 minutes and one second before completion.

| Standard runner | Completed jobs | Elapsed job-minutes |
| --- | ---: | ---: |
| `macos-15` | 7 | 40.6 |
| `macos-15-intel` | 2 | 19.0 |
| `macos-26` | 6 | 48.9 |
| `ubuntu-22.04` | 14 | 54.9 |
| `ubuntu-24.04` | 27 | 137.7 |
| `ubuntu-24.04-arm` | 1 | 7.0 |
| `ubuntu-latest` | 10 | 6.3 |
| `windows-11-arm` | 3 | 18.6 |
| `windows-2022` | 2 | 10.8 |
| `xcode-27` | 4 | 84.8 |

The closing verification snapshot recorded **8,772,138,036 bytes in 31 repository caches**, **573,661,824 bytes in 89 active repository artifacts** and **15,504,216 bytes in 15 Phase 5 synthetic artifacts**. Artifacts had one-day retention. These values are timestamped repository metadata, distinct from account accrual. The account billing endpoint returned HTTP 404 and the authenticated CLI reported missing `user` scope. No change was made to the credential or billing scopes, so the account invoice could not be verified.

**₹0 in new purchases or paid services.** GitHub documents that public standard runner compute is free. No larger runners, paid device accounts, Apple membership, production services or billing limit changes were used. [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) · [Standard runner reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) · [Repository runs](https://github.com/vv3607527-creator/venky-code/actions)

## Phase 5 follow-up usage

From 05:37 through 06:57 UTC on 21 December, GitHub Actions reported **555.1 elapsed job-minutes across 92 jobs in 32 runs**. The calculation sums start-to-completion intervals, includes the failed and cancelled jobs with published timestamps, counts parallel jobs individually and excludes skipped jobs. The final documentation commit and regenerated dashboard are outside this measurement.

| Standard runner | Completed jobs | Elapsed job-minutes |
| --- | ---: | ---: |
| `macos-15` | 3 | 11.2 |
| `macos-26` | 2 | 12.2 |
| `ubuntu-22.04` | 16 | 57.4 |
| `ubuntu-24.04` | 42 | 232.3 |
| `ubuntu-latest` | 13 | 7.8 |
| `xcode-27` | 16 | 234.3 |

The repository metadata reported **8,772,138,036 bytes in 31 active caches** and **570,572,319 bytes in 80 active artifacts**. This snapshot measures repository storage, while account billing records accrual. The billing usage endpoint returned HTTP 404 and the credential lacked the `user` scope. No account invoice was available.

Additional purchases and paid services were **₹0**. The public repository used standard GitHub-hosted runners only. All local work was limited to reading metadata and sending GitHub API requests. [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [Standard runner labels](https://docs.github.com/en/actions/reference/runners/github-hosted-runners#standard-github-hosted-runners-for-public-repositories) · [Actions evidence](https://github.com/vv3607527-creator/venky-code/actions)

## Phase 6 usage

Measured at closure of the package and regression runs on 21 December 2026 (07:30–07:46 UTC). Four runs ([packages](https://github.com/vv3607527-creator/venky-code/actions/runs/50751827023), [strict regression](https://github.com/vv3607527-creator/venky-code/actions/runs/50751907841), [intermediate cancelled CI](https://github.com/vv3607527-creator/venky-code/actions/runs/50751828894), [completed PR CI](https://github.com/vv3607527-creator/venky-code/actions/runs/50752159860)) consumed **158.23 elapsed job-minutes across 24 jobs**. Count all published start-to-completion intervals including cancelled work and parallel jobs; exclude skipped jobs. Reporting-commit PR CI and final dashboard are outside this measurement.

| Standard hosted label | Jobs | Job-minutes |
| --- | ---: | ---: |
| macos-15 | 2 | 9.55 |
| macos-15-intel | 1 | 11.40 |
| ubuntu-22.04 | 3 | 10.98 |
| ubuntu-24.04 | 13 | 106.42 |
| ubuntu-24.04-arm | 1 | 6.30 |
| ubuntu-latest | 2 | 1.32 |
| windows-11-arm | 1 | 6.83 |
| windows-2022 | 1 | 5.43 |

Repository cache usage reported 31 caches totaling 8,772,138,036 bytes, below the existing 10 GB preflight. Actions artifacts API returned 76 active artifacts, 871,775,119 bytes of active storage, including 313,633,582 bytes of Phase 6 package ZIPs. Package retention is five days; synthetic screenshot retention one day. No previous artifact was deleted or extended. The repository is public; standard GitHub-hosted runners are free for public repositories. Billing account access was previously denied (missing user scope), so the exact account invoice was not independently inspected. **Additional purchases and paid services: ₹0.** No payment, bigger runner, device farm, membership, credential, or production deployment was requested. [Billing rules](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [Exact artifact table](qa-phase6.md#physical-device-qa-packages).
