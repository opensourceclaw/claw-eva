import { describe, it, expect } from "vitest";
import { EvalReporter } from "../../src/eva/automation/reporter";
describe("EvalReporter Edge", () => {
  const reporter = new EvalReporter();
  it("empty history returns no evaluations", () => expect(reporter.summarizeHistory([])).toContain("No evaluations"));
  it("JSON with raw data", () => { const j = reporter.generate({ overallScore:1,dimensions:{quality:1,latency:1,cost:1,reliability:1},weights:{},raw:{data:42}},{format:"json",includeRaw:true}); expect(JSON.parse(j).raw.data).toBe(42); });
});
