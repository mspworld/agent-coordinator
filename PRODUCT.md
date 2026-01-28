# Agent Coordinator — Product Document

**Version:** 1.9.0 (First public release) · **Last updated:** January 28, 2026

---

## Overview

**Agent Coordinator** is a shared coordination layer for AI coding tools. It keeps context and decisions in one place so Cursor, Claude Code, Antigravity, Gemini CLI, and other tools stay aligned on the same project—without losing context when you switch tools.

- **What it is:** A file-based “brain” (`.agent-coordinator/`) that stores shared state, decisions, and context. Tools read and write through the same coordinator.
- **What it does:** Preserves context across tools, detects conflicts, injects shared state into agent prompts, and supports task assignment and search.
- **How you use it:** CLI (`coordinator`), hooks (e.g. `coordinator hook install cursor`), or the generic integration in your scripts.

---

## Problem

When you use multiple AI coding tools on the same repo:

- **Context is lost** when you switch (e.g. Cursor → Claude Code). Each tool only sees its own chat and history.
- **Decisions don’t carry over.** One tool might set “auth = Sessions”; another still assumes JWT and builds the wrong UI.
- **Conflicts appear late.** Different tools change the same conceptual thing to different values; you only notice when things break.

**Result:** Wasted work, broken flows, and manual re-sync between tools.

---

## Solution

Agent Coordinator acts as a **single source of truth** for shared project state and decisions:

1. **Shared state** — Tools declare key/value state (e.g. `AUTH_METHOD = Sessions`). Everyone reads the same state.
2. **Context injection** — Before an agent runs, inject coordinator state (and optional warnings) into the prompt so the agent sees what other tools decided.
3. **Conflict detection** — The coordinator detects when multiple tools set the same key to different values and surfaces conflicts.
4. **Task assignment** — Assign tasks to agents with scope and dependencies; check dependencies before starting.
5. **Search** — Keyword-based today (`coordinator search "auth"`); semantic/vector search coming in v2 as opt-in plugin (using local embeddings or Ollama).

All coordination lives under `.agent-coordinator/` in your project (state, decisions log, context, tasks). No separate service or database required.

**Data model (how it stays consistent):**

- **Source of truth:** Append-only `decisions.jsonl` (audit trail of all state changes).
- **Materialized view:** `state.json` derived from decisions for fast reads.
- **Conflicts:** Computed when a key has competing values across tools/versions.

**Repository hygiene:**

- `.agent-coordinator/` is git-ignored by default (recommended for runtime state).
- Teams can optionally commit `decisions.jsonl` for shared audit trail if desired.
- `state.json` is regenerated from the log, so typically not committed.

---

## How It Compares to Existing Tools

**Positioning:** A repo-local decision/state ledger for multi-tool AI coding. ("Mem0 for files, without the server" — file-based, tool-agnostic coordination.)

| Solution | Setup | Tool Support | Our Advantage |
|----------|-------|--------------|---------------|
| **OpenMemory/Mem0** (46K+ stars) | Local MCP server + config | MCP only | ✅ Repo-local decision ledger (no daemon) |
| **Swarm Tools** | Ecosystem/workflow adoption | Framework-bound | ✅ Repo-local decision ledger (simpler surface) |
| **Agentfield** | Infrastructure stack | Infrastructure-bound | ✅ Repo-local decision ledger (drop-in, not infrastructure) |
| **Cursor Parallel Agents** | Official feature | Cursor only | ✅ Cross-tool decision state (not vendor-scoped) |
| **Claude Code Memory** | Official feature | Claude only | ✅ Cross-tool decision state + conflict detection |
| **ULPI** | Account/platform | Platform-bound | ✅ Repo-local decision ledger (no account) |
| **Orchestre** | Tool-specific | Claude only | ✅ Cross-tool decision state (not vendor-scoped) |
| **Pochi/Cursor** | Product-specific | Cursor only | ✅ Cross-tool decision state (not vendor-scoped) |
| **AGENTS.md** (emerging standard) | Static rules file | Any tool | ✅ Complements AGENTS.md: provides dynamic, versioned state + conflict detection; AGENTS.md is static rules |

