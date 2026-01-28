/**
 * SimpleCoordinator - Simple file-based coordinator for cross-tool coordination
 * 
 * Phase 1 POC: Simple implementation (200 lines) for ANY AI coding tool coordination
 * Works dynamically with any tool (Cursor, Antigravity, GitHub Copilot, Aider, etc.)
 * No complex locking, no optimizations - just prove the concept works
 */

import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { execSync } from 'child_process';

class SimpleCoordinator {
  constructor(projectRoot = null) {
    // Find project root (where .git folder is)
    this.projectRoot = projectRoot || this.findProjectRoot();
    this.coordinatorDir = path.join(this.projectRoot, '.agent-coordinator');
    this.stateFile = path.join(this.coordinatorDir, 'state.json');
    this.decisionsFile = path.join(this.coordinatorDir, 'decisions.json');
    this.decisionsJsonlFile = path.join(this.coordinatorDir, 'decisions.jsonl');
    this.contextFile = path.join(this.coordinatorDir, 'context.json');
    this.tasksFile = path.join(this.coordinatorDir, 'tasks.json');
    /** In-memory state cache for faster reads (Phase 2 / 3b). Null until first load. */
    this._stateCache = null;
    // Ensure directory exists
    this.ensureDirectory();
  }

  /**
   * Invalidate the in-memory state cache (e.g. after external change). Next loadState() will read from disk/log.
   */
  invalidateStateCache() {
    this._stateCache = null;
  }

  /**
   * Find project root (where .git folder is)
   */
  findProjectRoot() {
    let currentDir = process.cwd();
    const maxDepth = 10;
    let depth = 0;

    while (depth < maxDepth) {
      const gitPath = path.join(currentDir, '.git');
      try {
        const stat = fsSync.statSync(gitPath);
        if (stat.isDirectory() || stat.isFile()) {
          return currentDir;
        }
      } catch (e) {
        // .git doesn't exist here
      }

      const parent = path.dirname(currentDir);
      if (parent === currentDir) break;
      currentDir = parent;
      depth++;
    }

    return process.cwd();
  }

  /**
   * Ensure coordinator directory exists
   */
  async ensureDirectory() {
    try {
      await fs.mkdir(this.coordinatorDir, { recursive: true });
    } catch (e) {
      // Directory might already exist
    }
  }

