/** claw-eva v2.0.0 — IEvaluationCapability Contract Tests */
import { describe, it, expect } from "vitest";
import { EvaluationCapability } from "../../src/capability/evaluation-capability";
import type { IEvaluationCapability } from "../../src/capability/types";

describe("IEvaluationCapability Contract", () => {
  it("EvaluationCapability satisfies IEvaluationCapability", () => {
    const cap: IEvaluationCapability = new EvaluationCapability();
    expect(cap.name).toBe("evaluation");
    expect(cap.version).toBe("2.0.0");
    expect(typeof cap.evaluate).toBe("function");
    expect(typeof cap.score).toBe("function");
    expect(typeof cap.compare).toBe("function");
    expect(typeof cap.dispose).toBe("function");
  });

  it("all methods return Promises", async () => {
    const cap = new EvaluationCapability();
    const spec = { id: "t1", description: "test", difficulty: "easy" as const, tags: [] };
    const result = await cap.evaluate(spec);
    const scoreP = cap.score(result.trace);
    const cmpP = cap.compare(result.trace, result.trace);
    expect(scoreP).toBeInstanceOf(Promise);
    expect(cmpP).toBeInstanceOf(Promise);
    await scoreP;
    await cmpP;
    await cap.dispose();
  });

  it("evaluate returns all required fields", async () => {
    const cap = new EvaluationCapability();
    const result = await cap.evaluate({ id: "t1", description: "test", difficulty: "easy", tags: [] });
    expect(result).toHaveProperty("taskId");
    expect(result).toHaveProperty("groundedTask");
    expect(result).toHaveProperty("readiness");
    expect(result).toHaveProperty("trace");
    expect(result).toHaveProperty("judgement");
    expect(result).toHaveProperty("regressions");
    expect(result).toHaveProperty("durationMs");
    await cap.dispose();
  });

  it("compare result has winner, scores, delta", async () => {
    const cap = new EvaluationCapability();
    const spec = { id: "t1", description: "test", difficulty: "easy" as const, tags: [] };
    const r = await cap.evaluate(spec);
    const cmp = await cap.compare(r.trace, r.trace);
    expect(["A", "B", "tie"]).toContain(cmp.winner);
    expect(typeof cmp.scoreA).toBe("number");
    expect(typeof cmp.scoreB).toBe("number");
    expect(typeof cmp.delta).toBe("number");
    await cap.dispose();
  });
});
