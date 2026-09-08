import { describe, it, expect } from "vitest";
import { checkStructuralContract } from "../../src/eva/structural/contract_checker";

const patch = (lines: string[]): string => lines.join("\n");

describe("S2 — object type collapsed to scalar", () => {
  it("detects multi-field interface → string alias (0.8)", () => {
    const p = patch([
      "--- a/src/user.ts",
      "+++ b/src/user.ts",
      "@@ -1,5 +1,2 @@",
      "-interface User {",
      "-  id: string;",
      "-  name: string;",
      "-}",
      "+type User = string;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("object_to_scalar");
    expect(r.findings[0].severity).toBe("medium");
    expect(r.findings[0].confidence).toBeCloseTo(0.8, 5);
  });

  it("detects single-line object type → scalar", () => {
    const p = patch([
      "--- a/src/pair.ts",
      "+++ b/src/pair.ts",
      "@@ -1,2 +1,2 @@",
      "-type Pair = { first: string; second: number };",
      "+type Pair = number;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("object_to_scalar");
  });

  it("does not report field narrowing that keeps the object shape", () => {
    const p = patch([
      "--- a/src/user.ts",
      "+++ b/src/user.ts",
      "@@ -1,5 +1,2 @@",
      "-interface User {",
      "-  id: string;",
      "-  name: string;",
      "-  email: string;",
      "-}",
      "+type User = { id: string };",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });

  it("skips T1-1 detection on non-TypeScript files", () => {
    const p = patch([
      "--- a/src/user.js",
      "+++ b/src/user.js",
      "@@ -1,5 +1,2 @@",
      "-interface User {",
      "-  id: string;",
      "-  name: string;",
      "-}",
      "+type User = string;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(0);
  });
});

describe("S3 — optional marker shifts", () => {
  it("detects required → optional as medium (silent loosening, 0.85 in-interface)", () => {
    const p = patch([
      "--- a/src/config.ts",
      "+++ b/src/config.ts",
      "@@ -1,4 +1,4 @@",
      " interface Config {",
      "-  timeout: number;",
      "+  timeout?: number;",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("optional_shift");
    expect(r.findings[0].severity).toBe("medium");
    expect(r.findings[0].confidence).toBeCloseTo(0.85, 5);
  });

  it("detects optional → required as low (compile-time visible tightening, 0.8)", () => {
    const p = patch([
      "--- a/src/config.ts",
      "+++ b/src/config.ts",
      "@@ -1,4 +1,4 @@",
      " interface Config {",
      "-  timeout?: number;",
      "+  timeout: number;",
      " }",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].kind).toBe("optional_shift");
    expect(r.findings[0].severity).toBe("low");
    expect(r.findings[0].confidence).toBeCloseTo(0.8, 5);
  });

  it("falls back to 0.65 confidence when interface context is unresolved", () => {
    const p = patch([
      "--- a/src/config.ts",
      "+++ b/src/config.ts",
      "@@ -12,2 +12,2 @@",
      "-  retries: number;",
      "+  retries?: number;",
    ]);
    const r = checkStructuralContract(p);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0].confidence).toBeCloseTo(0.65, 5);
  });
});
