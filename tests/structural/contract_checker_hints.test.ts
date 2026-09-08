import { describe, it, expect } from "vitest";
import { checkStructuralContract } from "../../src/eva/structural/contract_checker";
import { aggregateRisk } from "../../src/eva/structural/aggregate";

const patch = (lines: string[]): string => lines.join("\n");

describe("T1-3 — review hints", () => {
  it("emits an import_depth hint for deep cross-domain relative imports (0.6)", () => {
    const p = patch([
      "--- a/src/eva/grounding/task_parser.ts",
      "+++ b/src/eva/grounding/task_parser.ts",
      "@@ -1,3 +1,4 @@",
      " import { x } from \"./local\";",
      "+import { deep } from \"../../../../other/domain/thing\";",
      " import { y } from \"./two\";",
    ]);
    const r = checkStructuralContract(p);
    expect(r.parseError).toBe(false);
    expect(r.hints).toHaveLength(1);
    expect(r.hints[0].kind).toBe("import_depth");
    expect(r.hints[0].confidence).toBeCloseTo(0.6, 5);
    expect(r.findings).toHaveLength(0);
  });

  it("emits a layer_shift hint when handler code carries ≥2 domain identifiers", () => {
    const p = patch([
      "--- a/src/http/routes.ts",
      "+++ b/src/http/routes.ts",
      "@@ -1,2 +1,5 @@",
      " import { Router } from \"http\";",
      "+export function routeHandler(req: Request): Response {",
      "+  const policy = validateContract(req);",
      "+  return applyDomainRule(policy);",
      "+}",
    ]);
    const r = checkStructuralContract(p);
    const hint = r.hints.find((h) => h.kind === "layer_shift");
    expect(hint).toBeDefined();
    expect(hint!.confidence).toBeCloseTo(0.6, 5);
    expect(r.findings).toHaveLength(0);
  });

  it("keeps hints out of the risk surface (type + runtime isolation)", () => {
    const p = patch([
      "--- a/src/eva/grounding/task_parser.ts",
      "+++ b/src/eva/grounding/task_parser.ts",
      "@@ -1,3 +1,4 @@",
      " import { x } from \"./local\";",
      "+import { deep } from \"../../../../other/domain/thing\";",
      " import { y } from \"./two\";",
    ]);
    const r = checkStructuralContract(p);
    expect(r.hints.length).toBeGreaterThan(0);
    // runtime: findings array never contains hint kinds → aggregate stays 0
    expect(r.findings).toHaveLength(0);
    expect(aggregateRisk(r.findings)).toBe(0);
    // type level: StructuralHint carries no severity field
    const h = r.hints[0];
    const hasSeverity = "severity" in h;
    expect(hasSeverity).toBe(false);
  });
});
