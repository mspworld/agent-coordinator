#!/usr/bin/env node

/**
 * Agent Coordinator CLI
 * 
 * Simple command-line interface for agent coordination
 * Usage: coordinator <command> [options]
 */

import SimpleCoordinator from './coordinator-simple.js';
import { detectCurrentTool } from './integrations/generic-integration.js';
import { ClaudeCodeIntegration } from './integrations/claude-code-integration.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function error(message) {
  log(`❌ Error: ${message}`, 'red');
  process.exit(1);
}

function success(message) {
  log(`✅ ${message}`, 'green');
}

function info(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function warning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

// Initialize coordinator
const coordinator = new SimpleCoordinator();

// Command handlers
async function handleStateSet(args) {
  if (args.length < 3) {
    error('Usage: coordinator state set <key> <oldValue> <newValue> [--tool <tool>] [--reason <reason>] [--expected-version <n>]');
  }

  const key = args[0];
  const oldValue = args[1];
  const newValue = args[2];

  const toolIndex = args.indexOf('--tool');
  const reasonIndex = args.indexOf('--reason');
  const expectedVersionIndex = args.indexOf('--expected-version');

  const tool = toolIndex !== -1 && args[toolIndex + 1]
    ? args[toolIndex + 1]
    : detectCurrentTool();

  const reason = reasonIndex !== -1 && args[reasonIndex + 1]
    ? args[reasonIndex + 1]
    : `Changed by ${tool}`;

  let expectedVersion;
  if (expectedVersionIndex !== -1 && args[expectedVersionIndex + 1] !== undefined) {
    const n = parseInt(args[expectedVersionIndex + 1], 10);
    if (Number.isNaN(n) || n < 0) {
      error('--expected-version must be a non-negative integer');
    }
    expectedVersion = n;
  }

  const options = { reason };
  if (expectedVersion !== undefined) {
    options.expectedVersion = expectedVersion;
  }

  try {
    const state = await coordinator.declareStateChange(
      tool,
      key,
      oldValue,
      newValue,
      options
    );

    success(`${key} set to ${newValue} by ${tool}`);
    log(`   Previous: ${oldValue}`, 'gray');
    log(`   Reason: ${reason}`, 'gray');
    if (state.version !== undefined) {
      log(`   Version: ${state.version}`, 'gray');
    }
  } catch (err) {
    error(err.message);
  }
}

async function handleStateGet(args) {
  if (args.length === 0) {
    // Get all state
    try {
      const state = await coordinator.getState();
      if (Object.keys(state).length === 0) {
        info('No state defined yet');
        return;
      }
      
      log('\n📊 Current State:', 'bright');
      log('─'.repeat(50), 'gray');
      
      for (const [key, value] of Object.entries(state)) {
        log(`\n${key}:`, 'cyan');
        log(`  Value: ${value.value}`, 'green');
        log(`  Previous: ${value.previous_value || 'N/A'}`, 'gray');
        log(`  Set by: ${value.tool}`, 'gray');
        if (value.version !== undefined) {
          log(`  Version: ${value.version}`, 'gray');
        }
        log(`  Time: ${value.timestamp}`, 'gray');
        if (value.reason) {
          log(`  Reason: ${value.reason}`, 'gray');
        }
      }
      log('');
    } catch (err) {
      error(err.message);
    }
  } else {
    // Get specific key
    const key = args[0];
    try {
      const state = await coordinator.getState(key);
      if (!state) {
        warning(`No state found for key: ${key}`);
        return;
      }
      
      log(`\n📊 State: ${key}`, 'bright');
      log('─'.repeat(50), 'gray');
      log(`Value: ${state.value}`, 'green');
      log(`Previous: ${state.previous_value || 'N/A'}`, 'gray');
      log(`Set by: ${state.tool}`, 'gray');
      if (state.version !== undefined) {
        log(`Version: ${state.version} (use --expected-version ${state.version} for CAS)`, 'gray');
      }
      log(`Time: ${state.timestamp}`, 'gray');
      if (state.reason) {
        log(`Reason: ${state.reason}`, 'gray');
      }
      log('');
    } catch (err) {
      error(err.message);
    }
  }
}

async function handleConflicts(args) {
  try {
    const conflicts = await coordinator.detectConflicts();
    
    // Check for --resolve flag (v1.1 enhancement)
    const resolveIndex = args.indexOf('--resolve');
    if (resolveIndex !== -1 && args[resolveIndex + 1]) {
      const strategy = args[resolveIndex + 1];
      return await handleConflictResolution(conflicts, strategy);
    }
    
    if (conflicts.length === 0) {
      success('No conflicts detected');
      return;
    }
    
    log(`\n⚠️  Found ${conflicts.length} conflict(s):`, 'yellow');
    log('─'.repeat(50), 'gray');
    
    conflicts.forEach((conflict, index) => {
      log(`\n${index + 1}. ${conflict.key}`, 'red');
      log(`   Type: ${conflict.type}`, 'gray');
      log(`   Severity: ${conflict.severity}`, 'gray');
      log(`   Message: ${conflict.message}`, 'gray');
      log(`   Tools involved: ${conflict.tools.join(', ')}`, 'gray');
      
      if (conflict.values) {
        log(`   Values:`, 'gray');
        conflict.values.forEach(v => {
          log(`     - ${v.tool}: ${v.value} (${v.timestamp})`, 'gray');
        });
      }
    });
    
    log('\n💡 Tip: Use `coordinator conflicts --resolve latest` to auto-resolve', 'gray');
    log('   Or `coordinator conflicts --resolve manual` for interactive resolution', 'gray');
    log('');
  } catch (err) {
    error(err.message);
  }
}

async function handleConflictResolution(conflicts, strategy) {
  if (conflicts.length === 0) {
    success('No conflicts to resolve');
    return;
  }
  
  if (strategy === 'latest') {
    log(`\n🔧 Resolving conflicts using "latest" strategy (last write wins)...`, 'yellow');
    
    for (const conflict of conflicts) {
      if (conflict.values && conflict.values.length > 0) {
        // Sort by timestamp, get latest
        const sorted = conflict.values.sort((a, b) => 
          new Date(b.timestamp) - new Date(a.timestamp)
        );
        const winner = sorted[0];
        
        log(`   Resolving ${conflict.key}: ${winner.value} (from ${winner.tool})`, 'gray');
        
        // Get current state to get old value
        const currentState = await coordinator.getState(conflict.key);
        const oldValue = currentState ? currentState.value : null;
        
        // Set the winner's value
        await coordinator.declareStateChange(
          winner.tool,
          conflict.key,
          oldValue,
          winner.value,
          { reason: `Resolved conflict: latest write wins (${winner.tool})` }
        );
      }
    }
    
    success(`✅ Resolved ${conflicts.length} conflict(s) using "latest" strategy`);
    
  } else if (strategy === 'manual') {
    log(`\n🔧 Interactive conflict resolution:`, 'yellow');
    log('─'.repeat(50), 'gray');
    
    for (const conflict of conflicts) {
      log(`\n${conflict.key}:`, 'red');
      if (conflict.values) {
        conflict.values.forEach((v, i) => {
          log(`   ${i + 1}. ${v.value} (from ${v.tool}, ${v.timestamp})`, 'gray');
        });
      }
      log(`\n   Enter number to choose winner (or 'skip' to skip):`, 'yellow');
      // Note: For true interactive, would need readline - this is a placeholder
      log(`   (Interactive mode coming in v1.2 - use 'latest' for now)`, 'gray');
    }
    
    log('\n💡 For now, use `coordinator conflicts --resolve latest` for auto-resolution', 'gray');
    
  } else {
    error(`Unknown resolution strategy: ${strategy}`);
    log('   Available strategies: latest, manual', 'gray');
  }
}

async function handleStatus(args) {
  try {
    const state = await coordinator.getState();
    const decisions = await coordinator.getDecisions();
    const conflicts = await coordinator.detectConflicts();
    const context = await coordinator.getContext();
    
    log('\n📊 Agent Coordinator Status', 'bright');
    log('═'.repeat(50), 'gray');
    
    // State summary
    log(`\n📌 State Keys: ${Object.keys(state).length}`, 'cyan');
    if (Object.keys(state).length > 0) {
      Object.entries(state).forEach(([key, value]) => {
        log(`   ${key}: ${value.value} (set by ${value.tool})`, 'gray');
      });
    }
    
    // Decisions summary
    log(`\n📝 Decisions: ${decisions.length}`, 'cyan');
    if (decisions.length > 0) {
      const recent = decisions.slice(-5);
      recent.forEach(dec => {
        log(`   ${dec.tool}: ${dec.type} - ${dec.key || 'N/A'} (${dec.timestamp})`, 'gray');
      });
      if (decisions.length > 5) {
        log(`   ... and ${decisions.length - 5} more`, 'gray');
      }
    }
    
    // Conflicts summary
    log(`\n⚠️  Conflicts: ${conflicts.length}`, conflicts.length > 0 ? 'yellow' : 'green');
    if (conflicts.length > 0) {
      conflicts.forEach(c => {
        log(`   ${c.key}: ${c.message}`, 'red');
      });
    }
    
    // State vs code (git branch/commit)
    try {
      const vsCode = await coordinator.getStateVsCodeWarning();
      if (!vsCode.match && vsCode.message) {
        warning(vsCode.message);
      } else if (vsCode.current) {
        log(`\n🌿 Git: ${vsCode.current.branch} @ ${vsCode.current.commit.slice(0, 7)}`, 'gray');
      }
    } catch (_) {}
    
    // Context summary
    const toolsWithContext = Object.keys(context);
    log(`\n💬 Context Sources: ${toolsWithContext.length}`, 'cyan');
    if (toolsWithContext.length > 0) {
      toolsWithContext.forEach(tool => {
        const entries = context[tool] || [];
        log(`   ${tool}: ${entries.length} entries`, 'gray');
      });
    }
    
    // Project info
    log(`\n📁 Project Root: ${coordinator.projectRoot}`, 'cyan');
    log(`   Coordinator Dir: ${coordinator.coordinatorDir}`, 'gray');
    
    log('\n' + '═'.repeat(50) + '\n', 'gray');
  } catch (err) {
    error(err.message);
  }
}

async function handleDecisions(args) {
  try {
    const filter = {};
    
    // Parse filters
    const toolIndex = args.indexOf('--tool');
    const keyIndex = args.indexOf('--key');
    
    if (toolIndex !== -1 && args[toolIndex + 1]) {
      filter.tool = args[toolIndex + 1];
    }
    if (keyIndex !== -1 && args[keyIndex + 1]) {
      filter.key = args[keyIndex + 1];
    }
    
    const decisions = await coordinator.getDecisions(filter);
    
    if (decisions.length === 0) {
      info('No decisions found');
      return;
    }
    
    log(`\n📝 Decisions (${decisions.length}):`, 'bright');
    log('─'.repeat(50), 'gray');
    
    decisions.forEach((dec, index) => {
      log(`\n${index + 1}. ${dec.id}`, 'cyan');
      log(`   Tool: ${dec.tool}`, 'gray');
      log(`   Type: ${dec.type}`, 'gray');
      if (dec.key) {
        log(`   Key: ${dec.key}`, 'gray');
      }
      if (dec.old_value && dec.new_value) {
        log(`   Change: ${dec.old_value} → ${dec.new_value}`, 'gray');
      }
      if (dec.reason) {
        log(`   Reason: ${dec.reason}`, 'gray');
      }
      log(`   Time: ${dec.timestamp}`, 'gray');
    });
    log('');
  } catch (err) {
    error(err.message);
  }
}

async function handleContext(args) {
  const subcommand = args[0];
  
  if (subcommand === 'inject') {
    const tool = args[1] || detectCurrentTool();
    try {
      if (tool === 'claude-code') {
        const claudeIntegration = new ClaudeCodeIntegration();
        await claudeIntegration.injectContext();
      } else {
        const contextString = await coordinator.generateContextString(tool);
        const contextFile = path.join(coordinator.coordinatorDir, 'context-inject.txt');
        await fs.writeFile(contextFile, contextString, 'utf8');
        success(`Context injected for ${tool}`);
        log(`   File: ${contextFile}`, 'gray');
        log(`\n${contextString}`, 'gray');
      }
    } catch (err) {
      error(err.message);
    }
  } else if (subcommand === 'get') {
    // Get context
    const tool = args[1] || null;
    try {
      const context = await coordinator.getContext(tool);
      
      if (tool) {
        log(`\n💬 Context for ${tool}:`, 'bright');
        if (Array.isArray(context) && context.length === 0) {
          info('No context found');
          return;
        }
      } else {
        log(`\n💬 All Context:`, 'bright');
        if (Object.keys(context).length === 0) {
          info('No context found');
          return;
        }
      }
      
      log('─'.repeat(50), 'gray');
      console.log(JSON.stringify(context, null, 2));
      log('');
    } catch (err) {
      error(err.message);
    }
  } else {
    error('Usage: coordinator context <inject|get> [tool]');
  }
}

async function handleTasks(args) {
  const sub = args[0];
  if (sub === 'assign') {
    if (args.length < 3) {
      error('Usage: coordinator tasks assign <agentId> <description> [--scope file1,file2] [--deps key1,key2] [--status assigned]');
    }
    const agentId = args[1];
    const description = args[2];
    const scopeIdx = args.indexOf('--scope');
    const depsIdx = args.indexOf('--deps');
    const statusIdx = args.indexOf('--status');
    const scope = scopeIdx !== -1 && args[scopeIdx + 1]
      ? args[scopeIdx + 1].split(',').map(s => s.trim()).filter(Boolean)
      : [];
    const dependencies = depsIdx !== -1 && args[depsIdx + 1]
      ? args[depsIdx + 1].split(',').map(s => s.trim()).filter(Boolean)
      : [];
    const status = statusIdx !== -1 && args[statusIdx + 1] ? args[statusIdx + 1] : 'assigned';
    try {
      const task = await coordinator.assignTask(agentId, description, { scope, dependencies, status });
      success(`Task assigned: ${description} → ${agentId}`);
      log(`   ID: ${task.id}`, 'gray');
      if (dependencies.length) log(`   Dependencies: ${dependencies.join(', ')}`, 'gray');
    } catch (err) {
      error(err.message);
    }
    return;
  }
  if (sub === 'list') {
    const agentId = args[1] || null;
    try {
      const tasks = agentId
        ? await coordinator.getAgentTasks(agentId)
        : await coordinator.loadTasks();
      if (tasks.length === 0) {
        info(agentId ? `No tasks for ${agentId}` : 'No tasks');
        return;
      }
      log(agentId ? `\n📋 Tasks for ${agentId}:` : '\n📋 All tasks:', 'bright');
      log('─'.repeat(50), 'gray');
      tasks.forEach(t => {
        log(`  ${t.description} [${t.status}]`, 'cyan');
        log(`    Agent: ${t.agentId}  ID: ${t.id}`, 'gray');
        if (t.scope?.length) log(`    Scope: ${t.scope.join(', ')}`, 'gray');
        if (t.dependencies?.length) log(`    Dependencies: ${t.dependencies.join(', ')}`, 'gray');
      });
      log('');
    } catch (err) {
      error(err.message);
    }
    return;
  }
  if (sub === 'deps') {
    if (args.length < 2) {
      error('Usage: coordinator tasks deps <agentId>');
    }
    const agentId = args[1];
    try {
      const result = await coordinator.checkTaskDependencies(agentId);
      log(`\n📋 Dependencies for ${agentId}:`, 'bright');
      log('─'.repeat(50), 'gray');
      if (result.satisfied?.length) {
        result.satisfied.forEach(s => {
          log(`  ✅ ${s.dependency}: ${s.value} (set by ${s.set_by})`, 'green');
        });
      }
      if (result.blockers?.length) {
        result.blockers.forEach(b => {
          log(`  ⏳ ${b.dependency}: ${b.reason}`, 'yellow');
        });
      }
      if (result.satisfied?.length === 0 && result.blockers?.length === 0) {
        info('No dependencies defined for this agent\'s tasks');
      }
      log('');
      if (result.canProceed) {
        success('All dependencies satisfied — can proceed');
      } else {
        warning(`${result.blockers.length} blocker(s) — set missing state keys first`);
      }
    } catch (err) {
      error(err.message);
    }
    return;
  }
  error('Usage: coordinator tasks <assign|list|deps> ...');
}

const HOOK_TOOLS = ['cursor', 'claude-code', 'antigravity', 'gemini-cli'];

function getHooksDir() {
  return path.join(coordinator.coordinatorDir, 'hooks');
}

function getHookScriptPath(tool) {
  return path.join(getHooksDir(), `${tool}.js`);
}

async function handleHook(args) {
  const sub = args[0];
  if (sub === 'install') {
    const tool = args[1];
    if (!tool || !HOOK_TOOLS.includes(tool)) {
      error(`Usage: coordinator hook install <tool>. Tools: ${HOOK_TOOLS.join(', ')}`);
    }
    try {
      const hooksDir = getHooksDir();
      await fs.mkdir(hooksDir, { recursive: true });
      const hookPath = getHookScriptPath(tool);
      const hookContent = `#!/usr/bin/env node
/**
 * Agent Coordinator hook - run before starting ${tool} agent.
 * Generated by: coordinator hook install ${tool}
 * Run: node .agent-coordinator/hooks/${tool}.js
 */
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findProjectRoot() {
  let dir = path.resolve(__dirname, '../..');
  for (let i = 0; i < 10; i++) {
    try {
      if (fs.existsSync(path.join(dir, '.agent-coordinator'))) return dir;
    } catch (_) {}
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

const root = findProjectRoot();
execSync(\`npx coordinator context inject ${tool}\`, { stdio: 'inherit', cwd: root });
`;
      await fs.writeFile(hookPath, hookContent, 'utf8');
      success(`Hook installed for ${tool}`);
      log(`   Run before starting agent: node .agent-coordinator/hooks/${tool}.js`, 'gray');
      if (tool === 'cursor') {
        try {
          const cursorRulesDir = path.join(coordinator.projectRoot, '.cursor', 'rules');
          await fs.mkdir(cursorRulesDir, { recursive: true });
          const rulePath = path.join(cursorRulesDir, 'agent-coordinator-inject.mdc');
          const ruleContent = `---
description: Run Agent Coordinator context inject before starting a Cursor agent
globs: 
alwaysApply: true
---

Before starting an agent in this project, run coordinator context so the agent sees shared state:

\`\`\`bash
node .agent-coordinator/hooks/cursor.js
\`\`\`

Or: \`npx coordinator context inject cursor\`
`;
          await fs.writeFile(rulePath, ruleContent, 'utf8');
          log(`   Cursor rule: .cursor/rules/agent-coordinator-inject.mdc`, 'gray');
        } catch (e) {
          warning(`Could not write Cursor rule: ${e.message}. Run hook manually before starting agent.`);
        }
      }
    } catch (err) {
      error(err.message);
    }
    return;
  }
  if (sub === 'uninstall') {
    const tool = args[1];
    if (!tool || !HOOK_TOOLS.includes(tool)) {
      error(`Usage: coordinator hook uninstall <tool>. Tools: ${HOOK_TOOLS.join(', ')}`);
    }
    try {
      const hookPath = getHookScriptPath(tool);
      try {
        await fs.unlink(hookPath);
        success(`Hook removed for ${tool}`);
      } catch (e) {
        if (e.code === 'ENOENT') info(`No hook found for ${tool}`);
        else throw e;
      }
      if (tool === 'cursor') {
        const rulePath = path.join(coordinator.projectRoot, '.cursor', 'rules', 'agent-coordinator-inject.mdc');
        try {
          await fs.unlink(rulePath);
          log(`   Removed .cursor/rules/agent-coordinator-inject.mdc`, 'gray');
        } catch (_) {}
      }
    } catch (err) {
      error(err.message);
    }
    return;
  }
  if (sub === 'list') {
    try {
      const hooksDir = getHooksDir();
      let entries = [];
      try {
        entries = await fs.readdir(hooksDir);
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
      }
      const installed = entries.filter(f => f.endsWith('.js')).map(f => f.replace(/\.js$/, ''));
      if (installed.length === 0) {
        info('No hooks installed. Use: coordinator hook install <tool>');
        return;
      }
      log(`\nInstalled hooks:`, 'bright');
      installed.forEach(t => log(`  ${t}`, 'cyan'));
      log(`\nRun: node .agent-coordinator/hooks/<tool>.js before starting an agent.\n`, 'gray');
    } catch (err) {
      error(err.message);
    }
    return;
  }
  error('Usage: coordinator hook <install|uninstall|list> [tool]');
}

async function handleSearch(args) {
  if (args.length === 0) {
    error('Usage: coordinator search <query> [--type all|state|decisions|context] [--limit <n>]');
  }
  const typeIdx = args.indexOf('--type');
  const limitIdx = args.indexOf('--limit');
  let queryEnd = args.length;
  if (typeIdx !== -1) queryEnd = Math.min(queryEnd, typeIdx);
  if (limitIdx !== -1) queryEnd = Math.min(queryEnd, limitIdx);
  const query = args.slice(0, queryEnd).join(' ');
  const type = typeIdx !== -1 && args[typeIdx + 1] ? args[typeIdx + 1] : 'all';
  const limit = limitIdx !== -1 && args[limitIdx + 1] ? parseInt(args[limitIdx + 1], 10) : 20;
  if (!['all', 'state', 'decisions', 'context'].includes(type)) {
    error('--type must be: all, state, decisions, or context');
  }
  try {
    const result = await coordinator.searchContext(query, { type, limit });
    log(`\n🔍 Search: "${query}"`, 'bright');
    log(`   Found ${result.total} result(s), showing top ${result.results.length}`, 'gray');
    log('─'.repeat(50), 'gray');
    if (result.results.length === 0) {
      info('No results found');
      return;
    }
    result.results.forEach((r, i) => {
      log(`\n${i + 1}. [${r.type}] Relevance: ${(r.relevance * 100).toFixed(0)}%`, 'cyan');
      if (r.type === 'state') {
        log(`   Key: ${r.key} = ${r.value}`, 'gray');
        log(`   Tool: ${r.tool}`, 'gray');
        if (r.reason) log(`   Reason: ${r.reason}`, 'gray');
      } else if (r.type === 'decision') {
        log(`   Tool: ${r.tool}`, 'gray');
        if (r.key) log(`   Key: ${r.key}`, 'gray');
        if (r.old_value && r.new_value) {
          log(`   Change: ${r.old_value} → ${r.new_value}`, 'gray');
        }
        if (r.reason) log(`   Reason: ${r.reason}`, 'gray');
      } else if (r.type === 'context') {
        log(`   Tool: ${r.tool}`, 'gray');
        log(`   Content: ${JSON.stringify(r.content).slice(0, 100)}...`, 'gray');
      }
      if (r.timestamp) log(`   Time: ${r.timestamp}`, 'gray');
    });
    log('');
  } catch (err) {
    error(err.message);
  }
}

async function handleWatch(args) {
  info('Watching for changes... (Press Ctrl+C to stop)');
  
  let lastState = null;
  let lastDecisions = null;
  
  const checkChanges = async () => {
    try {
      const state = await coordinator.getState();
      const decisions = await coordinator.getDecisions();
      const conflicts = await coordinator.detectConflicts();
      
      // Check for state changes
      const stateStr = JSON.stringify(state);
      if (lastState !== stateStr) {
        if (lastState !== null) {
          log(`\n[${new Date().toLocaleTimeString()}] State changed`, 'yellow');
          const newKeys = Object.keys(state).filter(k => !lastState || !lastState.includes(k));
          if (newKeys.length > 0) {
            newKeys.forEach(key => {
              log(`   New: ${key} = ${state[key].value} (set by ${state[key].tool})`, 'green');
            });
          }
        }
        lastState = stateStr;
      }
      
      // Check for new decisions
      if (lastDecisions !== null && decisions.length > lastDecisions.length) {
        const newDecisions = decisions.slice(lastDecisions.length);
        newDecisions.forEach(dec => {
          log(`\n[${new Date().toLocaleTimeString()}] ${dec.tool}: ${dec.type}`, 'cyan');
          if (dec.key) {
            log(`   ${dec.key}: ${dec.old_value || 'N/A'} → ${dec.new_value || 'N/A'}`, 'gray');
          }
        });
      }
      lastDecisions = decisions.length;
      
      // Check for conflicts
      if (conflicts.length > 0) {
        log(`\n[${new Date().toLocaleTimeString()}] ⚠️  ${conflicts.length} conflict(s) detected`, 'red');
        conflicts.forEach(c => {
          log(`   ${c.key}: ${c.message}`, 'red');
        });
      }
    } catch (err) {
      error(err.message);
    }
  };
  
  // Initial check
  await checkChanges();
  
  // Watch every 2 seconds
  const interval = setInterval(checkChanges, 2000);
  
  // Handle Ctrl+C
  process.on('SIGINT', () => {
    clearInterval(interval);
    log('\n\n👋 Stopped watching', 'blue');
    process.exit(0);
  });
}

function showHelp() {
  log('\n🤖 Agent Coordinator CLI', 'bright');
  log('═'.repeat(50), 'gray');
  log('\nUsage: coordinator <command> [options]\n');
  
  log('Commands:', 'bright');
  log('  state set <key> <oldValue> <newValue> [--tool <tool>] [--reason <reason>] [--expected-version <n>]');
  log('    Set a state value', 'gray');
  log('');
  log('  state get [key]');
  log('    Get state value(s)', 'gray');
  log('');
  log('  conflicts');
  log('    Check for conflicts', 'gray');
  log('');
  log('  status');
  log('    Show current status', 'gray');
  log('');
  log('  decisions [--tool <tool>] [--key <key>]');
  log('    List decisions', 'gray');
  log('');
  log('  context inject');
  log('    Inject context for current tool', 'gray');
  log('');
  log('  context get [tool]');
  log('    Get context for tool(s)', 'gray');
  log('');
  log('  tasks assign <agentId> <description> [--scope f1,f2] [--deps k1,k2] [--status assigned]');
  log('    Assign a task to an agent', 'gray');
  log('');
  log('  tasks list [agentId]');
  log('    List tasks (optionally for one agent)', 'gray');
  log('');
  log('  tasks deps <agentId>');
  log('    Check if an agent\'s task dependencies are satisfied', 'gray');
  log('');
  log('  hook install <tool>');
  log('    Install auto-inject hook for cursor|claude-code|antigravity|gemini-cli', 'gray');
  log('');
  log('  hook uninstall <tool>');
  log('    Remove hook for tool', 'gray');
  log('');
  log('  hook list');
  log('    List installed hooks', 'gray');
  log('');
  log('  search <query> [--type all|state|decisions|context] [--limit <n>]');
  log('    Search state, decisions, and context (keyword-based)', 'gray');
  log('');
  log('  watch');
  log('    Watch for changes in real-time', 'gray');
  log('');
  log('  help');
  log('    Show this help message', 'gray');
  log('');
  log('Examples:', 'bright');
  log('  coordinator state set AUTH_METHOD JWT Sessions --reason "Better security"');
  log('  coordinator state get AUTH_METHOD');
  log('  coordinator conflicts');
  log('  coordinator status');
  log('  coordinator watch');
  log('');
}

// Main command handler
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === 'help' || args[0] === '--help' || args[0] === '-h') {
    showHelp();
    return;
  }
  
  const command = args[0];
  const subcommand = args[1];
  const commandArgs = args.slice(2);
  
  try {
    switch (command) {
      case 'state':
        if (subcommand === 'set') {
          await handleStateSet(commandArgs);
        } else if (subcommand === 'get') {
          await handleStateGet(commandArgs);
        } else {
          error(`Unknown state command: ${subcommand}. Use 'set' or 'get'`);
        }
        break;
        
      case 'conflicts':
        await handleConflicts(commandArgs);
        break;
        
      case 'status':
        await handleStatus(commandArgs);
        break;
        
      case 'decisions':
        await handleDecisions(commandArgs);
        break;
        
      case 'context':
        await handleContext(args.slice(1));
        break;
        
      case 'tasks':
        await handleTasks(args.slice(1));
        break;
        
      case 'hook':
        await handleHook(args.slice(1));
        break;
        
      case 'search':
        await handleSearch(args.slice(1));
        break;
        
      case 'watch':
        await handleWatch(commandArgs);
        break;
        
      default:
        error(`Unknown command: ${command}. Use 'coordinator help' for usage.`);
    }
  } catch (err) {
    error(err.message);
  }
}

// Run CLI
main().catch(err => {
  error(err.message);
  process.exit(1);
});
