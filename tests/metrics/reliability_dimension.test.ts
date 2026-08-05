import { describe, it, expect } from "vitest";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Reliability Dimension", () => {
  const e = new MultiMetricEvaluator();
  it("no failures returns 1", () => expect(e.evaluate({ attemptCount: 5, failureCount: 0 }).dimensions.reliability).toBe(1));
  it("some failures scales down", () => expect(e.evaluate({ attemptCount: 5, failureCount: 2 }).dimensions.reliability).toBe(0.6));
});
