import { describe, it, expect } from "vitest";
import { contractRiskScore } from "../../src/eva/structural/aggregate";
import { UNAVAILABLE_QUALITY_SCORE } from "../../src/eva/structural/constants";
import type { JudgementResult } from "../../src/eva/models";
import type { StructuralRiskBlock } from "../../src/eva/structural/types";

const base: JudgementResult = {
  verdict: "pass",
  outcomeScore: 0.9,
  trajectoryScore: 0.85,
  details: [],
};

const block = (over: Partial<StructuralRiskBlock>): StructuralRiskBlock => ({
  score: 0,
  findings: [],
  requiresHumanReview: false,
  ...over,
});

describe("contractRiskScore (ruling #2 — quality semantics, higher is better)", () => {
  it("returns 1.0 when no structuralRisk block is present (no patch → clean)", () => {
    expect(contractRiskScore(base)).toBe(1.0);
  });

  it("returns 1.0 for a block with no findings (evaluated clean, NOT 0.5)", () => {
    expect(contractRiskScore({ ...base, structuralRisk: block({}) })).toBe(1.0);
  });

  it("inverts the internal risk score (1 − aggregateRisk)", () => {
    expect(contractRiskScore({ ...base, structuralRisk: block({ score: 0.4 }) })).toBeCloseTo(0.6, 5);
    expect(contractRiskScore({ ...base, structuralRisk: block({ score: 1 }) })).toBe(0);
  });

  it("returns the conservative neutral 0.5 when the patch was unparseable", () => {
    expect(contractRiskScore({ ...base, structuralRisk: block({ parseError: true }) }))
      .toBe(UNAVAILABLE_QUALITY_SCORE);
  });

  it("stays within [0,1] even for out-of-range internal scores", () => {
    expect(contractRiskScore({ ...base, structuralRisk: block({ score: 3 }) })).toBe(0);
    expect(contractRiskScore({ ...base, structuralRisk: block({ score: -2 }) })).toBe(1);
  });
});
