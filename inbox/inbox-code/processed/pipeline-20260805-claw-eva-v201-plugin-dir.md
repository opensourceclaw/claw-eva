# Task: claw-eva v2.0.1 — Standard Plugin Directory

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: High
**PipelineId**: pipeline-20260805-claw-eva-v201
**Project**: claw-eva
**Version**: v2.0.1
**Stage**: CODE
**SubStage**: implementation

---

## Background

OpenClaw cannot load claw-eva plugin. `plugins.load.paths` points to `claw-eva/src` (pure library, no plugin entry). Pointing it to the project root fails because the loader also scans `openclaw_plugin/` subdirectory and requires `openclaw_plugin/openclaw.plugin.json` (which doesn't exist), plus duplicate-id conflicts.

**Working pattern** (claw-rl/claw-cog/claw-gov/claw-rsi): a dedicated `*_plugin/` directory containing `openclaw.plugin.json` + `index.ts` + compiled `dist/`. OpenClaw's `load.paths` points at that directory.

## Scope

1. **Create `claw_eva_plugin/` directory** mirroring `claw_rl_plugin/` structure:
   - `openclaw.plugin.json`: id=claw-eva, name, description, version=2.0.1, kind=evaluation, activation.onStartup=true, configSchema (sandboxEnabled/workspaceDir), contracts.tools=["eva_execute"], entry→dist
   - `index.ts`: plugin entry — re-export `register`/`activate` from `../openclaw_plugin/index.ts` (already implements register at line 66, activate at line 93) + `export default`
   - `package.json` + `tsconfig.json` + `src/` (or point directly to existing sources)
   - Compile to `dist/`
2. **Version**: package.json 2.0.0 → 2.0.1, CHANGELOG entry
3. **Do NOT delete** existing `openclaw_plugin/index.ts` or `src/` — keep backward compat

## Acceptance Criteria

- [ ] `claw_eva_plugin/openclaw.plugin.json` complete (configSchema present)
- [ ] `npm run build` passes
- [ ] After Friday updates `load.paths` → `claw_eva_plugin` and gateway restarts: `openclaw plugins doctor` shows claw-eva loaded, no validation error
- [ ] No naming violations

## Output

Reply to `inbox/inbox-results/` with: `pipeline-20260805-claw-eva-v201-complete.md`

## Project Location

`/Users/liantian/workspace/osprojects/claw-eva/`
