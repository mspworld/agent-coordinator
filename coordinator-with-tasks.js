/**
 * Enhanced Coordinator with Task Management
 * 
 * Extends SimpleCoordinator with task splitting and assignment features
 */

import SimpleCoordinator from './coordinator-simple.js';

class CoordinatorWithTasks extends SimpleCoordinator {
  /**
   * Assign task to agent
   * 
   * @param {string} agentId - Agent/tool name
   * @param {string} taskName - Task name
   * @param {array} scope - Files/directories this agent will work on
   * @param {array} dependencies - State keys this task depends on
   */
  async assignTask(agentId, taskName, scope = [], dependencies = []) {
    await this.recordContext(agentId, {
      type: 'task_assignment',
      task: taskName,
      scope: scope,
      dependencies: dependencies,
      status: 'assigned',
      assigned_at: new Date().toISOString()
    });
    
    console.log(`✅ Task assigned: ${taskName} → ${agentId}`);
  }

  /**
   * Get tasks assigned to agent
   */
  async getAgentTasks(agentId) {
    const context = await this.getContext(agentId);
    return context.filter(c => c.type === 'task_assignment');
  }

  /**
   * Get all tasks across all agents
   */
  async getAllTasks() {
    const allContext = await this.getContext();
    const allTasks = [];
    
    Object.keys(allContext).forEach(agentId => {
      allContext[agentId].forEach(ctx => {
        if (ctx.type === 'task_assignment') {
          allTasks.push({
            agent: agentId,
            ...ctx
          });
        }
      });
    });
    
    return allTasks;
  }

  /**
   * Check if agent's task dependencies are satisfied
   */
  async checkTaskDependencies(agentId) {
    const tasks = await this.getAgentTasks(agentId);
    const state = await this.getState();
    
    const blockers = [];
    const satisfied = [];
    
    tasks.forEach(task => {
      if (task.dependencies && task.dependencies.length > 0) {
        task.dependencies.forEach(dep => {
          if (state[dep]) {
            satisfied.push({
              dependency: dep,
              value: state[dep].value,
              set_by: state[dep].tool
            });
          } else {
            blockers.push({
              dependency: dep,
              reason: `${dep} not yet set by any agent`
            });
          }
        });
      }
    });
    
    return {
      canProceed: blockers.length === 0,
      blockers: blockers,
      satisfied: satisfied
    };
  }

  /**
   * Mark task as in progress
   */
  async startTask(agentId, taskName) {
    const tasks = await this.getAgentTasks(agentId);
    const task = tasks.find(t => t.task === taskName);
    
    if (task) {
      task.status = 'in_progress';
      task.started_at = new Date().toISOString();
      await this.recordContext(agentId, task);
    }
  }

  /**
   * Mark task as completed
   */
  async completeTask(agentId, taskName) {
    const tasks = await this.getAgentTasks(agentId);
    const task = tasks.find(t => t.task === taskName);
    
    if (task) {
      task.status = 'completed';
      task.completed_at = new Date().toISOString();
      await this.recordContext(agentId, task);
    }
  }

  /**
   * Get task status summary
   */
  async getTaskStatus() {
    const allTasks = await this.getAllTasks();
    
    const status = {
      total: allTasks.length,
      assigned: allTasks.filter(t => t.status === 'assigned').length,
      in_progress: allTasks.filter(t => t.status === 'in_progress').length,
      completed: allTasks.filter(t => t.status === 'completed').length,
      tasks: allTasks
    };
    
    return status;
  }

  /**
   * Generate task assignment summary
   */
  async generateTaskSummary() {
    const allTasks = await this.getAllTasks();
    const state = await this.getState();
    
    let summary = '# Task Assignment Summary\n\n';
    
    // Group by agent
    const byAgent = {};
    allTasks.forEach(task => {
      if (!byAgent[task.agent]) {
        byAgent[task.agent] = [];
      }
      byAgent[task.agent].push(task);
    });
    
    Object.keys(byAgent).forEach(agentId => {
      summary += `## ${agentId}\n\n`;
      byAgent[agentId].forEach(task => {
        summary += `- **${task.task}** [${task.status}]\n`;
        if (task.scope && task.scope.length > 0) {
          summary += `  - Scope: ${task.scope.join(', ')}\n`;
        }
        if (task.dependencies && task.dependencies.length > 0) {
          summary += `  - Dependencies: ${task.dependencies.join(', ')}\n`;
          task.dependencies.forEach(dep => {
            if (state[dep]) {
              summary += `    - ✅ ${dep}: ${state[dep].value} (set by ${state[dep].tool})\n`;
            } else {
              summary += `    - ⏳ ${dep}: Not set yet\n`;
            }
          });
        }
        summary += '\n';
      });
    });
    
    return summary;
  }
}

export default CoordinatorWithTasks;