# Task A: claw-eva pi_plugin/index.ts

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-22
**Stage**: code
**SubStage**: implementation
**Priority**: High
**PipelineId**: pipeline-20260822-eva-pi-adapter
**Project**: claw-eva

---

## Task

Create `pi_plugin/index.ts` — 1 AgentTool definition.

## Tool

### eva_execute
- params: `{ taskSpec: object; options?: object }`
- calls: `EvaluationPlugin.evaluate(taskSpec, options)`
- returns: EvaluationResult

## Pattern

Create `EvaluationPlugin` instance. eva is NOT ESM (no `"type": "module"`). Simple class method call pattern.

## Reference

- `claw-cog/pi_plugin/index.ts` (template)
- `claw-eva/openclaw_plugin/index.ts` (tool definition)

## Verification

- `npx tsc --noEmit` or create `tsconfig.pi.json` if needed
- Write reply to `inbox/inbox-results/task-a-pi-plugin-index-complete.md`

## Forbidden

- Do not modify package.json
- Do not modify other files
