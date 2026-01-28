/**
 * Test script for SimpleCoordinator
 * Tests cross-tool coordination (works with ANY tools)
 * 
 * This test uses 'cursor' and 'antigravity' as examples,
 * but the coordinator works with ANY tool names
 */

import SimpleCoordinator from './coordinator-simple.js';
import fs from 'fs/promises';
import path from 'path';

async function testCrossToolCoordination() {
  console.log('🧪 Testing SimpleCoordinator - Cross-Tool Coordination\n');
  console.log('='.repeat(60));

  // Use test directory
  const testDir = path.join(process.cwd(), '.test-coordinator');
  const coordinator = new SimpleCoordinator(testDir);

  try {
    // Test 1: Tool A declares state change
    console.log('\n📋 Test 1: Tool A declares state change');
    console.log('-'.repeat(60));
    console.log('Note: Using "tool-a" and "tool-b" as examples - works with ANY tool names');
    
    await coordinator.declareStateChange(
      'tool-a', // Any tool name works
      'AUTH_METHOD',
      'JWT',
      'Sessions',
      {
        reason: 'Better security and session management',
        files: ['src/auth/sessions.ts', 'src/auth/jwt.ts']
      }
    );

    const state = await coordinator.getState('AUTH_METHOD');
    console.log('✅ Tool A declared: AUTH_METHOD = Sessions');
    console.log(`   Set by: ${state.set_by}`);
    console.log(`   Reason: ${state.reason}`);

    // Test 2: Tool B reads state before starting
    console.log('\n📋 Test 2: Tool B reads state before starting');
    console.log('-'.repeat(60));

    const toolBState = await coordinator.getState('AUTH_METHOD');
    console.log('📖 Tool B reads shared state:');
    console.log(`   AUTH_METHOD: ${toolBState.value}`);
    console.log(`   Set by: ${toolBState.tool}`);
    console.log(`   Reason: ${toolBState.reason}`);

    if (toolBState.value === 'Sessions') {
      console.log('✅ Tool B sees Tool A\'s decision');
    } else {
      console.log('❌ Tool B did not see Tool A\'s decision');
    }

    // Test 3: Tool B generates context string
    console.log('\n📋 Test 3: Tool B generates context string');
    console.log('-'.repeat(60));

    const contextString = await coordinator.generateContextString('tool-b');
    console.log('💬 Context string for Tool B:');
    console.log(contextString);

    // Test 4: Tool B records context
    console.log('\n📋 Test 4: Tool B records context');
    console.log('-'.repeat(60));

    await coordinator.recordContext('tool-b', {
      type: 'decision',
      message: 'Building login UI',
      decision: 'Using Sessions (from shared state)',
      reasoning: 'Shared state indicates AUTH_METHOD is Sessions, building UI accordingly'
    });

    console.log('✅ Tool B recorded context');

    // Test 5: Tool A gets Tool B's context
    console.log('\n📋 Test 5: Tool A gets Tool B\'s context');
    console.log('-'.repeat(60));

    const toolAContext = await coordinator.getContext('tool-b');
    console.log(`📖 Tool A sees ${toolAContext.length} context entries from Tool B`);
    if (toolAContext.length > 0) {
      console.log(`   Latest: ${toolAContext[toolAContext.length - 1].decision}`);
    }

    // Test 6: Check for conflicts
    console.log('\n📋 Test 6: Check for conflicts');
    console.log('-'.repeat(60));

    const conflicts = await coordinator.detectConflicts();
    if (conflicts.length === 0) {
      console.log('✅ No conflicts detected');
    } else {
      console.log(`⚠️  ${conflicts.length} conflicts detected:`);
      conflicts.forEach(c => {
        console.log(`   ${c.severity.toUpperCase()}: ${c.message}`);
      });
    }

    // Test 7: Simulate conflict (Tool B tries to change AUTH_METHOD)
    console.log('\n📋 Test 7: Simulate conflict (Tool B tries to change AUTH_METHOD)');
    console.log('-'.repeat(60));

    await coordinator.declareStateChange(
      'tool-b', // Any tool can cause conflicts
      'AUTH_METHOD',
      'Sessions',
      'OAuth',
      { reason: 'OAuth is better' }
    );

    const conflictsAfter = await coordinator.detectConflicts();
    if (conflictsAfter.length > 0) {
      console.log(`⚠️  Conflict detected: ${conflictsAfter[0].message}`);
      console.log(`   Tools: ${conflictsAfter[0].tools.join(', ')}`);
      console.log(`   Values: ${conflictsAfter[0].values.map(v => v.value).join(', ')}`);
    } else {
      console.log('❌ Conflict not detected (this is a bug)');
    }

    // Test 8: Get all decisions
    console.log('\n📋 Test 8: Get all decisions');
    console.log('-'.repeat(60));

    const allDecisions = await coordinator.getDecisions();
    console.log(`Total decisions: ${allDecisions.length}`);
    allDecisions.forEach(dec => {
      console.log(`  - ${dec.tool}: ${dec.type} - ${dec.key} = ${dec.new_value}`);
    });

    // Test 9: CAS (expectedVersion) - v1.2
    console.log('\n📋 Test 9: CAS (expectedVersion)');
    console.log('-'.repeat(60));
    await coordinator.declareStateChange('tool-a', 'CAS_KEY', '', 'v1', {});
    const casState = await coordinator.getState('CAS_KEY');
    await coordinator.declareStateChange('tool-a', 'CAS_KEY', 'v1', 'v2', { expectedVersion: casState.version });
    const casState2 = await coordinator.getState('CAS_KEY');
    if (casState2.value === 'v2' && casState2.version === 2) {
      console.log('✅ CAS: expectedVersion accepted, version 2');
    } else {
      throw new Error(`CAS failed: got ${JSON.stringify(casState2)}`);
    }
    let casRejected = false;
    try {
      await coordinator.declareStateChange('tool-b', 'CAS_KEY', 'v2', 'v3', { expectedVersion: 99 });
    } catch (e) {
      if (e.message.includes('Stale write')) {
        casRejected = true;
        console.log('✅ CAS: stale expectedVersion rejected');
      } else throw e;
    }
    if (!casRejected) throw new Error('CAS should have rejected stale expectedVersion');

    // Test 10: In-memory cache - v1.8
    console.log('\n📋 Test 10: In-memory state cache');
    console.log('-'.repeat(60));
    const load1 = await coordinator.loadState();
    const load2 = await coordinator.loadState();
    if (load1 === load2) {
      console.log('✅ Cache: second loadState() returns same reference');
    } else {
      throw new Error('Cache: expected same reference on second load');
    }
    if (typeof coordinator.invalidateStateCache === 'function') {
      coordinator.invalidateStateCache();
      const load3 = await coordinator.loadState();
      if (load3 !== load1) {
        console.log('✅ Cache: invalidateStateCache() forces reload');
      } else {
        console.log('⚠️  Cache: invalidate may not have cleared (same ref after reload)');
      }
    }

    // Test 11: Semantic search - v1.9
    console.log('\n📋 Test 11: Semantic search');
    console.log('-'.repeat(60));
    const searchResult = await coordinator.searchContext('AUTH', { type: 'state', limit: 5 });
    if (searchResult.results.length >= 1 && searchResult.results[0].key === 'AUTH_METHOD') {
      console.log('✅ Search: searchContext("AUTH", { type: "state" }) found AUTH_METHOD');
    } else {
      console.log('⚠️  Search: got', searchResult.results.length, 'results');
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ All cross-tool coordination tests completed!\n');

  } catch (error) {
    console.error('❌ Test failed:', error);
    throw error;
  } finally {
    // Cleanup
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch (e) {
      // Ignore cleanup errors
    }
  }
}

// Run tests
testCrossToolCoordination().catch(error => {
  console.error('❌ Test suite failed:', error);
  process.exit(1);
});