# Examples

## Parallel Development Example

**File:** `parallel-development-example.js`

**Demonstrates:**
- Planning application with one IDE
- Splitting tasks between multiple agents
- Agents working in parallel
- Coordination during development
- Safe merge

**Run:**
```bash
npm run test:parallel
```

**What it shows:**
1. Plan with Cursor → Declare application state
2. Split tasks → Backend Agent + Frontend Agent
3. Agents work in parallel → No conflicts
4. Coordinate decisions → Backend sets API, Frontend uses it
5. Merge safely → Check conflicts before merge

---

## Use Case: Your Scenario

**Your workflow:**
1. Discuss application with Cursor
2. Split tasks: Agent A (Backend), Agent B (Frontend)
3. Both agents work simultaneously
4. Coordinator prevents conflicts
5. Merge results

**This is exactly what the example demonstrates!**

---

## How to Use in Your Project

### Step 1: Plan with Cursor

```javascript
import CoordinatorWithTasks from './coordinator-with-tasks.js';

const coordinator = new CoordinatorWithTasks();

// Declare application state
await coordinator.declareStateChange('cursor', 'APP_NAME', null, 'My App');
await coordinator.declareStateChange('cursor', 'TECH_STACK', null, 'React + Node.js');
```

### Step 2: Split Tasks

```javascript
// Agent A: Backend
await coordinator.assignTask('backend-agent', 'Backend API', ['src/api/'], ['TECH_STACK']);

// Agent B: Frontend
await coordinator.assignTask('frontend-agent', 'Frontend UI', ['src/components/'], ['TECH_STACK']);
```

### Step 3: Agents Work

```javascript
// Backend Agent
const backend = new CoordinatorWithTasks();
await backend.recordDecision('API_VERSION', null, 'v1');

// Frontend Agent (in parallel)
const frontend = new CoordinatorWithTasks();
const apiVersion = await frontend.getState('API_VERSION');
// Sees: API_VERSION = v1 (set by backend-agent)
```

### Step 4: Merge

```javascript
const { hasConflicts } = await coordinator.checkConflicts();
if (!hasConflicts) {
  // Safe to merge
}
```

---

**This workflow is fully supported by the coordinator!**