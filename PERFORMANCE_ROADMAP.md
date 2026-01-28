# Performance Roadmap 2026

**Strategy for scaling: file I/O to in-memory cache and semantic search.**

This doc is the single source of truth for Phase 1–3 performance and reliability work. Audience: maintainers, contributors, anyone planning sprints.

---

## Current state (v1.8)

| Aspect | Status |
|--------|--------|
| **Storage** | File-based: `.agent-coordinator/state.json` (materialized), `decisions.jsonl` (append-only log), `context.json` |
| **Writes** | Atomic (temp file + rename) to reduce corruption risk |
| **Caching** | In-memory state cache (Phase 2 / v1.8): loadState/getState hit cache when warm; saveState updates cache; `invalidateStateCache()` to force reload |
| **CLI** | Stable: `coordinator state set/get`, `conflicts`, `status`, `context inject`, etc. |

**References:** [coordinator-simple.js](coordinator-simple.js), [HOW_IT_WORKS.md](HOW_IT_WORKS.md) (Performance Note).

---

## Phase 1: Reliability (partly done)

**Goal:** Safe concurrent access, clear state semantics, and conflict resolution.

| Item | Status | Reference |
|------|--------|-----------|
| Atomic writes | Done (v1.1) | Temp file + rename pattern |
| Schema versioning | Done (v1.1) | Schema version field in state |
| Conflict resolve (`--resolve latest`) | Done (v1.1) | CLI `--resolve latest` option |
| Locking / version field (CAS) | Done (v1.2) | Per-key `version`; optional `expectedVersion` on write; reject if mismatch. [coordinator-simple.js](coordinator-simple.js), CLI `--expected-version`. |
| Append-only decision log (JSONL) | Done (v1.4) | decisions.jsonl + materialize state.json |
| Deterministic conflict + explicit resolve | Done (v1.1) | CLI `--resolve latest` option |

---

## Phase 2: Performance (in-memory cache)

**Goal:** Faster reads/writes without changing the CLI or on-disk format for users.

| Current | Future |
|---------|--------|
| Read: open file → parse JSON → return | Read: hit in-memory cache → return |
| Write: open file → write → close | Write: update cache → return; background sync to disk |

**Guarantee:** CLI commands stay the same. `coordinator state set` and `coordinator state get` keep the same behavior; only the implementation (cache + background sync) changes.

**References:** [HOW_IT_WORKS.md](HOW_IT_WORKS.md) (Performance Note).

---

## Phase 3: Scale (semantic search / richer memory)

**Goal:** Optional semantic search and richer memory types for large or complex projects.

| Item | Description |
|------|--------------|
| Semantic search | Find relevant context; reduce context window size |
| Memory types | Optional: episodic, semantic, procedural (align with research) |
| Performance optimization | Caching layer, batch operations, async where needed |

**Guarantee:** CLI surface remains stable. New capabilities are additive (e.g. optional flags or subcommands), not breaking.

**References:** See [HOW_IT_WORKS.md](HOW_IT_WORKS.md) for implementation details.

---

## CLI stability guarantee

Across all phases:

- **Stable:** `coordinator state set`, `coordinator state get`, `coordinator conflicts`, `coordinator status`, `coordinator context inject`, `coordinator decisions`, `coordinator watch`.
- **Backward compatible:** Existing scripts and docs keep working.
- **Additive only:** New options (e.g. `--resolve`, future flags) do not break existing usage.

---

## Summary

| Phase | Focus | Status |
|-------|--------|--------|
| **Current (v1.1)** | File-based, atomic writes, conflict detection + resolve | Shipped |
| **Phase 1** | Locking, versioning, append-only log, conflict semantics | Versioning + CAS done (v1.2); append-only log done (v1.4); locking optional |
| **Phase 2** | In-memory cache, background sync | Read cache done (v1.8); background sync optional later |
| **Phase 3** | Semantic search, memory types, scale | Keyword-based search done (v1.9); embedding-based search optional later |

**North Star:** Same CLI, same mental model; faster and more reliable under the hood.
