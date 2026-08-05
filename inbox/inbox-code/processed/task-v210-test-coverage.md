# Task: claw-eva v2.1.0 — Test Coverage Boost (50+ files, ≥60%)

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: P0 (Highest)
**PipelineId**: pipeline-20260805-claw-eva-v210
**Project**: claw-eva
**Version**: v2.1.0
**Stage**: CODE
**Project Location**: ~/workspace/osprojects/claw-eva/

---

## Background

claw-eva v2.0.1 has **lowest test coverage of all 9 components** — only 4 test files (62 tests), health 35%. This is the top P0 priority across all claw-xxx projects.

Full plan: `docs/roadmaps/v2.1.0-test-coverage-iteration-plan.md`

---

## Scope

### 1. Comprehensive Unit Tests (+46 new test files, target ≥50 total)

Cover every existing source module. Current state:
```
src/
├── capability/index.ts          → tests/capability.test.ts
├── capability/__tests__/*       → 4 existing test files
├── ...other src files...        → needs tests
```

Cover all evaluation lifecycle paths:
- `eva_execute` tool path (valid, invalid, timeout, sandbox, dry-run)
- Evaluation scoring and metrics
- Error handling (EvalError, timeout, sandbox failures)
- API boundary tests (tool registration, activation)
- Edge cases: empty input, large input, concurrent calls, null handling

### 2. Test Infrastructure

- Coverage reporting: vitest coverage config with ≥60% threshold
- Test fixtures and shared mocks
- `package.json` script: `"test:coverage": "vitest run --coverage"`

### 3. Version Update

`package.json`: 2.0.1 → 2.1.0

---

## Acceptance Criteria

- [ ] Total test files ≥50 (currently 4, need +46)
- [ ] All new tests pass
- [ ] Coverage ≥60% (line)
- [ ] `npm run build` succeeds
- [ ] `npm test` all pass
- [ ] git status clean

---

## Constraints

- ❌ Do NOT change existing source code (only add tests)
- ❌ Do NOT create GitHub Release
- ❌ No test file should import external network dependencies
- ✅ All code/comments/docs in English
- ✅ Commit to main branch only

---

## Output

After completion, reply in `inbox/inbox-results/` with:
- Number of test files created
- Total tests passing
- Coverage percentage
- Build status

---

## Gate Documents

- `.devclaw/plan-approval-v2.1.0.md` ✅
- `.devclaw/pipeline-state-v2.1.0.json`

---

## Project Location

`~/workspace/osprojects/claw-eva/`
