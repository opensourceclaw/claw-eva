import { describe, it, expect } from "vitest";
import { TrendTracker } from "../../src/eva/automation/trend_tracker";
describe("TrendTracker Edge", () => {
  it("trims history to max", () => { const t = new TrendTracker(3); for(let i=0;i<5;i++) t.record({overallScore:i/10,dimensions:{quality:0,latency:0,cost:0,reliability:0},weights:{},raw:{}}); expect(t.getHistory().length).toBe(3); });
  it("dimension trends reported", () => { const t = new TrendTracker(); t.record({overallScore:0.5,dimensions:{quality:0.3,latency:0.5,cost:0.5,reliability:0.5},weights:{},raw:{}}); t.record({overallScore:0.7,dimensions:{quality:0.8,latency:0.5,cost:0.5,reliability:0.5},weights:{},raw:{}}); expect(t.analyze().dimensionTrends.quality).toBe("improving"); });
});
