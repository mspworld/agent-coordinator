# Integration Pattern: How to Add Any Outside Model

**Date:** January 28, 2026  
**Based on:** Cursor AI + Claude Code flow analysis

---

## 🎯 The Pattern

**Every model integration follows the same pattern:**

```
1. Create Integration Class (extends GenericToolIntegration)
   ├─> injectContext() → Writes to model-specific location
   └─> recordDecision() → Writes to shared state

2. Add Detection (Optional)
   ├─> Environment variables
   ├─> Directory check
   └─> Process name check

3. Use It
   ├─> injectContext() → Model sees other tools' state
   └─> recordDecision() → Model records decisions
```

---

## 📋 Step-by-Step: Adding a New Model

### Example: Adding "MyCustomModel"

**Step 1: Create Integration File**

```javascript
// integrations/my-custom-model-integration.js

import { GenericToolIntegration } from './generic-integration.js';
import SimpleCoordinator from '../coordinator-simple.js';
import fs from 'fs/promises';
import path from 'path';

export class MyCustomModelIntegration extends GenericToolIntegration {
  constructor() {
    super('my-custom-model'); // Tool name
  }
  
  /**
   * Inject context for MyCustomModel
   * 
   * Writes context to wherever MyCustomModel reads from
   */
  async injectContext() {
    const coordinator = new SimpleCoordinator();
    const contextString = await coordinator.generateContextString('my-custom-model');
    
    // Write to model-specific location
    // Example: .my-model/context.txt
    const contextFile = path.join(process.cwd(), '.my-model', 'context.txt');
    await fs.mkdir(path.dirname(contextFile), { recursive: true });
    await fs.writeFile(contextFile, contextString, 'utf8');
    
    console.log(`✅ Context injected for MyCustomModel`);
    console.log(`📝 File: ${contextFile}`);
    return contextFile;
  }
  
  /**
   * Record decision from MyCustomModel
   * 
   * Uses shared state automatically
   */
  async recordDecision(key, oldValue, newValue, options = {}) {
    return await super.recordDecision('my-custom-model', key, oldValue, newValue, options);
  }
  
  /**
   * Read state before MyCustomModel starts
   */
  async readStateBeforeStart() {
    const coordinator = new SimpleCoordinator();
    const state = await coordinator.getState();
    const contextString = await coordinator.generateContextString('my-custom-model');
    
    return {
      state,
      contextString,
      coordinator
    };
  }
}
```

**Step 2: Add Detection (Optional)**

```javascript
// integrations/generic-integration.js

export function detectCurrentTool() {
  // ... existing detection ...
  
  // Add MyCustomModel detection
  if (process.env.MY_CUSTOM_MODEL || 
      process.env.MY_CUSTOM_MODEL_API_KEY) {
    return 'my-custom-model';
  }
  
  // Check directory
  const cwd = process.cwd();
  if (fsSync.existsSync(path.join(cwd, '.my-model'))) {
    return 'my-custom-model';
  }
  
  // Check process name
  const processName = process.argv[0] || '';
  const scriptName = process.argv[1] || '';
  if (processName.includes('my-custom-model') || 
      scriptName.includes('my-custom-model')) {
    return 'my-custom-model';
  }
  
  // ... rest of detection ...
}
```

**Step 3: Use It**

```javascript
// examples/my-custom-model-workflow.js

import { MyCustomModelIntegration } from '../integrations/my-custom-model-integration.js';
import { GenericToolIntegration } from '../integrations/generic-integration.js';

async function myCustomModelWorkflow() {
  // Initialize
  const cursor = new GenericToolIntegration('cursor');
  const myModel = new MyCustomModelIntegration();
  
  // Step 1: Cursor sets state
  await cursor.recordDecision('AUTH_METHOD', 'JWT', 'Sessions');
  
  // Step 2: MyCustomModel reads state
  await myModel.injectContext(); // Sees Cursor's state
  
  // Step 3: MyCustomModel records decision
  await myModel.recordDecision('API_VERSION', 'v1', 'v2');
  
  // Step 4: Cursor sees MyCustomModel's work
  const apiVersion = await cursor.getState('API_VERSION');
  console.log(`API Version: ${apiVersion.value} (from my-custom-model)`);
}
```

**Result:** ✅ MyCustomModel now coordinates with Cursor + Claude Code + all other tools!

---

## 🔄 How It Works: The Flow

### Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│              INTEGRATION PATTERN FLOW                        │
└─────────────────────────────────────────────────────────────┘

