# claw-eva v2.0.0 Detailed Design

**PipelineId**: v2.0.0
**Project**: claw-eva
**Stage**: CODE (SubStage: detailed-design)
**Date**: 2026-08-01

---

## 1. Overview

**Goal**: 实现 Capability Layer，将 5 阶段评估封装为统一的 IEvaluationCapability 接口

**Version**: 2.0.0
**Type**: Capability Layer Migration

---

## 2. Interface Definition

### 2.1 IEvaluationCapability

```typescript
// src/capability/types.ts
export interface IEvaluationCapability {
  readonly name: "evaluation";
  readonly version: string;
  
  evaluate(spec: TaskSpec, options?: EvalOptions): Promise<EvaluationResult>;
  score(trace: ExecutionTrace, expectedPatch?: string): Promise<number>;
  compare(traceA: ExecutionTrace, traceB: ExecutionTrace): Promise<ComparisonResult>;
  dispose(): Promise<void>;
}
```

### 2.2 Supporting Types

```typescript
export interface EvalOptions {
  availableTools?: string[];
  permissions?: string[];
  timeoutMs?: number;
  expectedPatch?: string;
}

export interface EvaluationResult {
  taskId: string;
  groundedTask: GroundedTask;
  readiness: ReadinessReport;
  trace: ExecutionTrace;
  judgement: JudgementResult;
  regressions: RegressionTest[];
  durationMs: number;
}

export interface ComparisonResult {
  winner: "A" | "B" | "tie";
  scoreA: number;
  scoreB: number;
  delta: number;
}
```

---

## 3. Implementation

### 3.1 File Structure

```
src/capability/
├── types.ts                      # IEvaluationCapability, EvalOptions, EvaluationResult, ComparisonResult
├── evaluation-capability.ts      # EvaluationCapability 实现
└── index.ts                     # Barrel exports
```

### 3.2 EvaluationCapability Class

```typescript
export class EvaluationCapability implements IEvaluationCapability {
  readonly name = "evaluation" as const;
  readonly version = "2.0.0";
  
  private grounding = new TaskGrounding();
  private validator = new ReadinessValidator();
  private judge = new MultiLevelJudge();
  private testGen = new TestGenerator();
  private feedback = new FeedbackLoop();
  private disposed = false;
  
  async evaluate(spec: TaskSpec, options?: EvalOptions): Promise<EvaluationResult> {
    this.checkDisposed();
    const startTime = Date.now();

    // Stage 1: Grounding
    const groundedTask = this.grounding.ground(spec);

    // Stage 2: Readiness
    const readiness = this.validator.validate(
      groundedTask, options?.availableTools, options?.permissions,
    );

    if (!readiness.ready) {
      throw new Error(`Task not ready: ${readiness.issues.join(", ")}`);
    }

    // Stage 3: Execution
    const runner = new ControlledRunner();
    runner.start(spec.id);
    const trace = runner.finish(spec.id);

    // Stage 4: Judgement
    const judgement = this.judge.evaluate(trace, options?.expectedPatch);

    // Stage 5: Regression
    const regressions = this.testGen.generate(spec, judgement);
    this.feedback.record(spec.id, judgement);

    return {
      taskId: spec.id,
      groundedTask,
      readiness,
      trace,
      judgement,
      regressions,
      durationMs: Date.now() - startTime,
    };
  }
  
  async score(trace: ExecutionTrace, expectedPatch?: string): Promise<number> {
    this.checkDisposed();
    const result = this.judge.evaluate(trace, expectedPatch);
    return (result.outcomeScore + result.trajectoryScore) / 2;
  }
  
  async compare(traceA: ExecutionTrace, traceB: ExecutionTrace): Promise<ComparisonResult> {
    this.checkDisposed();
    const scoreA = await this.score(traceA);
    const scoreB = await this.score(traceB);
    return {
      winner: scoreA > scoreB ? "A" : scoreB > scoreA ? "B" : "tie",
      scoreA, scoreB, delta: Math.abs(scoreA - scoreB),
    };
  }
  
  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.feedback.reset();
    this.disposed = true;
  }
  
  private checkDisposed(): void {
    if (this.disposed) throw new Error("EvaluationCapability disposed");
  }
}
```

---

## 4. API Updates

### 4.1 src/index.ts

```typescript
// v1.0.1 API (保持兼容)
export { TaskGrounding } from "./eva/grounding/task_parser";
export { ReadinessValidator } from "./eva/readiness/sandbox_check";
// ... 所有现有导出保持不变 ...

// v2.0.0: Capability Layer
export { EvaluationCapability } from "./capability/index";
export type { IEvaluationCapability, EvalOptions, EvaluationResult, ComparisonResult } from "./capability/index";
```

---

## 5. Development Tasks

### Sprint 1: Interface + Implementation

| Task | File | Description |
|------|------|-------------|
| T1 | `src/capability/types.ts` | IEvaluationCapability 接口 |
| T2 | `src/capability/evaluation-capability.ts` | EvaluationCapability 类 |
| T3 | `src/capability/index.ts` | Barrel exports |
| T4 | `src/index.ts` | 更新公共 API |

### Sprint 2: Tests

| Task | File | Description |
|------|------|-------------|
| T5 | `tests/capability/evaluation-capability.test.ts` | 单元测试 |
| T6 | `tests/capability/contract.test.ts` | 契约测试 |

### Sprint 3: Integration

| Task | Description |
|------|-------------|
| T7 | 更新 `package.json` → 2.0.0 |
| T8 | 更新 `CHANGELOG.md` |

---

## 6. Backward Compatibility

- 所有 v1.0.1 公共 API 保持不变
- 新增导出不破坏现有用户升级路径
- Breaking change: 无

---

## 7. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| OpenClaw Capability 接口标准未定 | Medium | 保持接口最小化 (4 方法) |
| ControlledRunner 外部管理 | Medium | 文档说明集成方式 |
