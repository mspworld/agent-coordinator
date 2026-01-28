# Changelog

All notable changes to Agent Coordinator are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).  
**Current release:** v1.9.0 (First public release — January 28, 2026)

---

## [1.9.0] — 2026-01-28

**🎉 First public release** — This is the initial public launch of Agent Coordinator. Previous versions (1.0.0–1.8.0) were internal development milestones.

### Added

- **Semantic search (3c / Phase 3):** `searchContext(query, options)` and `findRelevantState(query)` with keyword-based search (case-insensitive, partial matches). Searches state, decisions, and context; returns results sorted by relevance score. Extensible for future embedding-based search.
- **CLI:** `coordinator search <query> [--type all|state|decisions|context] [--limit <n>]` — search coordinator data with keyword matching.

### References

- [PERFORMANCE_ROADMAP.md](PERFORMANCE_ROADMAP.md) Phase 3, [NEXT_ACTIONS.md](NEXT_ACTIONS.md) (3c done).

---

## [1.8.0] — 2026-01-28

### Added

- **In-memory state cache (3b / Phase 2):** `loadState()` and `getState()` use an in-memory cache when warm; first load reads from disk/log and populates the cache; `saveState()` updates the cache after writing. Repeated reads in the same process avoid disk I/O.
- **invalidateStateCache():** Call to force the next `loadState()` to read from disk/log (e.g. after external change).

### References

- [PERFORMANCE_ROADMAP.md](PERFORMANCE_ROADMAP.md) Phase 2, [NEXT_ACTIONS.md](NEXT_ACTIONS.md) (3b done).

---

## [1.7.0] — 2026-01-28

### Added

- **State vs code (3a):** `metadata.git_branch` and `metadata.git_commit` are stored when saving state (when in a git repo). `getStateVsCodeWarning()` compares current git branch/commit with stored; returns a warning when they differ.
- **CLI:** `coordinator status` shows the state-vs-code warning when branch/commit differs from when state was saved; shows current git branch @ short commit when matching.
- **Context:** Injected context string includes the state-vs-code warning when relevant so agents see it.

### References

- [NEXT_ACTIONS.md](NEXT_ACTIONS.md) (3a done).

---

## [1.6.0] — 2026-01-28

### Added

- **Auto-inject hooks (2b):** `coordinator hook install <tool>`, `coordinator hook uninstall <tool>`, `coordinator hook list`. Tools: cursor, claude-code, antigravity, gemini-cli. Install writes `.agent-coordinator/hooks/<tool>.js` (runs `npx coordinator context inject <tool>`); for Cursor, also writes `.cursor/rules/agent-coordinator-inject.mdc` so the rule reminds to run the hook before starting an agent.
- **CLI:** `coordinator context inject [tool]` — optional tool overrides auto-detect so hooks can inject for a specific tool.

### References

- Auto-inject hooks implemented in coordinator + CLI.

---

## [1.5.0] — 2026-01-28

### Added

- **Task assignment (2a):** `assignTask(agentId, description, options)`, `getAgentTasks(agentId)`, `checkTaskDependencies(agentId)` in coordinator-simple.js. Tasks stored in `.agent-coordinator/tasks.json`. Dependencies are state keys; check reports satisfied vs blockers.
- **CLI:** `coordinator tasks assign <agentId> <description> [--scope f1,f2] [--deps k1,k2] [--status assigned]`, `coordinator tasks list [agentId]`, `coordinator tasks deps <agentId>`.

### References

- Task assignment implemented in coordinator + CLI.

---

## [1.4.0] — 2026-01-28

### Added

- **Append-only decision log (1c):** Decisions are now stored in `decisions.jsonl` (one JSON object per line). State is materialized from the log; `state.json` is the derived view written after each state change. Safer, auditable, and easier to keep consistent.
- **Migration:** If `state.json` exists but `decisions.jsonl` does not, the first state change seeds the log from existing state, then all future reads/writes use the log.

### Changed

- `recordDecision()` appends a single line to `decisions.jsonl` instead of rewriting `decisions.json`.
- `getDecisions()` reads from `decisions.jsonl` when present; falls back to `decisions.json` for legacy repos.
- `loadState()` materializes state from `decisions.jsonl` when the log exists; otherwise reads `state.json` (legacy).
- `declareStateChange()` appends a state_change decision line, then materializes from the full log and saves `state.json`.

### References

