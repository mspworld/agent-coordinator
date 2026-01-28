# Quick Start Guide - Real Examples

**Common mistake:** Don't use `<key>`, `<old>`, `<new>` literally - replace with actual values!

---

## ✅ Correct Usage Examples

### Example 1: Set State

**❌ Wrong:**
```bash
node cli.js state set <key> <old> <new> --tool <tool>
# Error: parse error near '<'
```

**✅ Correct:**
```bash
# Add Homebrew to PATH first
eval "$(/opt/homebrew/bin/brew shellenv zsh)"

# Navigate to your project directory
cd your-project

# Set state with REAL values
node cli.js state set AUTH_METHOD JWT Sessions --tool cursor --reason "Better security"
node cli.js state set API_VERSION v1 v2 --tool antigravity --reason "API upgrade"
node cli.js state set DATABASE PostgreSQL MySQL --tool cursor --reason "Better performance"
```

---

### Example 2: Get State

**✅ Get all state:**
```bash
node cli.js state get
```

**✅ Get specific key:**
```bash
node cli.js state get AUTH_METHOD
node cli.js state get API_VERSION
node cli.js state get DATABASE
```

---

### Example 3: Check Status

**✅ Show full status:**
```bash
node cli.js status
```

**Output shows:**
- All state keys
- All decisions
- Conflicts (if any)
- Context sources
- Project root

---

### Example 4: Check Conflicts

**✅ Check for conflicts:**
```bash
node cli.js conflicts
```

**Output:**
- ✅ No conflicts detected (if no conflicts)
- ⚠️ List of conflicts (if conflicts exist)

---

### Example 5: List Decisions

**✅ List all decisions:**
```bash
node cli.js decisions
```

**✅ Filter by tool:**
```bash
node cli.js decisions --tool cursor
node cli.js decisions --tool antigravity
```

**✅ Filter by key:**
```bash
node cli.js decisions --key AUTH_METHOD
```

---

## 🎯 Real-World Workflow

### Scenario: Coordinating Cursor and Antigravity

**Step 1: Cursor sets auth method**
```bash
eval "$(/opt/homebrew/bin/brew shellenv zsh)"
cd your-project
node cli.js state set AUTH_METHOD JWT Sessions --tool cursor --reason "Better security"
```

**Step 2: Antigravity checks state before building UI**
```bash
eval "$(/opt/homebrew/bin/brew shellenv zsh)"
cd your-project
node cli.js state get AUTH_METHOD
# Sees: Sessions (set by cursor)
# Now builds UI for Sessions, not JWT ✅
```

**Step 3: Check for conflicts**
```bash
node cli.js conflicts
# ✅ No conflicts detected
```

**Step 4: View status**
```bash
node cli.js status
# Shows all state, decisions, conflicts
```

---

## 📋 Common Commands Cheat Sheet

```bash
# Setup (run once per terminal session)
eval "$(/opt/homebrew/bin/brew shellenv zsh)"
cd your-project

# Set state
node cli.js state set KEY_NAME old_value new_value --tool tool_name --reason "reason"

# Get state
node cli.js state get                    # All state
node cli.js state get KEY_NAME            # Specific key

# Check status
node cli.js status                       # Full status

# Check conflicts
node cli.js conflicts                    # Check for conflicts

# List decisions
node cli.js decisions                    # All decisions
node cli.js decisions --tool tool_name   # Filter by tool
node cli.js decisions --key KEY_NAME     # Filter by key

# Context
node cli.js context inject               # Inject context
node cli.js context get                  # Get context

# Watch mode
node cli.js watch                        # Watch for changes

# Help
node cli.js help                         # Show help
```

---

## 💡 Tips

1. **Always replace placeholders:**
   - `<key>` → `AUTH_METHOD`, `API_VERSION`, `DATABASE`, etc.
   - `<old>` → `JWT`, `v1`, `PostgreSQL`, etc.
   - `<new>` → `Sessions`, `v2`, `MySQL`, etc.
   - `<tool>` → `cursor`, `antigravity`, `github-copilot`, etc.

2. **Use descriptive keys:**
   - ✅ `AUTH_METHOD`, `API_VERSION`, `DATABASE_TYPE`
   - ❌ `key1`, `test`, `abc`

3. **Always add reason:**
   - Helps understand why change was made
   - Useful for debugging and coordination

4. **Check status regularly:**
   - Before starting work: `node cli.js status`
   - After making changes: `node cli.js conflicts`

---

## 🚀 Quick Test

**Try this right now:**

```bash
# Setup
eval "$(/opt/homebrew/bin/brew shellenv zsh)"
cd your-project

# Set a test state
node cli.js state set TEST_KEY old_value new_value --tool test --reason "Testing"

# Get it back
node cli.js state get TEST_KEY

# Check status
node cli.js status

# Check conflicts
node cli.js conflicts
```

**All should work!** ✅

---

## ❌ Common Errors

### Error 1: Parse error near '<'
**Cause:** Using `<key>` literally instead of replacing with actual value
**Fix:** Replace `<key>` with actual key name like `AUTH_METHOD`

### Error 2: Command not found: node
**Cause:** Homebrew not in PATH
**Fix:** Run `eval "$(/opt/homebrew/bin/brew shellenv zsh)"` first

### Error 3: Cannot find module
**Cause:** Not in coordinator directory
**Fix:** Make sure you're in your project directory first

---

**Remember:** Replace `<placeholders>` with actual values! 🎯
