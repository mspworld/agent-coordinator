# Why This Solution Is Needed

**Short answer:** Existing tools give you memory *inside* one product. None of them give you **shared coordination *between* multiple AI coding tools** with explicit state, conflict detection, and git awareness. Agent Coordinator fills that gap only.

---

## What Existing Tools Already Do (No Need to Replace)

| Tool | What it already does well | You keep using it for |
|------|---------------------------|------------------------|
| **Cursor** | Codebase indexing, chat history, agent mode | Everything you do in Cursor today |
| **Claude Code / Claude Desktop** | Project memory, long context, reasoning | Everything you do in Claude today |
| **GitHub Copilot** | Workspace context, inline suggestions | Everything you do in Copilot today |
| **Gemini CLI** | Large context, refactors | Everything you do in Gemini today |
| **Mem0 / OpenMemory** | General AI memory, vector search, MCP server | Cross-app memory, not code coordination |
| **Swarm Tools** | Multi-agent coordination, file reservations, learning | If you use Swarm Tools framework |
| **Agentfield** | Distributed state management, zero-config | If you use Agentfield infrastructure |
| **ULPI** | Multi-agent platform, 27 MCP tools, tasks | If you use ULPI platform |

**We are not replacing any of these.** They are single-tool features, infrastructure stacks, or platforms. They work inside one product or require ecosystem adoption.

---

## The One Gap Nobody Fills

**Problem:** When you use **more than one** of these tools on the **same repo**:

- Cursor decides: "We're using Sessions for auth."
- You switch to Claude Code. Claude has **no access** to Cursor's memory.
- Claude assumes JWT (or guesses). You get wrong code or conflicts.

**What's missing:** There are lots of **memory layers** (often via MCP servers) and lots of **orchestrators** (platforms/extensions). What's uncommon is a **repo-local, file-only "decision/state ledger"** that is **tool-agnostic** and designed for **explicit, auditable project decisions** (with conflict detection + git-awareness). A single place where **any** tool can read and write **shared decisions** (e.g. `AUTH_METHOD = Sessions`) and where the system can **detect when two tools disagree** (conflict) and **warn when state is from another branch** (git awareness).

| Need | Cursor | Claude | Copilot | Mem0 | **Agent Coordinator** |
|------|--------|--------|---------|------|------------------------|
| Memory inside one tool | ✅ | ✅ | ✅ | ✅ | ❌ (not its job) |
| **Shared state across tools** | ❌ | ❌ | ❌ | ⚠️ API only | ✅ |
| **Conflict detection across tools** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Git branch awareness for that state** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Task assignment + dependencies** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **File-based, no extra service** | ✅ | ✅ | ✅ | ❌ | ✅ |

So: **existing tools = memory inside one product. Agent Coordinator = coordination across products.**

---

## When You Do *Not* Need Agent Coordinator

- You use **only one** AI coding tool (e.g. only Cursor, or only Claude).  
  → That tool's own memory/context is enough.

- You never need **explicit shared decisions** (e.g. "auth = Sessions") across tools.  
  → You don't need a shared state layer.

- You're fine with **manual** handoff (e.g. copy-paste or re-explaining when switching tools).  
  → Coordination layer is optional.

- You want **general AI memory** across many apps, not code-project coordination.  
  → Something like Mem0 may fit better.

- You're OK with **infrastructure stacks** or **ecosystem adoption** (Swarm Tools, Agentfield).  
  → Those solutions may fit better if you want more sophisticated features.

---

## When You *Do* Need Agent Coordinator

- You use **2+ AI coding tools** on the same repo (e.g. Cursor + Claude Code, or Cursor + Gemini CLI).
- You want **one source of truth** for key decisions (auth method, API version, DB choice, etc.) that **all** tools respect.
- You want to **see when tools disagree** (same key, different values) instead of discovering it later.
- You want **git-aware state** (warn when state was saved on another branch).
- You want **task assignment** (who does what, with dependencies) across agents/tools.
- You want this **without** a cloud service, database, server process, or infrastructure stack — file-based in the repo.

In those cases, existing tools don't cover it; Agent Coordinator does.

---

## How It Fits With Existing Tools (No Either/Or)

```
┌─────────────────────────────────────────────────────────────────┐
│  Your repo                                                       │
│                                                                  │
│   Cursor (memory, chat, indexing)  ←→  Agent Coordinator        │
│         ↑                                    ↑                   │
│         │                                    │  shared state,     │
│         │                                    │  conflicts,        │
│         │                                    │  tasks, git        │
│         │                                    ↓                   │
│   Claude Code (project memory)     ←→  .agent-coordinator/       │
│         ↑                                    ↑                   │
│         │                                    │                   │
│   Gemini / Copilot / scripts        ←→  (same files)             │
└─────────────────────────────────────────────────────────────────┘
```

- **Cursor / Claude / Copilot / Gemini:** Keep doing what they do (memory, chat, context inside each tool).
- **Agent Coordinator:** Only adds the **cross-tool** layer: shared state, conflicts, tasks, git awareness.

You use both: each tool's native features **plus** Agent Coordinator for what happens **between** tools.

---

## One-Sentence Summary

**Existing tools give you memory inside one product; Agent Coordinator gives you shared coordination across products so the same work and decisions stay consistent when you switch or combine Cursor, Claude Code, and other AI coding tools.**

---

*For feature-by-feature comparison, see [COMPETITIVE_COMPARISON.md](COMPETITIVE_COMPARISON.md). For product overview, see [PRODUCT.md](PRODUCT.md).*
