# Universal Integration Guide

## Dynamic Tool Support

The coordinator works with **ANY AI coding tool** - not just Cursor and Antigravity. Tool names are just strings, so you can use it with:

- Cursor
- Antigravity
- GitHub Copilot
- Aider
- Claude Code
- **Any custom tool you create**

---

## Generic Integration (Recommended)

### Auto-Detect Tool

```javascript
import { GenericToolIntegration } from './integrations/generic-integration.js';

// Automatically detects which tool is running
const integration = new GenericToolIntegration();

// Use it - works with any tool
await integration.injectContext();
await integration.recordDecision('AUTH_METHOD', 'JWT', 'Sessions', {
  reason: 'Better security'
});
```

### Specify Tool Explicitly

```javascript
// Works with any tool name
const integration = new GenericToolIntegration('my-custom-tool');
// or
const integration = new GenericToolIntegration('github-copilot');
// or
const integration = new GenericToolIntegration('aider');
```

---

## Generic Helper Functions

### Before Agent Starts

```javascript
import { injectContextBeforeAgentStart } from './integrations/generic-integration.js';

// Auto-detects tool or specify explicitly
await injectContextBeforeAgentStart(); // Auto-detect
await injectContextBeforeAgentStart('my-tool'); // Explicit
```

### Record Decision

```javascript
import { recordDecision } from './integrations/generic-integration.js';

// Works with any tool
await recordDecision(null, 'AUTH_METHOD', 'JWT', 'Sessions', {
  reason: 'Better security'
}); // null = auto-detect

await recordDecision('github-copilot', 'API_VERSION', 'v1', 'v2');
await recordDecision('aider', 'DATABASE', 'Postgres', 'MongoDB');
```

### Read Shared State

```javascript
import { readSharedStateBeforeStart } from './integrations/generic-integration.js';

// Works with any tool
const { contextString, state } = await readSharedStateBeforeStart();
// or
const result = await readSharedStateBeforeStart('my-tool');
```

### Check Conflicts

```javascript
import { checkConflicts } from './integrations/generic-integration.js';

// Works with any tool
const { hasConflicts, conflicts } = await checkConflicts();
```

---

## Tool Detection

The coordinator automatically detects tools by checking:

1. **Environment variables:**
   - `CURSOR_AGENT_ID` → 'cursor'
   - `ANTIGRAVITY_AGENT_ID` → 'antigravity'
   - `GITHUB_COPILOT` → 'github-copilot'
   - `AIDER` → 'aider'

2. **Directory presence:**
   - `.cursor/` → 'cursor'
   - `.antigravity/` → 'antigravity'
   - `.github/copilot/` → 'github-copilot'
   - `.aider/` → 'aider'

3. **Process name:**
   - Falls back to process name if nothing detected

---

## Examples: Multiple Tools

### Example: Cursor → Antigravity → Copilot

```javascript
// Tool 1: Cursor
const cursor = new GenericToolIntegration('cursor');
await cursor.recordDecision('AUTH_METHOD', 'JWT', 'Sessions');

// Tool 2: Antigravity (sees Cursor's decision)
const antigravity = new GenericToolIntegration('antigravity');
const state = await antigravity.getState('AUTH_METHOD');
// Sees: { value: 'Sessions', set_by: 'cursor' }

// Tool 3: GitHub Copilot (sees both)
const copilot = new GenericToolIntegration('github-copilot');
const context = await copilot.generateContextString();
// Sees: AUTH_METHOD = Sessions (set by cursor)
```

### Example: Custom Tool

```javascript
// Your custom tool
const myTool = new GenericToolIntegration('my-custom-ai-tool');

// Works exactly the same
await myTool.injectContext();
await myTool.recordDecision('FEATURE_FLAG', 'off', 'on');
```

---

## Integration Pattern (Any Tool)

### Pattern 1: Before Agent Starts

```javascript
import { GenericToolIntegration } from './integrations/generic-integration.js';

const integration = new GenericToolIntegration(); // Auto-detect or specify tool

// Get context from other tools
const context = await integration.generateContextString();

// Inject into your tool's agent prompt
// (How you inject depends on your tool's API)
```

### Pattern 2: When Agent Makes Decision

```javascript
// Agent makes a decision
await integration.recordDecision(
  'STATE_KEY',
  'oldValue',
  'newValue',
  { reason: 'Why this change was made' }
);
```

### Pattern 3: Check for Conflicts

```javascript
// Before making changes, check for conflicts
const { hasConflicts, conflicts } = await integration.checkConflicts();

if (hasConflicts) {
  console.log('⚠️ Conflicts detected:', conflicts);
  // Maybe ask user or agent if they want to proceed
}
```

---

## Adding Support for New Tools

### Step 1: Add Tool Detection (Optional)

Edit `generic-integration.js`:

```javascript
export function detectCurrentTool() {
  // Add your tool's detection
  if (process.env.MY_TOOL_ID) {
    return 'my-tool';
  }
  
  // Or check for directory
  if (require('fs').existsSync(path.join(cwd, '.my-tool'))) {
    return 'my-tool';
  }
}
```

### Step 2: Use Generic Integration

```javascript
import { GenericToolIntegration } from './integrations/generic-integration.js';

const integration = new GenericToolIntegration('my-tool');
// That's it! Works immediately.
```

---

## Key Points

1. **Tool names are just strings** - Use any name you want
2. **Fully dynamic** - No hardcoded tool-specific logic
3. **Auto-detection** - Works automatically if tool is detected
4. **Explicit naming** - Can specify tool name explicitly
5. **Universal** - Works with any tool, even custom ones

---

## Migration from Tool-Specific Examples

If you were using tool-specific functions:

**Before (Tool-specific):**
```javascript
import { injectContextIntoCursor } from './cursor-integration.js';
await injectContextIntoCursor();
```

**After (Generic):**
```javascript
import { GenericToolIntegration } from './generic-integration.js';
const integration = new GenericToolIntegration('cursor');
await integration.injectContext();
// Or even simpler:
await integration.injectContext(); // Auto-detects 'cursor'
```

---

**The coordinator is fully dynamic - use it with any tool!**