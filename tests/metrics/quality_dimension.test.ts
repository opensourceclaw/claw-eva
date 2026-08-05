import { describe, it, expect } from "vitest";
import { MultiMetricEvaluator } from "../../src/eva/metrics/multi_metric";
describe("Quality Dimension", () => {
  const e = new MultiMetricEvaluator();
  it("all passed returns 1", () => expect(e.evaluate({ testsPassed: 10, testsTotal: 10 }).dimensions.quality).toBe(1));
  it("half passed returns 0.5", () => expect(e.evaluate({ testsPassed: 5, testsTotal: 10 }).dimensions.quality).toBe(0.5));
  it("zero tests defaults", () => expect(e.evaluate({}).dimensions.quality).toBe(0));
});
