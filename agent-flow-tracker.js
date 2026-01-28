/**
 * Agent Flow Tracker
 * 
 * Tracks all agent activities, flow, dependencies, and provides analytics
 * Dynamic and user-configurable tracking
 */

import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import SimpleCoordinator from './coordinator-simple.js';

class AgentFlowTracker {
  constructor(projectRoot = null) {
    this.coordinator = new SimpleCoordinator(projectRoot);
    this.projectRoot = this.coordinator.projectRoot;
    this.trackerDir = path.join(this.projectRoot, '.agent-coordinator');
    this.flowFile = path.join(this.trackerDir, 'agent-flow.json');
    this.analyticsFile = path.join(this.trackerDir, 'analytics.json');
    this.configFile = path.join(this.trackerDir, 'config.json');
    
    // Initialize with default config (will be loaded async)
    this.config = {
      tracking_enabled: true,
      track_state_changes: true,
      track_decisions: true,
      track_context: true,
      track_timing: true,
      track_dependencies: true,
      track_conflicts: true,
      analytics_enabled: true,
      flow_retention_days: 30,
      user_id: this.detectUserId(),
      project_name: path.basename(this.projectRoot),
      custom_fields: {}
    };
    
    this.ensureDirectory();
    // Load config async (non-blocking)
    this.loadConfig().catch(() => {
      // If load fails, use defaults (already set above)
    });
  }

  /**
   * Ensure tracker directory exists
   */
  async ensureDirectory() {
    try {
      await fs.mkdir(this.trackerDir, { recursive: true });
    } catch (e) {
      // Directory might already exist
    }
  }

  /**
   * Load user configuration (dynamic per user/project)
   */
  async loadConfig() {
    try {
      const content = await fs.readFile(this.configFile, 'utf8');
      this.config = JSON.parse(content);
    } catch (e) {
      // Default configuration
      this.config = {
        tracking_enabled: true,
        track_state_changes: true,
        track_decisions: true,
        track_context: true,
        track_timing: true,
        track_dependencies: true,
        track_conflicts: true,
        analytics_enabled: true,
        flow_retention_days: 30,
        user_id: this.detectUserId(),
        project_name: path.basename(this.projectRoot),
        custom_fields: {}
      };
      await this.saveConfig();
    }
  }

  /**
   * Save configuration
   */
  async saveConfig() {
    await fs.writeFile(
      this.configFile,
      JSON.stringify(this.config, null, 2),
      'utf8'
    );
  }

  /**
   * Detect user ID (dynamic - can be customized)
   */
  detectUserId() {
    // Try multiple methods to identify user
    return (
      process.env.USER ||
      process.env.USERNAME ||
      process.env.AGENT_COORDINATOR_USER_ID ||
      'default-user'
    );
  }

  /**
   * Track agent activity
   */
  async trackActivity(activity) {
    // Ensure config is loaded
    if (!this.config || Object.keys(this.config).length === 0) {
      await this.loadConfig();
    }
    if (!this.config.tracking_enabled) return null;

    const flow = await this.loadFlow();
    
    const activityEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      user_id: this.config.user_id,
      project: this.config.project_name,
      ...activity
    };

    flow.activities.push(activityEntry);
    
    // Keep only last N days (configurable) - filter BEFORE adding new activity
    const retentionDate = new Date();
    retentionDate.setDate(retentionDate.getDate() - this.config.flow_retention_days);
    
    // Filter old activities (keep only those newer than retention date)
    const filteredActivities = flow.activities.filter(act => {
      const actDate = new Date(act.timestamp);
      return actDate >= retentionDate;
    });
    
    // Ensure the new activity is included (in case of timing edge cases)
    const hasNewActivity = filteredActivities.some(act => act.id === activityEntry.id);
    if (!hasNewActivity) {
      filteredActivities.push(activityEntry);
    }
    
    flow.activities = filteredActivities;

    flow.metadata = {
      ...flow.metadata,
      last_updated: new Date().toISOString(),
      total_activities: flow.activities.length,
      last_activity_id: activityEntry.id
    };

    await this.saveFlow(flow);
    
    // Update analytics
    if (this.config.analytics_enabled) {
      await this.updateAnalytics(activityEntry);
    }

