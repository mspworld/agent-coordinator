/**
 * Example: Parallel Development with Task Splitting
 * 
 * Demonstrates how to split tasks between multiple agents
 * and coordinate their work using the coordinator
 */

import CoordinatorWithTasks from '../coordinator-with-tasks.js';

async function parallelDevelopmentExample() {
  console.log('🚀 Parallel Development Example\n');
  console.log('='.repeat(60));

  const coordinator = new CoordinatorWithTasks();

  try {
    // ============================================
    // STEP 1: Plan with Cursor
    // ============================================
    console.log('\n📋 STEP 1: Plan Application with Cursor');
    console.log('-'.repeat(60));

    // You discuss with Cursor, make application-wide decisions
    await coordinator.declareStateChange('cursor', 'APP_NAME', null, 'E-commerce App', {
      reason: 'Application name'
    });

    await coordinator.declareStateChange('cursor', 'TECH_STACK', null, 'React + Node.js', {
      reason: 'Tech stack decision'
    });

    await coordinator.declareStateChange('cursor', 'DATABASE', null, 'PostgreSQL', {
      reason: 'Database choice'
    });

    console.log('✅ Application state declared:');
    console.log('   APP_NAME: E-commerce App');
    console.log('   TECH_STACK: React + Node.js');
    console.log('   DATABASE: PostgreSQL');

    // ============================================
    // STEP 2: Split Tasks
    // ============================================
    console.log('\n📋 STEP 2: Split Tasks Between Agents');
    console.log('-'.repeat(60));

    // Assign Backend task to Agent A
    await coordinator.assignTask(
      'backend-agent',
      'Backend API',
      ['src/api/', 'src/models/', 'src/db/'],
      ['DATABASE', 'TECH_STACK']
    );

    // Assign Frontend task to Agent B
    await coordinator.assignTask(
      'frontend-agent',
      'Frontend UI',
      ['src/components/', 'src/pages/', 'src/styles/'],
      ['TECH_STACK']
    );

    console.log('✅ Tasks assigned:');
    console.log('   Backend API → backend-agent');
    console.log('   Frontend UI → frontend-agent');

    // ============================================
    // STEP 3: Check Dependencies
    // ============================================
    console.log('\n📋 STEP 3: Check Task Dependencies');
    console.log('-'.repeat(60));

    const backendDeps = await coordinator.checkTaskDependencies('backend-agent');
    console.log('Backend Agent Dependencies:');
    if (backendDeps.canProceed) {
      console.log('   ✅ All dependencies satisfied');
      backendDeps.satisfied.forEach(dep => {
        console.log(`      ${dep.dependency}: ${dep.value} (set by ${dep.set_by})`);
      });
    } else {
      console.log('   ⏳ Waiting for dependencies:');
      backendDeps.blockers.forEach(blocker => {
        console.log(`      ${blocker.dependency}: ${blocker.reason}`);
      });
    }

    const frontendDeps = await coordinator.checkTaskDependencies('frontend-agent');
    console.log('\nFrontend Agent Dependencies:');
    if (frontendDeps.canProceed) {
      console.log('   ✅ All dependencies satisfied');
      frontendDeps.satisfied.forEach(dep => {
        console.log(`      ${dep.dependency}: ${dep.value} (set by ${dep.set_by})`);
      });
    }

    // ============================================
    // STEP 4: Agents Work in Parallel
    // ============================================
    console.log('\n📋 STEP 4: Agents Work in Parallel');
    console.log('-'.repeat(60));

    // Backend Agent starts
    await coordinator.startTask('backend-agent', 'Backend API');
    console.log('✅ Backend Agent started');

    // Backend Agent makes decisions
    await coordinator.declareStateChange('backend-agent', 'API_VERSION', null, 'v1', {
      reason: 'Initial API version'
    });

    await coordinator.declareStateChange('backend-agent', 'AUTH_METHOD', null, 'JWT', {
      reason: 'JWT for API authentication'
    });

    await coordinator.declareStateChange('backend-agent', 'API_BASE_URL', null, '/api/v1', {
      reason: 'API base URL'
    });

    console.log('✅ Backend Agent decisions:');
    console.log('   API_VERSION: v1');
    console.log('   AUTH_METHOD: JWT');
    console.log('   API_BASE_URL: /api/v1');

    // Frontend Agent starts (in parallel)
    await coordinator.startTask('frontend-agent', 'Frontend UI');
    console.log('\n✅ Frontend Agent started (in parallel)');

    // Frontend Agent reads what Backend decided
    const authMethod = await coordinator.getState('AUTH_METHOD');
    const apiUrl = await coordinator.getState('API_BASE_URL');

    console.log('📖 Frontend Agent reads Backend decisions:');
    console.log(`   AUTH_METHOD: ${authMethod.value} (set by ${authMethod.tool})`);
    console.log(`   API_BASE_URL: ${apiUrl.value} (set by ${apiUrl.tool})`);

    // Frontend Agent makes decisions (aligned with Backend)
    await coordinator.declareStateChange('frontend-agent', 'UI_FRAMEWORK', null, 'React', {
      reason: 'From TECH_STACK decision'
    });

    await coordinator.declareStateChange('frontend-agent', 'AUTH_IMPLEMENTATION', null, 'JWT', {
      reason: 'Matches backend AUTH_METHOD'
    });

    console.log('✅ Frontend Agent decisions:');
    console.log('   UI_FRAMEWORK: React');
    console.log('   AUTH_IMPLEMENTATION: JWT (matches backend)');

    // ============================================
    // STEP 5: Check for Conflicts
    // ============================================
    console.log('\n📋 STEP 5: Check for Conflicts');
    console.log('-'.repeat(60));

    const { hasConflicts, conflicts } = await coordinator.checkConflicts();
    if (hasConflicts) {
      console.log('⚠️ Conflicts detected:');
      conflicts.forEach(c => {
        console.log(`   ${c.message}`);
      });
    } else {
      console.log('✅ No conflicts detected');
      console.log('   Backend and Frontend are aligned');
      console.log('   Safe to merge');
    }

    // ============================================
    // STEP 6: Task Status
    // ============================================
    console.log('\n📋 STEP 6: Task Status Summary');
    console.log('-'.repeat(60));

    const taskStatus = await coordinator.getTaskStatus();
    console.log(`Total tasks: ${taskStatus.total}`);
    console.log(`Assigned: ${taskStatus.assigned}`);
    console.log(`In progress: ${taskStatus.in_progress}`);
    console.log(`Completed: ${taskStatus.completed}`);

    // ============================================
    // STEP 7: Generate Summary
    // ============================================
    console.log('\n📋 STEP 7: Task Assignment Summary');
    console.log('-'.repeat(60));

    const summary = await coordinator.generateTaskSummary();
    console.log(summary);

    // ============================================
    // STEP 8: Complete Tasks
    // ============================================
    console.log('\n📋 STEP 8: Complete Tasks');
    console.log('-'.repeat(60));

    await coordinator.completeTask('backend-agent', 'Backend API');
    await coordinator.completeTask('frontend-agent', 'Frontend UI');

    console.log('✅ All tasks completed');
    console.log('✅ Ready to merge');

    console.log('\n' + '='.repeat(60));
    console.log('✅ Parallel development example completed!\n');

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

// Run example
parallelDevelopmentExample().catch(error => {
  console.error('❌ Example failed:', error);
  process.exit(1);
});