New Model Integration
  │
  ├─> injectContext()
  │   │
  │   ├─> Reads: .agent-coordinator/state.json (shared state)
  │   │
  │   ├─> Generates context string
  │   │
  │   └─> Writes to: .my-model/context.txt (model-specific)
  │       (Model reads this file)
  │
  ├─> recordDecision(key, oldValue, newValue)
  │   │
  │   └─> Writes to: .agent-coordinator/state.json (shared state)
  │       (All other tools see this)
  │
  └─> getState(key)
      │
      └─> Reads from: .agent-coordinator/state.json (shared state)
          (Sees all tools' decisions)
```

---

## 📊 Comparison: Cursor vs Claude Code vs New Model

### Cursor Integration

**How it works:**
- ✅ Uses `GenericToolIntegration('cursor')`
- ✅ Reads state directly from `.agent-coordinator/state.json`
- ✅ Writes decisions to `.agent-coordinator/state.json`
- ✅ No context injection needed (can read files directly)

**Pattern:** Direct file access

---

### Claude Code Integration

**How it works:**
- ✅ Uses `ClaudeCodeIntegration` (extends `GenericToolIntegration`)
- ✅ `injectContext()` writes to `.claude/coordinator-context.txt`
- ✅ Claude Code reads via `@coordinator-context.txt`
- ✅ Writes decisions to `.agent-coordinator/state.json`

**Pattern:** Context file injection

---

### New Model Integration

**How it works:**
- ✅ Uses `MyCustomModelIntegration` (extends `GenericToolIntegration`)
- ✅ `injectContext()` writes to `.my-model/context.txt` (or wherever model reads)
- ✅ Model reads context file
- ✅ Writes decisions to `.agent-coordinator/state.json`

**Pattern:** Same as Claude Code (context file injection)

---

## ✅ Key Points

### 1. Shared State (Single Source of Truth)

**Location:** `.agent-coordinator/state.json`

**Contains:**
- All state keys and values
- Which tool set each value
- Timestamps
- Reasons

**All tools read/write this file**

---

### 2. Context Injection (Model-Specific)

**Purpose:** Make shared state available to models that need formatted context

**Pattern:**
- Read shared state
- Generate formatted context string
- Write to model-specific location
- Model reads from its location

**Example locations:**
- Claude Code: `.claude/coordinator-context.txt`
- Gemini CLI: `.gemini/coordinator-context.txt`
- Custom Model: `.my-model/context.txt`

---

### 3. Tool Detection (Optional)

**Purpose:** Auto-detect which tool is running

**Methods:**
- Environment variables
- Directory existence
- Process name

**If not detected:** User specifies tool name explicitly

---

## 🎯 Integration Checklist

### For Any New Model

**Required:**
- [ ] Create integration class (extends `GenericToolIntegration`)
- [ ] Implement `injectContext()` (writes to model-specific location)
- [ ] Implement `recordDecision()` (uses shared state)
- [ ] Test with other tools

**Optional:**
- [ ] Add detection (environment variables, directories, process name)
- [ ] Create workflow example
- [ ] Document usage

**Result:** ✅ Model coordinates with all other tools!

---

## 📋 Real Examples

### Example 1: Claude Code Integration

```javascript
// integrations/claude-code-integration.js
export class ClaudeCodeIntegration extends GenericToolIntegration {
  constructor() {
    super('claude-code');
  }
  
  async injectContext() {
    // Writes to .claude/coordinator-context.txt
    const contextString = await coordinator.generateContextString('claude-code');
    await fs.writeFile('.claude/coordinator-context.txt', contextString);
  }
}
```

**Usage:**
```javascript
const claudeCode = new ClaudeCodeIntegration();
await claudeCode.injectContext(); // Sees Cursor's state
await claudeCode.recordDecision('API_VERSION', 'v1', 'v2');
```

---

### Example 2: Gemini CLI Integration

```javascript
// integrations/gemini-cli-integration.js
export class GeminiCLIIntegration extends GenericToolIntegration {
  constructor() {
    super('gemini-cli');
  }
  
  async injectContext() {
    // Writes to .gemini/coordinator-context.txt
    const contextString = await coordinator.generateContextString('gemini-cli');
    await fs.writeFile('.gemini/coordinator-context.txt', contextString);
  }
}
```

**Usage:**
```javascript
const geminiCLI = new GeminiCLIIntegration();
await geminiCLI.injectContext(); // Sees Cursor + Claude Code state
await geminiCLI.recordDecision('FRAMEWORK', 'React', 'Vue');
```

---

### Example 3: Any Custom Model

```javascript
// integrations/my-model-integration.js
export class MyModelIntegration extends GenericToolIntegration {
  constructor() {
    super('my-model');
  }
  
  async injectContext() {
    // Writes to wherever your model reads from
    const contextString = await coordinator.generateContextString('my-model');
    await fs.writeFile('.my-model/context.txt', contextString);
  }
}
```

**Usage:**
```javascript
const myModel = new MyModelIntegration();
await myModel.injectContext(); // Sees all other tools' state
await myModel.recordDecision('KEY', 'old', 'new');
```

---

## ✅ Summary

**Pattern:** ✅ **Same for all models**

**Steps:**
1. Create integration class (extends `GenericToolIntegration`)
2. Implement `injectContext()` (model-specific location)
3. Implement `recordDecision()` (uses shared state)
4. Add detection (optional)

**Result:** ✅ **Model coordinates with all other tools automatically!**

**Flow:** ✅ **Correct and extensible!**
