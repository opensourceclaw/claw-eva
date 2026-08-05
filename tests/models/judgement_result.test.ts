import { describe, it, expect } from "vitest";
import type { JudgementResult } from "../src/eva/models";
describe("JudgementResult", () => {
  it("pass result", () => { const r: JudgementResult = { verdict:"pass",outcomeScore:0.9,details:[],trajectoryScore:0.85 }; expect(r.verdict).toBe("pass"); });
  it("fail result with category", () => { const r: JudgementResult = { verdict:"fail",outcomeScore:0.1,details:[],trajectoryScore:0.05,failureCategory:"planning",failureReason:"bad plan" }; expect(r.failureCategory).toBe("planning"); });
});
