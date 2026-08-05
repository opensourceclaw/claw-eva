import { describe, it, expect } from "vitest";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Weighted Aggregation", () => {
  it("default weights produce overall score", () => {
    const r = new MultiMetricEvaluator().evaluate({ testsPassed: 8, testsTotal: 10, durationMs: 1000, tokensUsed: 100, attemptCount: 1, failureCount: 0 });
    expect(r.overallScore).toBeGreaterThan(0.5);
    expect(r.weights.quality).toBe(0.5);
    expect(r.weights.latency).toBe(0.2);
  });
  it("custom weights apply correctly", () => {
    const r = new MultiMetricEvaluator({ quality: 0.8, latency: 0.1, cost: 0.05, reliability: 0.05 }).evaluate({ testsPassed: 10, testsTotal: 10, durationMs: 100, tokensUsed: 10, attemptCount: 1, failureCount: 0 });
    expect(r.overallScore).toBeGreaterThan(0.9);
  });
});
