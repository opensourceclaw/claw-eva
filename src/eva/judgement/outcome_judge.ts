/** claw-eva Stage 4 — Multi-level Judgement & Failure Attribution */
import type { ExecutionTrace, FailureCategory, JudgementResult, JudgementVerdict } from "../models";
import { HUMAN_REVIEW_THRESHOLD_DEFAULT } from "../structural/constants";
import { checkStructuralContract } from "../structural/contract_checker";
import { aggregateRisk } from "../structural/aggregate";

export class OutcomeJudge {
  evaluate(trace: ExecutionTrace, expectedPatch?: string): Omit<JudgementResult, "trajectoryScore"> {
    const details: string[] = [];
    let outcomeScore = 0;
    let verdict: JudgementVerdict = "fail";

    // Check output existence
    if (trace.output) {
      outcomeScore += 0.3;
      details.push("Output produced");
    }

    // Check patch
    if (trace.patch) {
      outcomeScore += 0.3;
      details.push("Patch generated");
      if (expectedPatch && trace.patch.includes(expectedPatch.slice(0, 20))) {
        outcomeScore += 0.2;
        details.push("Patch matches expected");
      }
    }

    // Check tool usage
    if (trace.toolCalls.length > 0) {
      outcomeScore += 0.1;
      details.push(`${trace.toolCalls.length} tool calls`);
    }

    // Check no errors
    const hasErrors = trace.toolCalls.some((c) => c.error);
    if (!hasErrors) {
      outcomeScore += 0.1;
      details.push("No tool errors");
    }

    if (outcomeScore >= 0.7) verdict = "pass";
    else if (outcomeScore >= 0.4) verdict = "partial";

    return { verdict, outcomeScore: Math.round(outcomeScore * 100) / 100, details };
  }
}

export class TrajectoryJudge {
  evaluate(trace: ExecutionTrace): { score: number; issues: string[] } {
    const issues: string[] = [];
    let score = 1.0;

    // Too few steps
    if (trace.steps.length < 3) {
      score -= 0.2;
      issues.push("Few execution steps");
    }

    // Too many tool calls without output
    if (trace.toolCalls.length > 20 && !trace.output) {
      score -= 0.3;
      issues.push("Many tool calls but no output");
    }

    // Errors in tool calls
    const errorCalls = trace.toolCalls.filter((c) => c.error);
    if (errorCalls.length > 0) {
      score -= errorCalls.length * 0.1;
      issues.push(`${errorCalls.length} tool errors`);
    }

    // Timeout
    const duration = trace.endTime - trace.startTime;
    if (duration > 300000) { // 5 min
      score -= 0.2;
      issues.push(`Execution took ${Math.round(duration / 1000)}s`);
    }

    return { score: Math.max(0, Math.round(score * 100) / 100), issues };
  }
}

export class FailureAttributor {
  attribute(
    trace: ExecutionTrace,
    trajectoryIssues: string[]
  ): { category: FailureCategory; reason: string } | null {
    if (trajectoryIssues.length === 0) return null;

    const reasons = trajectoryIssues.join(" ");
    const lowerReasons = reasons.toLowerCase();

    if (lowerReasons.includes("timeout") || trace.endTime - trace.startTime > 300000) {
      return { category: "timeout", reason: "Execution exceeded time limit" };
    }
    if (lowerReasons.includes("tool error") || trace.toolCalls.some((c) => c.error)) {
      return { category: "tool_use", reason: `Tool errors: ${trace.toolCalls.filter((c) => c.error).map((c) => c.tool).join(", ")}` };
    }
    if (lowerReasons.includes("no output") || !trace.output) {
      return { category: "execution", reason: "No output produced" };
    }
    if (lowerReasons.includes("few")) {
      return { category: "planning", reason: "Incomplete execution plan" };
    }

    return { category: "unknown", reason: "Undetermined failure" };
  }
}

export class MultiLevelJudge {
  private outcome = new OutcomeJudge();
  private trajectory = new TrajectoryJudge();
  private attributor = new FailureAttributor();
  /** v2.6.0 — structuralRisk.requiresHumanReview threshold (constant by default). */
  private humanReviewThreshold: number;

  constructor(opts?: { humanReviewThreshold?: number }) {
    this.humanReviewThreshold = opts?.humanReviewThreshold ?? HUMAN_REVIEW_THRESHOLD_DEFAULT;
  }

  get threshold(): number {
    return this.humanReviewThreshold;
  }

  evaluate(trace: ExecutionTrace, expectedPatch?: string): JudgementResult {
    const outResult = this.outcome.evaluate(trace, expectedPatch);
    const trajResult = this.trajectory.evaluate(trace);
    const trajectoryScore = trajResult.score;

    const failure = outResult.verdict !== "pass"
      ? this.attributor.attribute(trace, trajResult.issues)
      : null;

    const result: JudgementResult = {
      verdict: outResult.verdict,
      outcomeScore: outResult.outcomeScore,
      trajectoryScore,
      failureCategory: failure?.category,
      failureReason: failure?.reason,
      details: [...outResult.details, ...trajResult.issues],
    };

    // v2.6.0 — structural contract check at the single judgement convergence
    // point (covers evaluate/score/compare). Only when a patch exists;
    // parseError or a clean check leaves structuralRisk omitted (frozen path).
    if (trace.patch) {
      const check = checkStructuralContract(trace.patch);
      if (!check.parseError && check.findings.length > 0) {
        const score = aggregateRisk(check.findings);
        result.structuralRisk = {
          score,
          findings: check.findings,
          requiresHumanReview: score >= this.humanReviewThreshold,
        };
      }
    }

    return result;
  }
}
