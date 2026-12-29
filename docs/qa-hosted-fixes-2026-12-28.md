# VENKY Code 0.3.54 hosted verification on 28 December 2026

**Release blocked.** Four original Xcode simulator cases have passing evidence across several revisions. The focused desktop keyboard workflow passed on both Mac architectures on macOS 15. Windows 11 ARM64 keyboard input, Mac distribution and physical-device verification remain open. No production release, merge or deployment occurred.

## Application change and regression

The [three-file patch](https://github.com/vv3607527-creator/venky-code/compare/4dcaed09c53e3ccae788b8a164f172254b56a810...af731c4633d9fab8a6253895fb683ea93e3bbebb) is isolated from [PR #5 at 4dcaed09](https://github.com/vv3607527-creator/venky-code/commit/4dcaed09c53e3ccae788b8a164f172254b56a810) and main. It contains no diagnostic workflow changes. PR #3 was already merged.

1. [222d446a](https://github.com/vv3607527-creator/venky-code/commit/222d446a41ed5771ea3230dd40000068963f3d17) stops the old stream before a hinge sweep and again after the switch. It captures on viewer demand with an explicit simctl display for both Duo screens. Ordinary iOS devices retain AXe streaming.
2. [af731c46](https://github.com/vv3607527-creator/venky-code/commit/af731c4633d9fab8a6253895fb683ea93e3bbebb) gives the initial opening sweep 0.45 s. When the target screen changes, it starts CoreDevice discovery during the sweep. Only confirmation of the requested active display is accepted early. Stale data falls back to bounded polling and hinge recovery. Changes between Book and Open still use post-sweep discovery.

The native source tree on the passing Duo fold job and both passing Mac jobs matches the proposed patch exactly (Git tree `e07b46c74240b4225481398912114aa70d10e3f3`). The [Mac library suite](https://github.com/vv3607527-creator/venky-code/actions/runs/52226814478/job/161505245837) with the first change passed 27 simulator tests and 1,406 other tests, excluding 60 opt-in tests. With the final change, the fold job passed 29 simulator unit tests and the exact live case separately.

The [initial regression](https://github.com/vv3607527-creator/venky-code/actions/runs/52226796442) and [final regression](https://github.com/vv3607527-creator/venky-code/actions/runs/52323801628) passed all 12 jobs each. The final run at af731c46 had 1,729 first-attempt passes, one expected WebKit skip, no failures, retries or flaky results. Every job total matched its inventory. The [ledger](qa-browser-inventory.tsv) preserves all 1,723 historical identities plus seven additional cases with the same outcomes in both runs.

## Xcode evidence

| Original live test | Result and environment |
| --- | --- |
| [live_booted_simulator_answers_every_call](https://github.com/vv3607527-creator/venky-code/actions/runs/52130809934/job/161196982871) | Passed in 18.86 s on an iPhone 18 Pro Max simulator running iOS 27.2. |
| [live_agent_loop_sees_points_and_acts](https://github.com/vv3607527-creator/venky-code/actions/runs/52130809934/job/161196983198) | Passed in 20.39 s on a separate ordinary phone simulator. Settings opened by label. |
| [live_duo_taps_by_label_and_point_on_the_inner_display](https://github.com/vv3607527-creator/venky-code/actions/runs/52226240616/job/161503420276) | Passed in 153.57 s on 6ea39d10 with the first change. The native Settings Button at (500, 95) opened by label and coordinates. Both taps changed the screenshot and showed General. |
| [live_duo_folds_shows_both_displays_and_taps_the_inner_one](https://github.com/vv3607527-creator/venky-code/actions/runs/52315263538/job/161805191169) | Passed in 113.36 s on c4e4dc2d with both changes. All ten cycles and both timed frames passed. |

The [earlier report](https://github.com/vv3607527-creator/venky-code/blob/504a13fc4baa8147f7ee365b54b32407b06b582d/docs/qa-hosted-2026-12-27.md) covers the ordinary iPhones, Safari and Linux. The Duo jobs used Xcode 27.1 and iOS 27.1. The tap run had an optional inventory timeout and an initial AXe load failure. The fold run used Xcode build 27A9275 on macOS 27.0.1. One early inventory query took 64 s and the next took 2 s. Both jobs passed mandatory booted inventory, SpringBoard, cover screenshot, display discovery, helper compilation and signature, touchscreen discovery, Home input, accessibility and two resolver checks before starting the case.

| Transition after ten cycles | Switch completed | First frame from start | Required |
| --- | ---: | ---: | ---: |
| Open | 2.406737 s | 3.359076 s | < 4 s |
| Close | 1.559958 s | 2.110862 s | < 4 s |

The very first opening in the ten preliminary cycles needed recovery and took 14.021 s. The original four-second requirement applies to the two subsequent first-frame measurements. The test also required a cover PNG over 200,000 bytes, a 951 by 669 inner screen, a native Settings Button, a coordinate tap followed by General, Book mode and a return to the Home screen. One pass cannot establish a worst-case latency guarantee or validate concurrent viewer requests. No physical iPhone or iPad was used.

The first fold job timed out resolving devices after a long post-probe build. Prebuilding, adding settling time and changing the opening sweep brought three further attempts through all ten cycles. Their timed opening frames still failed at [7.092 s](https://github.com/vv3607527-creator/venky-code/actions/runs/52229759141/job/161514668888), [14.486 s](https://github.com/vv3607527-creator/venky-code/actions/runs/52242969181/job/161563466507) and [4.686 s](https://github.com/vv3607527-creator/venky-code/actions/runs/52306804064/job/161767138063). Runner load varied. The final pass retained every original assertion. For reproduction see the [interactive guide](qa-phase6-manual.md#interactive-mac-simulator-procedure-for-an-authorized-apple-silicon-mac) and [bounded hosted setup](https://github.com/vv3607527-creator/venky-code/blob/c4e4dc2d6c31caf595edc813ff85b640a8a9e929/scripts/qa/tool-tests.sh). Use a disposable simulator. Keep boot preparation outside the in-test clocks.

## Mac desktop

| Hosted platform | Xcode | Observed result |
| --- | --- | --- |
| [Apple silicon macOS 15](https://github.com/vv3607527-creator/venky-code/actions/runs/52328134127/job/161839969183) | 26.3 build 17C529 | Passed the AppKit control, VENKY Code in 38.113 s and the independent WebKit dialog. Three tests passed in 50.952 s. |
| [Intel macOS 15](https://github.com/vv3607527-creator/venky-code/actions/runs/52339004346/job/161877263499) | 26.3 build 17C529 | Passed the same three tests in 70.897 s. The app case took 53.089 s. |
| [Intel macOS 26](https://github.com/vv3607527-creator/venky-code/actions/runs/52328134127/job/161839969232) | 26.6 build 17F113 | Failed to confirm Choose a project. AppKit took 188.531 s and the independent WebKit control also timed out reading the UI. Keyboard coverage remains unverified on this image. |

The [tests](https://github.com/vv3607527-creator/venky-code/blob/18fd5b257c938baefc42e2b62248aea2b817d541/scripts/qa/MacTests.swift) and [runner setup](https://github.com/vv3607527-creator/venky-code/blob/18fd5b257c938baefc42e2b62248aea2b817d541/scripts/qa/mac-xcui.sh) are on a separate QA revision. They verified the frontmost process, app path, bundle ID and initial workspace. After clicking the project field, both passing jobs checked plain typing and Escape, Command-K, filtered Open project, the exact disposable path and named workspace, Command-J, the terminal working directory, a tracked edit and Git output. They dismissed the terminal, opened Settings with Command-comma, verified General and Appearance, pressed Escape and used Command-Q. Both the original process and the app had to exit. Longer inputs were pasted through the runner clipboard using Command-V.

**Limits and failed attempts**

- Earlier development builds [launched and quit on both architectures](https://github.com/vv3607527-creator/venky-code/actions/runs/52229681279). A Dock layer also appeared above a [separate control](https://github.com/vv3607527-creator/venky-code/actions/runs/52229348193). Direct input failed to dismiss Search even with a focused field. [Accessibility actions](https://github.com/vv3607527-creator/venky-code/actions/runs/52244268107/job/161567754616) independently selected a project and opened the terminal.
- The original Xcode test project failed to load. A revised one [passed its control](https://github.com/vv3607527-creator/venky-code/actions/runs/52309844007/job/161786997973) but used an invalid numeric predicate. After switching to string snapshots, [Apple silicon](https://github.com/vv3607527-creator/venky-code/actions/runs/52324605785/job/161827833031) confirmed the workspace but failed to show General from the initial screen. The passing sequence first focused an editable control. Command-comma immediately after cold launch remains unverified.
- The [focused test](https://github.com/vv3607527-creator/venky-code/actions/runs/52326762863/job/161835229189) reached Git and Settings but failed on the return value of a programmatic termination request. The final workflow uses normal Command-Q and independently verifies process exit. Its WebKit comparison uses a dialog with visible shortcut and cancel results.
- The [first Intel macOS 15 test](https://github.com/vv3607527-creator/venky-code/actions/runs/52332083470/job/161863235356) saw an empty Git output file. Shell redirection can create the file before Git writes to it. The [one-line harness correction](https://github.com/vv3607527-creator/venky-code/commit/18fd5b257c938baefc42e2b62248aea2b817d541) writes to a temporary file and renames it only after Git succeeds. The exact output, both fixture lines and wait limit are unchanged.

**Distribution remains blocked.** The development DMGs passed integrity and architecture checks. Both app bundles were ad-hoc signed and lacked Developer ID signatures and stapled tickets. Gatekeeper rejected both. The internal XProtect error also appeared on a separate small control program. This does not establish its cause. Keep Gatekeeper enabled and reassess an authorized [Developer ID and notarized build](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution) on a clean Mac. No developer account, certificate purchase or signing service was used.

## Windows 11 ARM64

The [stock development installer](https://github.com/vv3607527-creator/venky-code/actions/runs/52122760369) from 61c16e0a predates the Duo patch. The checks verified its provenance, SHA-256, installed PE architecture, a responsive app window and removal of the installation and registration on the runner.

- The [desktop probe](https://github.com/vv3607527-creator/venky-code/actions/runs/52226206807/job/161503309837) found an active console session 2 on the default desktop. WWAHost owned the foreground, active window and keyboard focus root. Windows declined activation even though UI Automation reported a focused app control. The [passive check](https://github.com/vv3607527-creator/venky-code/actions/runs/52226644079/job/161504690356) found a foreground lock interval of 2,147,483,647 ms with 268,610 ms idle. [Windows can deny activation](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setforegroundwindow). No policy was changed.
- After allowing asynchronous field read-back and using Expand for the terminal button, [native accessibility controls](https://github.com/vv3607527-creator/venky-code/actions/runs/52308245220/job/161771993933) confirmed the exact disposable path, named project, terminal, a new descendant shell, General settings and return to the workspace. The foreground guard still failed.
- The [final hit test](https://github.com/vv3607527-creator/venky-code/actions/runs/52328347583/job/161840645127) located the Open a project button. Windows reported that the point at its center belonged to WWAHost (HWND 66052), while the app owned HWND 131258. The guard prevented the click and all keyboard input. The runner verified a clean uninstall. WebView2 automation was never substituted for keyboard proof.

## Remaining interactive checks

1. On a separate interactive Windows ARM64 test machine, use a disposable account and a new Git repository containing a committed fixture.txt with one baseline line. Leave all existing installations intact. Check keyboard ownership before each action. Stop if focus changes.
2. Press Ctrl-comma and verify General and Appearance. Press Escape to return. Press Ctrl-K, filter for Open project and verify the form before entering the disposable path. Confirm the project name. Press Ctrl-J and compare the working directory with the fixture before editing anything.
3. Append one line containing native to fixture.txt. Require exactly ` M fixture.txt` from `git status --porcelain` and confirm both lines. Quit normally. Remove only the disposable Windows installation. Record the OS, architecture, revision and first failed step.
4. On an interactive Mac check Command-comma immediately after cold launch, then repeat the sequence using Command instead of Ctrl, especially on macOS 26. Test distribution separately with an authorized signed build.
5. The [device kit](qa-phase6-manual.md) covers Windows x64, Vivo, iPhone, iPad and approval-dependent staging. The [earlier QA packages](https://github.com/vv3607527-creator/venky-code/actions/runs/52122760369) expire on 1 January 2027 UTC and exclude the Duo patch. No replacement app was installed on the owner's laptop or phone in this follow-up.

## Cloud usage

These 29 workflows used 69 assigned jobs and 30,444 seconds (507.4 job-minutes). Nine attempts received no runner. Totals use GitHub job timestamps and exclude unassigned queue time and duplicate records for successful prerequisites carried over to reruns. The previous day's runs are separate.

Expected additional runner cost is ₹0 under the [standard public runner policy](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). No paid service was requested and no billing invoice was inspected. At the 29 December follow-up, GitHub reported 39 active repository caches totaling 9,711,915,705 bytes and 1,425,010,644 unexpired artifact bytes among the latest 100 records. These are shared repository totals.

| Workflow | QA revision | Assigned | Unassigned | Seconds |
| --- | --- | ---: | ---: | ---: |
| [Windows desktop](https://github.com/vv3607527-creator/venky-code/actions/runs/52226206807) | [9a86acee](https://github.com/vv3607527-creator/venky-code/commit/9a86aceeccd16fe60c38ef0fdb3af1ee8581f094) | 1 | 0 | 77 |
| [Duo and taps](https://github.com/vv3607527-creator/venky-code/actions/runs/52226240616) | [6ea39d10](https://github.com/vv3607527-creator/venky-code/commit/6ea39d106d4f21c4f41ff4503556e3b14776e01b) | 2 | 0 | 2329 |
| [Mac initial checks](https://github.com/vv3607527-creator/venky-code/actions/runs/52226460057) | [be3a27cb](https://github.com/vv3607527-creator/venky-code/commit/be3a27cbc538304fec4d5eec6fcc2bf4c0d713ec) | 3 | 0 | 1712 |
| [Windows idle policy](https://github.com/vv3607527-creator/venky-code/actions/runs/52226644079) | [a3e46401](https://github.com/vv3607527-creator/venky-code/commit/a3e464017b58aaab980c166cf8b5ab8becde0c1c) | 1 | 0 | 67 |
| [Initial browser regression](https://github.com/vv3607527-creator/venky-code/actions/runs/52226796442) | [222d446a](https://github.com/vv3607527-creator/venky-code/commit/222d446a41ed5771ea3230dd40000068963f3d17) | 12 | 0 | 5409 |
| [Mac native suite](https://github.com/vv3607527-creator/venky-code/actions/runs/52226814478) | [04d1b2cf](https://github.com/vv3607527-creator/venky-code/commit/04d1b2cf2c9dfa02be929bdd905ca84ab74b7a91) | 1 | 0 | 304 |
| [Mac hit testing](https://github.com/vv3607527-creator/venky-code/actions/runs/52227294357) | [1c5d9675](https://github.com/vv3607527-creator/venky-code/commit/1c5d967573e4dd614906edef70a9866895d1fc11) | 1 | 1 | 2 |
| [Mac controls](https://github.com/vv3607527-creator/venky-code/actions/runs/52229348193) | [f3a1df8c](https://github.com/vv3607527-creator/venky-code/commit/f3a1df8cbabe6fcf28cb9a2e645741ed01daf086) | 3 | 0 | 131 |
| [Mac input ownership](https://github.com/vv3607527-creator/venky-code/actions/runs/52229681279) | [0777d08e](https://github.com/vv3607527-creator/venky-code/commit/0777d08e509cb3ca6f981461be4dcc90e67daeaa) | 3 | 0 | 1393 |
| [Duo prebuilt test](https://github.com/vv3607527-creator/venky-code/actions/runs/52229759141) | [414c3665](https://github.com/vv3607527-creator/venky-code/commit/414c3665842b6d810a615846e74e3d761aeb3e06) | 1 | 0 | 930 |
| [Duo settling](https://github.com/vv3607527-creator/venky-code/actions/runs/52242969181) | [330c56f9](https://github.com/vv3607527-creator/venky-code/commit/330c56f95d7c2fe928a741cb2124f8c40ab5c567) | 1 | 1 | 1748 |
| [Mac Search](https://github.com/vv3607527-creator/venky-code/actions/runs/52243005015) | [2f067acc](https://github.com/vv3607527-creator/venky-code/commit/2f067acc0f6b351f555b49109e7aeac304bcc7a9) | 2 | 0 | 425 |
| [Mac project and terminal](https://github.com/vv3607527-creator/venky-code/actions/runs/52244268107) | [d52bdec4](https://github.com/vv3607527-creator/venky-code/commit/d52bdec4cd0cd6ef1159c0a5a8628d87daea8e5a) | 2 | 1 | 362 |
| [Duo sweep](https://github.com/vv3607527-creator/venky-code/actions/runs/52306804064) | [e06cfe03](https://github.com/vv3607527-creator/venky-code/commit/e06cfe03b6038b17901a322c3e396c9879c26b06) | 1 | 0 | 2124 |
| [XCTest initial project](https://github.com/vv3607527-creator/venky-code/actions/runs/52307079185) | [fd5e8b31](https://github.com/vv3607527-creator/venky-code/commit/fd5e8b3116cee47c93bedb996f9622a9eb397027) | 2 | 0 | 297 |
| [Windows project field](https://github.com/vv3607527-creator/venky-code/actions/runs/52307294876) | [7c5f91fa](https://github.com/vv3607527-creator/venky-code/commit/7c5f91fa83771ee35927fe89aef743b1e643b560) | 1 | 0 | 76 |
| [Windows field refresh](https://github.com/vv3607527-creator/venky-code/actions/runs/52307689902) | [fbe0e4aa](https://github.com/vv3607527-creator/venky-code/commit/fbe0e4aadee935983ec35eb63cad2e7494700e20) | 1 | 0 | 78 |
| [Windows terminal expand](https://github.com/vv3607527-creator/venky-code/actions/runs/52308245220) | [036a4464](https://github.com/vv3607527-creator/venky-code/commit/036a4464b110805372a0d48ec020964236b2e1fd) | 1 | 0 | 87 |
| [XCTest native project](https://github.com/vv3607527-creator/venky-code/actions/runs/52309844007) | [fb626c53](https://github.com/vv3607527-creator/venky-code/commit/fb626c53c04a1144ae397538ba5715f3175142fb) | 2 | 1 | 413 |
| [Duo concurrent discovery](https://github.com/vv3607527-creator/venky-code/actions/runs/52315263538) | [c4e4dc2d](https://github.com/vv3607527-creator/venky-code/commit/c4e4dc2d6c31caf595edc813ff85b640a8a9e929) | 1 | 1 | 1667 |
| [XCTest unassigned](https://github.com/vv3607527-creator/venky-code/actions/runs/52315976693) | [ee332a81](https://github.com/vv3607527-creator/venky-code/commit/ee332a814b4979a41ea37c7bd317462f5ee2f194) | 1 | 2 | 3 |
| [XCTest across architectures](https://github.com/vv3607527-creator/venky-code/actions/runs/52321575066) | [90e3cfff](https://github.com/vv3607527-creator/venky-code/commit/90e3cfffaf2d1265b3c291b73c77067003d996ec) | 2 | 1 | 1302 |
| [Final browser regression](https://github.com/vv3607527-creator/venky-code/actions/runs/52323801628) | [af731c46](https://github.com/vv3607527-creator/venky-code/commit/af731c4633d9fab8a6253895fb683ea93e3bbebb) | 12 | 0 | 5186 |
| [Apple silicon first shortcut](https://github.com/vv3607527-creator/venky-code/actions/runs/52324605785) | [1de6e97b](https://github.com/vv3607527-creator/venky-code/commit/1de6e97b75a480e7fd6e4302c22c0c5229f2670f) | 2 | 0 | 278 |
| [AppKit and WebKit control comparison](https://github.com/vv3607527-creator/venky-code/actions/runs/52326762863) | [c785acf3](https://github.com/vv3607527-creator/venky-code/commit/c785acf378152d3a5288b7bb3533fc3e5b1ef9eb) | 2 | 0 | 368 |
| [Mac foreground workspace and quit](https://github.com/vv3607527-creator/venky-code/actions/runs/52328134127) | [ec0b30f7](https://github.com/vv3607527-creator/venky-code/commit/ec0b30f7d499ea89c45c31e4d1d5760fda75d5a3) | 3 | 0 | 1635 |
| [Windows visible control hit-test](https://github.com/vv3607527-creator/venky-code/actions/runs/52328347583) | [2ebeaa49](https://github.com/vv3607527-creator/venky-code/commit/2ebeaa49af8f8e37cbe06dbf5e4dd67f46328736) | 1 | 0 | 74 |
| [Intel macOS 15 comparison](https://github.com/vv3607527-creator/venky-code/actions/runs/52332083470) | [9026871e](https://github.com/vv3607527-creator/venky-code/commit/9026871edfcbc2b7fdb67bde4696fa475d72cdbf) | 2 | 1 | 949 |
| [Intel Git completion check](https://github.com/vv3607527-creator/venky-code/actions/runs/52339004346) | [18fd5b25](https://github.com/vv3607527-creator/venky-code/commit/18fd5b257c938baefc42e2b62248aea2b817d541) | 2 | 0 | 1018 |
