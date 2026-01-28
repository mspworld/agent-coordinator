/**
 * Generic Integration Helper
 * 
 * Works with ANY AI coding tool dynamically
 * No hardcoded tool names - fully dynamic
 */

import SimpleCoordinator from '../coordinator-simple.js';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';

/**
 * Detect current tool automatically
 * 
 * Tries to detect which tool is running based on environment
 */
export function detectCurrentTool() {
  // Check environment variables
  if (process.env.CURSOR_AGENT_ID || process.env.CURSOR_WORKTREE_ID) {
    return 'cursor';
  }
  
  if (process.env.ANTIGRAVITY_AGENT_ID || process.env.GEMINI_AGENT_ID) {
    return 'antigravity';
  }
  
  if (process.env.GITHUB_COPILOT) {
    return 'github-copilot';
  }
  
  if (process.env.AIDER) {
    return 'aider';
  }
  
  // Check for Claude Code
  if (process.env.CLAUDE_CODE || 
      process.env.CLAUDE_MCP_SERVER ||
      process.env.ANTHROPIC_API_KEY) {
    return 'claude-code';
  }
  
  // Check for Gemini CLI
  if (process.env.GEMINI_CLI || 
      process.env.GOOGLE_GEMINI_API_KEY ||
      process.env.GEMINI_API_KEY) {
    return 'gemini-cli';
  }
  
  // Check for tool-specific files/directories
  const cwd = process.cwd();
  try {
    if (fsSync.existsSync(path.join(cwd, '.cursor'))) {
      return 'cursor';
    }
    if (fsSync.existsSync(path.join(cwd, '.antigravity'))) {
      return 'antigravity';
    }
    if (fsSync.existsSync(path.join(cwd, '.claude'))) {
      return 'claude-code';
    }
    
    // Check for Gemini CLI
    if (fsSync.existsSync(path.join(cwd, 'node_modules', '@google', 'gemini-cli')) ||
        fsSync.existsSync(path.join(cwd, 'node_modules', 'gemini-cli'))) {
      return 'gemini-cli';
    }
    
    // Check for Claude Code installation
    const homeDir = process.env.HOME || process.env.USERPROFILE;
    if (homeDir) {
      const claudeCodePath = path.join(
        homeDir, 
        '.claude', 
        'local', 
        'node_modules', 
        '@anthropic-ai', 
        'claude-code'
      );
      if (fsSync.existsSync(claudeCodePath)) {
        return 'claude-code';
      }
    }
  } catch (e) {
    // Ignore
  }
  
  // Check process/script name for Claude Code
  const processName = process.argv[0] || '';
  const scriptName = process.argv[1] || '';
  if (processName.includes('claude') || 
      scriptName.includes('claude-code') ||
      scriptName.includes('claude')) {
    return 'claude-code';
  }
  
  // Check process/script name for Gemini CLI
  if (processName.includes('gemini') || 
      scriptName.includes('gemini-cli') ||
      scriptName.includes('gemini')) {
    return 'gemini-cli';
  }
  
  // Default: use process name or prompt user
  return processName.toLowerCase().replace(/[^a-z0-9]/g, '-');
}

/**
 * Generic: Inject context before agent starts
 * 
 * Works with ANY tool - tool name is detected or passed
 */
export async function injectContextBeforeAgentStart(toolName = null) {
  const coordinator = new SimpleCoordinator();
  const tool = toolName || detectCurrentTool();
  
  // Get context from other tools
  const contextString = await coordinator.generateContextString(tool);
  
  // Write to tool-specific location (if tool-specific directory exists)
  const toolDir = getToolDirectory(tool);
  if (toolDir) {
    const contextFile = path.join(toolDir, 'agent-context.txt');
    await fs.mkdir(toolDir, { recursive: true });
    await fs.writeFile(contextFile, contextString, 'utf8');
    console.log(`✅ Context injected for ${tool}`);
    console.log(`📝 Context file: ${contextFile}`);
  } else {
    // Generic location
    const contextFile = path.join(process.cwd(), '.agent-coordinator', 'context.txt');
    await fs.writeFile(contextFile, contextString, 'utf8');
    console.log(`✅ Context injected for ${tool}`);
  }
  
  return contextString;
}

/**
 * Generic: Record decision
 * 
 * Works with ANY tool - tool name is detected or passed
 */
export async function recordDecision(toolName, key, oldValue, newValue, options = {}) {
  const coordinator = new SimpleCoordinator();
  const tool = toolName || detectCurrentTool();
  
  await coordinator.declareStateChange(
    tool,
    key,
    oldValue,
    newValue,
    {
      reason: options.reason || `Changed by ${tool} agent`,
      files: options.files || [],
      setBy: options.setBy,
      expectedVersion: options.expectedVersion
    }
  );
  
  console.log(`✅ Decision recorded by ${tool}: ${key} = ${newValue}`);
}

/**
 * Generic: Record context
 * 
 * Works with ANY tool - tool name is detected or passed
 */
