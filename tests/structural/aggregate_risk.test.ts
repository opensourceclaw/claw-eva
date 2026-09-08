import { describe, it, expect } from "vitest";
import { aggregateRisk } from "../../src/eva/structural/aggregate";
import { SEVERITY_WEIGHT } from "../../src/eva/structural/constants";
import type { StructuralFinding, Severity } from "../../src/eva/structural/types";

const finding = (severity: Severity, confidence: number): StructuralFinding => ({
  kind: "union_collapse",
  severity,
  confidence,
  filePath: "src/x.ts",
  location: { hunkIndex: 0 },
  description: "test finding",
  evidence: { removed: [], added: [] },
});

describe("aggregateRisk", () => {
  it("returns 0 for an empty finding list", () => {
    expect(aggregateRisk([])).toBe(0);
  });

  it("weights severities (high 0.4 / medium 0.2 / low 0.05)", () => {
    expect(aggregateRisk([finding("high", 1)])).toBeCloseTo(0.4, 5);
    expect(aggregateRisk([finding("medium", 1)])).toBeCloseTo(0.2, 5);
    expect(aggregateRisk([finding("low", 1)])).toBeCloseTo(0.05, 5);
    expect(SEVERITY_WEIGHT.high).toBe(0.4);
  });

  it("discounts by confidence instead of dropping low-confidence evidence", () => {
    expect(aggregateRisk([finding("medium", 0.5)])).toBeCloseTo(0.1, 5);
    expect(aggregateRisk([finding("high", 0.9)])).toBeCloseTo(0.36, 5);
  });

  it("caps the aggregate at 1.0 across many findings", () => {
    const many = Array.from({ length: 10 }, () => finding("high", 1));
    expect(aggregateRisk(many)).toBe(1);
    expect(aggregateRisk(many)).toBeLessThanOrEqual(1);
  });
});
