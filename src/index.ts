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

// v2.7.0: family evaluation-result contract (P3-3.1; eva = owner)
// NOTE (implementation-period flag, 2026-09-20): the bare type name
// `EvaluationResult` is already owned by the v2.0.0 capability face
// (./capability/index, frozen/additive-only). The canonical contract type is
// therefore re-exported here under the explicit alias `EvaluationResultContract`
// — the module (src/eva/evaluation_result.ts) keeps the canonical name for
// module-path imports and for vendored copies (rl/cog, P3-3.2/3.3).
export {
  toEvaluationResult,
  toEvaluationResultFromRl,
  toEvaluationResultFromCog,
  EVALUATION_RESULT_SCHEMA_VERSION,
} from "./eva/evaluation_result";
export type {
  CanonicalVerdict,
  EvaluationResult as EvaluationResultContract,
  JudgementResultLike,
  PrmResultLike,
  MetaDResultLike,
} from "./eva/evaluation_result";
