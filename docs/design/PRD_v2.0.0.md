# claw-eva v2.0.0 PRD — Capability Layer 迁移

**Author**: Jarvis (B)
**Date**: 2026-08-01
**Status**: PLAN Stage

---

## 1. 问题陈述

claw-eva v1.0.1 的 5 个评估阶段（TaskGrounding → ReadinessValidator → ControlledRunner → MultiLevelJudge → TestGenerator/FeedbackLoop）是独立类，需要用户手动编排调用顺序。OpenClaw Runtime 需要一个统一的 `IEvaluationCapability` 接口来注册和调用评估功能。

**当前痛点**：
- 无统一入口：需手动遍历 5 个阶段
- 无标准化接口：无法被 OpenClaw CapabilityRegistry 注册
- README 中文档化的 `EvaluationPipeline` 类不存在

## 2. 目标

将 5 个评估阶段封装为 `IEvaluationCapability` 接口的实现，作为 Capability Layer 供 OpenClaw Runtime 调用。

## 3. 功能需求

```typescript
interface IEvaluationCapability {
  evaluate(spec: TaskSpec): Promise<EvaluationResult>;
  score(trace: ExecutionTrace, expectedPatch?: string): Promise<number>;
  compare(traceA: ExecutionTrace, traceB: ExecutionTrace): Promise<ComparisonResult>;
  dispose(): Promise<void>;
}
```

| 方法 | 描述 |
|------|------|
| `evaluate(spec)` | 执行完整 5 阶段评估 pipeline |
| `score(trace, expectedPatch?)` | 对 ExecutionTrace 评分 |
| `compare(traceA, traceB)` | 对比两次执行的结果 |
| `dispose()` | 资源清理 |

## 4. 迁移范围

| 阶段 | v1.0.1 类 | v2.0.0 Capability |
|------|----------|-------------------|
| Grounding | `TaskGrounding` | 封装为 `evaluate()` 的子步骤 |
| Readiness | `ReadinessValidator` | 同上 |
| Execution | `ControlledRunner` | 同上 |
| Judgement | `MultiLevelJudge` | 封装为 `score()` |
| Regression | `TestGenerator`, `FeedbackLoop` | 内部调用 |

## 5. 向后兼容

- 所有 v1.0.1 公共 API 保持不变
- 新增 `EvaluationCapability` 类
- `src/index.ts` 同时导出旧 API 和新 Capability

## 6. 验收标准

- [ ] IEvaluationCapability 接口定义完成
- [ ] EvaluationCapability 类实现接口
- [ ] `npm run build` 通过
- [ ] `npm test` 全部通过
- [ ] 向后兼容无 Breaking Change