  /**
   * Check if append-only decision log exists
   */
  async hasDecisionsLog() {
    try {
      await fs.access(this.decisionsJsonlFile);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Append one decision line to decisions.jsonl (append-only)
   */
  async appendDecisionLine(decision) {
    const line = JSON.stringify({
      id: decision.id || `dec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      ...decision,
      timestamp: decision.timestamp || new Date().toISOString()
    }) + '\n';
    await fs.appendFile(this.decisionsJsonlFile, line, 'utf8');
  }

  /**
   * Materialize state from the append-only decisions log.
   * Replays state_change events only. Returns { state, metadata }.
   */
  async materializeStateFromLog() {
    const state = { state: {}, metadata: { schema_version: '1.0', last_updated: new Date().toISOString() } };
    let content;
    try {
      content = await fs.readFile(this.decisionsJsonlFile, 'utf8');
    } catch (e) {
      if (e.code === 'ENOENT') return state;
      throw e;
    }
    const lines = content.split('\n').filter(Boolean);
    for (const line of lines) {
      try {
        const d = JSON.parse(line);
        if (d.type === 'state_change' && d.key != null) {
          state.state[d.key] = {
            value: d.new_value,
            previous_value: d.old_value,
            set_by: d.tool,
            tool: d.tool,
            setBy: d.setBy || d.set_by || 'unknown',
            version: d.version ?? 1,
            timestamp: d.timestamp || new Date().toISOString(),
            reason: d.reason || null,
            files_affected: d.files_affected || d.files || []
          };
        }
      } catch (e) {
        // Skip malformed lines
      }
    }
    return state;
  }

  /**
   * Migrate legacy state.json + decisions.json to append-only log.
   * Writes one state_change line per key from state.json, then materializes.
   */
  async migrateLegacyToJsonl() {
    let state;
    try {
      const content = await fs.readFile(this.stateFile, 'utf8');
      state = JSON.parse(content);
    } catch (e) {
      if (e.code === 'ENOENT') return;
      throw e;
    }
    const entries = state.state || {};
    for (const [key, entry] of Object.entries(entries)) {
      const version = entry.version ?? 0;
      await this.appendDecisionLine({
        tool: entry.tool || entry.set_by || 'unknown',
        type: 'state_change',
        key,
        old_value: entry.previous_value ?? '',
        new_value: entry.value,
        reason: entry.reason,
        version: version + 1,
        setBy: entry.setBy || entry.set_by
      });
    }
  }

  /**
   * Load state from disk (or from in-memory cache when warm).
   * If decisions.jsonl exists, materialize state from the log.
   * Otherwise read state.json (legacy). Cache is used for subsequent reads until invalidated or overwritten by save.
   */
  async loadState() {
    if (this._stateCache != null) {
      return this._stateCache;
    }
    const hasLog = await this.hasDecisionsLog();
    if (hasLog) {
      const state = await this.materializeStateFromLog();
      state.metadata = state.metadata || {};
      state.metadata.schema_version = state.metadata.schema_version || '1.0';
      this._stateCache = state;
      return state;
    }
    try {
      const content = await fs.readFile(this.stateFile, 'utf8');
      const state = JSON.parse(content);
      if (!state.metadata) state.metadata = {};
      if (!state.metadata.schema_version) state.metadata.schema_version = '1.0';
      this._stateCache = state;
      return state;
    } catch (error) {
      if (error.code === 'ENOENT') {
        const state = {
          state: {},
          metadata: { created: new Date().toISOString(), schema_version: '1.0' }
        };
        this._stateCache = state;
        return state;
      }
      throw error;
    }
  }

  /**
   * Get current git branch and commit for project root (3a state vs code).
   * @returns {{ branch: string, commit: string } | null} null if not a git repo or git fails
   */
  getGitInfo() {
    try {
      const opts = { encoding: 'utf8', cwd: this.projectRoot, stdio: ['pipe', 'pipe', 'ignore'] };
      const branch = execSync('git rev-parse --abbrev-ref HEAD', opts).trim();
      const commit = execSync('git rev-parse HEAD', opts).trim();
      return { branch, commit };
    } catch {
      return null;
    }
  }

  /**
   * Check if current git branch/commit matches the one stored with state (3a).
   * Warns when state was saved on a different branch/commit.
   * @returns {{ match: boolean, message?: string, current?: { branch, commit }, stored?: { branch, commit } }}
   */
  async getStateVsCodeWarning() {
    const current = this.getGitInfo();
    const loaded = await this.loadState();
    const stored = loaded.metadata?.git_branch != null
      ? { branch: loaded.metadata.git_branch, commit: loaded.metadata.git_commit || '' }
      : null;
    if (!current || !stored) {
      return { match: true };
    }
    const branchMatch = current.branch === stored.branch;
    const commitMatch = current.commit === stored.commit;
    if (branchMatch && commitMatch) {
      return { match: true, current, stored };
    }
    let message = 'State was saved on a different ';
    if (!branchMatch && !commitMatch) {
      message += `branch/commit (stored: ${stored.branch} @ ${stored.commit.slice(0, 7)}; current: ${current.branch} @ ${current.commit.slice(0, 7)}).`;
    } else if (!branchMatch) {
      message += `branch (stored: ${stored.branch}, current: ${current.branch}).`;
    } else {
      message += `commit (stored: ${stored.commit.slice(0, 7)}, current: ${current.commit.slice(0, 7)}).`;
    }
    return { match: false, message, current, stored };
  }

  /**
   * Save state to disk (simple write, OS handles concurrency)
   * Uses atomic write (temp file + rename) for better reliability
   * Stores git_branch and git_commit in metadata when in a git repo (3a)
   */
  async saveState(state) {
    state.metadata = state.metadata || {};
    state.metadata.last_updated = new Date().toISOString();
    state.metadata.schema_version = state.metadata.schema_version || '1.0';
    const git = this.getGitInfo();
    if (git) {
      state.metadata.git_branch = git.branch;
      state.metadata.git_commit = git.commit;
    }
    const tempFile = `${this.stateFile}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(tempFile, this.stateFile);
    this._stateCache = state;
  }

  /**
   * Tool declares a state change
   *
   * Supports optional CAS: pass options.expectedVersion; if it doesn't match
   * current version for the key, the write is rejected (stale writer).
   *
   * @param {string} tool - Tool name (any string: 'cursor', 'antigravity', 'my-tool', etc.)
   * @param {string} key - State key (e.g., 'AUTH_METHOD')
   * @param {string} oldValue - Previous value
   * @param {string} newValue - New value
   * @param {object} options - Optional: reason, files, setBy, expectedVersion (for CAS)
   * @returns {object} The new state entry for the key
   * @throws {Error} If options.expectedVersion is provided and does not match current version
   */
  async declareStateChange(tool, key, oldValue, newValue, options = {}) {
    const state = await this.loadState();
    if (!state.state) state.state = {};

    const existing = state.state[key];
    const currentVersion = existing && typeof existing.version === 'number' ? existing.version : 0;

    if (options.expectedVersion !== undefined) {
      if (options.expectedVersion !== currentVersion) {
        throw new Error(
          `Stale write: ${key} has version ${currentVersion}, expected ${options.expectedVersion}. ` +
          'Another tool may have updated this key. Re-read state and retry.'
        );
      }
    }

    const newVersion = currentVersion + 1;
    let setBy = options.setBy || process.env.USER || process.env.USERNAME || 'unknown';

    if (!(await this.hasDecisionsLog()) && state.state && Object.keys(state.state).length > 0) {
      await this.migrateLegacyToJsonl();
    }

    const decision = {
      tool,
      type: 'state_change',
      key,
      old_value: oldValue,
      new_value: newValue,
      reason: options.reason || null,
      version: newVersion,
      setBy,
      files_affected: options.files || []
    };
    await this.appendDecisionLine(decision);
    const materialized = await this.materializeStateFromLog();
    await this.saveState(materialized);
    return materialized.state[key];
  }

  /**
   * Tool reads current state
   * 
   * @param {string|null} key - State key to retrieve, or null for all state
   * @returns {object|null} State object or null if key doesn't exist
   */
  async getState(key = null) {
    const state = await this.loadState();
    
    if (key) {
      return state.state[key] || null;
    }
    
    return state.state || {};
  }

  /**
   * Tool records a decision (append-only to decisions.jsonl)
   */
  async recordDecision(decision) {
    await this.appendDecisionLine(decision);
  }

  /**
   * Tool gets all decisions (from decisions.jsonl if present, else legacy decisions.json)
   */
  async getDecisions(filter = {}) {
    if (await this.hasDecisionsLog()) {
      let content;
      try {
        content = await fs.readFile(this.decisionsJsonlFile, 'utf8');
      } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
      }
      const decisions = content.split('\n').filter(Boolean).map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      }).filter(Boolean);
      if (filter.tool) return decisions.filter(d => d.tool === filter.tool);
      if (filter.key) return decisions.filter(d => d.key === filter.key);
      return decisions;
    }
    try {
      const content = await fs.readFile(this.decisionsFile, 'utf8');
      const decisions = JSON.parse(content);
      if (filter.tool) return decisions.filter(d => d.tool === filter.tool);
      if (filter.key) return decisions.filter(d => d.key === filter.key);
      return decisions;
    } catch (e) {
      return [];
    }
  }

  /**
   * Load tasks from disk
   */
  async loadTasks() {
    try {
      const content = await fs.readFile(this.tasksFile, 'utf8');
      const data = JSON.parse(content);
      return Array.isArray(data.tasks) ? data.tasks : [];
    } catch (e) {
      if (e.code === 'ENOENT') return [];
      throw e;
    }
  }

  /**
   * Save tasks to disk
   */
  async saveTasks(tasks) {
    await fs.writeFile(this.tasksFile, JSON.stringify({ tasks }, null, 2), 'utf8');
  }

  /**
   * Assign a task to an agent.
   * @param {string} agentId - Agent/tool name (e.g. 'cursor', 'agent-1')
   * @param {string} description - Task description (e.g. 'Build login UI')
   * @param {object} options - Optional: scope (string[]), dependencies (string[]), status (string)
   * @returns {object} The created task
   */
  async assignTask(agentId, description, options = {}) {
    const scope = options.scope || [];
    const dependencies = options.dependencies || [];
    const status = options.status || 'assigned';
    const tasks = await this.loadTasks();
    const task = {
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      agentId,
      description,
      scope,
      dependencies,
      status,
      assigned_at: new Date().toISOString()
    };
    tasks.push(task);
    await this.saveTasks(tasks);
    return task;
  }

  /**
   * Get tasks assigned to an agent.
   * @param {string} agentId - Agent/tool name
   * @returns {object[]} Array of task objects
   */
  async getAgentTasks(agentId) {
    const tasks = await this.loadTasks();
    return tasks.filter(t => t.agentId === agentId);
  }

  /**
   * Check if an agent's task dependencies are satisfied (state keys set).
   * @param {string} agentId - Agent/tool name
   * @returns {object} { canProceed: boolean, blockers: object[], satisfied: object[] }
   */
  async checkTaskDependencies(agentId) {
    const tasks = await this.getAgentTasks(agentId);
    const state = await this.getState();
    const blockers = [];
    const satisfied = [];
    const seenDep = new Set();
    for (const task of tasks) {
      const deps = task.dependencies || [];
      for (const dep of deps) {
        if (seenDep.has(dep)) continue;
        seenDep.add(dep);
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
      }
    }
    return {
      canProceed: blockers.length === 0,
      blockers,
      satisfied
    };
  }

  /**
   * Tool records context (chat history, reasoning, etc.)
   */
  async recordContext(tool, context) {
    let contexts = {};
    try {
      const content = await fs.readFile(this.contextFile, 'utf8');
      contexts = JSON.parse(content);
    } catch (e) {
      // File doesn't exist
    }

    if (!contexts[tool]) {
      contexts[tool] = [];
    }

    contexts[tool].push({
      ...context,
      timestamp: new Date().toISOString()
    });

    await fs.writeFile(this.contextFile, JSON.stringify(contexts, null, 2), 'utf8');
  }

  /**
   * Tool gets context from other tools
   */
  async getContext(tool = null) {
    try {
      const content = await fs.readFile(this.contextFile, 'utf8');
      const contexts = JSON.parse(content);
      
      if (tool) {
        return contexts[tool] || [];
      }
      
      return contexts;
    } catch (e) {
      return tool ? [] : {};
    }
  }

  /**
   * Search context, decisions, and state for relevant information (3c semantic search).
   * Uses keyword matching (case-insensitive, partial matches). Extensible for future embedding-based search.
   * @param {string} query - Search query
   * @param {object} options - Optional: type ('all'|'state'|'decisions'|'context'), limit (number)
   * @returns {object} { results: array, total: number }
   */
  async searchContext(query, options = {}) {
    const type = options.type || 'all';
    const limit = options.limit || 50;
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(Boolean);
    const results = [];
    if (type === 'all' || type === 'state') {
      const state = await this.getState();
      for (const [key, entry] of Object.entries(state)) {
        const text = `${key} ${entry.value} ${entry.reason || ''} ${entry.tool}`.toLowerCase();
        const matches = queryWords.filter(w => text.includes(w)).length;
        if (matches > 0) {
          results.push({
            type: 'state',
            key,
            value: entry.value,
            tool: entry.tool,
            reason: entry.reason,
            relevance: matches / queryWords.length,
            timestamp: entry.timestamp
          });
        }
      }
    }
    if (type === 'all' || type === 'decisions') {
      const decisions = await this.getDecisions();
      for (const dec of decisions) {
        const text = `${dec.tool} ${dec.type} ${dec.key || ''} ${dec.reason || ''} ${dec.old_value || ''} ${dec.new_value || ''}`.toLowerCase();
        const matches = queryWords.filter(w => text.includes(w)).length;
        if (matches > 0) {
          results.push({
            type: 'decision',
            tool: dec.tool,
            key: dec.key,
            reason: dec.reason,
            old_value: dec.old_value,
            new_value: dec.new_value,
            relevance: matches / queryWords.length,
            timestamp: dec.timestamp
          });
        }
      }
    }
    if (type === 'all' || type === 'context') {
      const contexts = await this.getContext();
      for (const [tool, entries] of Object.entries(contexts)) {
        for (const ctx of entries) {
          const text = `${tool} ${JSON.stringify(ctx)}`.toLowerCase();
          const matches = queryWords.filter(w => text.includes(w)).length;
          if (matches > 0) {
            results.push({
              type: 'context',
              tool,
              content: ctx,
              relevance: matches / queryWords.length,
              timestamp: ctx.timestamp
            });
          }
        }
      }
    }
    results.sort((a, b) => b.relevance - a.relevance);
    return {
      results: results.slice(0, limit),
      total: results.length
    };
  }

  /**
   * Find state keys/values relevant to a query (3c semantic search).
   * @param {string} query - Search query
   * @returns {object[]} Array of { key, value, tool, relevance } sorted by relevance
   */
  async findRelevantState(query) {
    const search = await this.searchContext(query, { type: 'state' });
    return search.results.map(r => ({
      key: r.key,
      value: r.value,
      tool: r.tool,
      reason: r.reason,
      relevance: r.relevance
    }));
  }

  /**
   * Generate context string for injection into prompts
   */
  async generateContextString(forTool) {
    const state = await this.getState();
    const decisions = await this.getDecisions();
    const context = await this.getContext();

    const lines = [
      '\n---',
      'SHARED PROJECT STATE (from other AI tools):',
      '---'
    ];

    // State values
    if (Object.keys(state).length > 0) {
      lines.push('\nCurrent State:');
      Object.keys(state).forEach(key => {
        const s = state[key];
        lines.push(`- ${key}: ${s.value}`);
        if (s.previous_value) {
          lines.push(`  (Changed from: ${s.previous_value})`);
        }
        lines.push(`  (Set by: ${s.tool})`);
        if (s.reason) {
          lines.push(`  (Reason: ${s.reason})`);
        }
      });
    }

    // Recent decisions
    const recentDecisions = decisions.slice(-10);
    if (recentDecisions.length > 0) {
      lines.push('\nRecent Decisions:');
      recentDecisions.forEach(dec => {
        lines.push(`- ${dec.tool}: ${dec.type} - ${dec.key || 'N/A'}`);
      });
    }

    const vsCode = await this.getStateVsCodeWarning();
    if (!vsCode.match && vsCode.message) {
      lines.push('\n⚠️ State vs code: ' + vsCode.message);
    }
    lines.push('\n---');
    lines.push('IMPORTANT: Before making changes that affect these values, coordinate with other tools.');
    lines.push('If you change any of these, declare it using: declareStateChange(key, oldValue, newValue)');
    lines.push('---\n');

    return lines.join('\n');
  }

  /**
   * Detect conflicts (multiple tools setting same key to different values)
   */
  async detectConflicts() {
    const state = await this.getState();
    const decisions = await this.getDecisions();
    
    const conflicts = [];

    // Check for state conflicts
    const stateChanges = {};
    decisions.forEach(dec => {
      if (dec.type === 'state_change' && dec.key) {
        if (!stateChanges[dec.key]) {
          stateChanges[dec.key] = [];
        }
        stateChanges[dec.key].push({
          tool: dec.tool,
          value: dec.new_value,
          timestamp: dec.timestamp
        });
      }
    });

    Object.keys(stateChanges).forEach(key => {
      if (stateChanges[key].length > 1) {
        const uniqueValues = [...new Set(stateChanges[key].map(s => s.value))];
        if (uniqueValues.length > 1) {
          conflicts.push({
            type: 'state_conflict',
            key,
            tools: stateChanges[key].map(s => s.tool),
            values: stateChanges[key],
            severity: 'critical',
            message: `Multiple tools setting ${key} to different values: ${uniqueValues.join(', ')}`
          });
        }
      }
    });

    return conflicts;
  }
}

export default SimpleCoordinator;