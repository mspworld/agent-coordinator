# Project context for Claude Code

Claude Code auto-loads `CLAUDE.md` from your project root.

Agent Coordinator will **write/update** the section below when you run:
- `coordinator context inject` (when the tool is `claude-code`), or
- `coordinator hook install claude-code` (recommended), then run the hook.

## Shared state (Agent Coordinator)


---
SHARED PROJECT STATE (from other AI tools):
---

Current State:
- TEST_KEY: hello-1c
  (Set by: claude-code)
  (Reason: Changed by claude-code)
- AUTH_METHOD: Sessions
  (Set by: cursor)
  (Reason: User decided: Better UX, simpler implementation)
- API_VERSION: v2
  (Changed from: v1)
  (Set by: antigravity)
  (Reason: Changed by antigravity agent)
- DATABASE: MySQL
  (Changed from: PostgreSQL)
  (Set by: cursor)
  (Reason: Better performance for our use case)
- claude-code: null
  (Changed from: API_ENDPOINT)
  (Set by: claude-code)
  (Reason: Changed by claude-code agent)
- gemini-cli: React
  (Changed from: FRAMEWORK)
  (Set by: gemini-cli)
  (Reason: Changed by gemini-cli agent)
- FEATURE_FLAG: on
  (Changed from: off)
  (Set by: my-custom-tool-1)
  (Reason: Changed by my-custom-tool-1 agent)
- CONFIG_VALUE: new
  (Changed from: old)
  (Set by: my-custom-tool-2)
  (Reason: Changed by my-custom-tool-2 agent)
- CAS_TEST: v2
  (Changed from: v1)
  (Set by: claude-code)
  (Reason: Changed by claude-code)
- TEST_RETEST: retest-value
  (Set by: claude-code)
  (Reason: Retest validation)

Recent Decisions:
- cursor: state_change - AUTH_METHOD
- antigravity: state_change - API_VERSION
- cursor: state_change - DATABASE
- claude-code: state_change - claude-code
- gemini-cli: state_change - gemini-cli
- my-custom-tool-1: state_change - FEATURE_FLAG
- my-custom-tool-2: state_change - CONFIG_VALUE
- claude-code: state_change - CAS_TEST
- claude-code: state_change - TEST_KEY
- claude-code: state_change - TEST_RETEST

---
IMPORTANT: Before making changes that affect these values, coordinate with other tools.
If you change any of these, declare it using: declareStateChange(key, oldValue, newValue)
---


---
