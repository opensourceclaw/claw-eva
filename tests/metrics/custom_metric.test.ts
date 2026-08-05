import { describe, it, expect } from "vitest";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Custom Metric", () => {
  it("adds custom metric to evaluation", () => {
    const e = new MultiMetricEvaluator();
    e.addCustomMetric("coverage", (i) => (i.coverage as number) ?? 0, 0.1);
    const r = e.evaluate({ testsPassed: 10, testsTotal: 10, durationMs: 100, tokensUsed: 10, attemptCount: 1, failureCount: 0, coverage: 0.85 });
    expect(r.weights.coverage).toBe(0.1);
  });
  it("custom metric affects overall score", () => {
    const e = new MultiMetricEvaluator();
    e.addCustomMetric("bonus", () => 1.0, 0.5);
    const r = e.evaluate({});
    expect(r.overallScore).toBeGreaterThan(0);
  });
});
