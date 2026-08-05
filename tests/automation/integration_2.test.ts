import { describe, it, expect } from "vitest";
import { EvalScheduler } from "../../src/eva/automation/scheduler";
import { EvalReporter } from "../../src/eva/automation/reporter";
import { TrendTracker } from "../../src/eva/automation/trend_tracker";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Integration 2", () => {
  it("full flow: evaluate → report → track → RSI", () => {
    const evaluator = new MultiMetricEvaluator();
    const reporter = new EvalReporter();
    const tracker = new TrendTracker();
    const result = evaluator.evaluate({ testsPassed: 8, testsTotal: 10, durationMs: 5000, tokensUsed: 2000, attemptCount: 1, failureCount: 0 });
    expect(reporter.generate(result)).toContain("Evaluation Report");
    tracker.record(result);
    expect(tracker.analyze().direction).toBe("stable");
    expect(tracker.exportForRSI().type).toBe("evaluation_trend");
  });
});
