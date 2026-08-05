import { describe, it, expect } from "vitest";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Latency Dimension", () => {
  const e = new MultiMetricEvaluator();
  it("fast execution scores high", () => expect(e.evaluate({ durationMs: 1000 }).dimensions.latency).toBeGreaterThan(0.9));
  it("slow execution scores low", () => expect(e.evaluate({ durationMs: 50000 }).dimensions.latency).toBeLessThan(0.2));
});
