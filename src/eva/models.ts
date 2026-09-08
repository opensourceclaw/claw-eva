/** claw-eva v1.0.0 — Core Models */
import type { StructuralRiskBlock } from "./structural/types";

export type TaskDifficulty = "easy" | "medium" | "hard";
export type JudgementVerdict = "pass" | "fail" | "partial";
export type FailureCategory = "planning" | "execution" | "tool_use" | "logic" | "timeout" | "unknown";

export interface TaskSpec {
  id: string;
  description: string;
  repo?: string;
  baseCommit?: string;
  expectedPatch?: string;
  difficulty: TaskDifficulty;
  tags: string[];
  timeoutMs?: number;
}

export interface GroundedTask {
  spec: TaskSpec;
  successCriteria: string[];
  envSetup: string[];
  repository: { url: string; baseCommit: string };
}

export interface ReadinessReport {
  ready: boolean;
  sandboxOk: boolean;
  toolsAvailable: string[];
  toolsMissing: string[];
  permissionsGranted: string[];
  permissionsMissing: string[];
  issues: string[];
}

export interface ExecutionTrace {
  taskId: string;
  startTime: number;
  endTime: number;
  steps: ExecutionStep[];
  toolCalls: ToolCall[];
  output?: string;
  patch?: string;
}

export interface ExecutionStep {
  index: number;
  timestamp: number;
  action: string;
  detail: string;
  durationMs: number;
}

export interface ToolCall {
  tool: string;
  input: Record<string, unknown>;
  output?: string;
  error?: string;
  durationMs: number;
  timestamp: number;
}

export interface JudgementResult {
  verdict: JudgementVerdict;
  outcomeScore: number;
  trajectoryScore: number;
  failureCategory?: FailureCategory;
  failureReason?: string;
  details: string[];
  /**
   * v2.6.0 — structural contract risk block. Omitted (undefined) when the
   * trace has no patch or the diff was unparseable (parseError) — the
   * pre-2.6.0 evaluation path is unchanged (frozen surface).
   */
  structuralRisk?: StructuralRiskBlock;
}

export interface RegressionTest {
  id: string;
  taskId: string;
  description: string;
  testFn: string;
  expectedOutcome: string;
}

export interface FeedbackEntry {
  taskId: string;
  verdict: JudgementVerdict;
  failureCategory?: FailureCategory;
  learnedPattern?: string;
  timestamp: number;
}
