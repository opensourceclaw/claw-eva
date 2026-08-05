import { describe, it, expect } from "vitest";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Cost Dimension", () => {
  const e = new MultiMetricEvaluator();
  it("low tokens scores high", () => expect(e.evaluate({ tokensUsed: 100 }).dimensions.cost).toBeGreaterThan(0.99));
  it("high tokens scores low", () => expect(e.evaluate({ tokensUsed: 90000 }).dimensions.cost).toBeLessThan(0.2));
});
