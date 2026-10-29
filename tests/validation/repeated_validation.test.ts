/** claw-eva v2.9.0 — repeated validation ruling (plan §2/§3). */
import { describe, it, expect } from "vitest";
import {
  REPEATED_VALIDATION_EVENT_KIND,
  VALIDATION_REPEATS,
  buildRepeatedValidationSummary,
  evaluateRepeatedValidation,
  type ValidationRun,
} from "../../src/eva/validation/repeated_validation";

const run = (runId: string, score: number, evidenceRef?: string): ValidationRun => ({
  runId,
  score,
  ...(evidenceRef ? { evidenceRef } : {}),
});

describe("repeated validation — legacy path", () => {
  it("non-repeat-required suites keep the exact single-run result", () => {
    const result = evaluateRepeatedValidation({
      suiteId: "unit",
      runs: [run("r1", 0.9)],
    });
    expect(result).toEqual({
      status: "single-run",
      suiteId: "unit",
      repeats: 1,
      score: 0.9,
      run: { runId: "r1", score: 0.9 },
    });
    expect(buildRepeatedValidationSummary(result, { pipelineId: "p1", writtenAt: 1 })).toBeNull();
  });

  it("a non-repeat-required suite with no runs is honest, not a default pass", () => {
    const result = evaluateRepeatedValidation({ suiteId: "unit", runs: [] });
    expect(result.status).toBe("insufficient-repeats");
    if (result.status !== "insufficient-repeats") return;
    expect(result).toMatchObject({ required: VALIDATION_REPEATS.default, observed: 0 });
  });
});

describe("repeated validation — repeat-required", () => {
  it("one run → insufficient-repeats with no mean", () => {
    const result = evaluateRepeatedValidation({
      suiteId: "obs-l25-1",
      repeatRequired: true,
      runs: [run("r1", 1)],
    });
    expect(result.status).toBe("insufficient-repeats");
    expect("mean" in result).toBe(false);
    if (result.status !== "insufficient-repeats") return;
    expect(result).toMatchObject({ required: 2, observed: 1 });
    expect(result.note).toContain("no default pass");

    const event = buildRepeatedValidationSummary(result, { pipelineId: "p1", writtenAt: 5 });
    expect(event).toMatchObject({
      kind: REPEATED_VALIDATION_EVENT_KIND,
      writer: "TestAgent",
      status: "insufficient-repeats",
      repeats: 1,
      required: 2,
      mean: null,
      runRefs: ["r1"],
    });
  });

  it("isolation: minRepeats is clamped to the protocol minimum of 2", () => {
    const result = evaluateRepeatedValidation({
      suiteId: "load",
      repeatRequired: true,
      runs: [run("r1", 1)],
      minRepeats: 1,
    });
    expect(result.status).toBe("insufficient-repeats");
    if (result.status === "insufficient-repeats") expect(result.required).toBe(2);
  });

  it("N runs → mean is the ruling input", () => {
    const result = evaluateRepeatedValidation({
      suiteId: "obs-l25-1",
      repeatRequired: true,
      runs: [run("r1", 0.8, "receipt-a"), run("r2", 0.6, "receipt-b")],
    });
    expect(result).toEqual({
      status: "ok",
      suiteId: "obs-l25-1",
      repeats: 2,
      required: 2,
      mean: 0.7,
      scores: [0.8, 0.6],
      runs: [
        { runId: "r1", score: 0.8, evidenceRef: "receipt-a" },
        { runId: "r2", score: 0.6, evidenceRef: "receipt-b" },
      ],
    });

    const event = buildRepeatedValidationSummary(result, { pipelineId: "p1", writtenAt: 5 });
    expect(event).toMatchObject({
      schemaVersion: 1,
      kind: REPEATED_VALIDATION_EVENT_KIND,
      id: "repeated-validation-summary:p1:obs-l25-1",
      writer: "TestAgent",
      status: "ok",
      repeats: 2,
      required: 2,
      mean: 0.7,
      scores: [0.8, 0.6],
      runRefs: ["receipt-a", "receipt-b"],
      conditions: { repeatRequired: true },
    });
  });

  it("non-finite runs are excluded from the mean and the observed count", () => {
    const result = evaluateRepeatedValidation({
      suiteId: "load",
      repeatRequired: true,
      runs: [run("r1", 0.8), run("bad", Number.NaN), run("r2", 0.6)],
    });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.repeats).toBe(2);
    expect(result.mean).toBe(0.7);
  });

  it("minRepeats above 2 is honored", () => {
    const result = evaluateRepeatedValidation({
      suiteId: "load",
      repeatRequired: true,
      runs: [run("r1", 1), run("r2", 1)],
      minRepeats: 3,
    });
    expect(result.status).toBe("insufficient-repeats");
    if (result.status === "insufficient-repeats") {
      expect(result.required).toBe(3);
      expect(result.observed).toBe(2);
    }
  });
});