    return activityEntry;
  }

  /**
   * Track state change (with flow context)
   */
  async trackStateChange(tool, key, oldValue, newValue, options = {}) {
    // Ensure config is loaded
    if (!this.config || Object.keys(this.config).length === 0) {
      await this.loadConfig();
    }
    if (!this.config.track_state_changes) return null;

    // Get current flow context
    const flow = await this.loadFlow();
    const recentActivities = flow.activities.slice(-10);
    
    // Track dependencies (what led to this change)
    const dependencies = recentActivities
      .filter(act => 
        act.type === 'state_change' && 
        act.tool !== tool &&
        act.timestamp
      )
      .map(act => ({
        activity_id: act.id,
        tool: act.tool,
        key: act.key,
        timestamp: act.timestamp
      }));

    return await this.trackActivity({
      type: 'state_change',
      tool,
      key,
      old_value: oldValue,
      new_value: newValue,
      reason: options.reason,
      files_affected: options.files || [],
      dependencies,
      timing: {
        start_time: options.start_time || new Date().toISOString(),
        end_time: new Date().toISOString()
      }
    });
  }

  /**
   * Track agent start
   */
  async trackAgentStart(tool, task, files = [], context = {}) {
    // Ensure config is loaded
    if (!this.config || Object.keys(this.config).length === 0) {
      await this.loadConfig();
    }
    if (!this.config.track_timing) return null;

    return await this.trackActivity({
      type: 'agent_start',
      tool,
      task,
      files,
      context,
      timing: {
        start_time: new Date().toISOString()
      }
    });
  }

  /**
   * Track agent end
   */
  async trackAgentEnd(tool, task, result = {}, startActivityId = null) {
    // Ensure config is loaded
    if (!this.config || Object.keys(this.config).length === 0) {
      await this.loadConfig();
    }
    if (!this.config.track_timing) return null;

    const activity = await this.trackActivity({
      type: 'agent_end',
      tool,
      task,
      result,
      start_activity_id: startActivityId,
      timing: {
        end_time: new Date().toISOString()
      }
    });

    // Calculate duration if start activity exists
    if (startActivityId) {
      const flow = await this.loadFlow();
      const startActivity = flow.activities.find(a => a.id === startActivityId);
      if (startActivity && startActivity.timing?.start_time) {
        const duration = new Date(activity.timing.end_time) - 
                         new Date(startActivity.timing.start_time);
        activity.timing.duration_ms = duration;
        activity.timing.duration_seconds = Math.round(duration / 1000);
      }
    }

    return activity;
  }

  /**
   * Track decision
   */
  async trackDecision(tool, decision, context = {}) {
    if (!this.config.track_decisions) return;

    return await this.trackActivity({
      type: 'decision',
      tool,
      decision,
      context,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Track conflict
   */
  async trackConflict(conflict) {
    if (!this.config.track_conflicts) return;

    return await this.trackActivity({
      type: 'conflict',
      conflict,
      severity: conflict.severity || 'warning',
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Track context exchange
   */
  async trackContextExchange(fromTool, toTool, contextSize = 0) {
    if (!this.config.track_context) return;

    return await this.trackActivity({
      type: 'context_exchange',
      from_tool: fromTool,
      to_tool: toTool,
      context_size: contextSize,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Load flow data
   */
  async loadFlow() {
    try {
      const content = await fs.readFile(this.flowFile, 'utf8');
      return JSON.parse(content);
    } catch (e) {
      return {
        activities: [],
        metadata: {
          created: new Date().toISOString(),
          total_activities: 0
        }
      };
    }
  }

  /**
   * Save flow data
   */
  async saveFlow(flow) {
    await fs.writeFile(
      this.flowFile,
      JSON.stringify(flow, null, 2),
      'utf8'
    );
  }

  /**
   * Update analytics
   */
  async updateAnalytics(activity) {
    const analytics = await this.loadAnalytics();
    
    // Update counters
    analytics.counters = analytics.counters || {};
    analytics.counters.total_activities = (analytics.counters.total_activities || 0) + 1;
    analytics.counters[`${activity.type}_count`] = 
      (analytics.counters[`${activity.type}_count`] || 0) + 1;
    
    // Update tool usage
    analytics.tool_usage = analytics.tool_usage || {};
    if (activity.tool) {
      analytics.tool_usage[activity.tool] = 
        (analytics.tool_usage[activity.tool] || 0) + 1;
    }
    
    // Update state change frequency
    if (activity.type === 'state_change') {
      analytics.state_changes = analytics.state_changes || {};
      analytics.state_changes[activity.key] = 
        (analytics.state_changes[activity.key] || 0) + 1;
    }
    
    // Update timing stats
    if (activity.timing?.duration_ms) {
      analytics.timing = analytics.timing || {};
      analytics.timing.total_duration_ms = 
        (analytics.timing.total_duration_ms || 0) + activity.timing.duration_ms;
      analytics.timing.average_duration_ms = 
        analytics.timing.total_duration_ms / analytics.counters.total_activities;
    }
    
    // Update conflict stats
    if (activity.type === 'conflict') {
      analytics.conflicts = analytics.conflicts || {};
      analytics.conflicts.total = (analytics.conflicts.total || 0) + 1;
      analytics.conflicts.by_severity = analytics.conflicts.by_severity || {};
      analytics.conflicts.by_severity[activity.severity] = 
        (analytics.conflicts.by_severity[activity.severity] || 0) + 1;
    }
    
    analytics.metadata = {
      ...analytics.metadata,
      last_updated: new Date().toISOString()
    };
    
    await this.saveAnalytics(analytics);
  }

  /**
   * Load analytics
   */
  async loadAnalytics() {
    try {
      const content = await fs.readFile(this.analyticsFile, 'utf8');
      return JSON.parse(content);
    } catch (e) {
      return {
        counters: {},
        tool_usage: {},
        state_changes: {},
        timing: {},
        conflicts: {},
        metadata: {
          created: new Date().toISOString()
        }
      };
    }
  }

  /**
   * Save analytics
   */
  async saveAnalytics(analytics) {
    await fs.writeFile(
      this.analyticsFile,
      JSON.stringify(analytics, null, 2),
      'utf8'
    );
  }

  /**
   * Get agent flow (filtered by options)
   */
  async getFlow(options = {}) {
    const flow = await this.loadFlow();
    let activities = flow.activities;

    // Filter by tool
    if (options.tool) {
      activities = activities.filter(a => a.tool === options.tool);
    }

    // Filter by type
    if (options.type) {
      activities = activities.filter(a => a.type === options.type);
    }

    // Filter by date range
    if (options.start_date) {
      activities = activities.filter(a => 
        new Date(a.timestamp) >= new Date(options.start_date)
      );
    }
    if (options.end_date) {
      activities = activities.filter(a => 
        new Date(a.timestamp) <= new Date(options.end_date)
      );
    }

    // Sort
    const sortBy = options.sort_by || 'timestamp';
    const sortOrder = options.sort_order || 'desc';
    activities.sort((a, b) => {
      const aVal = a[sortBy];
      const bVal = b[sortBy];
      if (sortOrder === 'desc') {
        return bVal > aVal ? 1 : -1;
      }
      return aVal > bVal ? 1 : -1;
    });

    // Limit
    if (options.limit) {
      activities = activities.slice(0, options.limit);
    }

    return {
      activities,
      metadata: {
        ...flow.metadata,
        filtered_count: activities.length,
        total_count: flow.activities.length
      }
    };
  }

  /**
   * Get analytics summary
   */
  async getAnalytics() {
    const analytics = await this.loadAnalytics();
    const flow = await this.loadFlow();
    
    return {
      ...analytics,
      summary: {
        total_activities: flow.activities.length,
        unique_tools: Object.keys(analytics.tool_usage || {}).length,
        total_state_changes: Object.values(analytics.state_changes || {}).reduce((a, b) => a + b, 0),
        total_conflicts: analytics.conflicts?.total || 0,
        average_duration_ms: analytics.timing?.average_duration_ms || 0
      }
    };
  }

  /**
   * Get agent flow graph (dependencies)
   */
  async getFlowGraph() {
    const flow = await this.loadFlow();
    const activities = flow.activities;
    
    const nodes = [];
    const edges = [];
    
    activities.forEach(activity => {
      // Add node
      nodes.push({
        id: activity.id,
        type: activity.type,
        tool: activity.tool,
        timestamp: activity.timestamp,
        label: `${activity.tool}: ${activity.type}`
      });
      
      // Add edges (dependencies)
      if (activity.dependencies) {
        activity.dependencies.forEach(dep => {
          edges.push({
            from: dep.activity_id,
            to: activity.id,
            type: 'dependency',
            tool: dep.tool
          });
        });
      }
    });
    
    return {
      nodes,
      edges,
      metadata: {
        total_nodes: nodes.length,
        total_edges: edges.length
      }
    };
  }

  /**
   * Update configuration (dynamic)
   */
  async updateConfig(updates) {
    this.config = {
      ...this.config,
      ...updates
    };
    await this.saveConfig();
    return this.config;
  }

  /**
   * Get configuration
   */
  getConfig() {
    return { ...this.config };
  }
}

export default AgentFlowTracker;
