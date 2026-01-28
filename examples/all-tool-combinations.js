/**
 * All Tool Combinations Example
 * 
 * Demonstrates coordination between ALL possible tool combinations
 * No limitations - works with any combination
 */

import { GenericToolIntegration } from '../integrations/generic-integration.js';
import { ClaudeCodeIntegration } from '../integrations/claude-code-integration.js';
import { GeminiCLIIntegration } from '../integrations/gemini-cli-integration.js';
import SimpleCoordinator from '../coordinator-simple.js';

/**
 * Example: Cursor + Claude Code + Antigravity + Gemini CLI
 * All 4 tools coordinating together
 */
async function allToolsTogether() {
  console.log('\n🔄 All Tools Together: Cursor + Claude Code + Antigravity + Gemini CLI\n');
  console.log('═'.repeat(60));
  
  // Initialize all tools
  const cursor = new GenericToolIntegration('cursor');
  const claudeCode = new ClaudeCodeIntegration();
  const antigravity = new GenericToolIntegration('antigravity');
  const geminiCLI = new GeminiCLIIntegration();
  
  // Step 1: Cursor sets initial state
  console.log('\n📝 Step 1: Cursor sets initial state');
  await cursor.recordDecision('AUTH_METHOD', 'JWT', 'Sessions', {
    reason: 'Better security'
  });
  
  // Step 2: Claude Code reads and adds to it
  console.log('\n📝 Step 2: Claude Code reads state and adds decision');
  await claudeCode.injectContext(); // Sees Cursor's state
  await claudeCode.recordDecision('API_VERSION', 'v1', 'v2', {
    reason: 'API upgrade'
  });
  
  // Step 3: Antigravity reads and adds to it
  console.log('\n📝 Step 3: Antigravity reads state and adds decision');
  const antigravityState = await antigravity.getState('AUTH_METHOD');
  console.log(`   Antigravity sees: AUTH_METHOD = ${antigravityState.value} (from cursor)`);
  await antigravity.recordDecision('DATABASE', 'PostgreSQL', 'MySQL', {
    reason: 'Better performance'
  });
  
  // Step 4: Gemini CLI reads and adds to it
  console.log('\n📝 Step 4: Gemini CLI reads state and adds decision');
  await geminiCLI.injectContext(); // Sees all previous state
  await geminiCLI.recordDecision('FRAMEWORK', 'React', 'Vue', {
    reason: 'Better DX'
  });
  
  // Step 5: All tools see each other's work
  console.log('\n👀 Step 5: All tools see each other\'s work');
  const coordinator = new SimpleCoordinator();
  const allState = await coordinator.getState();
  
  console.log('\n📌 Final Coordinated State:');
  Object.entries(allState).forEach(([key, value]) => {
    console.log(`   ${key}: ${value.value} (set by ${value.tool})`);
  });
  
  // Check conflicts
  const conflicts = await coordinator.detectConflicts();
  console.log(`\n⚠️  Conflicts: ${conflicts.length}`);
  
  console.log('\n✅ All 4 tools coordinated successfully!\n');
}

/**
 * Example: Cursor + Claude Code
 */
async function cursorClaudeCode() {
  console.log('\n🔄 Cursor + Claude Code\n');
  
  const cursor = new GenericToolIntegration('cursor');
  const claudeCode = new ClaudeCodeIntegration();
  
  await cursor.recordDecision('AUTH_METHOD', 'JWT', 'Sessions');
  await claudeCode.injectContext();
  await claudeCode.recordDecision('API_VERSION', 'v1', 'v2');
  
  console.log('✅ Cursor ↔ Claude Code coordination complete\n');
}

/**
 * Example: Antigravity + Claude Code
 */
async function antigravityClaudeCode() {
  console.log('\n🔄 Antigravity + Claude Code\n');
  
  const antigravity = new GenericToolIntegration('antigravity');
  const claudeCode = new ClaudeCodeIntegration();
  
  await antigravity.recordDecision('DATABASE', 'PostgreSQL', 'MySQL');
  await claudeCode.injectContext();
  await claudeCode.recordDecision('API_STYLE', 'REST', 'GraphQL');
  
  console.log('✅ Antigravity ↔ Claude Code coordination complete\n');
}

/**
 * Example: Gemini CLI + Claude Code
 */
async function geminiCLIClaudeCode() {
  console.log('\n🔄 Gemini CLI + Claude Code\n');
  
  const geminiCLI = new GeminiCLIIntegration();
  const claudeCode = new ClaudeCodeIntegration();
  
  await geminiCLI.recordDecision('FRAMEWORK', 'React', 'Vue');
  await claudeCode.injectContext();
  await claudeCode.recordDecision('BUILD_TOOL', 'Webpack', 'Vite');
  
  console.log('✅ Gemini CLI ↔ Claude Code coordination complete\n');
}

/**
 * Example: Cursor + Antigravity + Gemini CLI
 */
async function cursorAntigravityGeminiCLI() {
  console.log('\n🔄 Cursor + Antigravity + Gemini CLI\n');
  
  const cursor = new GenericToolIntegration('cursor');
  const antigravity = new GenericToolIntegration('antigravity');
  const geminiCLI = new GeminiCLIIntegration();
  
  await cursor.recordDecision('AUTH_METHOD', 'JWT', 'Sessions');
  await antigravity.recordDecision('API_VERSION', 'v1', 'v2');
  await geminiCLI.injectContext(); // Sees both Cursor and Antigravity
  await geminiCLI.recordDecision('FRAMEWORK', 'React', 'Vue');
  
  console.log('✅ Cursor ↔ Antigravity ↔ Gemini CLI coordination complete\n');
}

/**
 * Example: Any Custom Tool Combination
 */
async function customToolCombination() {
  console.log('\n🔄 Custom Tool Combination\n');
  
  // Any tool names work!
  const tool1 = new GenericToolIntegration('my-custom-tool-1');
  const tool2 = new GenericToolIntegration('my-custom-tool-2');
  const tool3 = new GenericToolIntegration('another-tool');
  
  await tool1.recordDecision('FEATURE_FLAG', 'off', 'on');
  await tool2.recordDecision('CONFIG_VALUE', 'old', 'new');
  await tool3.injectContext(); // Sees tool1 and tool2
  
  console.log('✅ Custom tools coordination complete\n');
}

// Run all examples
if (import.meta.url === `file://${process.argv[1]}`) {
  (async () => {
    await cursorClaudeCode();
    await antigravityClaudeCode();
    await geminiCLIClaudeCode();
    await cursorAntigravityGeminiCLI();
    await customToolCombination();
    await allToolsTogether();
  })().catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
}

export { 
  allToolsTogether,
  cursorClaudeCode,
  antigravityClaudeCode,
  geminiCLIClaudeCode,
  cursorAntigravityGeminiCLI,
  customToolCombination
};
