/** claw-eva v2.0.0 — Capability Layer Types */

import type {
  TaskSpec, GroundedTask, ReadinessReport,
  ExecutionTrace, JudgementResult, RegressionTest,
} from "../eva/models";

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

export interface IEvaluationCapability {
  readonly name: "evaluation";
  readonly version: string;

  evaluate(spec: TaskSpec, options?: EvalOptions): Promise<EvaluationResult>;
  score(trace: ExecutionTrace, expectedPatch?: string): Promise<number>;
  compare(traceA: ExecutionTrace, traceB: ExecutionTrace): Promise<ComparisonResult>;
  dispose(): Promise<void>;
}
