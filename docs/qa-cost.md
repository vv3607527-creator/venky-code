# Zero-additional-cost operating boundary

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