**Why Agent Coordinator is different:**
- ✅ **Repo-local, file-only** — No daemon or background service required — just repo-local files + a CLI. No infrastructure stack, no accounts, no platforms (just JSON files in `.agent-coordinator/`)
- ✅ **Tool-agnostic** — Works with Cursor, Claude Code, Gemini CLI, Copilot, any tool (not locked to one vendor)
- ✅ **Code-specific** — Git-aware decisions (warns on branch/commit drift), conflict detection, task dependencies (not generic memory)
- ✅ **Standardized format + CLI** — Not just a capability, but a coordination format with conflict detection
- ✅ **Zero infra** — No servers, accounts, or platforms. **Optional convenience setup** (hooks/rules) for auto-injection.

See [EXISTING_TOOLS_CHECK.md](EXISTING_TOOLS_CHECK.md) for full competitive analysis.

---

## Key Features

| Feature | Description |
|--------|-------------|
| **Shared state** | Declare and read key/value state (`state set`, `state get`). Per-key versioning and optional CAS (`--expected-version`) to avoid stale overwrites. |
| **Conflict detection** | `coordinator conflicts` reports when multiple tools set the same key to different values. |
| **Context injection** | `coordinator context inject` (or hook) writes shared state into a file or into CLAUDE.md for Claude Code so the agent sees it. |
| **Decisions log** | Append-only `decisions.jsonl`; state is materialized from the log. Full audit trail of who changed what. |
| **Task assignment** | Assign scoped tasks to agents with state-key dependencies (`--deps AUTH_METHOD`); prevents agents from starting without required decisions. `tasks assign`, `tasks list`, `tasks deps`. |
| **Auto-inject hooks** | `coordinator hook install cursor` (and similar) installs a script + optional Cursor rule so context is injected before an agent runs. |
| **State vs code (Git-aware)** | Stored state records git branch/commit; `status` and injected context warn when current branch/commit differ (so you know if state is from another branch). Prevents "but it worked on my branch" hallucinations. |
| **In-memory cache** | In-memory read cache for speed. Writes are append-only to disk. Optional CAS (`--expected-version`) prevents stale overwrites. |
| **Search** | Keyword-based today (`coordinator search "auth"`); semantic/vector search coming in v2 as opt-in plugin (using local embeddings or Ollama). |

---

## Who It’s For

- **Developers** using more than one AI coding tool (e.g. Cursor + Claude Code) on the same repo and wanting shared context.
- **Teams** that want a single place for “what we decided” (auth method, API version, etc.) and less drift between tools.
- **Open Source Maintainers** coordinating multiple contributors (human or AI) on complex PRs — task assignment and conflict detection prevent duplicate work and conflicting changes.
- **Scripts and automations** that need to read or update shared project state in a consistent way.

**When it helps most:** Switching tools mid-task or when multiple agents/scripts work in parallel on the same repo.

**Non-goals (for now):**

- Not a CRDT or real-time merge system for code edits
- Not a hosted agent platform / workflow engine
- Not a replacement for git / PR reviews
- Semantic search is planned as optional plugin (keyword search available now)

---

## Supported Tools

**First-class (auto hooks + templates):**
- **Cursor** — Auto-inject hook + Cursor rule
- **Claude Code** — CLAUDE.md injection (auto-loaded by Claude Code)
- **Gemini CLI** — Auto-detect + context injection
- **Antigravity** — Auto-detect + context injection

**Compatible (via generic integration / explicit tool name):**
- **GitHub Copilot**, **Aider**, and any tool that can run a CLI or import the coordinator

If your tool isn’t listed, use the generic integration — it still works. See [integrations/README.md](integrations/README.md) and [INTEGRATION_PATTERN.md](INTEGRATION_PATTERN.md) for adding or customizing tools.

---

## Getting Started

### Install

```bash
# Option 1: Install from npm (recommended)
npm install -g agent-coordinator

# Option 2: Install from source (if not yet on npm)
git clone https://github.com/mspworld/agent-coordinator
cd agent-coordinator
npm link  # or use npx coordinator from repo

# Option 3: Use directly from repo
cd agent-coordinator && node cli.js help
```

### Minimal workflow

```bash
# 1. Set shared state (e.g. from Cursor)
# First-time set: use empty string for old value
coordinator state set AUTH_METHOD "" Sessions --reason "Initial decision"
# Update existing: specify old value
coordinator state set AUTH_METHOD Sessions JWT --reason "Switch back to JWT"
# Interprets as: AUTH_METHOD changes from old → new (recorded in decisions log)

# 2. Before another tool runs, inject context so it sees that state
coordinator context inject

# 3. Optionally install a hook so context is injected automatically
coordinator hook install cursor

# 4. Verify everything works (the "Hello World" moment)
coordinator status
# Output: Shows state, decisions, conflicts, git branch — seeing "No conflicts" is the "Aha!" moment

# 5. Check for conflicts anytime
coordinator conflicts
```

