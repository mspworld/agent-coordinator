# CLI Usage Guide

**Agent Coordinator Command-Line Interface**

The CLI makes it easy to use Agent Coordinator from the terminal, scripts, or any workflow.

---

## Installation

### Global Installation (Recommended)
```bash
npm install -g agent-coordinator
```

After installation, use `coordinator` command from anywhere.

### Local Installation
```bash
npm install agent-coordinator
npx coordinator <command>
```

---

## Commands

### `coordinator state set <key> <oldValue> <newValue> [options]`

Set a state value.

**Options:**
- `--tool <tool>` - Tool name (default: auto-detected)
- `--reason <reason>` - Reason for change

**Examples:**
```bash
coordinator state set AUTH_METHOD JWT Sessions --reason "Better security"
coordinator state set API_VERSION v1 v2 --tool cursor
coordinator state set DATABASE PostgreSQL MySQL --tool antigravity --reason "Better performance"
```

---

### `coordinator state get [key]`

Get state value(s).

**Examples:**
```bash
# Get all state
coordinator state get

# Get specific key
coordinator state get AUTH_METHOD
```

**Output:**
```
📊 State: AUTH_METHOD
──────────────────────────────────────────────────
Value: Sessions
Previous: JWT
Set by: cursor
Time: 2026-01-28T10:00:00Z
Reason: Better security
```

---

### `coordinator conflicts`

Check for conflicts between tools.

**Example:**
```bash
coordinator conflicts
```

**Output:**
```
✅ No conflicts detected
```

Or if conflicts exist:
```
⚠️  Found 1 conflict(s):
──────────────────────────────────────────────────

1. AUTH_METHOD
   Type: state_conflict
   Severity: critical
   Message: Multiple tools setting AUTH_METHOD to different values: Sessions, JWT
   Tools involved: cursor, antigravity
   Values:
     - cursor: Sessions (2026-01-28T10:00:00Z)
     - antigravity: JWT (2026-01-28T10:05:00Z)
```

---

### `coordinator status`

Show current status overview.

**Example:**
```bash
coordinator status
```

**Output:**
```
📊 Agent Coordinator Status
══════════════════════════════════════════════════

📌 State Keys: 2
   AUTH_METHOD: Sessions (set by cursor)
   API_VERSION: v2 (set by antigravity)

📝 Decisions: 5
   cursor: state_change - AUTH_METHOD (2026-01-28T10:00:00Z)
   antigravity: state_change - API_VERSION (2026-01-28T10:05:00Z)
   ... and 3 more

⚠️  Conflicts: 0

💬 Context Sources: 2
   cursor: 3 entries
   antigravity: 2 entries

📁 Project Root: /Users/you/my-project
   Coordinator Dir: /Users/you/my-project/.agent-coordinator

══════════════════════════════════════════════════
```

---

### `coordinator decisions [options]`

List decisions made by tools.

**Options:**
- `--tool <tool>` - Filter by tool
- `--key <key>` - Filter by state key

**Examples:**
```bash
# All decisions
coordinator decisions

# Filter by tool
coordinator decisions --tool cursor

# Filter by key
coordinator decisions --key AUTH_METHOD
```

**Output:**
```
📝 Decisions (5):
──────────────────────────────────────────────────

1. dec-1234567890-abc123
   Tool: cursor
   Type: state_change
   Key: AUTH_METHOD
   Change: JWT → Sessions
   Reason: Better security
   Time: 2026-01-28T10:00:00Z
```

---

### `coordinator context inject`

Inject context for current tool (auto-detected).

**Example:**
```bash
coordinator context inject
```

**Output:**
```
✅ Context injected for cursor
   File: /Users/you/my-project/.agent-coordinator/context-inject.txt

---
SHARED PROJECT STATE (from other AI tools):
---

Current State:
- AUTH_METHOD: Sessions
  (Changed from: JWT)
  (Set by: cursor)
  (Reason: Better security)

Recent Decisions:
- cursor: state_change - AUTH_METHOD

---
IMPORTANT: Before making changes that affect these values, coordinate with other tools.
If you change any of these, declare it using: declareStateChange(key, oldValue, newValue)
---
```

---

### `coordinator context get [tool]`

Get context for tool(s).

