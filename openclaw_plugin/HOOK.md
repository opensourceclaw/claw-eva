# claw-eva Hooks

This plugin provides evaluation tools for OpenClaw agents.

## Available Tools

- `eva_evaluate` — Run full 5-stage evaluation
- `eva_report` — Generate evaluation report

## Five-Stage Evaluation

1. TaskGrounding — Task parsing + success criteria
2. ReadinessValidator — Sandbox/tool/permission checks
3. ControlledRunner — Step + tool call tracing
4. MultiLevelJudge — Result + trajectory + failure attribution
5. FeedbackLoop — Regression testing + pattern learning