### Concrete scenario

1. **Cursor sets state:** `coordinator state set AUTH_METHOD JWT Sessions`
2. **Claude Code injects context:** `coordinator context inject` (or hook runs automatically)
3. **Claude generates code** consistent with Sessions (sees shared state in prompt)
4. **Conflict detection:** If another tool sets `AUTH_METHOD = JWT`, `coordinator conflicts` shows it
5. **State vs code:** `coordinator status` warns if state was saved on a different git branch/commit

### Optional: task assignment

```bash
coordinator tasks assign agent-1 "Build login UI" --scope "src/components/Login.tsx" --deps AUTH_METHOD
coordinator tasks deps agent-1   # See if AUTH_METHOD is set
coordinator tasks list
```

### Optional: search

```bash
coordinator search "auth" --type state
coordinator search "Sessions" --type all --limit 10
```

---


## CLI Reference (Summary)

| Command | Purpose |
|--------|--------|
| `coordinator state set <key> <old> <new> [--expected-version N]` | Set state (optional CAS). For first-time set, use empty string for `<old>`: `coordinator state set AUTH_METHOD "" Sessions` |
| `coordinator state get [key]` | Get state (one key or all). |
| `coordinator conflicts` | List conflicts. |
| `coordinator status` | State, decisions, conflicts, git (state vs code). |
| `coordinator decisions [--tool T] [--key K]` | List decisions. |
| `coordinator context inject [tool]` | Inject context for current or given tool. |
| `coordinator context get [tool]` | Show stored context. |
| `coordinator tasks assign/list/deps` | Task assignment and dependency check. |
| `coordinator hook install/uninstall/list [tool]` | Auto-inject hooks. |
| `coordinator search <query> [--type all\|state\|decisions\|context] [--limit N]` | Search state, decisions, context. |
| `coordinator watch` | Watch for state/decision changes. |
| `coordinator help` | Full usage. |

---

## Docs & Support

| Document | Purpose |
|----------|--------|
| [README.md](README.md) | Overview, install, quick start. |
| [WHY_THIS_SOLUTION.md](WHY_THIS_SOLUTION.md) | Why this is needed (existing tools vs cross-tool gap); when to use / skip. |
| [NEED_ANALYSIS.md](NEED_ANALYSIS.md) | Do you need this? Decision tree + examples (need vs don't need scenarios). |
| [HOW_IT_WORKS.md](HOW_IT_WORKS.md) | Problem, solution, hub-and-spoke, flow. |
| [DOCUMENT_INDEX.md](DOCUMENT_INDEX.md) | Index of all docs (for humans and AI). |
| [CLI_USAGE.md](CLI_USAGE.md) | All CLI commands and examples. |
| [QUICK_START.md](QUICK_START.md) | Copy-paste examples. |
| [CHANGELOG.md](CHANGELOG.md) | Release history and changes. |
| [COMPETITIVE_COMPARISON.md](COMPETITIVE_COMPARISON.md) | How Agent Coordinator compares to Cursor Memory, Claude Projects, Copilot Workspace, Mem0. |

---

## Version & Licensing

- **Current product version:** 1.9.0 (First public release — January 28, 2026). Includes: keyword search, in-memory cache, state vs code, tasks, hooks, CAS, append-only log, CLAUDE.md injection.
- **License:** MIT.
- **Runtime:** Node.js ≥18. No external services or databases. Minimal npm dependencies (or none) beyond Node.
- **Install:** `npm install -g agent-coordinator` (or see [README.md](README.md) for source).
- **Positioning:** A repo-local decision/state ledger for multi-tool AI coding. Fills the zero-infra, multi-tool, code-state coordination gap.

---

*This product document describes Agent Coordinator as shipped. For implementation details and roadmap, see [PERFORMANCE_ROADMAP.md](PERFORMANCE_ROADMAP.md) and [NEXT_ACTIONS.md](NEXT_ACTIONS.md). Release history: [CHANGELOG.md](CHANGELOG.md).*
