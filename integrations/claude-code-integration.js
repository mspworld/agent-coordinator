/**
 * Claude Code Integration
 * 
 * Integration helper specifically for Claude Code
 * Works with Cursor AI + Claude Code workflow
 */

import SimpleCoordinator from '../coordinator-simple.js';
import { GenericToolIntegration } from './generic-integration.js';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';

/**
 * Detect if Claude Code is running
 */
export function isClaudeCode() {
  // Check environment variables
  if (process.env.CLAUDE_CODE || 
      process.env.CLAUDE_MCP_SERVER ||
      process.env.ANTHROPIC_API_KEY) {
    return true;
  }
  
  // Check for Claude Code directories
  const cwd = process.cwd();
  if (fsSync.existsSync(path.join(cwd, '.claude'))) {
    return true;
  }
  
  // Check process name
  const processName = process.argv[0] || '';
  const scriptName = process.argv[1] || '';
  if (processName.includes('claude') || 
      scriptName.includes('claude-code') ||
      scriptName.includes('claude')) {
    return true;
  }
  
  // Check for Claude Code VSIX installation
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
      return true;
    }
  }
  
  return false;
}

const COORDINATOR_SECTION_HEADER = '## Shared state (Agent Coordinator)';
const COORDINATOR_SECTION_FOOTER = '---';

/**
 * Ensure CLAUDE.md contains the Agent Coordinator section.
 * If file exists, replace or append our section; otherwise create CLAUDE.md.
 */
async function ensureClaudeMdSection(claudeMdPath, contextString) {
  const sectionContent = `${COORDINATOR_SECTION_HEADER}\n\n${contextString}\n\n${COORDINATOR_SECTION_FOOTER}\n`;

  let existing = '';
  try {
    existing = await fs.readFile(claudeMdPath, 'utf8');
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }

  let newContent;
  if (!existing) {
    newContent = `# Project context for Claude Code\n\nThis file is auto-loaded by Claude Code. The section below is updated by Agent Coordinator when you run \`coordinator context inject\`.\n\n${sectionContent}`;
  } else {
    const startMarker = COORDINATOR_SECTION_HEADER;
    const startIdx = existing.indexOf(startMarker);
    if (startIdx === -1) {
      newContent = existing.trimEnd() + '\n\n' + sectionContent;
    } else {
      const afterSection = existing.slice(startIdx);
      const nextH2 = afterSection.indexOf('\n## ', 1);
      const endIdx = nextH2 === -1 ? afterSection.length : nextH2;
      const before = existing.slice(0, startIdx);
      const after = nextH2 === -1 ? '' : existing.slice(startIdx + endIdx);
      newContent = before + sectionContent + after;
    }
  }

  await fs.writeFile(claudeMdPath, newContent, 'utf8');
}

/**
 * Claude Code Integration Helper
 */
export class ClaudeCodeIntegration extends GenericToolIntegration {
  constructor() {
    super('claude-code');
  }
  
  /**
   * Inject context for Claude Code
   *
   * Writes to both:
   * 1. .claude/coordinator-context.txt (for @-reference)
   * 2. CLAUDE.md at project root — Claude Code auto-loads this, so coordinator state
   *    is always in context without manual @-reference.
   */
  async injectContext() {
    const coordinator = new SimpleCoordinator();
    const contextString = await coordinator.generateContextString('claude-code');

    const cwd = process.cwd();
    const claudeDir = path.join(cwd, '.claude');
    const coordinatorDir = path.join(cwd, '.agent-coordinator');
    const claudeMdPath = path.join(cwd, 'CLAUDE.md');

    await fs.mkdir(claudeDir, { recursive: true });
    const contextFile = path.join(claudeDir, 'coordinator-context.txt');
    await fs.writeFile(contextFile, contextString, 'utf8');

    await ensureClaudeMdSection(claudeMdPath, contextString);

    console.log(`✅ Context injected for Claude Code`);
    console.log(`📝 File: ${contextFile}`);
    console.log(`📝 CLAUDE.md updated (auto-loaded by Claude Code)`);
    console.log(`\n💡 Claude Code will see shared state automatically via CLAUDE.md`);
    console.log(`   You can also reference: @coordinator-context.txt`);
    return contextFile;
  }
  
  /**
   * Record decision from Claude Code
   */
  async recordDecision(key, oldValue, newValue, options = {}) {
    return await super.recordDecision('claude-code', key, oldValue, newValue, options);
  }
  
  /**
   * Read state before Claude Code starts
   */
  async readStateBeforeStart() {
    const coordinator = new SimpleCoordinator();
    const state = await coordinator.getState();
    const contextString = await coordinator.generateContextString('claude-code');
    
    console.log('\n📊 Shared State (from other tools):');
    console.log(contextString);
    
    return {
      state,
      contextString,
      coordinator
    };
  }
}

/**
 * Quick helper: Inject context for Claude Code
 */
export async function injectContextForClaudeCode() {
  const integration = new ClaudeCodeIntegration();
  return await integration.injectContext();
}

/**
 * Quick helper: Record Claude Code decision
 */
export async function recordClaudeCodeDecision(key, oldValue, newValue, reason) {
  const integration = new ClaudeCodeIntegration();
  return await integration.recordDecision(key, oldValue, newValue, { reason });
}

// ============================================
// USAGE EXAMPLES
// ============================================

/**
 * Example 1: Before starting Claude Code
 */
export async function exampleBeforeClaudeCode() {
  const integration = new ClaudeCodeIntegration();
  
  // Inject context from Cursor/other tools
  await integration.injectContext();
  
  // Read state
  const { state, contextString } = await integration.readStateBeforeStart();
  
  console.log('✅ Ready for Claude Code');
  console.log('📝 Context available in .claude/coordinator-context.txt');
}

/**
 * Example 2: Claude Code makes decision
 */
export async function exampleClaudeCodeDecision() {
  // Claude Code analyzed codebase and decided to upgrade API
  await recordClaudeCodeDecision(
    'API_VERSION',
    'v1',
    'v2',
    'Breaking changes required for new features'
  );
  
  console.log('✅ Decision recorded - Cursor will see this');
}

/**
 * Example 3: Cursor ↔ Claude Code workflow
 */
export async function exampleCursorClaudeCodeWorkflow() {
  // Step 1: Cursor sets state
  const cursorIntegration = new GenericToolIntegration('cursor');
  await cursorIntegration.recordDecision(
    'AUTH_METHOD',
    'JWT',
    'Sessions',
    { reason: 'Better security' }
  );
  
  // Step 2: Claude Code reads state
  const claudeIntegration = new ClaudeCodeIntegration();
  await claudeIntegration.injectContext();
  const { state } = await claudeIntegration.readStateBeforeStart();
  // Sees: AUTH_METHOD = Sessions (set by cursor)
  
  // Step 3: Claude Code works with context
  // Claude Code builds API knowing AUTH_METHOD = Sessions
  
  // Step 4: Claude Code records decision
  await claudeIntegration.recordDecision(
    'API_VERSION',
    'v1',
    'v2',
    { reason: 'API upgrade' }
  );
  
  // Step 5: Cursor sees Claude Code's work
  const cursorState = await cursorIntegration.getState('API_VERSION');
  // Sees: v2 (set by claude-code)
  
  console.log('✅ Cursor ↔ Claude Code coordination complete');
}
