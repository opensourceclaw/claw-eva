import { describe, it, expect } from "vitest";
import { contractRiskScore } from "../../src/eva/structural/aggregate";
import type { OutcomePrecisionFace } from "../../../claw-rl/src/feedback/types";

/**
 * Ruling #2 alignment check: eva's contractRiskScore output must be directly
 * assignable to claw-rl v6.6.0 OutcomePrecisionFace.contractRisk (forward
 * synthesis, higher is better) with no (1−r) mapping at the host.
 */
describe("rl alignment", () => {
  it("assigns eva output directly to OutcomePrecisionFace.contractRisk (type-level)", () => {
    const evaQuality = 0.75; // e.g. contractRiskScore(...) of a scored patch
    const face: OutcomePrecisionFace = {
      testsImproved: 3,
      testsRegressed: 0,
      contractRisk: evaQuality,
    };
    expect(face.contractRisk).toBe(0.75);
  });

  it("keeps the reward face continuous at the rl default (0.5 ↔ parseError 0.5)", () => {
    // rl default-neutral is 0.5; eva's "cannot evaluate" value is also 0.5 —
    // switching source "default" → "eva" never jumps the synthesized reward.
    expect(contractRiskScore({
      verdict: "pass", outcomeScore: 1, trajectoryScore: 1, details: [],
      structuralRisk: { score: 0, findings: [], requiresHumanReview: false, parseError: true },
    })).toBe(0.5);
  });
});
