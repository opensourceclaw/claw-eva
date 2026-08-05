# Task: claw-eva v2.2.0 — Multi-Dimensional Evaluation Metrics

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: P1
**PipelineId**: pipeline-20260805-claw-eva-v220
**Project**: claw-eva
**Version**: v2.2.0
**Stage**: CODE
**Project Location**: ~/workspace/osprojects/claw-eva/

---

## Background

claw-eva v2.1.0 (50 test files, 194 tests) boosted coverage. Evaluation is still single-dimensional — only basic pass/fail. This version adds multi-dimensional metrics.

Full plan: `docs/roadmaps/v2.2.0-multi-metrics-iteration-plan.md`

---

## Scope

### 1. Metric Dimensions

Add 4 metric types:
- **quality** — correctness and accuracy scoring
- **latency** — execution time measurement
- **cost** — token/resource usage tracking
- **reliability** — consistency across repeated evaluations

### 2. Dimension Scoring & Normalization

Each dimension returns 0.0-1.0 normalized score.

### 3. Custom Metric Definitions

- Allow user-defined metric dimensions
- Weight configuration per dimension (default: equal weight)

### 4. Weighted Aggregation

- Weighted average across all dimensions
- Overall composite score output

### 5. Enhanced `eva_evaluate` Tool

Extend the tool to return structured results:
```typescript
interface MultiMetricResult {
  overallScore: number;
  dimensions: {
    quality: number;
    latency: number;
    cost: number;
    reliability: number;
  };
  weights: Record<string, number>;
  raw: Record<string, unknown>;
}
```

### 6. Version Update

`package.json`: 2.1.0 → 2.2.0

---

## Acceptance Criteria

- [ ] 4+ metric dimensions implemented
- [ ] Custom metrics configurable with weights
- [ ] Weighted aggregation correct
- [ ] `eva_evaluate` returns multi-metric results
- [ ] +12 new test files (62+ total)
- [ ] All existing 50 files / 194 tests continue to pass
- [ ] `npm run build` succeeds

---

## Constraints

- ❌ Do NOT break existing `eva_execute` tool
- ❌ Do NOT create GitHub Release
- ✅ All code/comments/docs in English

---

## Output

Reply in `inbox/inbox-results/` with:
- Implemented dimensions
- Test results (new + existing)
- Build status

---

## Project Location

`~/workspace/osprojects/claw-eva/`