- [NEXT_ACTIONS.md](NEXT_ACTIONS.md) (1c done), [PERFORMANCE_ROADMAP.md](PERFORMANCE_ROADMAP.md).

---

## [1.3.0] — 2026-01-28

### Added

- **CLAUDE.md injection:** When injecting context for Claude Code, the coordinator now writes/updates `CLAUDE.md` at project root with a "## Shared state (Agent Coordinator)" section. Claude Code auto-loads CLAUDE.md, so shared state is always in context without manual @-reference.
- **Section merge:** If CLAUDE.md already exists, the coordinator section is replaced or appended; existing user content is preserved.
- **CLI:** `coordinator context inject` uses Claude Code integration when the detected tool is claude-code, so CLAUDE.md is updated automatically.

### Changed

- `ClaudeCodeIntegration.injectContext()` now updates CLAUDE.md in addition to `.claude/coordinator-context.txt`.

### References

- CLAUDE.md injection implemented in coordinator + CLI.

---

## [1.2.0] — 2026-01-28

### Added

- **Version + CAS (compare-and-swap):** Per-key `version` in state; optional `expectedVersion` on write. If `expectedVersion` is provided and does not match the current version for that key, the write is rejected with a clear error (stale write). Prevents concurrent write corruption and stale overwrites.
- **CLI:** `coordinator state set ... [--expected-version <n>]` for CAS; `coordinator state get` shows `Version` and a hint to use `--expected-version` for CAS.
- **Integration:** `recordDecision(..., options)` passes through `options.expectedVersion` and `options.setBy` to the coordinator.

### Changed

- `declareStateChange()` now stores and checks `version` per key; accepts `options.expectedVersion`; throws if CAS fails.
- Existing state entries without `version` are treated as version 0 (backward compatible).

### References

- Version + CAS implemented in coordinator + CLI. See [PERFORMANCE_ROADMAP.md](PERFORMANCE_ROADMAP.md).

---

## [1.1.0] — 2026-01-28

### Added

- **State provenance:** `setBy` field (user name) in state entries; auto-detected from `process.env.USER`.
- **Schema versioning:** `schema_version: "1.0"` in metadata to avoid old/new tool mismatches.
- **Atomic writes:** State saved via temp file + rename to reduce corruption risk.
- **Conflict resolution:** `coordinator conflicts --resolve latest` (last write wins); placeholder for `--resolve manual`.
- **.gitignore template:** `.agent-coordinator/.gitignore` for temp files; keeps state files.

### Changed

- `declareStateChange()` now accepts optional `options.setBy`.
- `saveState()` uses atomic write (temp + rename).
- `loadState()` ensures `metadata.schema_version` exists.

### References

- Full implementation notes available in git history.

---

## [1.0.0] — 2026-01-28

### Added

- **Core coordinator:** File-based shared state, decisions log, context preservation.
- **CLI:** `coordinator state set/get`, `conflicts`, `status`, `decisions`, `context inject/get`, `watch`.
- **Conflict detection:** Same key, different values across tools.
- **Integrations:** Generic, Cursor, Claude Code, Gemini CLI, Antigravity.
- **Flow tracking:** Agent flow tracker and analytics CLI.
- **Documentation:** README, HOW_IT_WORKS, CLI_USAGE, QUICK_START, DOCUMENT_INDEX, SPEC, validation docs.

### File layout

- `.agent-coordinator/state.json` — Shared state.
- `.agent-coordinator/decisions.json` — Decision log.
- `.agent-coordinator/context.json` — Context history.
- Tool-specific context: `.claude/coordinator-context.txt`, `.gemini/coordinator-context.txt`.

### References

- [README.md](README.md), [HOW_IT_WORKS.md](HOW_IT_WORKS.md), [DOCUMENT_INDEX.md](DOCUMENT_INDEX.md).

---

## Version history (summary)

| Version | Date       | Highlights                                      |
|---------|------------|--------------------------------------------------|
| **1.3.0** | 2026-01-28 | CLAUDE.md injection (auto-loaded by Claude Code) |
| **1.2.0** | 2026-01-28 | Version + CAS (per-key version, expectedVersion) |
| **1.1.0** | 2026-01-28 | setBy, schema version, atomic writes, resolve   |
| **1.0.0** | 2026-01-28 | Core coordinator, CLI, integrations, docs        |

---

For detailed git history, use `git log` in the repo root.
