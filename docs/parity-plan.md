# Feature parity plan

A triage of a long competitor feature list (October 2026) against VENKY Code. Each group is marked:

- **Have**: VENKY Code already does this, possibly in its own form.
- **Done**: built in a finished phase.
- **Now**: being built in the current phase.
- **Next**: worth doing, scheduled for a later phase.
- **Skip**: does not apply to VENKY Code (harnesses or runtimes we do not ship).

## Phase 1 (done): durable queue and steering

| Item | Status | Notes |
| --- | --- | --- |
| Type while an agent works; messages queue instead of being blocked | Done | The composer stays enabled during a run. |
| Durable queues that survive restarts, in order | Done | Stored in SQLite (`queued_messages`), not in the webview. |
| Hold restarted queues for explicit resume | Done | After a launch, a non-empty queue waits for **Resume**. |
| Preserve queues through usage limits, errors and stops | Done | A run that fails, hits a limit or is stopped holds the queue instead of sending the next message. |
| Edit, reorder, remove and steer queued messages | Done | Rows above the composer. Edits stay pending until saved. |
| Steer a running agent | Done | Native on Claude Code, GLM and MiMo (stream input), Codex (`turn/steer`), Pi and Oh My Pi (their own steer), Muse Code (on the wire) and OpenCode (a second `session/prompt`); the other harnesses queue the message for the next turn. |
| Alternate send shortcut (steer instead of queue) | Done | ⌘↩ / Ctrl+↩ while a run is active. |
| Queue previews and attachment counts | Done | |
| Agents can inspect and edit queues | Done | `list_queue`, `queue_message`, `remove_queued`. |
| Mobile queue editing | Next | Mobile companion (`mobile/`) ships with an offline send outbox (`src/store/outbox.ts`) and queued status bubbles; editing/reordering the host's queue from mobile is deferred. |

## Phase 2 (in progress): status, limits and timeline

| Item | Status | Notes |
| --- | --- | --- |
| Distinct limited status, manual resume and resume at reset | Done | Claude `rate_limit_event` and Codex `usageLimitExceeded` set `sessions.limited_*` (schema 24). Amber sidebar ring, composer banner, scheduler that recovers overdue resumes after restart and runs recovery before queued follow-ups. Unknown reset times are shown as unknown. |
| Snooze until reset | Next (deferred) | Mobile inbox has local snooze; desktop snooze-until-reset is not yet built. |
| Show provider/model changes, handoffs, forks and interruptions in the timeline | Next (partial) | Handoffs (`src/provider-handoff.ts`) and forks (`src/main.ts`) exist; timeline events for model/provider changes and interruptions are deferred. |
| Derive sidebar status from runtime state (working, waiting, limited, failed) | In PR (`0.3.54`, pending verification) | `running`/`attention`/`limited` already shipped (`src/sidebar-sections.ts`); explicit `failed` status ring/indicator is part of the `0.3.54` PR. |
| Reconcile stale runs after restart and tell agents which background work died | In PR (`0.3.54`, pending verification) | `storage.rs` already settles unfinished tools/subagents/`running`/`waiting`→`interrupted`; telling agents which background work died is part of the `0.3.54` PR. |
| Stop works during startup and reaches background work | In PR (`0.3.54`, pending verification) | Per-session startup cancellation handle before `state.agents` registration is part of the `0.3.54` PR. |

## Phase 3 (in progress): references and agent tools

| Item | Status | Notes |
| --- | --- | --- |
| Thread references by title search and sidebar drag and drop; chips open the source | Next (deferred) | Sidebar row drag-and-drop currently reorders rows only. |
| Agents retrieve referenced or omitted history on demand | Next (partial) | `venky_read_task` already paginates via `beforeId`; referenced/omitted-block retrieval is deferred. |
| Agents queue, steer, interrupt, rename, pin and archive threads | Done | Tools: `search_tasks`, `list_queue`, `queue_message`, `remove_queued`, `steer_task`, `interrupt_task` (reports a stop request, not a confirmed stop), `pin_task`. All project-scoped. |
| Agents mark threads unread and snooze | Next (deferred) | Not yet in `src-tauri/src/agent_tools.rs`. |
| Agents change their own provider, model and options | Next (deferred) | Not yet in `src-tauri/src/agent_tools.rs`. |
| Search thread titles and content | Done | `search_tasks` for agents. |
| Long-history paging in the app | Done | `loadOlderMessages()` / `get_messages` with `beforeId` (`src/main.ts`) and in-thread search (`src/thread-find.ts`). |
| Search thread content across threads in the app (`search_tasks` UI) | In PR (`0.3.54`, pending verification) | Threads search mode wired in `src/search-panel.ts` over parameterized SQLite `search_tasks` query. |

## Phase 4 (next / deferred): automations

| Item | Status | Notes |
| --- | --- | --- |
| Scheduled tasks: create, edit, pause, resume, run now, delete | Next (deferred) | Bot-scoped schedules exist (`src/bots.ts`, `src-tauri/src/bots.rs`); a general desktop/project cron scheduler is not yet built. |
| Time zones for fixed schedules, filters by project | Next (deferred) | |
| Agents create and manage scheduled tasks | Next (deferred) | |

## Already in VENKY Code

| Area | Notes |
| --- | --- |
| Switch providers mid-thread with context handoff | `provider-handoff.ts`, harness and model switching after the first message. |
| Fork from a message, Codex native fork | `conversation_fork.rs`, `fork_codex_task`. |
| Delegate tasks across providers and models; child threads; wait for results | Architect and workers, `venky_delegate`, subagent panels. |
| Create, start, read, send to, rename and archive threads through agent tools | `venky_*` host tools. |
| Mobile companion (iOS, iPadOS config, Android) and Connect relay | `mobile/` (`supportsTablet: true`, pending real build/device verification), `relay/`, `mobile/pwa/`. Demo mode removed in `ee645d7`. |
| Devin CLI harness | `src-tauri/src/providers/devin.rs` (`devin acp`). |
| Worktrees per thread, branch reuse, cleanup | `worktrees.ts`. |
| Link pull requests and issues | `github.ts`. |
| Import native sessions, deduplicate, keep titles | Conversation import (0.2.35). |
| Separate context occupancy from usage; account limits | Context meter, Agent usage. |

## Skip

Pi and Cursor SDK integrations (Pi uses RPC mode); the ACP agent registry and checksum onboarding; OpenCode 2 server runtime; multi-client server version negotiation and a separate v2 database migration. These depend on runtimes or splits that VENKY Code does not ship. They can be revisited if those runtimes are added.
