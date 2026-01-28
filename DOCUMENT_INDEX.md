# Agent Coordinator — Document Index

**Quick reference: what to read and where.**  
**Last updated:** January 28, 2026  
*For AI agents: read this index first when exploring this repo.*

---

## Versioning

| Version | Meaning |
|---------|---------|
| **v1.0** | Core: shared state, conflict detection, CLI, tool injection. Launch-ready. |
| **v1.1** | Quick wins: setBy, schema version, atomic writes, conflicts --resolve latest, .gitignore. |
| **v1.2** | Version + CAS (per-key version, expectedVersion). |
| **v1.3** | CLAUDE.md injection (auto-loaded by Claude Code). |
| **v1.4** | Append-only decision log (decisions.jsonl); state materialized from log. |
| **v1.5** | Task assignment: assignTask, getAgentTasks, checkTaskDependencies; CLI tasks assign/list/deps. |
| **v1.6** | Auto-inject hooks: hook install/uninstall/list; Cursor rule on install. |
| **v1.7** | State vs code: git_branch/git_commit in metadata; warn when branch/commit differs. |
| **v1.8** | In-memory state cache for faster reads; invalidateStateCache(). |
| **v1.9** | Semantic search: keyword-based searchContext() and findRelevantState(); CLI search. **Current.** |

Docs that mention "v1" refer to this. When in doubt, treat **v1.9** as current.

**Release history:** [CHANGELOG.md](CHANGELOG.md) — version table + git-friendly changelog.

---

## Recommended read order

**Pick one path and follow it.**

### Onboard in ~15 min  
*Audience: New users*

1. [README.md](README.md) — What it is, why it exists  
2. [QUICK_START.md](QUICK_START.md) — Install and first commands  
3. [CLI_USAGE.md](CLI_USAGE.md) — All CLI commands  
4. [HOW_IT_WORKS.md](HOW_IT_WORKS.md) — Problem, solution, flow, Hub & Spoke, troubleshooting  

---

### Integrate a new tool  
*Audience: Contributors, power users*

1. [HOW_IT_WORKS.md](HOW_IT_WORKS.md) — Flow and concepts  
2. [INTEGRATION_PATTERN.md](INTEGRATION_PATTERN.md) — How to add any new tool/model  
3. [integrations/README.md](integrations/README.md) — Integration modules  
4. [examples/README.md](examples/README.md) — Workflow examples  

---

### Validate correctness (flow & tests)  
*Audience: Contributors, maintainers*

1. Run tests: `npm test` or `node test-simple.js`
2. See [HOW_IT_WORKS.md](HOW_IT_WORKS.md) for flow details  

---

## Start here

*Audience: New users*

| Document | Purpose |
|----------|---------|
| [README.md](README.md) | Main overview, install, quick start |
| [PRODUCT.md](PRODUCT.md) | **Product document:** overview, problem, solution, features, getting started, CLI summary |
| [WHY_THIS_SOLUTION.md](WHY_THIS_SOLUTION.md) | **Why we need this:** existing tools vs the gap (cross-tool coordination); when you need it / don't need it |
| [EXISTING_TOOLS_CHECK.md](EXISTING_TOOLS_CHECK.md) | **What's already out there:** 8+ existing solutions (OpenMemory, Swarm Tools, Agentfield, ULPI, etc.) and why Agent Coordinator still needed |
| [NEED_ANALYSIS.md](NEED_ANALYSIS.md) | **Do you need this?** Quick decision tree + real-world examples (need vs don't need scenarios) |
| [COMPETITIVE_COMPARISON.md](COMPETITIVE_COMPARISON.md) | How Agent Coordinator compares to Cursor Memory, Claude Projects, Copilot Workspace, Mem0 |
| [HOW_IT_WORKS.md](HOW_IT_WORKS.md) | Short guide: problem, solution, flow, Hub & Spoke, troubleshooting |

---


## Usage & setup

*Audience: New users, day-to-day use*

| Document | Purpose |
|----------|---------|
| [CLI_USAGE.md](CLI_USAGE.md) | All CLI commands and examples |
| [QUICK_START.md](QUICK_START.md) | Fast setup and first commands |

---

## How we work (flow & integration)

*Audience: Contributors, power users*

| Document | Purpose |
|----------|---------|
| [INTEGRATION_PATTERN.md](INTEGRATION_PATTERN.md) | **Canonical:** How to add any new tool/model |
| [integrations/README.md](integrations/README.md) | Integration modules overview |
| [examples/README.md](examples/README.md) | Usage examples |

---

## Verification (testing)

*Audience: Contributors, maintainers*

Run `npm test` or `node test-simple.js` to run the test suite. See [HOW_IT_WORKS.md](HOW_IT_WORKS.md) for flow details.

---

## Strategy & product

*Audience: Maintainers, product*

| Document | Purpose | Type |
|----------|---------|------|
| [PERFORMANCE_ROADMAP.md](PERFORMANCE_ROADMAP.md) | Strategy for scaling: file I/O to in-memory cache and semantic search (Phase 1–3) | Reference |

---


## File layout (key paths)

Links point to code/docs in this repo. All paths relative to repo root.

| Path | Purpose |
|------|---------|
| [README.md](README.md) | Start here |
| [HOW_IT_WORKS.md](HOW_IT_WORKS.md) | User guide |
| [DOCUMENT_INDEX.md](DOCUMENT_INDEX.md) | This index |
| [cli.js](cli.js) | CLI entry |
| [coordinator-simple.js](coordinator-simple.js) | Core coordinator |
| [agent-flow-tracker.js](agent-flow-tracker.js) | Flow tracking |
| [flow-analytics-cli.js](flow-analytics-cli.js) | Analytics CLI |
| [integrations/generic-integration.js](integrations/generic-integration.js) | Any tool |
| [integrations/claude-code-integration.js](integrations/claude-code-integration.js) | Claude Code |
| [integrations/gemini-cli-integration.js](integrations/gemini-cli-integration.js) | Gemini CLI |
| [integrations/README.md](integrations/README.md) | Integrations overview |
| [examples/cursor-claude-code-workflow.js](examples/cursor-claude-code-workflow.js) | Cursor + Claude workflow |
| [examples/all-tool-combinations.js](examples/all-tool-combinations.js) | All combos example |
| [examples/README.md](examples/README.md) | Examples overview |

Runtime state lives under `.agent-coordinator/` (git-ignorable): `state.json`, `decisions.json`, `context.json`, etc.

---

## One-line cheat sheet

| Goal | Go to |
|------|--------|
| New user | [README.md](README.md) → [HOW_IT_WORKS.md](HOW_IT_WORKS.md) |
| CLI | [CLI_USAGE.md](CLI_USAGE.md) |
| Add a new tool | [INTEGRATION_PATTERN.md](INTEGRATION_PATTERN.md) |

---

**Living vs reference:** “Living” docs (analysis, validation, gaps) are time-sensitive and get updated. “Reference” docs (SPEC, competitive analysis, strategic plan) are stable until we change the product.

**Questions?** See [README.md](README.md) or [HOW_IT_WORKS.md](HOW_IT_WORKS.md).
