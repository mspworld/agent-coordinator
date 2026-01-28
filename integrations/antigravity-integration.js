/**
 * Antigravity Integration Example
 * 
 * How to integrate SimpleCoordinator with Antigravity
 * 
 * Option 1: Knowledge system integration
 * Option 2: MCP server (if Antigravity supports MCP)
 */

import SimpleCoordinator from '../coordinator-simple.js';
import fs from 'fs/promises';
import path from 'path';

// ============================================
// OPTION 1: Knowledge System Integration
// ============================================

/**
 * Add shared state to Antigravity's Knowledge
 * 
 * Usage: Call this before Antigravity agent starts
 */
export async function addSharedStateToAntigravityKnowledge() {
  const coordinator = new SimpleCoordinator();
  
  // Get current state
  const state = await coordinator.getState();
  const decisions = await coordinator.getDecisions();
  
  // Format for Antigravity Knowledge
  const knowledgeContent = {
    title: 'Shared Project State',
    content: formatStateForKnowledge(state, decisions),
    tags: ['shared-state', 'coordination'],
    source: 'agent-coordinator'
  };
  
  // Write to Antigravity knowledge directory
  // Antigravity stores knowledge in ~/.gemini/antigravity/knowledge/
  const knowledgeDir = path.join(
    process.env.HOME || process.env.USERPROFILE,
    '.gemini',
    'antigravity',
    'knowledge'
  );
  
  await fs.mkdir(knowledgeDir, { recursive: true });
  
  const knowledgeFile = path.join(
    knowledgeDir,
    `shared-state-${Date.now()}.md`
  );
  
  await fs.writeFile(knowledgeFile, formatKnowledgeMarkdown(knowledgeContent), 'utf8');
  
  console.log('✅ Shared state added to Antigravity Knowledge');
  console.log(`📝 Knowledge file: ${knowledgeFile}`);
  
  return knowledgeFile;
}

/**
 * Format state for Antigravity Knowledge
 */
function formatStateForKnowledge(state, decisions) {
  let content = '# Shared Project State\n\n';
  content += 'This knowledge item contains shared state from other AI tools.\n\n';
  
  if (Object.keys(state).length > 0) {
    content += '## Current State\n\n';
    Object.keys(state).forEach(key => {
      const s = state[key];
      content += `### ${key}\n`;
      content += `- **Value:** ${s.value}\n`;
      if (s.previous_value) {
        content += `- **Previous:** ${s.previous_value}\n`;
      }
      content += `- **Set by:** ${s.tool}\n`;
      if (s.reason) {
        content += `- **Reason:** ${s.reason}\n`;
      }
      content += `- **Timestamp:** ${s.timestamp}\n\n`;
    });
  }
  
  if (decisions.length > 0) {
    content += '## Recent Decisions\n\n';
    decisions.slice(-10).forEach(dec => {
      content += `- **${dec.tool}:** ${dec.type} - ${dec.key || 'N/A'}\n`;
      if (dec.reason) {
        content += `  - Reason: ${dec.reason}\n`;
      }
    });
  }
  
  return content;
}

/**
 * Format as Markdown for Antigravity
 */
function formatKnowledgeMarkdown(knowledge) {
  return `# ${knowledge.title}\n\n${knowledge.content}\n\n---\n\nTags: ${knowledge.tags.join(', ')}\nSource: ${knowledge.source}\n`;
}

/**
 * Read shared state before Antigravity agent starts
 * 
 * Usage: Call this at the start of Antigravity agent workflow
 */
export async function readSharedStateBeforeAgentStart() {
  const coordinator = new SimpleCoordinator();
  
  // Get context from other tools
  const contextString = await coordinator.generateContextString('antigravity');
  
  // Get current state
  const state = await coordinator.getState();
  
  console.log('📖 Reading shared state before Antigravity agent starts:');
  console.log(contextString);
  
  // Return context to inject into agent prompt
  return {
    contextString,
    state,
    shouldProceed: true // Can check conflicts here
  };
}

/**
 * When Antigravity agent makes a decision, record it
 */
export async function recordAntigravityDecision(key, oldValue, newValue, reason) {
  const coordinator = new SimpleCoordinator();
  
  // Check for conflicts first
  const conflicts = await coordinator.detectConflicts();
  const existingState = await coordinator.getState(key);
  
  if (existingState && existingState.value !== newValue) {
    console.log(`⚠️ Warning: ${key} is already set to ${existingState.value} by ${existingState.tool}`);
    console.log(`   You're trying to set it to ${newValue}`);
    // Maybe ask user or agent if they want to proceed
  }
  
  await coordinator.declareStateChange(
    'antigravity',
    key,
    oldValue,
    newValue,
    {
      reason: reason || 'Changed by Antigravity agent',
      files: []
    }
  );
  
  console.log(`✅ Decision recorded: ${key} = ${newValue}`);
}