**Examples:**
```bash
# Get all context
coordinator context get

# Get context for specific tool
coordinator context get cursor
```

---

### `coordinator watch`

Watch for changes in real-time.

**Example:**
```bash
coordinator watch
```

**Output:**
```
ℹ️  Watching for changes... (Press Ctrl+C to stop)

[10:00:00] cursor: state_change
   AUTH_METHOD: N/A → Sessions

[10:05:00] antigravity: state_change
   API_VERSION: v1 → v2

[10:10:00] ⚠️  1 conflict(s) detected
   AUTH_METHOD: Multiple tools setting AUTH_METHOD to different values: Sessions, JWT
```

Press `Ctrl+C` to stop watching.

---

### `coordinator help`

Show help message.

**Example:**
```bash
coordinator help
```

---

## Common Workflows

### Workflow 1: Set State Before Starting Work

```bash
# Before starting agent work
coordinator state set AUTH_METHOD JWT Sessions --tool cursor --reason "Better security"

# Check status
coordinator status

# Watch for changes
coordinator watch
```

### Workflow 2: Check State Before Making Changes

```bash
# Check current state
coordinator state get AUTH_METHOD

# If state exists, use it
# If not, set it
coordinator state set AUTH_METHOD JWT Sessions --tool my-tool

# Check for conflicts
coordinator conflicts
```

### Workflow 3: Inject Context for Agent

```bash
# Before starting agent
coordinator context inject

# Context is saved to .agent-coordinator/context-inject.txt
# Inject this into your agent's prompt
```

### Workflow 4: Monitor Coordination

```bash
# Start watching
coordinator watch

# In another terminal, make changes
coordinator state set AUTH_METHOD JWT Sessions

# Watch terminal shows changes in real-time
```

---

## Integration with Scripts

### Bash Script Example

```bash
#!/bin/bash

# Set state
coordinator state set AUTH_METHOD JWT Sessions --tool my-script

# Check for conflicts
if coordinator conflicts | grep -q "conflict"; then
    echo "Conflicts detected! Aborting."
    exit 1
fi

# Continue with script
echo "No conflicts, proceeding..."
```

### Node.js Script Example

```javascript
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function setState(key, oldValue, newValue, tool) {
  const { stdout } = await execAsync(
    `coordinator state set ${key} ${oldValue} ${newValue} --tool ${tool}`
  );
  console.log(stdout);
}

// Usage
await setState('AUTH_METHOD', 'JWT', 'Sessions', 'my-tool');
```

### Python Script Example

```python
import subprocess

def set_state(key, old_value, new_value, tool):
    result = subprocess.run(
        ['coordinator', 'state', 'set', key, old_value, new_value, '--tool', tool],
        capture_output=True,
        text=True
    )
    print(result.stdout)
    return result.returncode == 0

# Usage
set_state('AUTH_METHOD', 'JWT', 'Sessions', 'my-tool')
```

---

## Error Handling

The CLI exits with code 1 on errors:

```bash
# Check exit code
coordinator state get INVALID_KEY
echo $?  # 1 if error, 0 if success

# Use in scripts
if coordinator conflicts; then
    echo "No conflicts"
else
    echo "Error or conflicts detected"
fi
```

---

## Tips

1. **Auto-detection**: If you don't specify `--tool`, the CLI auto-detects based on environment variables and file system.

2. **Project Root**: The CLI automatically finds your project root (where `.git` folder is).

3. **Watch Mode**: Use `coordinator watch` to debug coordination issues in real-time.

4. **Status Overview**: Use `coordinator status` for a quick overview of current state.

5. **Context Injection**: Use `coordinator context inject` before starting agents to get context from other tools.

---

## Troubleshooting

### Command Not Found

If `coordinator` command is not found:

```bash
# Check if installed globally
npm list -g agent-coordinator

# Install globally
npm install -g agent-coordinator

# Or use npx
npx coordinator <command>
```

### Permission Errors

If you get permission errors:

```bash
# Check coordinator directory permissions
ls -la .agent-coordinator/

# Fix permissions if needed
chmod -R 755 .agent-coordinator/
```

### No State Found

If state is empty:

```bash
# Check if coordinator directory exists
ls -la .agent-coordinator/

# Set some state
coordinator state set TEST_KEY old new --tool test
```

---

## Examples

See `examples/` directory for more examples.
