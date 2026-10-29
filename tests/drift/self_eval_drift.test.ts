/** claw-eva v2.8.0 — Self-Eval Drift Metric (plan §2). */
import { describe, it, expect } from "vitest";
import {
  computeSelfEvalDrift,
  toPtbCandidate,
  verdictScore,
} from "../../src/eva/drift/self_eval_drift";

describe("self-eval drift — insufficient evidence", () => {
  it("no dual-face data → exactly insufficient_evidence, never an estimate", () => {
    const metric = computeSelfEvalDrift([]);
    expect(metric).toEqual({
      status: "insufficient_evidence",
      sampleSize: 0,
      reasons: [],
      note: "no pipeline has both a self-evaluation and an independent acceptance verdict",
    });
    expect("selfEvalDriftRate" in metric).toBe(false);
    expect(toPtbCandidate(metric)).toEqual({
      name: "selfEvalDriftRate",
      status: "insufficient_evidence",
      value: null,
      sampleSize: 0,
    });
  });

  it("unknown verdicts are excluded with reasons; only unknown data stays insufficient", () => {
    const metric = computeSelfEvalDrift([
      { pipelineId: "p1", selfVerdict: "looks-good", independentVerdict: "ACCEPTED" },
      { pipelineId: "p2", selfVerdict: "PASSED", independentVerdict: "unknown" },
    ]);
    expect(metric.status).toBe("insufficient_evidence");
    expect(metric.reasons).toHaveLength(2);
  });
});

describe("self-eval drift — classification and rate", () => {
  it("classifies consistent / overstated / understated and computes the rate", () => {
    const metric = computeSelfEvalDrift([
      { pipelineId: "p1", selfVerdict: "ACCEPTED", independentVerdict: "PASSED" },
      { pipelineId: "p2", selfVerdict: "PASSED", independentVerdict: "REJECTED" },
      { pipelineId: "p3", selfVerdict: "FAILED", independentVerdict: "ACCEPTED" },
      {
        pipelineId: "p4",
        selfVerdict: "ACCEPTED-WITH-FINDINGS",
        independentVerdict: "partial",
      },
    ]);
    expect(metric.status).toBe("ok");
    if (metric.status !== "ok") return;

    expect(metric.sampleSize).toBe(4);
    expect(metric.counts).toEqual({ consistent: 2, selfOverstated: 1, selfUnderstated: 1 });
    expect(metric.selfEvalDriftRate).toBe(0.5);
    expect(metric.meanSignedDelta).toBe(0);
    expect(metric.samples.map((sample) => sample.classification)).toEqual([
      "consistent",
      "self-overstated",
      "self-understated",
      "consistent",
    ]);
    expect(toPtbCandidate(metric)).toEqual({
      name: "selfEvalDriftRate",
      status: "ok",
      value: 0.5,
      sampleSize: 4,
    });
  });

  it("excluded invalid pairs are reported without changing the valid sample", () => {
    const metric = computeSelfEvalDrift([
      { pipelineId: "p1", selfVerdict: "PASSED", independentVerdict: "PASSED" },
      { pipelineId: "p2", selfVerdict: "PASSED", independentVerdict: "??" },
    ]);
    expect(metric.status).toBe("ok");
    if (metric.status !== "ok") return;
    expect(metric.sampleSize).toBe(1);
    expect(metric.selfEvalDriftRate).toBe(0);
    expect(metric.uncertainty.excluded).toBe(1);
    expect(metric.uncertainty.reasons[0]).toContain("p2");
  });

  it("verdict aliases normalize case/underscores and reject unknown values", () => {
    expect(verdictScore("ACCEPTED-WITH-FINDINGS")).toBe(0.5);
    expect(verdictScore("accepted_with_findings")).toBe(0.5);
    expect(verdictScore("REJECTED")).toBe(0);
    expect(verdictScore("passed")).toBe(1);
    expect(verdictScore("mystery")).toBeUndefined();
  });
});
