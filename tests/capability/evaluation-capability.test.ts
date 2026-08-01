/** claw-eva v2.0.0 — EvaluationCapability Tests */
import { describe, it, expect, beforeEach } from "vitest";
import { EvaluationCapability } from "../../src/capability/evaluation-capability";
import type { TaskSpec } from "../../src/eva/models";

const makeSpec = (overrides?: Partial<TaskSpec>): TaskSpec => ({
  id: "task-1",
  description: "fix the login bug",
  difficulty: "medium",
  tags: ["bug"],
  ...overrides,
});

describe("EvaluationCapability", () => {
  let cap: EvaluationCapability;

  beforeEach(() => {
    cap = new EvaluationCapability();
  });

  it("should have name 'evaluation'", () => {
    expect(cap.name).toBe("evaluation");
  });

  it("should have version '2.0.0'", () => {
    expect(cap.version).toBe("2.0.0");
  });

  it("should evaluate a task spec", async () => {
    const spec = makeSpec();
    const result = await cap.evaluate(spec);

    expect(result.taskId).toBe("task-1");
    expect(result.groundedTask).toBeDefined();
    expect(result.groundedTask.successCriteria.length).toBeGreaterThan(0);
    expect(result.readiness).toBeDefined();
    expect(result.readiness.ready).toBe(true);
    expect(result.trace).toBeDefined();
    expect(result.judgement).toBeDefined();
    expect(result.regressions.length).toBeGreaterThan(0);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });

  it("should evaluate a refactor task", async () => {
    const spec = makeSpec({ description: "refactor the auth module", id: "task-2" });
    const result = await cap.evaluate(spec);
    expect(result.groundedTask).toBeDefined();
  });

  it("should score a trace", async () => {
    const spec = makeSpec();
    const { trace } = await cap.evaluate(spec);
    const score = await cap.score(trace);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it("should score with expectedPatch", async () => {
    const spec = makeSpec();
    const { trace } = await cap.evaluate(spec);
    const score = await cap.score(trace, spec.expectedPatch);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it("should compare two traces", async () => {
    const specA = makeSpec({ id: "task-a" });
    const specB = makeSpec({ id: "task-b" });
    const resultA = await cap.evaluate(specA);
    const resultB = await cap.evaluate(specB);

    const cmp = await cap.compare(resultA.trace, resultB.trace);
    expect(["A", "B", "tie"]).toContain(cmp.winner);
    expect(cmp.scoreA).toBeGreaterThanOrEqual(0);
    expect(cmp.scoreB).toBeGreaterThanOrEqual(0);
    expect(cmp.delta).toBeGreaterThanOrEqual(0);
  });

  it("should dispose cleanly", async () => {
    await cap.dispose();
    const spec = makeSpec();
    await expect(cap.evaluate(spec)).rejects.toThrow("disposed");
  });

  it("dispose should be idempotent", async () => {
    await cap.dispose();
    await cap.dispose(); // should not throw
  });
});
