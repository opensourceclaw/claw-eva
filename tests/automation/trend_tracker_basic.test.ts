import { describe, it, expect } from "vitest";
import { TrendTracker } from "../../src/eva/automation/trend_tracker";
describe("TrendTracker", () => {
  it("starts stable with no data", () => expect(new TrendTracker().analyze().direction).toBe("stable"));
  it("detects improving trend", () => { const t = new TrendTracker(); t.record({overallScore:0.5,dimensions:{quality:0.5,latency:0.5,cost:0.5,reliability:0.5},weights:{},raw:{}}); t.record({overallScore:0.9,dimensions:{quality:0.9,latency:0.9,cost:0.9,reliability:0.9},weights:{},raw:{}}); expect(t.analyze().direction).toBe("improving"); });
  it("detects declining trend", () => { const t = new TrendTracker(); t.record({overallScore:0.9,dimensions:{quality:0.9,latency:0.9,cost:0.9,reliability:0.9},weights:{},raw:{}}); t.record({overallScore:0.5,dimensions:{quality:0.5,latency:0.5,cost:0.5,reliability:0.5},weights:{},raw:{}}); expect(t.analyze().direction).toBe("declining"); });
  it("exports RSI format", () => { const t = new TrendTracker(); t.record({overallScore:1,dimensions:{quality:1,latency:1,cost:1,reliability:1},weights:{},raw:{}}); expect(t.exportForRSI().type).toBe("evaluation_trend"); });
});
