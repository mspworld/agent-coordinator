/**
 * Cursor Integration Example
 * 
 * How to integrate SimpleCoordinator with Cursor AI
 * 
 * Option 1: File watcher approach (no extension needed)
 * Option 2: Extension approach (better UX)
 */

import SimpleCoordinator from '../coordinator-simple.js';
import fs from 'fs/promises';
import path from 'path';

// ============================================
// OPTION 1: File Watcher (Simplest)
// ============================================

/**
 * Before Cursor agent starts, inject context
 * 
 * Usage: Call this before starting an agent in Cursor
 */
export async function injectContextIntoCursor() {
  const coordinator = new SimpleCoordinator();
  
  // Get context from other tools
  const contextString = await coordinator.generateContextString('cursor');
  
  // Write to file that Cursor can read
  const contextFile = path.join(process.cwd(), '.cursor', 'agent-context.txt');
  await fs.writeFile(contextFile, contextString, 'utf8');
  
  console.log('✅ Context injected into Cursor');
  console.log('📝 Add this to your Cursor agent prompt:');
  console.log(`   @agent-context.txt`);
  
  return contextString;
}

/**
 * When Cursor agent makes a decision, record it
 * 
 * Usage: Call this when agent changes something important
 */
export async function recordCursorDecision(key, oldValue, newValue, reason) {
  const coordinator = new SimpleCoordinator();
  
  await coordinator.declareStateChange(
    'cursor',
    key,
    oldValue,
    newValue,
    {
      reason: reason || 'Changed by Cursor agent',
      files: [] // Can be detected from git diff
    }
  );
  
  console.log(`✅ Decision recorded: ${key} = ${newValue}`);
}

/**
 * Record Cursor chat context
 * 
 * Usage: Call this to save important chat history
 */
export async function recordCursorContext(message, response) {
  const coordinator = new SimpleCoordinator();
  
  await coordinator.recordContext('cursor', {
    type: 'chat',
    message: message,
    response: response,
    timestamp: new Date().toISOString()
  });
  
  console.log('✅ Context recorded');
}

// ============================================
// OPTION 2: Cursor Extension (Better UX)
// ============================================

/**
 * Cursor Extension Example
 * 
 * Create: .cursor/extensions/agent-coordinator/extension.js
 */

export const cursorExtension = {
  name: 'agent-coordinator',
  version: '0.1.0',
  
  activate(context) {
    const coordinator = new SimpleCoordinator();
    
    // Register command: Inject context before agent starts
    const injectContextCommand = vscode.commands.registerCommand(
      'agent-coordinator.injectContext',
      async () => {
        const contextString = await coordinator.generateContextString('cursor');
        
        // Inject into active editor or agent prompt
        // This depends on Cursor's API
        return contextString;
      }
    );
    
    // Register command: Record decision
    const recordDecisionCommand = vscode.commands.registerCommand(
      'agent-coordinator.recordDecision',
      async (key, oldValue, newValue, reason) => {
        await coordinator.declareStateChange(
          'cursor',
          key,
          oldValue,
          newValue,
          { reason }
        );
        
        vscode.window.showInformationMessage(
          `✅ Decision recorded: ${key} = ${newValue}`
        );
      }
    );
    
    // Register command: Check for conflicts
    const checkConflictsCommand = vscode.commands.registerCommand(
      'agent-coordinator.checkConflicts',
      async () => {
        const conflicts = await coordinator.detectConflicts();
        
        if (conflicts.length === 0) {
          vscode.window.showInformationMessage('✅ No conflicts detected');
        } else {
          const message = conflicts.map(c => c.message).join('\n');
          vscode.window.showWarningMessage(
            `⚠️ ${conflicts.length} conflicts detected:\n${message}`
          );
        }
        
        return conflicts;
      }
    );
    
    context.subscriptions.push(
      injectContextCommand,
      recordDecisionCommand,
      checkConflictsCommand
    );
  }
};

// ============================================
// USAGE EXAMPLES
// ============================================

/**
 * Example 1: Before starting Cursor agent
 */
export async function exampleBeforeAgentStart() {
  // Inject context from other tools
  const context = await injectContextIntoCursor();
  
  // Now start Cursor agent with context
  // The agent will see shared state from Antigravity, etc.
  console.log('Context ready for Cursor agent');
}

/**
 * Example 2: When Cursor agent changes auth
 */
export async function exampleAgentChangesAuth() {
  // Agent changed auth from JWT to Sessions
  await recordCursorDecision(
    'AUTH_METHOD',
    'JWT',
    'Sessions',
    'Better security and session management'
  );
  
  // Now Antigravity will see this when it starts
}

/**
 * Example 3: Check for conflicts before making changes
 */
export async function exampleCheckConflicts() {
  const coordinator = new SimpleCoordinator();
  const conflicts = await coordinator.detectConflicts();
  
  if (conflicts.length > 0) {
    console.log('⚠️ Conflicts detected:');
    conflicts.forEach(c => {
      console.log(`   ${c.message}`);
    });
    // Maybe ask user if they want to proceed
  }
}