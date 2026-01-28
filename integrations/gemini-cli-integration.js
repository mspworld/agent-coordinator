/**
 * Gemini CLI Integration
 * 
 * Integration helper specifically for Gemini CLI
 * Works with all tool combinations including Gemini CLI
 */

import SimpleCoordinator from '../coordinator-simple.js';
import { GenericToolIntegration } from './generic-integration.js';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';

/**
 * Detect if Gemini CLI is running
 */
export function isGeminiCLI() {
  // Check environment variables
  if (process.env.GEMINI_CLI || 
      process.env.GOOGLE_GEMINI_API_KEY ||
      process.env.GEMINI_API_KEY) {
    return true;
  }
  
  // Check for Gemini CLI directories
  const cwd = process.cwd();
  if (fsSync.existsSync(path.join(cwd, '.gemini'))) {
    return true;
  }
  
  // Check for Gemini CLI installation
  if (fsSync.existsSync(path.join(cwd, 'node_modules', '@google', 'gemini-cli')) ||
      fsSync.existsSync(path.join(cwd, 'node_modules', 'gemini-cli'))) {
    return true;
  }
  
  // Check process name
  const processName = process.argv[0] || '';
  const scriptName = process.argv[1] || '';
  if (processName.includes('gemini') || 
      scriptName.includes('gemini-cli') ||
      scriptName.includes('gemini')) {
    return true;
  }
  
  return false;
}

/**
 * Gemini CLI Integration Helper
 */
export class GeminiCLIIntegration extends GenericToolIntegration {
  constructor() {
    super('gemini-cli');
  }
  
  /**
   * Inject context for Gemini CLI
   * 
   * Gemini CLI can read from:
   * 1. .gemini/coordinator-context.txt (if .gemini exists)
   * 2. .agent-coordinator/context.txt (generic)
   */
  async injectContext() {
    const coordinator = new SimpleCoordinator();
    const contextString = await coordinator.generateContextString('gemini-cli');
    
    const cwd = process.cwd();
    const geminiDir = path.join(cwd, '.gemini');
    const coordinatorDir = path.join(cwd, '.agent-coordinator');
    
    // Try .gemini directory first (Gemini CLI specific)
    if (fsSync.existsSync(geminiDir) || true) { // Create if doesn't exist
      await fs.mkdir(geminiDir, { recursive: true });
      const contextFile = path.join(geminiDir, 'coordinator-context.txt');
      await fs.writeFile(contextFile, contextString, 'utf8');
      console.log(`✅ Context injected for Gemini CLI`);
      console.log(`📝 File: ${contextFile}`);
      console.log(`\n💡 In Gemini CLI, reference this file:`);
      console.log(`   @coordinator-context.txt`);
      return contextFile;
    }
    
    // Fallback to generic location
    await fs.mkdir(coordinatorDir, { recursive: true });
    const contextFile = path.join(coordinatorDir, 'context.txt');
    await fs.writeFile(contextFile, contextString, 'utf8');
    console.log(`✅ Context injected for Gemini CLI`);
    console.log(`📝 File: ${contextFile}`);
    return contextFile;
  }
  
  /**
   * Record decision from Gemini CLI
   */
  async recordDecision(key, oldValue, newValue, options = {}) {
    return await super.recordDecision('gemini-cli', key, oldValue, newValue, options);
  }
  
  /**
   * Read state before Gemini CLI starts
   */
  async readStateBeforeStart() {
    const coordinator = new SimpleCoordinator();
    const state = await coordinator.getState();
    const contextString = await coordinator.generateContextString('gemini-cli');
    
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
 * Quick helper: Inject context for Gemini CLI
 */
export async function injectContextForGeminiCLI() {
  const integration = new GeminiCLIIntegration();
  return await integration.injectContext();
}

/**
 * Quick helper: Record Gemini CLI decision
 */
export async function recordGeminiCLIDecision(key, oldValue, newValue, reason) {
  const integration = new GeminiCLIIntegration();
  return await integration.recordDecision(key, oldValue, newValue, { reason });
}
