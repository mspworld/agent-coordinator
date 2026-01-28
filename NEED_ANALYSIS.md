# Need Analysis — Do You Need Agent Coordinator?

**Quick answer:** Only if you use **2+ AI coding tools** on the **same repo** and want them to share decisions/state. Otherwise, you don't need it.

---

## ✅ You NEED Agent Coordinator If...

### Scenario 1: Multi-tool workflow
- You use **Cursor** for coding + **Claude Code** for reasoning on the same repo.
- Problem: Cursor decides "auth = Sessions"; Claude doesn't know and assumes JWT.
- Solution: Agent Coordinator stores `AUTH_METHOD = Sessions`; both tools read it.

### Scenario 2: Team coordination
- Multiple developers use different AI tools (one uses Cursor, another uses Claude Code).
- Problem: They make conflicting decisions (one sets `DB = PostgreSQL`, another sets `DB = MySQL`).
- Solution: Agent Coordinator detects conflicts and shows who set what.

### Scenario 3: Scripts + AI tools
- You have scripts/automations that set state, and AI tools that read it.
- Problem: Scripts set `API_VERSION = v2`; AI tools don't see it.
- Solution: Agent Coordinator is the shared file both scripts and AI tools read/write.

### Scenario 4: Git branch awareness
- You work on different branches; state from one branch shouldn't affect another.
- Problem: Tool reads state from `main` branch while you're on `feature/auth`.
- Solution: Agent Coordinator warns when state is from a different branch.

### Scenario 5: Task assignment across agents
- You want to assign work to different agents/tools with dependencies.
- Problem: No way to say "agent-1 does login UI, agent-2 does API (depends on AUTH_METHOD)".
- Solution: Agent Coordinator has `tasks assign` with `--deps`.

---

## ❌ You DON'T Need Agent Coordinator If...

### Scenario 1: Single tool only
- You use **only Cursor** (or only Claude Code, or only Copilot).
- Why not needed: That tool's own memory/context is enough.
- Use instead: Cursor Memory, Claude Projects, Copilot Workspace.

### Scenario 2: Manual handoff is fine
- You switch tools occasionally and don't mind copy-pasting or re-explaining.
- Why not needed: Coordination layer is optional if manual works for you.

### Scenario 3: Different repos
- You use Cursor on repo-A and Claude Code on repo-B (different projects).
- Why not needed: No shared coordination needed across different repos.

### Scenario 4: General AI memory (not code-specific)
- You want memory across many apps/projects, not code-project coordination.
- Why not needed: Use Mem0 or similar general-purpose memory tools.

### Scenario 5: You're fine with conflicts
- You don't care if tools disagree; you'll fix it manually later.
- Why not needed: Conflict detection is optional if you don't need it.

---

## Real-World Examples

### Example 1: Solo developer, one tool
**Setup:** You use only Cursor.
**Need?** ❌ No. Cursor Memory is enough.

### Example 2: Solo developer, two tools
**Setup:** You use Cursor for coding + Claude Code for complex reasoning on the same repo.
**Need?** ✅ Yes. You need shared state so Claude sees Cursor's decisions.

### Example 3: Team, same tool
**Setup:** Team of 3, all use Cursor on the same repo.
**Need?** ❌ No. Cursor Memory is enough (though Agent Coordinator could help with explicit shared decisions if you want).

### Example 4: Team, different tools
**Setup:** Team of 3; one uses Cursor, one uses Claude Code, one uses Gemini CLI on the same repo.
**Need?** ✅ Yes. You need cross-tool coordination so they don't conflict.

### Example 5: Scripts + AI tools
**Setup:** CI/CD scripts set `DEPLOY_ENV = production`; AI tools need to read it.
**Need?** ✅ Yes. Agent Coordinator is the shared file both can read/write.

---

## Decision Tree

```
Do you use 2+ AI coding tools on the same repo?
│
├─ No → ❌ Don't need Agent Coordinator
│         Use each tool's own memory/context
│
└─ Yes → Do you want explicit shared decisions?
         │
         ├─ No → ❌ Don't need Agent Coordinator
         │         Manual handoff is fine
         │
         └─ Yes → Do you want conflict detection?
                  │
                  ├─ No → ⚠️ Maybe (Agent Coordinator still helps with shared state)
                  │
                  └─ Yes → ✅ Need Agent Coordinator
                            It's the only tool that does cross-tool coordination
```

---

## The Honest Truth

**Most developers don't need Agent Coordinator** because:
- Most use **one** AI coding tool (usually Cursor or Claude Code).
- Most are fine with **manual** handoff when switching tools.
- Most don't need **explicit shared state** (chat history is enough).

**You need Agent Coordinator only if:**
- You use **2+ AI coding tools** on the same repo.
- You want **explicit shared decisions** (not just chat history).
- You want **conflict detection** and **git awareness**.

**Market size:** ~5-10K power users globally (small niche, but real need).

---

## Bottom Line

**Need?** Only if you use 2+ AI coding tools on the same repo and want shared coordination.

**Don't need?** If you use one tool, or manual handoff is fine, or you want general AI memory (not code-specific).

**When in doubt:** Try it. It's file-based, zero dependencies, MIT license. If it doesn't help, delete `.agent-coordinator/` and you're done.

---

*For detailed comparison with existing tools, see [COMPETITIVE_COMPARISON.md](COMPETITIVE_COMPARISON.md). For product overview, see [PRODUCT.md](PRODUCT.md).*
