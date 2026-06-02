/** claw-eva Stage 5 — Continuous Regression & Feedback */
import type { FeedbackEntry, JudgementResult, RegressionTest, TaskSpec } from "../models";

export class TestGenerator {
  generate(task: TaskSpec, result: JudgementResult): RegressionTest[] {
    const tests: RegressionTest[] = [];
    const ts = Date.now();

    if (result.failureCategory) {
      tests.push({
        id: `reg-${task.id}-${ts}`,
        taskId: task.id,
        description: `Regression for ${result.failureCategory} failure: ${result.failureReason ?? "unknown"}`,
        testFn: `validate_no_${result.failureCategory}_failure`,
        expectedOutcome: "pass",
      });
    }

    tests.push({
      id: `reg-${task.id}-outcome-${ts}`,
      taskId: task.id,
      description: `Outcome regression for ${task.description.slice(0, 50)}`,
      testFn: `validate_outcome_score >= 0.7`,
      expectedOutcome: "pass",
    });

    return tests;
  }
}

export class FeedbackLoop {
  private entries: FeedbackEntry[] = [];

  record(taskId: string, result: JudgementResult): FeedbackEntry {
    const entry: FeedbackEntry = {
      taskId,
      verdict: result.verdict,
      failureCategory: result.failureCategory,
      learnedPattern: result.failureReason
        ? `Avoid: ${result.failureReason}`
        : undefined,
      timestamp: Date.now(),
    };
    this.entries.push(entry);
    return entry;
  }

  getPatterns(): string[] {
    const failurePatterns = this.entries
      .filter((e) => e.verdict === "fail" && e.learnedPattern)
      .map((e) => e.learnedPattern!);

    const unique = [...new Set(failurePatterns)];
    return unique.slice(-10);
  }

  successRate(): number {
    if (this.entries.length === 0) return 1;
    const passed = this.entries.filter((e) => e.verdict === "pass").length;
    return Math.round((passed / this.entries.length) * 100) / 100;
  }

  recentFailures(limit = 5): FeedbackEntry[] {
    return this.entries
      .filter((e) => e.verdict !== "pass")
      .slice(-limit);
  }

  reset(): void { this.entries = []; }
}
