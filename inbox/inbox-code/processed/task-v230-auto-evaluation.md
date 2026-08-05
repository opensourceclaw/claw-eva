# Task: claw-eva v2.3.0 — Automated Evaluation & Reports

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: P1
**PipelineId**: pipeline-20260805-claw-eva-v230
**Project**: claw-eva
**Version**: v2.3.0
**Stage**: CODE
**Project Location**: ~/workspace/osprojects/claw-eva/

---

## Background

claw-eva v2.2.0 has multi-dimensional metrics (quality/latency/cost/reliability). Evaluations are still manual — no scheduling or report generation. This version automates the evaluation lifecycle.

Full plan: `docs/roadmaps/v2.3.0-auto-evaluation-iteration-plan.md`

---

## Scope

### 1. Automated Evaluation Scheduler

- `EvalScheduler` class with cron-style scheduling
- Configurable `intervalMs` per evaluation target
- `start()/stop()/status()` lifecycle
- Existing evaluations run on schedule without manual trigger

### 2. Report Generation

- `EvalReporter` generating structured reports
- Output formats: markdown and JSON
- Score summaries per dimension

### 3. Trend Tracking

- `TrendTracker` storing historical results
- Detecting improving/declining trends per dimension
- Configurable history window

### 4. RSI Integration

- Export evaluation results in RSI-compatible format
- Hook into RSI proposal generation pipeline

### 5. Version Update

`package.json`: 2.2.0 → 2.3.0

---

## Acceptance Criteria

- [ ] Evaluations run on schedule (cron-driven)
- [ ] Reports auto-generated (markdown + JSON)
- [ ] Trends tracked per dimension
- [ ] RSI integration export
- [ ] +12 new test files (total 74+)
- [ ] All existing 62 files / 225 tests pass
- [ ] `npm run build` succeeds

---

## Constraints

- ❌ Do NOT break existing `eva_execute` or multi-metric tools
- ❌ Do NOT create GitHub Release
- ✅ All code/comments/docs in English

---

## Output

Reply in `inbox/inbox-results/` with completion details.

---

## Project Location

`~/workspace/osprojects/claw-eva/`