export async function recordContext(toolName, context) {
  const coordinator = new SimpleCoordinator();
  const tool = toolName || detectCurrentTool();
  
  await coordinator.recordContext(tool, {
    ...context,
    tool: tool,
    timestamp: new Date().toISOString()
  });
  
  console.log(`✅ Context recorded for ${tool}`);
}

/**
 * Generic: Read shared state before agent starts
 * 
 * Works with ANY tool - tool name is detected or passed
 */
export async function readSharedStateBeforeStart(toolName = null) {
  const coordinator = new SimpleCoordinator();
  const tool = toolName || detectCurrentTool();
  
  // Get context from other tools
  const contextString = await coordinator.generateContextString(tool);
  
  // Get current state
  const state = await coordinator.getState();
  
  console.log(`📖 Reading shared state for ${tool}:`);
  console.log(contextString);
  
  return {
    tool,
    contextString,
    state,
    coordinator
  };
}

/**
 * Generic: Check for conflicts
 * 
 * Works with ANY tool
 */
export async function checkConflicts() {
  const coordinator = new SimpleCoordinator();
  const conflicts = await coordinator.detectConflicts();
  
  if (conflicts.length === 0) {
    console.log('✅ No conflicts detected');
    return { hasConflicts: false, conflicts: [] };
  }
  
  console.log(`⚠️  ${conflicts.length} conflicts detected:`);
  conflicts.forEach(c => {
    console.log(`   ${c.severity.toUpperCase()}: ${c.message}`);
  });
  
  return { hasConflicts: true, conflicts };
}

/**
 * Get tool-specific directory (if exists)
 */
function getToolDirectory(tool) {
  const cwd = process.cwd();
  const toolDirs = {
    'cursor': path.join(cwd, '.cursor'),
    'antigravity': path.join(cwd, '.antigravity'),
    'github-copilot': path.join(cwd, '.github', 'copilot'),
    'aider': path.join(cwd, '.aider'),
    'claude-code': path.join(cwd, '.claude'),
    'gemini-cli': path.join(cwd, '.gemini')
  };
  
  const toolDir = toolDirs[tool];
  if (toolDir) {
    try {
      if (fsSync.existsSync(toolDir)) {
        return toolDir;
      }
    } catch (e) {
      // Ignore
    }
  }
  
  return null;
}

/**
 * Generic integration wrapper
 * 
 * Use this for ANY tool - automatically detects tool or accepts tool name
 */
export class GenericToolIntegration {
  constructor(toolName = null) {
    this.tool = toolName || detectCurrentTool();
    this.coordinator = new SimpleCoordinator();
  }
  
  /**
   * Get tool name
   */
  getToolName() {
    return this.tool;
  }
  
  /**
   * Inject context before agent starts
   */
  async injectContext() {
    return await injectContextBeforeAgentStart(this.tool);
  }
  
  /**
   * Record decision
   */
  async recordDecision(key, oldValue, newValue, options = {}) {
    return await recordDecision(this.tool, key, oldValue, newValue, options);
  }
  
  /**
   * Record context
   */
  async recordContext(context) {
    return await recordContext(this.tool, context);
  }
  
  /**
   * Read shared state
   */
  async readSharedState() {
    return await readSharedStateBeforeStart(this.tool);
  }
  
  /**
   * Check conflicts
   */
  async checkConflicts() {
    return await checkConflicts();
  }
  
  /**
   * Get state
   */
  async getState(key = null) {
    return await this.coordinator.getState(key);
  }
  
  /**
   * Generate context string
   */
  async generateContextString() {
    return await this.coordinator.generateContextString(this.tool);
  }
}

// ============================================
// USAGE EXAMPLES (Works with ANY tool)
// ============================================

/**
 * Example 1: Auto-detect tool
 */
export async function exampleAutoDetect() {
  // Automatically detects which tool is running
  const integration = new GenericToolIntegration();
  
  console.log(`Detected tool: ${integration.getToolName()}`);
  
  // Inject context
  await integration.injectContext();
  
  // Record decision
  await integration.recordDecision('AUTH_METHOD', 'JWT', 'Sessions', {
    reason: 'Better security'
  });
}

/**
 * Example 2: Specify tool explicitly
 */
export async function exampleExplicitTool() {
  // Specify tool name explicitly
  const integration = new GenericToolIntegration('my-custom-tool');
  
  // Works the same way
  await integration.injectContext();
  await integration.recordDecision('API_VERSION', 'v1', 'v2');
}

/**
 * Example 3: Use with any tool name
 */
export async function exampleAnyTool() {
  // Works with any tool name
  const tools = ['cursor', 'antigravity', 'github-copilot', 'aider', 'my-tool'];
  
  for (const toolName of tools) {
    const integration = new GenericToolIntegration(toolName);
    const context = await integration.generateContextString();
    console.log(`Context for ${toolName}:`, context);
  }
}

/**
 * Example 4: Generic helper functions
 */
export async function exampleGenericHelpers() {
  // Use generic helpers - tool is auto-detected
  await injectContextBeforeAgentStart(); // Auto-detects tool
  await recordDecision(null, 'AUTH_METHOD', 'JWT', 'Sessions'); // Auto-detects tool
  await checkConflicts(); // Works with any tool
}