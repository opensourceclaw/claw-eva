import { describe, it, expect } from "vitest";
import { checkStructuralContract } from "../../src/eva/structural/contract_checker";

const patch = (lines: string[]): string => lines.join("\n");

describe("T1-2 boundaries — standalone catches and guards", () => {
  it("reports a standalone new empty catch as low/swallowed_catch (0.6)", () => {
    const p = patch([
      "--- a/src/worker.ts",
      "+++ b/src/worker.ts",
      "@@ -1,5 +1,7 @@",
      " function tick() {",
      "   try {",
      "     run();",
      "+  } catch (e) {",
      "+    return null;",
      "   }",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.parseError).toBe(false);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("swallowed_catch");
    expect(r.findings[0].severity).toBe("low");
    expect(r.findings[0].confidence).toBeCloseTo(0.6, 5);
  });

  it("does not treat a rethrowing catch as suppression (no pairing)", () => {
    const p = patch([
      "--- a/src/worker.ts",
      "+++ b/src/worker.ts",
      "@@ -1,4 +1,7 @@",
      " function tick() {",
      "   try {",
      "     run();",
      "+  } catch (e) {",
      "+    throw e;",
      "+  }",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });

  it("does not report guard removal without suppression in the same diff (ruling #4)", () => {
    const p = patch([
      "--- a/src/legacy.ts",
      "+++ b/src/legacy.ts",
      "@@ -1,4 +1,3 @@",
      " function clean(v: unknown): boolean {",
      "-  if (v instanceof BadValue) { return false; }",
      "   return sanitize(v);",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });

  it("does not treat a catch body with real handling as empty suppression", () => {
    const p = patch([
      "--- a/src/worker.ts",
      "+++ b/src/worker.ts",
      "@@ -1,4 +1,6 @@",
      " function tick() {",
      "   try {",
      "     run();",
      "+  } catch (e) {",
      "+    logger.warn(`tick failed: ${e}`);",
      "+    metrics.count(\"tick_error\");",
      "   }",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });
});
