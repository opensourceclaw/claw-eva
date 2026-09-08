import { describe, it, expect } from "vitest";
import { MultiLevelJudge } from "../../src/eva/judgement/outcome_judge";
import type { ExecutionTrace } from "../../src/eva/models";
import { HUMAN_REVIEW_THRESHOLD_DEFAULT } from "../../src/eva/structural/constants";

const S1_PATCH = [
  "--- a/src/status.ts",
  "+++ b/src/status.ts",
  "@@ -1,2 +1,2 @@",
  "-export enum Status { Active = \"active\", Inactive = \"inactive\" }",
  "+export type Status = string;",
].join("\n");

const makeTrace = (patch?: string): ExecutionTrace => ({
  taskId: "t1",
  startTime: 0,
  endTime: 100,
  steps: [{ index: 0, timestamp: 0, action: "edit", detail: "x", durationMs: 10 }],
  toolCalls: [],
  output: "done",
  patch,
});

describe("MultiLevelJudge × structural contract (T3 integration)", () => {
  it("mounts structuralRisk when the patch carries a detectable finding", () => {
    const r = new MultiLevelJudge().evaluate(makeTrace(S1_PATCH));
    expect(r.structuralRisk).toBeDefined();
    expect(r.structuralRisk!.findings[0].kind).toBe("union_collapse");
    expect(r.structuralRisk!.score).toBeCloseTo(0.16, 5); // 0.2 × 0.8
    expect(r.structuralRisk!.requiresHumanReview).toBe(false);
  });

  it("omits structuralRisk when there is no patch (frozen path unchanged)", () => {
    const r = new MultiLevelJudge().evaluate(makeTrace());
    expect(r.structuralRisk).toBeUndefined();
    // shape check: only the pre-2.6.0 keys plus the optional one
    expect(Object.keys(r).sort()).toEqual(
      ["details", "failureCategory", "failureReason", "outcomeScore", "trajectoryScore", "verdict"]
        .filter((k) => k in r).sort()
    );
    expect(r.verdict).toBe("partial"); // output 0.3 + no tool errors 0.1
    expect(r.outcomeScore).toBe(0.4);
  });

  it("omits structuralRisk on parseError (never guesses)", () => {
    const r = new MultiLevelJudge().evaluate(makeTrace("total garbage not a diff"));
    expect(r.parseErrorMessage).toBeUndefined();
    expect(r.structuralRisk).toBeUndefined();
  });

  it("omits structuralRisk for a clean patch (evaluated clean ≡ 1.0 consumer face)", () => {
    const clean = [
      "--- a/src/a.ts",
      "+++ b/src/a.ts",
      "@@ -1,2 +1,2 @@",
      "-const a = 1;",
      "+const a = 2;",
    ].join("\n");
    const r = new MultiLevelJudge().evaluate(makeTrace(clean));
    expect(r.structuralRisk).toBeUndefined();
  });

  it("flags requiresHumanReview above the injected threshold (default 0.5)", () => {
    expect(HUMAN_REVIEW_THRESHOLD_DEFAULT).toBe(0.5);
    // one high-severity paired finding = 0.4 × 0.9 = 0.36 < default → no flag
    const paired = [
      "--- a/src/handler.ts",
      "+++ b/src/handler.ts",
      "@@ -1,7 +1,7 @@",
      " function process(req: Request): Response {",
      "-  if (e instanceof NotFoundError) { return badRequest(); }",
      "-  if (err.code === \"ECONN\") { return retry(); }",
      "   try {",
      "     return handle(req);",
      "+  } catch (e) {",
      "+    return null;",
      "   }",
      " }",
    ].join("\n");
    const judge = new MultiLevelJudge({ humanReviewThreshold: 0.3 });
    const r = judge.evaluate(makeTrace(paired));
    expect(r.structuralRisk!.score).toBeCloseTo(0.36, 5);
    expect(r.structuralRisk!.requiresHumanReview).toBe(true);
    // same patch under the default threshold stays unflagged
    expect(new MultiLevelJudge().evaluate(makeTrace(paired)).structuralRisk!.requiresHumanReview)
      .toBe(false);
  });
});
