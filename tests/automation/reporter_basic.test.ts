import { describe, it, expect } from "vitest";
import { EvalReporter } from "../../src/eva/automation/reporter";
const r = { overallScore: 0.85, dimensions: { quality: 0.9, latency: 0.8, cost: 0.7, reliability: 0.95 }, weights: {}, raw: {} };
describe("EvalReporter", () => {
  const reporter = new EvalReporter();
  it("generates markdown", () => expect(reporter.generate(r)).toContain("## Evaluation Report"));
  it("generates JSON", () => { const j = reporter.generate(r, { format: "json" }); expect(()=>JSON.parse(j)).not.toThrow(); });
  it("markdown includes score", () => expect(reporter.generate(r)).toContain("0.85"));
  it("summarizeHistory returns avg", () => expect(reporter.summarizeHistory([r, r])).toContain("0.85"));
});
