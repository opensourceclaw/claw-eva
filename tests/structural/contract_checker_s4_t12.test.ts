import { describe, it, expect } from "vitest";
import { checkStructuralContract } from "../../src/eva/structural/contract_checker";

const patch = (lines: string[]): string => lines.join("\n");

describe("S4 — error object → opaque scalar", () => {
  it("detects error field collapse to a string scalar (0.7)", () => {
    const p = patch([
      "--- a/src/result.ts",
      "+++ b/src/result.ts",
      "@@ -1,3 +1,3 @@",
      " interface Result {",
      "-  error: { code: string; message: string };",
      "+  error: string;",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("opaque_error");
    expect(r.findings[0].severity).toBe("medium");
    expect(r.findings[0].confidence).toBeCloseTo(0.7, 5);
  });

  it("detects a named error interface collapsed to a scalar alias", () => {
    const p = patch([
      "--- a/src/fail.ts",
      "+++ b/src/fail.ts",
      "@@ -1,5 +1,2 @@",
      "-interface FetchFailure {",
      "-  code: string;",
      "-  retryable: boolean;",
      "-}",
      "+type FetchFailure = string;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("opaque_error");
  });

  it("does not report literal-union narrowing of the error payload", () => {
    const p = patch([
      "--- a/src/result.ts",
      "+++ b/src/result.ts",
      "@@ -1,3 +1,3 @@",
      " interface Result {",
      "-  error: { code: string; message: string };",
      "+  error: { code: \"E1\" | \"E2\" };",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });
});

describe("T1-2 — guard removal ∪ suppression pairing", () => {
  it("pairs same-function guard removal + empty catch at 0.9, severity high", () => {
    const p = patch([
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
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("guard_suppression");
    expect(r.findings[0].severity).toBe("high");
    expect(r.findings[0].confidence).toBeCloseTo(0.9, 5);
    expect(r.findings[0].description).toContain("same function");
  });

  it("falls back to file-level pairing (0.7) when functions differ", () => {
    const p = patch([
      "--- a/src/svc.ts",
      "+++ b/src/svc.ts",
      "@@ -10,3 +10,1 @@",
      "-function check(x: unknown): boolean {",
      "-  return x instanceof Error;",
      " }",
      "@@ -30,4 +29,6 @@",
      " function save() {",
      "   try {",
      "+  } catch (e) {",
      "+    return null;",
      "     write();",
      "   }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("guard_suppression");
    expect(r.findings[0].confidence).toBeCloseTo(0.7, 5);
  });
});
