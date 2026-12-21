# Opt-in verification register · 20 December 2026 UTC

The [ordinary six-host test run](https://github.com/vv3607527-creator/venky-code/actions/runs/50587746238) retains its original default exclusions. Of the 58 common names, **27 passed separately, 4 failed and 27 did not execute**. Each row represents one distinct test. The gap column identifies what the result leaves open. The later outcome takes precedence for a repeated name. No global ignored-test switch is used.

- [Loopback](https://github.com/vv3607527-creator/venky-code/actions/runs/50587756923/job/156094711328)
- [Tools](https://github.com/vv3607527-creator/venky-code/actions/runs/50594560654/job/156115594565)
- [Mac](https://github.com/vv3607527-creator/venky-code/actions/runs/50593415268/job/156112082875)
- [Xcode](https://github.com/vv3607527-creator/venky-code/actions/runs/50596646969/job/156122123465)

Loopback ran the seven remote benchmarks with disposable data. Tools used one synthetic conversation, an empty schema-31 database opened twice, a new Jujutsu repository, an empty Secret Service and isolated CLI profiles. The usage query returned signed-out or unavailable status and zero windows. CLI tests stop before inference. The warm-up reads public OpenCode metadata. No real login or live balance is validated.

| # | Ignored test | Reason and prerequisites | Safe hosted scope | Observed | Remaining gap |
|---|---|---|---|---|---|
| 1 | `agent_updates::tests::live_installed_agent_update_checks` | Clean profile, version probes and official metadata | Yes, no upgrades | Pass · Tools | Account-specific update channels |
| 2 | `agent_usage::tests::live_installed_usage` | Usage query against installed tools | Yes, signed out only | Pass · Tools | Live limits and subscription windows |
| 3 | `bots::tests::live_services_reject_fake_credentials_clearly` | Invalid credentials would hit third-party bot services | No external credential probes | Blocked | Live service error mapping |
| 4 | `cloud::blaxel::tests::blaxel_live` | Blaxel service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 5 | `cloud::codesandbox::tests::codesandbox_live_smoke` | CodeSandbox service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 6 | `cloud::e2b::tests::e2b_live` | E2B service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 7 | `cloud::freestyle::tests::freestyle_live_smoke` | Freestyle service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 8 | `cloud::instabox::tests::instabox_live` | Instabox service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 9 | `cloud::modal::tests::live_modal_check` | Modal service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 10 | `cloud::runloop::tests::runloop_live` | Runloop service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 11 | `cloud::tensorlake::tests::live_tensorlake_list` | Tensorlake service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 12 | `cloud::vercel_sandbox::tests::vercel_live_smoke` | Vercel Sandbox service account and provider API access | No verified zero-cost test tenant | Blocked | Live provider response and lifecycle |
| 13 | `conversation_import::tests::live_claude_conversations` | Claude history scan could read personal files | Yes, one synthetic history | Pass · Tools | Real history size and malformed archives |
| 14 | `file_preview::tests::real_browser_bootstrap_and_assets` | Requires Node, Chrome and Playwright WebKit | Yes, generated assets | Pass · Loopback | Third-party workspaces |
| 15 | `github::tests::live_cli_shapes_match_the_parsers` | Signed-in gh CLI and cross-repository issue and pull GraphQL lookups | Requires an isolated user identity | Blocked | Live GitHub CLI parsing |
| 16 | `github_hub::tests::live_lists_repositories_from_a_minimal_path` | Account-wide user/repos endpoint and authenticated gh | Requires an isolated user identity | Blocked | Live repository discovery |
| 17 | `jj::tests::live_round_trip` | Jujutsu and author identity | Yes, jj 0.48.0 with a temporary repo | Pass · Tools | Existing user repositories |
| 18 | `providers::acp::tests::installed_antigravity_opens_session_without_prompt` | Antigravity ACP binary and active login | No authorized login | Blocked | Live session creation |
| 19 | `providers::acp::tests::installed_grok_negotiates_settings_without_prompt` | Grok Build ACP binary and active login | No authorized login | Blocked | Remote settings negotiation |
| 20 | `providers::acp::tests::installed_opencode_negotiates_selected_model_without_prompt` | OpenCode binary with selectable model metadata | Yes, stop at the prompt boundary | Pass · Tools | Actual inference excluded |
| 21 | `providers::claude_auth::tests::installed_claude_status_reads_saved_login_with_environment_overrides_removed` | Claude CLI with temporary saved-login fixture | Yes, synthetic status only | Pass · Tools | Real sign-in and renewal |
| 22 | `providers::cline::tests::live_cline_lists_models` | Cline CLI and sign-in | No authorized login | Blocked | Live model catalog |
| 23 | `providers::commandcode::tests::live_command_code_lists_models` | Command Code CLI and login | No authorized login | Blocked | Live model catalog |
| 24 | `providers::deepseek::tests::live_dsh_lists_models` | DeepSeek Harness dsh and ACP session | Yes, only without keys or prompts | Pass · Tools | Authenticated catalog |
| 25 | `providers::devin::tests::installed_devin_lists_models_with_efforts` | Devin CLI and login | No authorized login | Blocked | Live reasoning choices |
| 26 | `providers::devin::tests::installed_devin_runs_and_resumes_a_task` | Devin session, two real prompts and session deletion | No, usage and external state changes | Blocked | Real resume and cleanup |
| 27 | `providers::extra_models::tests::installed_opencode_catalog_smoke` | OpenCode catalog from two simultaneous clients | Yes, installed binary | Pass · Tools | Upstream catalog changes |
| 28 | `providers::github_copilot::tests::installed_authenticated_copilot_cli_opens_metadata_session_without_prompt` | Copilot CLI and authenticated session | No authorized login | Blocked | Live metadata |
| 29 | `providers::kilo::tests::live_kilo_lists_models` | Kilo CLI, ACP model query and config validation | Yes, metadata only | Pass · Tools | Account-specific catalog |
| 30 | `providers::kimi_models::tests::installed_kimi_catalog` | Kimi CLI, configured provider metadata | Yes, empty runner profile | Pass · Tools | User-configured providers |
| 31 | `providers::muse::tests::installed_muse_catalog` | Muse Code authenticated MSP discovery | No authorized login | Blocked | Live model metadata |
| 32 | `providers::pi::tests::installed_omp_lists_models_without_prompting` | Bun and Oh My Pi with model discovery | Yes, isolated configuration | Pass · Tools | Provider logins and live inference |
| 33 | `providers::pi::tests::installed_pi_lists_models_without_prompting` | Pi RPC discovery and available models | Yes, local model fixture | Pass · Tools | Real model service |
| 34 | `providers::slash_command_tests::installed_command_catalog_smoke` | Opt-in slash-command catalog with installed CLIs | Yes, disposable folder | Pass · Tools | Private skills and plug-ins |
| 35 | `providers::tests::installed_claude_catalog` | Claude CLI model discovery | Yes, metadata only | Pass · Tools | Entitlement-specific choices |
| 36 | `providers::tests::installed_codex_catalog` | Codex CLI model discovery | Yes, metadata only | Pass · Tools | Entitlement-specific choices |
| 37 | `providers::tests::smoke_provider_from_env` | Environment-selected provider and real model prompts | No inference budget or test account | Blocked | Production prompt path |
| 38 | `remote::bench::connect_and_rpc` | Connection and RPC needs the benchmark host and disposable repository | Yes, loopback peer | Pass · Loopback | Internet latency and real relay |
| 39 | `remote::bench::crypto_cost` | Encrypted round-trip overhead needs the benchmark host and disposable repository | Yes, loopback peer | Pass · Loopback | Internet latency and real relay |
| 40 | `remote::bench::first_event_after_send` | Send to first event needs the benchmark host and disposable repository | Yes, loopback peer | Pass · Loopback | Internet latency and real relay |
| 41 | `remote::bench::history_sync` | Message history synchronization needs the benchmark host and disposable repository | Yes, loopback peer | Pass · Loopback | Internet latency and real relay |
| 42 | `remote::bench::image_upload` | Image transfer needs the benchmark host and disposable repository | Yes, loopback peer | Pass · Loopback | Internet latency and real relay |
| 43 | `remote::bench::reconnect_resume` | Reconnect and resume needs the benchmark host and disposable repository | Yes, loopback peer | Pass · Loopback | Internet latency and real relay |
| 44 | `remote::bench::task_start_phases` | Task startup stages needs the benchmark host and disposable repository | Yes, loopback peer | Pass · Loopback | Internet latency and real relay |
| 45 | `simulator::duo::tests::live_duo_folds_shows_both_displays_and_taps_the_inner_one` | Hinge and dual display needs iPhone Duo, Xcode 27.1+, compatible iOS runtime and AXe | Conditional on hosted device and input access | Fail · Xcode | Physical device and OS input |
| 46 | `simulator::duo::tests::live_duo_taps_by_label_and_point_on_the_inner_display` | Inner display taps needs iPhone Duo, Xcode 27.1+, compatible iOS runtime and AXe | Conditional on hosted device and input access | Fail · Xcode | Physical device and OS input |
| 47 | `simulator::tests::live_booted_simulator_answers_every_call` | Booted iPhone simulator, AXe and live stream | Conditional on simulator input access | Fail · Xcode | Simulator automation and frames |
| 48 | `simulator::tools::tests::live_agent_loop_sees_points_and_acts` | Simulator tool loop, AXe, Settings and label taps | Conditional on simulator input access | Fail · Xcode | UI action and post-action state |
| 49 | `storage::tests::opens_the_database_at_venky_db_path` | Database path can trigger schema migrations | Yes, create then reopen empty fixture | Pass · Tools | Upgrading populated historical databases |
| 50 | `usage_ledger::tests::live_local_logs` | Reads local usage files | Yes, disposable profile | Pass · Tools | Real usage and large log volumes |
| 51 | `vm::desktop::live::a_new_linux_vm_ends_up_with_a_desktop` | Linux desktop installation needs a disposable authorized VM or VNC guest | No verified virtualized guest available | Blocked | Live guest behavior |
| 52 | `vm::live::starts_looks_runs_and_releases_an_idle_vm` | Idle shutdown and release needs a disposable authorized VM or VNC guest | No verified virtualized guest available | Blocked | Live guest behavior |
| 53 | `vm::live_panel::frames_keep_coming_like_the_panel_asks` | Repeated panel frames needs a disposable authorized VM or VNC guest | No verified virtualized guest available | Blocked | Live guest behavior |
| 54 | `vm::rfb::tests::live_capture_and_type` | VNC capture and typing needs a disposable authorized VM or VNC guest | No verified virtualized guest available | Blocked | Live guest behavior |
| 55 | `vm::screen::live::opens_a_terminal_and_types_a_command` | Terminal keyboard input needs a disposable authorized VM or VNC guest | No verified virtualized guest available | Blocked | Live guest behavior |
| 56 | `vm::tools::tests::live_exec_runs_in_the_guest` | Guest exec needs a disposable authorized VM or VNC guest | No verified virtualized guest available | Blocked | Live guest behavior |
| 57 | `vsix_themes::tests::live_open_vsx_install_parses` | Open VSX access and theme download | Yes, disposable runner only | Pass · Loopback | Registry variability |
| 58 | `vsix_themes::tests::live_packages_parse` | Local VSIX directory | Yes, generated theme package | Pass · Loopback | Vendor package diversity |

## macOS-only exclusions

The macOS library reported 60 ignores. The two additions sit outside the 58-row denominator.

- `local_signing::tests::signs_a_scratch_bundle` requires a temporary macOS keychain, test identity and disposable executable. Passed twice on Xcode 27.1. The fixture failed on both macOS 15 architectures. This fixture cannot establish trusted Developer ID distribution or notarization.
- `usage_keychain::mac::tests::internal_helper` is a child-process entry point that depends on a parent request and controlled input. Running it by itself provides no meaningful assertion. Personal Keychain access remains outside this run.

## Xcode 27.1 live simulator cases

The [matched-runtime rerun](https://github.com/vv3607527-creator/venky-code/actions/runs/50633929161/job/156238793164) executed all four original live cases. The profile parser and scratch signing passed. The four cases remain failed.

| Live case | Observed failure |
| --- | --- |
| `live_booted_simulator_answers_every_call` | The ordinary iPhone booted. Device resolution timed out before the test obtained its screen. |
| `live_agent_loop_sees_points_and_acts` | Home action delivered. AXe timed out preparing accessibility before the Settings tap. |
| `live_duo_folds_shows_both_displays_and_taps_the_inner_one` | The matching iOS 27.1 Duo booted and completed several fold cycles, then timed out waiting for the cover display in cycle 2. |
| `live_duo_taps_by_label_and_point_on_the_inner_display` | The simulator timed out spawning the inner-display accessibility helper before the Settings tap. |

Separate SpringBoard and AXe diagnostics timed out on the ordinary iPhone. Device inventory, SpringBoard and CoreDevice display probes also timed out on Duo. The [Xcode 26.2 control](https://github.com/vv3607527-creator/venky-code/actions/runs/50636161585) reproduced device resolution and input refusal on an ordinary iPhone SE. Its scratch signing assertion failed on both architectures due to the missing keychain item. No case was disabled, and neither run establishes stable live simulator automation.

## Windows-only opt-ins

The [Phase 3 native run](https://github.com/vv3607527-creator/venky-code/actions/runs/50601435508) passed one directory identity check and three selected ConPTY opt-ins on each architecture:

- `terminal::platform_tests::windows_conpty::powershell_starts_in_the_workspace`
- `terminal::platform_tests::windows_conpty::command_prompt_starts_in_the_workspace`
- `terminal::platform_tests::windows_conpty::closing_conpty_terminates_a_stalled_shell`

The opt-ins still require native Windows. The probe answers the initial cursor request, verifies the workspace and Git outputs, and observes termination and output EOF. The [ARM64 desktop retest](https://github.com/vv3607527-creator/venky-code/actions/runs/50601045771) confirmed installation, responsive window and uninstall, but failed the foreground-focus prerequisite. The [Windows x64 desktop retest](https://github.com/vv3607527-creator/venky-code/actions/runs/50634214007) passed the full interactive workflow. See [Phase 3 details](qa-results.md#phase-3).

## WebKit skip

The reduced-transparency emulation case needs Chromium’s DevTools protocol. The Chromium suite runs the check. WebKit has no equivalent here, so the skip stays explicit. Native macOS accessibility preference coverage remains open.

## Phase 4 isolated native retest

The four registered cases remain opt-in and ran with their original assertions. Both Duo cases failed in the [isolated Duo jobs](https://github.com/vv3607527-creator/venky-code/actions/runs/50639999540), and both ordinary-phone cases failed in the [compatible-runtime iPhone jobs](https://github.com/vv3607527-creator/venky-code/actions/runs/50641206964). Independent CoreSimulator command timeouts reproduced after boot. See the [per-case diagnostics](qa-results.md#simulator-cases). The browser inventory still records the single Chromium CDP-dependent WebKit skip. The final Linux CI run reported 58 default Rust ignores. [PR CI](https://github.com/vv3607527-creator/venky-code/actions/runs/50642027340)

## Phase 5 follow-up

The original four Xcode cases stay opt-in. One ordinary-phone smoke test passed on the headless Xcode 27.1 runner even though the same job failed readiness probes. The original four-second fold-to-first-frame assertions passed in both directions on one headless Duo run. Later accessibility or display-switch failures prevented a full Duo pass in that run. The historical outcomes and latest targeted results are recorded per case. [Native Xcode follow-up](qa-phase5.md#native-xcode-follow-up)
