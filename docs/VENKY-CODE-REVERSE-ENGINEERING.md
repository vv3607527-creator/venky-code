# VENKY Code — reverse-engineering and build report

- Working copy: `/workspace/venky-code` (fork/branded build of the upstream
  [PandaCode](https://github.com/aicodeking/pandacode) source at upstream commit
  `6dcec2f` — `chore: release 0.3.52`).
- Upstream checkout: `/workspace/pandacode` (never modified from here).
- Date: 2026-10-26.
- Scope of this pass: the user asked to reverse-engineer the GitHub repository,
  use the REA MCP toolset against it, then build a **functioning** branded version
  named **VENKY Code** inside this working copy.

## 1. What the REA MCP actually established

The `rea` MCP server was discovered and queried through OpenCode's tool surface
(`tools.rea.*`). Discovered tool families relevant to repository / package /
artifact analysis:

- `tools.rea.binary_session`, `tools.rea.open_binary`, `tools.rea.close_binary`
- `tools.rea.inspect_artifact`, `tools.rea.inspect_binary_layout`,
  `tools.rea.binary_overview`, `tools.rea.inspect_rust_binary`,
  `tools.rea.inspect_go_binary`, `tools.rea.inspect_managed_artifact`,
  `tools.rea.inspect_wasm_artifact`, `tools.rea.inspect_pe_resources`,
  `tools.rea.inspect_android_package`, `tools.rea.inspect_model_artifact`
- `tools.rea.analyze_javascript_application`, `tools.rea.compare_source_to_bundle`,
  `tools.rea.recover_javascript_sources`, `tools.rea.analyze_web_bundle`,
  `tools.rea.inspect_web_page`, `tools.rea.trace_web_source_location`,
  `tools.rea.export_web_scripts`, `tools.rea.observe_javascript_runtime`,
  `tools.rea.trace_javascript_semantics`
- `tools.rea.list_names`, `tools.rea.list_procedures`, `tools.rea.list_strings`,
  `tools.rea.search_procedures`, `tools.rea.search_strings`, `tools.rea.xrefs`,
  `tools.rea.analyze_function`, `tools.rea.procedure_pseudo_code`,
  `tools.rea.get_call_graph`, `tools.rea.batch_decompile` (native: Ghidra / Hopper / IDA / Kuna)

Capabilities actually invoked during this session:

| Call | Result |
| --- | --- |
| `tools.rea.binary_session` | Reported available providers: artifact-graph (`rea-artifact-graph`), managed static (`rea-dotnet-static`), Ghidra (unconfigured), Hopper (`executable_missing`), IDA (unconfigured), Kuna (not configured); browser-provider and electron JS lanes available. |
| `tools.rea.inspect_artifact` | `target_unavailable` — no app open yet. |
| `tools.rea.open_binary` (`/workspace/venky-code/package.json`) | `unsupported_target` / `unsupported_binary_format` — plain source JSON rejected. |
| `tools.rea.open_binary` (`/workspace/venky-code/src/main.ts`) | `unsupported_target` / `unsupported_binary_format` — TypeScript source rejected. |
| `tools.rea.analyze_javascript_application` (`/workspace/venky-code/src/vendor/enriched-markdown`) | **Success** — static JS application graph: 2 relevant files, 2,249 visited AST nodes, module/export/contains/imports/calls edges, semantic relation graph, coverage `partial` on the JS side and explicit unknowns. |
| `tools.rea.close_binary` | Session closed cleanly (result `null`). |

### REA capability limits relevant to this repository

1. **Plain source files (JSON, TypeScript, Markdown, Rust, TOML) are not supported
   analysis targets.** `open_binary` rejected both `package.json` and `src/main.ts`
   with `unsupported_binary_format` / `unsupported_target`. REA's artifact lane
   covers executables, archives, ASAR / JS bundles, source maps, plists, databases,
   WASM, models, native binaries and managed (PE/CLI) artifacts — not raw source
   trees.
2. **Static only.** The JavaScript application graph is reconstructed from inert
   syntax; no JS was executed, no runtime behaviour was observed, and coverage is
   explicitly partial (dynamic property resolution, cross-function mutation and
   unresolved runtime requires remain unknowns).
3. **Native lanes require external engines** (Ghidra install, Hopper binary,
   IDA MCP registration, Kuna executable) that are not provisioned in this
   environment, and are macOS-first for the macOS-native provider groups.
4. **No GitHub remote analysis** was performed through REA in this session; the
   repository content was inspected on the local working copy instead.
5. The REA toolset is therefore best used against shipped artifacts / bundles for
   native or JS-layer evidence; for source-level reverse engineering the session
   relied on direct file reads (which is also what produced this report).

## 2. Architecture discovered in the upstream repository

- **Desktop shell:** Tauri 2 (`src-tauri/`) with a Rust backend (`lib.rs` +
  focused modules) and a plain-TypeScript frontend (`src/`, no React, no bundled
  Chromium — OS webview; Vite dev server on `127.0.0.1:1420`).
- **Persistence:** SQLite via Rust (`src-tauri/src/storage.rs`,
  `SCHEMA_VERSION = 31`, legacy file name `kingcode.sqlite3`; migrations are
  versioned and the newest `PRAGMA user_version` is asserted equal to the constant).
- **IPC:** Tauri commands registered through `tauri::generate_handler` (321
  `#[tauri::command]` handlers across the backend), typed in `src/types.ts` on the
  frontend and documented in `docs/ipc.md`.
- **Markdown:** Software Mansion Enriched Markdown (`src/vendor/enriched-markdown`,
  md4c WASM + renderer), DOMPurify sanitize, KaTeX math, `marked` fallback.
- **Terminal:** `@xterm/xterm` + fit addon.
- **Preview stack:** pdf.js / docx-preview / SheetJS / browser panel.
- **Native app tools (MCP, server prefix `mcp__pandacode_architect__…`):**
  architect, team coordination, title, track_files, simulator, VM, design,
  preview, cloud CLI, steer, open file, etc.
- **Feature families:** tasks/board, teams, bots, remote (Connect), cloud
  agents, VMs, design canvas, recipes, turn checks, attachments, chat threads,
  GitHub view, browser, terminal, overlay, token saver, Jev assist.

## 3. Major workflows and boundaries observed

- Task lifecycle: New task → prompt → provider launch → stream → turn end
  (turn changes, GitHub PR detect, checks, queue/steering, resume/limits).
- Provider launch: one harness per task; provider quirks live in
  `src-tauri/src/providers/` + `acp.rs`; keyed Claude relays have their own
  provider modules; turn warm-up in `providers/warm.rs`.
- Approval / permission flows: provider-native approvals plus app-level
  allow/deny rules; steering is separate from queueing.
- Teams: architect + up to three workers, dispatch batches, mailbox, checkpoint.
- Persistence: per-user SQLite + per-thread pages; drafts, archive, resume.
- Boundaries: the app never phones home (only signed GitHub Releases updates and
  user-initiated links), never executes agent replies, and keeps provider auth
  with the provider CLIs.

## 4. Changes made in this working copy (VENKY Code build)

- Full user-facing and identifier rebrand `PandaCode` / `pandacode` →
  `VENKY Code` / `venky` across source, tests, docs, website, scripts, workflows,
  mobile, packages and native config (554 files touched by the mechanical pass).
  - Display name: **VENKY Code**.
  - npm package: `venky` (later renamed to `venky-code` in the `0.3.54` candidate PR;
    pending npm publication); Rust crates: `venky` / `venky_lib`; Tauri product name
    `VENKY Code`, identifier `ai.venky.desktop`, window title `VENKY Code`, tray
    title `VENKY Code`.
  - App MCP server/tool namespace: `mcp__venky_architect__venky_*`;
    native app tool names `venky_*`; run script `venky-run.sh`;
    VM tool prefix `venky_vm_*`; storage/setting keys `venky.*`;
    chat folder `~/VENKY Code Chats/`.
  - Env keys renamed consistently: `VENKYCODE_RELAY_URL`,
    `VENKYCODE_GITHUB_CLIENT_ID`, `EXPO_PUBLIC_VENKYCODE_*`, `VENKYCODE_*_PUBLIC_KEY`,
    `VENKYCODE_TEST_CHROME`, `VENKYCODE_SMOKE_*`, `VENKYCODE_DB_PATH`,
    `EXPO_PUBLIC_VENKYCODE_DEMO` (removed in commit `ee645d7` along with mobile demo mode).
- Fork attribution added: About screen fork row
  (`src/about-settings.ts`), README "Fork notice" section.
- File renames: `mobile/src/store/pandacode-tools.ts` → `venky-tools.ts`,
  `mobile/tests/pandacode-tools.test.ts` → `venky-tools.test.ts`,
  `packages/npx/bin/pandacode.mjs` → `venky.mjs`.
- Upstream links intentionally preserved:
  `https://github.com/aicodeking/pandacode` (+ `/issues`, `/releases`,
  `/blob/main/LICENSE`, `/releases/latest/download/latest.json`).

## 5. Validated commands and results (this build)

- `npx tsc --noEmit` — **pass** (0 errors) after dependency install.
- `npm install` — pass (112 packages; esbuild install script allow-listed).
- `npm run build` — **pass** (`tsc --noEmit && vite build`).
- `npm test` — **169 tests pass, 0 fail**.
- `npm run test:release` — **56 release checks pass**.
- `npm run test:rust` — **1,416 Rust tests pass** after installing the required
  Linux GTK/WebKit development libraries.
- `npm run package` — **pass**, producing the native Linux desktop binary.
- `npm run package -- --bundles appimage` — **pass**, producing the 88 MB
  `VENKY Code_0.3.52_amd64.AppImage` for Linux x86_64.
- The compiled desktop binary remained running during a clean 20-second startup
  smoke check. The AppImage package was produced successfully; a graphical
  interactive session was not available for full UI walkthrough testing.

## 6. Build / launch status and blockers

- Frontend typecheck, production build and unit tests: **pass**.
- Native Linux x86_64 desktop binary and AppImage: **built successfully**.
- The desktop binary passed a clean 20-second startup smoke check. A graphical
  interactive UI walkthrough was not run in this headless environment.
- The AppImage is Linux-only; Windows and macOS packages still need builds on
  their respective platforms.

## 7. Key limitations of this pass

- Browser (Playwright) end-to-end runs were not completed in this environment.
- The native app binary and Linux AppImage were built and startup-smoke-tested;
  full visual/interactive QA remains outstanding.
- No provider integration was invented or altered in behaviour; all provider
  auth/approval paths were only relabelled.
- REA contributed static evidence for the vendored JS markdown engine and
  confirmed source-file analysis limits; no REA capability applies to raw
  TypeScript source trees here.

## 8. How to run / build (VENKY Code)

```bash
npm install
npx tsc --noEmit
npm test
npm run build
npm run dev        # Vite preview on 127.0.0.1:1420
npx tauri dev     # native (needs macOS/Linux webview deps)
```
