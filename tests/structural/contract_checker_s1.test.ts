import { describe, it, expect } from "vitest";
import { checkStructuralContract } from "../../src/eva/structural/contract_checker";

const patch = (lines: string[]): string => lines.join("\n");

describe("S1a — enum → string collapse", () => {
  it("detects enum replaced by bare string alias", () => {
    const p = patch([
      "--- a/src/status.ts",
      "+++ b/src/status.ts",
      "@@ -1,2 +1,2 @@",
      "-export enum Status { Active = \"active\", Inactive = \"inactive\" }",
      "+export type Status = string;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.parseError).toBe(false);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("union_collapse");
    expect(r.findings[0].severity).toBe("medium");
    expect(r.findings[0].confidence).toBeCloseTo(0.8, 5);
    expect(r.findings[0].filePath).toBe("src/status.ts");
  });

  it("does not report equivalent literal-union migration of the enum", () => {
    const p = patch([
      "--- a/src/status.ts",
      "+++ b/src/status.ts",
      "@@ -1,2 +1,2 @@",
      "-export enum Status { Active = \"active\", Inactive = \"inactive\" }",
      "+export type Status = \"active\" | \"inactive\";",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });
});

describe("S1b — string-literal union widened to string", () => {
  it("detects literal union → bare string (0.75)", () => {
    const p = patch([
      "--- a/src/kind.ts",
      "+++ b/src/kind.ts",
      "@@ -1,2 +1,2 @@",
      "-type Kind = \"a\" | \"b\" | \"c\";",
      "+type Kind = string;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("union_collapse");
    expect(r.findings[0].confidence).toBeCloseTo(0.75, 5);
  });

  it("reports a string-absorbed union (`| string`) with raised confidence 0.85", () => {
    const p = patch([
      "--- a/src/kind.ts",
      "+++ b/src/kind.ts",
      "@@ -1,2 +1,2 @@",
      "-type Kind = \"a\" | \"b\" | string;",
      "+type Kind = string;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].confidence).toBeCloseTo(0.85, 5);
  });

  it("does not report legal function-overload narrowing (no alias replaced)", () => {
    const p = patch([
      "--- a/src/api.ts",
      "+++ b/src/api.ts",
      "@@ -1,3 +1,4 @@",
      " function f(x: \"a\"): A;",
      "+function f(x: string): B;",
      " function f(x: \"a\" | \"b\"): C { return f(x); }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });

  it("still reports when the add side absorbs literals (`\"a\" | string`)", () => {
    const p = patch([
      "--- a/src/kind.ts",
      "+++ b/src/kind.ts",
      "@@ -1,2 +1,2 @@",
      "-type Kind = \"a\" | \"b\" | \"c\";",
      "+type Kind = \"a\" | string;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].confidence).toBeCloseTo(0.85, 5);
  });
});
