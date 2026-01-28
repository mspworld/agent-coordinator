#!/usr/bin/env node

/**
 * Flow Analytics CLI
 * 
 * Analyze agent flow, track activities, view analytics
 */

import AgentFlowTracker from './agent-flow-tracker.js';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

const tracker = new AgentFlowTracker();

// Command handlers
async function handleFlow(args) {
  const options = {};
  
  // Parse options
  const toolIndex = args.indexOf('--tool');
  const typeIndex = args.indexOf('--type');
  const limitIndex = args.indexOf('--limit');
  
  if (toolIndex !== -1 && args[toolIndex + 1]) {
    options.tool = args[toolIndex + 1];
  }
  if (typeIndex !== -1 && args[typeIndex + 1]) {
    options.type = args[typeIndex + 1];
  }
  if (limitIndex !== -1 && args[limitIndex + 1]) {
    options.limit = parseInt(args[limitIndex + 1]);
  }
  
  const flow = await tracker.getFlow(options);
  
  log(`\n📊 Agent Flow (${flow.activities.length} activities)`, 'bright');
  log('═'.repeat(60), 'gray');
  
  if (flow.activities.length === 0) {
    log('No activities found', 'yellow');
    return;
  }
  
  flow.activities.forEach((act, index) => {
    log(`\n${index + 1}. ${act.type}`, 'cyan');
    log(`   Tool: ${act.tool || 'N/A'}`, 'gray');
    log(`   Time: ${act.timestamp}`, 'gray');
    if (act.key) {
      log(`   Key: ${act.key}`, 'gray');
    }
    if (act.old_value && act.new_value) {
      log(`   Change: ${act.old_value} → ${act.new_value}`, 'gray');
    }
    if (act.dependencies && act.dependencies.length > 0) {
      log(`   Dependencies: ${act.dependencies.length}`, 'gray');
    }
  });
  
  log('\n' + '═'.repeat(60) + '\n', 'gray');
}

async function handleAnalytics(args) {
  const analytics = await tracker.getAnalytics();
  
  log('\n📈 Agent Flow Analytics', 'bright');
  log('═'.repeat(60), 'gray');
  
  // Summary
  log('\n📊 Summary:', 'cyan');
  log(`   Total Activities: ${analytics.summary.total_activities}`, 'gray');
  log(`   Unique Tools: ${analytics.summary.unique_tools}`, 'gray');
  log(`   Total State Changes: ${analytics.summary.total_state_changes}`, 'gray');
  log(`   Total Conflicts: ${analytics.summary.total_conflicts}`, 'gray');
  if (analytics.summary.average_duration_ms > 0) {
    log(`   Avg Duration: ${Math.round(analytics.summary.average_duration_ms)}ms`, 'gray');
  }
  
  // Tool usage
  if (Object.keys(analytics.tool_usage || {}).length > 0) {
    log('\n🔧 Tool Usage:', 'cyan');
    Object.entries(analytics.tool_usage).forEach(([tool, count]) => {
      log(`   ${tool}: ${count} activities`, 'gray');
    });
  }
  
  // State changes
  if (Object.keys(analytics.state_changes || {}).length > 0) {
    log('\n📌 State Changes:', 'cyan');
    Object.entries(analytics.state_changes).forEach(([key, count]) => {
      log(`   ${key}: ${count} changes`, 'gray');
    });
  }
  
  // Conflicts
  if (analytics.conflicts?.total > 0) {
    log('\n⚠️  Conflicts:', 'yellow');
    log(`   Total: ${analytics.conflicts.total}`, 'gray');
    if (analytics.conflicts.by_severity) {
      Object.entries(analytics.conflicts.by_severity).forEach(([severity, count]) => {
        log(`   ${severity}: ${count}`, 'gray');
      });
    }
  }
  
  log('\n' + '═'.repeat(60) + '\n', 'gray');
}

async function handleGraph(args) {
  const graph = await tracker.getFlowGraph();
  
  log('\n🕸️  Agent Flow Graph', 'bright');
  log('═'.repeat(60), 'gray');
  
  log(`\nNodes: ${graph.nodes.length}`, 'cyan');
  log(`Edges: ${graph.edges.length}`, 'cyan');
  
  if (graph.nodes.length === 0) {
    log('\nNo flow data available', 'yellow');
    return;
  }
  
  log('\n📊 Recent Activities:', 'cyan');
  graph.nodes.slice(-10).forEach(node => {
    log(`   ${node.id}: ${node.label}`, 'gray');
  });
  
  if (graph.edges.length > 0) {
    log('\n🔗 Dependencies:', 'cyan');
    graph.edges.slice(-10).forEach(edge => {
      log(`   ${edge.from} → ${edge.to}`, 'gray');
    });
  }
  
  log('\n' + '═'.repeat(60) + '\n', 'gray');
}

async function handleConfig(args) {
  const subcommand = args[0];
  
  if (subcommand === 'get') {
    const config = tracker.getConfig();
    log('\n⚙️  Configuration:', 'bright');
    log('═'.repeat(60), 'gray');
    console.log(JSON.stringify(config, null, 2));
    log('');
  } else if (subcommand === 'set') {
    // Parse key=value pairs
    const updates = {};
    for (let i = 1; i < args.length; i++) {
      const [key, value] = args[i].split('=');
      if (key && value !== undefined) {
        // Convert string to appropriate type
        if (value === 'true') updates[key] = true;
        else if (value === 'false') updates[key] = false;
        else if (!isNaN(value)) updates[key] = Number(value);
        else updates[key] = value;
      }
    }
    
    const config = await tracker.updateConfig(updates);
    log('\n✅ Configuration updated:', 'green');
    console.log(JSON.stringify(updates, null, 2));
    log('');
  } else {
    log('Usage: flow config get|set [key=value ...]', 'yellow');
  }
}

function showHelp() {
  log('\n📊 Agent Flow Analytics CLI', 'bright');
  log('═'.repeat(60), 'gray');
  log('\nUsage: flow <command> [options]\n');
  
  log('Commands:', 'bright');
  log('  flow list [--tool <tool>] [--type <type>] [--limit <n>]');
  log('    List agent flow activities', 'gray');
  log('');
  log('  flow analytics');
  log('    Show analytics summary', 'gray');
  log('');
  log('  flow graph');
  log('    Show flow graph (dependencies)', 'gray');
  log('');
  log('  flow config get');
  log('    Get current configuration', 'gray');
  log('');
  log('  flow config set key=value [key2=value2 ...]');
  log('    Update configuration', 'gray');
  log('');
  log('Examples:', 'bright');
  log('  flow list --tool cursor --limit 10');
  log('  flow analytics');
  log('  flow graph');
  log('  flow config set tracking_enabled=true');
  log('  flow config set flow_retention_days=60');
  log('');
}

// Main
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === 'help' || args[0] === '--help') {
    showHelp();
    return;
  }
  
  const command = args[0];
  const commandArgs = args.slice(1);
  
  try {
    switch (command) {
      case 'list':
        await handleFlow(commandArgs);
        break;
      case 'analytics':
        await handleAnalytics(commandArgs);
        break;
      case 'graph':
        await handleGraph(commandArgs);
        break;
      case 'config':
        await handleConfig(commandArgs);
        break;
      default:
        log(`Unknown command: ${command}`, 'red');
        showHelp();
    }
  } catch (err) {
    log(`Error: ${err.message}`, 'red');
    process.exit(1);
  }
}

main().catch(err => {
  log(`Error: ${err.message}`, 'red');
  process.exit(1);
});
