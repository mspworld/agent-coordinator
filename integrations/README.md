# Integration Examples

This directory contains integration examples for different AI coding tools.

## Files

- `generic-integration.js` - **Universal integration (works with ANY tool)** ⭐ Recommended
- `cursor-integration.js` - Cursor AI specific examples (for reference)
- `antigravity-integration.js` - Antigravity specific examples (for reference)
- `universal-integration.md` - Guide for using with any tool

## Quick Start (Universal - Works with ANY Tool)

### Generic Integration (Recommended)

```javascript
import { GenericToolIntegration } from './integrations/generic-integration.js';

// Auto-detects tool or specify explicitly
const integration = new GenericToolIntegration(); // Auto-detect
// or
const integration = new GenericToolIntegration('my-tool'); // Explicit

// Before agent starts
await integration.injectContext();

// When agent makes decision
await integration.recordDecision('AUTH_METHOD', 'JWT', 'Sessions', {
  reason: 'Better security'
});

// Check for conflicts
const { hasConflicts } = await integration.checkConflicts();
```

### Works with Any Tool

```javascript
// Cursor
const cursor = new GenericToolIntegration('cursor');

// Antigravity
const antigravity = new GenericToolIntegration('antigravity');

// GitHub Copilot
const copilot = new GenericToolIntegration('github-copilot');

// Aider
const aider = new GenericToolIntegration('aider');

// Your custom tool
const myTool = new GenericToolIntegration('my-custom-tool');

// All work the same way!
```

### Tool-Specific Examples (For Reference)

See `cursor-integration.js` and `antigravity-integration.js` for tool-specific patterns, but **use `generic-integration.js` for new integrations**.

## Usage Workflow

### Typical Workflow: Cursor → Antigravity

1. **In Cursor:**
   ```javascript
   // Before starting agent
   await injectContextIntoCursor();
   
   // Agent works, changes AUTH_METHOD
   await recordCursorDecision('AUTH_METHOD', 'JWT', 'Sessions', 'Better security');
   ```

2. **Switch to Antigravity:**
   ```javascript
   // Before starting agent
   const { contextString } = await readSharedStateBeforeAgentStart();
   // Antigravity sees: AUTH_METHOD = Sessions (set by cursor)
   
   // Agent works with Sessions, not JWT
   ```

3. **Result:**
   - ✅ Context preserved
   - ✅ No conflicts
   - ✅ Tools coordinate automatically

## Testing Integration

### Test Cursor Integration

```bash
# In your project
node -e "
import('./integrations/cursor-integration.js').then(async (mod) => {
  await mod.injectContextIntoCursor();
  await mod.recordCursorDecision('AUTH_METHOD', 'JWT', 'Sessions', 'Test');
});
"
```

### Test Antigravity Integration

```bash
# In your project
node -e "
import('./integrations/antigravity-integration.js').then(async (mod) => {
  const result = await mod.readSharedStateBeforeAgentStart();
  console.log(result.contextString);
});
"
```

## Next Steps

1. **Choose integration method** (file watcher or extension/MCP)
2. **Test with real tools** (Cursor + Antigravity)
3. **Validate:** Does context preserve? Do conflicts prevent?
4. **Iterate:** Refine based on real usage