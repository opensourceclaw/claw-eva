import { describe, it, expect } from "vitest";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Edge Metric 6", () => {
  it("all max", () => { const r = new MultiMetricEvaluator().evaluate({ testsPassed:999,testsTotal:999,durationMs:1,tokensUsed:1,attemptCount:1,failureCount:0 }); expect(r.overallScore).toBeGreaterThan(0.9); });
  it("all min", () => { const r = new MultiMetricEvaluator().evaluate({ testsPassed:0,testsTotal:999,durationMs:99999,tokensUsed:99999,attemptCount:1,failureCount:1 }); expect(r.overallScore).toBeLessThan(0.2); });
  it("zero inputs", () => { expect(new MultiMetricEvaluator().evaluate({}).overallScore).toBeGreaterThanOrEqual(0); });
});