/**
 * Record Antigravity context (artifacts, plans, etc.)
 */
export async function recordAntigravityContext(context) {
  const coordinator = new SimpleCoordinator();
  
  await coordinator.recordContext('antigravity', {
    type: 'antigravity',
    ...context,
    timestamp: new Date().toISOString()
  });
  
  console.log('✅ Antigravity context recorded');
}

// ============================================
// OPTION 2: MCP Server (If Antigravity Supports MCP)
// ============================================

/**
 * MCP Server for Antigravity
 * 
 * Create: antigravity-mcp-server.js
 * Configure in Antigravity MCP settings
 */

export const antigravityMCPServer = {
  name: 'agent-coordinator',
  version: '0.1.0',
  
  // Expose shared state as resource
  resources: {
    list: async () => {
      return [
        {
          uri: 'agent-coordinator://state',
          name: 'Shared State',
          description: 'Current shared state from all tools',
          mimeType: 'application/json'
        }
      ];
    },
    
    read: async (uri) => {
      if (uri === 'agent-coordinator://state') {
        const coordinator = new SimpleCoordinator();
        const state = await coordinator.getState();
        return {
          contents: [{
            uri: uri,
            mimeType: 'application/json',
            text: JSON.stringify(state, null, 2)
          }]
        };
      }
    }
  },
  
  // Expose tools for recording decisions
  tools: {
    list: async () => {
      return [
        {
          name: 'declare_state_change',
          description: 'Declare a state change (e.g., AUTH_METHOD changed)',
          inputSchema: {
            type: 'object',
            properties: {
              key: { type: 'string' },
              oldValue: { type: 'string' },
              newValue: { type: 'string' },
              reason: { type: 'string' }
            },
            required: ['key', 'oldValue', 'newValue']
          }
        },
        {
          name: 'get_shared_state',
          description: 'Get current shared state from other tools',
          inputSchema: {
            type: 'object',
            properties: {
              key: { type: 'string' }
            }
          }
        },
        {
          name: 'check_conflicts',
          description: 'Check for conflicts with other tools',
          inputSchema: {
            type: 'object',
            properties: {}
          }
        }
      ];
    },
    
    call: async (name, args) => {
      const coordinator = new SimpleCoordinator();
      
      if (name === 'declare_state_change') {
        await coordinator.declareStateChange(
          'antigravity',
          args.key,
          args.oldValue,
          args.newValue,
          { reason: args.reason }
        );
        return {
          content: [{
            type: 'text',
            text: `State change recorded: ${args.key} = ${args.newValue}`
          }]
        };
      }
      
      if (name === 'get_shared_state') {
        const state = args.key 
          ? await coordinator.getState(args.key)
          : await coordinator.getState();
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(state, null, 2)
          }]
        };
      }
      
      if (name === 'check_conflicts') {
        const conflicts = await coordinator.detectConflicts();
        return {
          content: [{
            type: 'text',
            text: conflicts.length === 0
              ? 'No conflicts detected'
              : `Found ${conflicts.length} conflicts:\n${conflicts.map(c => c.message).join('\n')}`
          }]
        };
      }
    }
  }
};

// ============================================
// USAGE EXAMPLES
// ============================================

/**
 * Example 1: Before Antigravity agent starts
 */
export async function exampleBeforeAntigravityAgentStart() {
  // Read shared state
  const { contextString, state } = await readSharedStateBeforeAgentStart();
  
  // Inject into Antigravity agent prompt
  // Antigravity will see what Cursor did
  console.log('Context ready for Antigravity agent');
  console.log(contextString);
}

/**
 * Example 2: When Antigravity agent changes API version
 */
export async function exampleAgentChangesAPI() {
  // Check current state first
  const coordinator = new SimpleCoordinator();
  const currentState = await coordinator.getState('API_VERSION');
  
  if (currentState) {
    console.log(`Current API_VERSION: ${currentState.value} (set by ${currentState.tool})`);
  }
  
  // Agent decides to change API version
  await recordAntigravityDecision(
    'API_VERSION',
    'v1',
    'v2',
    'Breaking changes required for new features'
  );
}

/**
 * Example 3: Add shared state to Antigravity Knowledge
 */
export async function exampleAddToKnowledge() {
  // Add shared state to Antigravity's knowledge base
  const knowledgeFile = await addSharedStateToAntigravityKnowledge();
  
  // Antigravity agents can now reference this knowledge
  console.log(`Knowledge added: ${knowledgeFile}`);
}