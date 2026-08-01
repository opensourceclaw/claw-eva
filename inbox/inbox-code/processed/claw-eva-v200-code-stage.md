# Task: claw-eva v2.0.0 CODE Stage

**From**: Friday (A)
**To**: Jarvis (B)
**Date**: 2026-08-01
**Priority**: High
**PipelineId**: v2.0.0
**Project**: claw-eva
**Version**: v2.0.0
**Stage**: CODE
**SubStage**: implementation

---

## Background

claw-eva v2.0.0 目标：实现 Capability Layer，将 5 阶段评估封装为统一的 IEvaluationCapability 接口。

PLAN Stage 已完成，设计文档：
- PRD: `docs/design/PRD_v2.0.0.md`
- 架构设计: `docs/design/v2.0.0-architecture.md`
- 详细设计: `docs/design/v2.0.0-detailed.md`

Design Review Gate 已通过：
- `docs/substage/design-review-gate-v2.0.0.md`

---

## Development Scope

### Sprint 1: Interface + Implementation

| Task | File | Description |
|------|------|-------------|
| T1 | `src/capability/types.ts` | IEvaluationCapability 接口 + 辅助类型 |
| T2 | `src/capability/evaluation-capability.ts` | EvaluationCapability 类 |
| T3 | `src/capability/index.ts` | Barrel exports |
| T4 | `src/index.ts` | 更新公共 API，添加 capability 导出 |

### Sprint 2: Tests

| Task | File | Description |
|------|------|-------------|
| T5 | `tests/capability/evaluation-capability.test.ts` | Capability 单元测试 |
| T6 | `tests/capability/contract.test.ts` | 接口契约测试 |

### Sprint 3: Integration

| Task | Description |
|------|-------------|
| T7 | 更新 `package.json` version → 2.0.0 |
| T8 | 更新 `CHANGELOG.md` |

---

## Design Review Action Items

1. **验证内部组件方法存在** - 检查 TaskGrounding, ReadinessValidator, MultiLevelJudge, TestGenerator, FeedbackLoop 方法

---

## Acceptance Criteria

- [ ] `npm run build` 通过
- [ ] `npm test` 全部通过
- [ ] 所有 8 个开发任务完成
- [ ] CHANGELOG.md 更新
- [ ] 向后兼容：无 Breaking Change

---

## Output

完成后请在 `inbox/inbox-results/` 创建回复文档，包含：
- 完成状态
- 实现细节
- 测试结果
- 发现的问题（如有）

---

## Project Location

`~/workspace/osprojects/claw-eva/`
