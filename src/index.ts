/** claw-eva v2.0.0 — Five-stage Evaluation Lifecycle */
export { TaskGrounding } from "./eva/grounding/task_parser";
export { ReadinessValidator } from "./eva/readiness/sandbox_check";
export { ControlledRunner } from "./eva/execution/controlled_run";
export { MultiLevelJudge, OutcomeJudge, TrajectoryJudge, FailureAttributor } from "./eva/judgement/outcome_judge";
export { TestGenerator, FeedbackLoop } from "./eva/regression/feedback_loop";
export type {
  TaskSpec, GroundedTask, ReadinessReport, ExecutionTrace, ExecutionStep,
  ToolCall, JudgementResult, JudgementVerdict, FailureCategory, RegressionTest, FeedbackEntry
} from "./eva/models";

// v2.0.0: Capability Layer
export { EvaluationCapability } from "./capability/index";
export type {
  IEvaluationCapability,
  EvalOptions, EvaluationResult, ComparisonResult,
} from "./capability/index";

// v2.6.0: Structural contract checker
export { checkStructuralContract, parseUnifiedDiff, aggregateRisk, contractRiskScore } from "./eva/structural";
export {
  HUMAN_REVIEW_THRESHOLD_DEFAULT,
} from "./eva/structural";
export type {
  StructuralFinding, StructuralHint, StructuralCheckResult, StructuralRiskBlock,
  FindingKind, Severity, ParsedDiff, DiffFile, DiffHunk, DiffChange,
} from "./eva/structural";
