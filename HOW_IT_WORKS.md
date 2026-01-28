# How Agent Coordinator Works

**Short & Sweet Guide** 🚀

---

## 🎯 The Problem

When you switch between AI coding tools (Cursor → Claude Code → Antigravity), each tool loses context:

- **Cursor:** "I changed auth from JWT to Sessions"
- **Claude Code:** "I don't know about that change"
- **Result:** ❌ Conflicts, wasted work, lost context

---

## ✅ The Solution

Agent Coordinator creates a **shared memory** that all tools can read and write to.

---

## 🔄 How It Works (Simple)

### The Hub and Spoke Model

Agent Coordinator is the **"Brain"** in the middle of your tools:

```
        ┌─────────────┐
        │   Cursor    │
        └──────┬──────┘
               │
        ┌──────▼──────┐
        │   Claude    │
        │    Code     │
        └──────┬──────┘
               │
    ┌──────────▼──────────┐
    │  Agent Coordinator   │  ← The "Brain" (Hub)
    │  (.agent-coordinator)│
    └──────────┬──────────┘
               │
        ┌──────┴──────┐
        │             │
   ┌────▼────┐   ┌───▼────┐
   │Antigravity│   │ Gemini │
   └──────────┘   └────────┘
```

**All tools connect to the Coordinator (Hub), which coordinates between them (Spokes).**

---

### Step 1: Tool Sets State
```bash
# Cursor sets: AUTH_METHOD = Sessions
coordinator state set AUTH_METHOD JWT Sessions --tool cursor
```

**What happens:**
- Writes to `.agent-coordinator/state.json`
- All other tools can now see this

---

### Step 2: Another Tool Reads State
```bash
# Claude Code reads state before starting
coordinator context inject
```

**What happens:**
- Reads `.agent-coordinator/state.json`
- Writes context to `.claude/coordinator-context.txt`
- Claude Code sees: "AUTH_METHOD = Sessions (from cursor)"

---

### Step 3: Tool Records Decision
```bash
# Claude Code records: API_VERSION = v2
coordinator state set API_VERSION v1 v2 --tool claude-code
```

**What happens:**
- Writes to `.agent-coordinator/state.json`
- Cursor can now see this

---

### Step 4: First Tool Sees Changes
```bash
# Cursor reads: API_VERSION
coordinator state get API_VERSION
# Output: v2 (set by claude-code)
```

**Result:** ✅ Both tools are coordinated!

---

## 📁 File Structure

```
your-project/
├── .agent-coordinator/
│   ├── state.json        # Shared state (all tools read/write)
│   ├── decisions.json    # Decisions log
│   └── context.json      # Context history
├── .claude/
│   └── coordinator-context.txt  # Context for Claude Code
└── .gemini/
    └── coordinator-context.txt   # Context for Gemini CLI
```

---

## 🚀 Quick Usage

### Option 1: CLI (Easiest)
```bash
# Set state
coordinator state set AUTH_METHOD JWT Sessions

# Get state
coordinator state get AUTH_METHOD

# Check conflicts
coordinator conflicts

# Show status
coordinator status
```

---

### Option 2: Code (More Control)
```javascript
import { GenericToolIntegration } from './integrations/generic-integration.js';

// Auto-detects tool or specify
const tool = new GenericToolIntegration('cursor');

// Record decision
await tool.recordDecision('AUTH_METHOD', 'JWT', 'Sessions');

// Read state
const state = await tool.getState('AUTH_METHOD');
// Sees: { value: 'Sessions', tool: 'cursor' }
```

---

## 🎯 Key Features

### 1. Shared State ✅
- All tools read/write same file
- Single source of truth
- No conflicts

### 2. Context Injection ✅
- Tools get formatted context
- Ready for LLM prompts
- Preserves decisions

### 3. Conflict Detection ✅
- Detects when tools conflict
- Shows which tools disagree
- Prevents bad merges

**Pro-Tip:** If Tool A and Tool B try to change the same variable at the same time, Coordinator flags it so you can decide the winner.

### 4. Tool-Agnostic ✅
- Works with ANY tool
- Cursor, Claude Code, Antigravity, Gemini CLI, etc.
- Custom tools work too

---

## 🔄 Real Example

**Scenario:** Building auth system

1. **Cursor:** Sets `AUTH_METHOD = Sessions`
2. **Claude Code:** Reads state, sees Sessions, builds API for Sessions
3. **Claude Code:** Sets `API_VERSION = v2`
4. **Cursor:** Reads state, sees v2, builds frontend for API v2

**Result:** ✅ Everything aligned, no conflicts!

**Bonus:** Because the Coordinator only injects relevant state, you save tokens and get faster responses from your agents.

---

## 📊 What Tools Are Supported?

**Detected Automatically:**
- ✅ Cursor
- ✅ Claude Code
- ✅ Antigravity
- ✅ Gemini CLI
- ✅ GitHub Copilot
- ✅ Aider

**Any Custom Tool:**
- ✅ Just specify tool name
- ✅ Works immediately

**All Combinations:**
- ✅ Cursor + Claude Code
- ✅ Antigravity + Gemini CLI
- ✅ All tools together
- ✅ Any combination

---

## 🎯 That's It!

**Simple concept:**
1. Tools write to shared file
2. Tools read from shared file
3. Context preserved
4. No conflicts

**Result:** ✅ All your AI tools work together!

---

## ⚡ Performance Note (Future)

**Current:** File-based coordination (works great for POC)

**Future:** We're planning to move to **In-Memory Cache** and **Semantic Search** for even better performance.

**Good news:** The CLI commands stay exactly the same! Behind the scenes:
- **Current:** "Wait for lock → Open File → Write → Close" (Reliable)
- **Future:** "Hit Cache → Return Success → Background Sync" (Instant)

You won't need to change how you use it—just faster responses! 🚀

---

## ❓ Troubleshooting

### Q: My tool doesn't see state from another tool
**A:** Make sure you've called `coordinator context inject` (or `injectContext()` in code) before starting your tool. The tool needs to read the context file.

### Q: I see conflicts but don't know which one to keep
**A:** Check the conflict details with `coordinator conflicts`. Look at which tool set which value and when. Usually, the most recent or most relevant decision wins—you decide!

### Q: Can I use this with my custom tool?
**A:** Yes! Just use `GenericToolIntegration('my-tool-name')` and it works immediately. No special setup needed.

### Q: What if two tools write at the same time?
**A:** Currently, the last write wins (OS handles file writes). We're adding versioning and locking in v1 to prevent conflicts (see `PERPLEXITY_ANALYSIS_VALIDATION.md`).

### Q: Where is my data stored?
**A:** All data is in `.agent-coordinator/` in your project root. It's local to your project, not sent anywhere. You control it.

---

**Questions?** See `README.md` for full documentation.
