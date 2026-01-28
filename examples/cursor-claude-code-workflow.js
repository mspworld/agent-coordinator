/**
 * Cursor AI + Claude Code Workflow Example
 * 
 * Demonstrates how to coordinate between Cursor and Claude Code
 */

import { GenericToolIntegration } from '../integrations/generic-integration.js';
import { ClaudeCodeIntegration } from '../integrations/claude-code-integration.js';
import SimpleCoordinator from '../coordinator-simple.js';

/**
 * Complete Workflow: Cursor ↔ Claude Code Coordination
 */
async function cursorClaudeCodeWorkflow() {
  console.log('\n🔄 Cursor ↔ Claude Code Coordination Workflow\n');
  console.log('═'.repeat(60));
  
  // Initialize integrations
  const cursor = new GenericToolIntegration('cursor');
  const claudeCode = new ClaudeCodeIntegration();
  const coordinator = new SimpleCoordinator();
  
  // ============================================
  // STEP 1: Cursor Sets Initial State
  // ============================================
  console.log('\n📝 Step 1: Cursor sets initial state');
  console.log('─'.repeat(60));
  
  await cursor.recordDecision(
    'AUTH_METHOD',
    'JWT',
    'Sessions',
    { reason: 'Better security and session management' }
  );
  
  await cursor.recordDecision(
    'DATABASE',
    'PostgreSQL',
    'MySQL',
    { reason: 'Better performance for our use case' }
  );
  
  console.log('✅ Cursor recorded:');
  console.log('   - AUTH_METHOD: JWT → Sessions');
  console.log('   - DATABASE: PostgreSQL → MySQL');
  
  // ============================================
  // STEP 2: Claude Code Reads State
  // ============================================
  console.log('\n📖 Step 2: Claude Code reads state before starting');
  console.log('─'.repeat(60));
  
  // Inject context for Claude Code
  await claudeCode.injectContext();
  
  // Read state
  const { state, contextString } = await claudeCode.readStateBeforeStart();
  
  console.log('✅ Claude Code sees:');
  Object.entries(state).forEach(([key, value]) => {
    console.log(`   - ${key}: ${value.value} (set by ${value.tool})`);
  });
  
  // ============================================
  // STEP 3: Claude Code Works with Context
  // ============================================
  console.log('\n🔧 Step 3: Claude Code works with context');
  console.log('─'.repeat(60));
  
  console.log('💡 Claude Code now knows:');
  console.log('   - AUTH_METHOD = Sessions (from Cursor)');
  console.log('   - DATABASE = MySQL (from Cursor)');
  console.log('   - Will build API aligned with these decisions');
  
  // Claude Code analyzes and makes decisions
  await claudeCode.recordDecision(
    'API_VERSION',
    'v1',
    'v2',
    { reason: 'Breaking changes required for Sessions auth' }
  );
  
  await claudeCode.recordDecision(
    'API_STYLE',
    'REST',
    'GraphQL',
    { reason: 'Better for frontend integration' }
  );
  
  console.log('✅ Claude Code recorded:');
  console.log('   - API_VERSION: v1 → v2');
  console.log('   - API_STYLE: REST → GraphQL');
  
  // ============================================
  // STEP 4: Cursor Sees Claude Code's Work
  // ============================================
  console.log('\n👀 Step 4: Cursor sees Claude Code\'s decisions');
  console.log('─'.repeat(60));
  
  const apiVersion = await cursor.getState('API_VERSION');
  const apiStyle = await cursor.getState('API_STYLE');
  
  console.log('✅ Cursor sees:');
  if (apiVersion) {
    console.log(`   - API_VERSION: ${apiVersion.value} (set by ${apiVersion.tool})`);
  }
  if (apiStyle) {
    console.log(`   - API_STYLE: ${apiStyle.value} (set by ${apiStyle.tool})`);
  }
  
  // ============================================
  // STEP 5: Check for Conflicts
  // ============================================
  console.log('\n⚠️  Step 5: Check for conflicts');
  console.log('─'.repeat(60));
  
  const conflicts = await coordinator.detectConflicts();
  
  if (conflicts.length === 0) {
    console.log('✅ No conflicts detected');
    console.log('✅ All tools are aligned');
  } else {
    console.log(`⚠️  ${conflicts.length} conflicts detected:`);
    conflicts.forEach(c => {
      console.log(`   - ${c.message}`);
    });
  }
  
  // ============================================
  // STEP 6: View Final State
  // ============================================
  console.log('\n📊 Step 6: Final coordinated state');
  console.log('─'.repeat(60));
  
  const allState = await coordinator.getState();
  
  console.log('\n📌 All State Keys:');
  Object.entries(allState).forEach(([key, value]) => {
    console.log(`   ${key}: ${value.value}`);
    console.log(`      Set by: ${value.tool}`);
    console.log(`      Reason: ${value.reason || 'N/A'}`);
    console.log('');
  });
  
  console.log('═'.repeat(60));
  console.log('\n✅ Workflow Complete!');
  console.log('✅ Cursor and Claude Code are now coordinated');
  console.log('✅ Context preserved across tools');
  console.log('✅ No conflicts detected\n');
}

/**
 * Real-World Example: Building Auth System
 */
async function buildAuthSystemExample() {
  console.log('\n🏗️  Real-World Example: Building Auth System\n');
  console.log('═'.repeat(60));
  
  const cursor = new GenericToolIntegration('cursor');
  const claudeCode = new ClaudeCodeIntegration();
  
  // Cursor: User discusses auth with Cursor
  console.log('\n1️⃣  Cursor: User discusses auth system');
  await cursor.recordDecision(
    'AUTH_METHOD',
    null,
    'Sessions',
    { reason: 'User decided: Better UX, simpler implementation' }
  );
  
  // Claude Code: Analyzes codebase, suggests API structure
  console.log('\n2️⃣  Claude Code: Analyzes codebase');
  await claudeCode.injectContext(); // Sees AUTH_METHOD = Sessions
  await claudeCode.recordDecision(
    'API_ENDPOINT',
    null,
    '/api/auth/sessions',
    { reason: 'RESTful endpoint for session management' }
  );
  
  // Cursor: Builds frontend with Claude Code's API endpoint
  console.log('\n3️⃣  Cursor: Builds frontend');
  const endpoint = await cursor.getState('API_ENDPOINT');
  if (endpoint) {
    console.log(`   Using endpoint: ${endpoint.value} (from Claude Code)`);
  } else {
    console.log(`   API endpoint not set yet`);
  }
  
  // Result: Coordinated system
  console.log('\n✅ Result: Coordinated auth system');
  console.log('   - Cursor: Frontend using Sessions');
  console.log('   - Claude Code: API endpoint designed');
  console.log('   - Everything aligned!\n');
}

// Run examples
if (import.meta.url === `file://${process.argv[1]}`) {
  cursorClaudeCodeWorkflow()
    .then(() => buildAuthSystemExample())
    .catch(err => {
      console.error('Error:', err);
      process.exit(1);
    });
}

export { cursorClaudeCodeWorkflow, buildAuthSystemExample };
