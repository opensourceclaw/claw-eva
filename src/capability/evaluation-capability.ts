/** claw-eva v2.0.0 — EvaluationCapability Implementation */

import { TaskGrounding } from "../eva/grounding/task_parser";
import { ReadinessValidator } from "../eva/readiness/sandbox_check";
import { ControlledRunner } from "../eva/execution/controlled_run";
import { MultiLevelJudge } from "../eva/judgement/outcome_judge";
import { TestGenerator, FeedbackLoop } from "../eva/regression/feedback_loop";
import type { TaskSpec, ExecutionTrace } from "../eva/models";
import type {
  IEvaluationCapability, EvalOptions, EvaluationResult, ComparisonResult,
} from "./types";

export class EvaluationCapability implements IEvaluationCapability {
  readonly name = "evaluation" as const;
  readonly version = "2.0.0";

  private grounding = new TaskGrounding();
  private validator = new ReadinessValidator();
  private judge: MultiLevelJudge;
  private testGen = new TestGenerator();
  private feedback = new FeedbackLoop();
  private disposed = false;

  /**
   * v2.6.0 — optional structural-risk tuning. Session-level (not per-call):
   * threshold applies uniformly to every evaluation of this instance.
   */
  constructor(opts?: { humanReviewThreshold?: number }) {
    this.judge = new MultiLevelJudge({ humanReviewThreshold: opts?.humanReviewThreshold });
  }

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

    // Stage 3: Execution — create fresh runner for this evaluation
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
    return Math.round(((result.outcomeScore + result.trajectoryScore) / 2) * 100) / 100;
  }

  async compare(
    traceA: ExecutionTrace,
    traceB: ExecutionTrace,
    expectedPatch?: string,
  ): Promise<ComparisonResult> {
    this.checkDisposed();
    const scoreA = await this.score(traceA, expectedPatch);
    const scoreB = await this.score(traceB, expectedPatch);
    const delta = Math.round(Math.abs(scoreA - scoreB) * 100) / 100;
    return {
      winner: scoreA > scoreB ? "A" : scoreB > scoreA ? "B" : "tie",
      scoreA, scoreB, delta,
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
