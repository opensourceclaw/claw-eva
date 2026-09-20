/**
 * claw-eva v2.7.0 — EvaluationResult contract tests (P3-3.1; design §7 groups A–F).
 *
 * A mapping三路线 / B fixture×schema / C version interlock / D 既有面零 diff +
 * barrel additive / E native 无损 / F schema 负空间。
 * ajv is a devDependency (test-only) — runtime stays zero-dep (design §7 ruling).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import {
  toEvaluationResult,
  toEvaluationResultFromRl,
  toEvaluationResultFromCog,
  EVALUATION_RESULT_SCHEMA_VERSION,
} from "../src/eva/evaluation_result";
import type { EvaluationResult, JudgementResultLike, PrmResultLike, MetaDResultLike } from "../src/eva/evaluation_result";
import type { JudgementResult } from "../src/eva/models";
// Barrel (D): additive re-exports, alias resolution for the name collision.
import {
  toEvaluationResult as barrelMapper,
  EVALUATION_RESULT_SCHEMA_VERSION as barrelVersion,
} from "../src/index";
import type { EvaluationResultContract, CanonicalVerdict } from "../src/index";
import type { EvaluationResult as CapabilityEvaluationResult } from "../src/index";

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}.json`, import.meta.url)), "utf-8"));

// Source-shape samples (what the mappers EAT — not contract positives; Issue 2 disambiguation).
const evaFixture = fixture("judgement-result-eva") as JudgementResultLike;
const rlFixture = fixture("prm-result-rl") as PrmResultLike;
const cogFixture = fixture("meta-d-result-cog") as MetaDResultLike;

const schema = JSON.parse(
  readFileSync(fileURLToPath(new URL("../schemas/evaluation-result.schema.json", import.meta.url)), "utf-8")
) as Record<string, unknown>;
// strict:false — the schema carries the repo-convention `version` keyword (interlock).
const ajv = new Ajv2020({ strict: false, allErrors: true });
const validate = ajv.compile(schema);

// ── A. mapping (three routes) ───────────────────────────────────────────────

describe("A — mapping three routes", () => {
  it("eva: same-name verdict, score=outcomeScore, sourceVerdict verbatim, attribution by presence", () => {
    const out = toEvaluationResult(evaFixture);
    expect(out.source).toBe("eva");
    expect(out.verdict).toBe("fail");
    expect(out.sourceVerdict).toBe("fail");
    expect(out.score).toBe(0.35);
    expect(out.attribution).toEqual({ category: "execution", reason: "timeout while running the target test suite" });
    expect(out.schemaVersion).toBe(EVALUATION_RESULT_SCHEMA_VERSION);
  });

  it("eva without failure fields: attribution absent (no empty block)", () => {
    const { failureCategory: _c, failureReason: _r, ...rest } = evaFixture;
    const out = toEvaluationResult(rest);
    expect("attribution" in out).toBe(false);
    expect(out.verdict).toBe("fail");
  });

  it("eva structuralRisk variant stays in native only (no top-level copy)", () => {
    const out = toEvaluationResult(evaFixture);
    expect("structuralRisk" in out).toBe(false);
    expect((out.native as { structuralRisk?: unknown }).structuralRisk).toEqual(evaFixture.structuralRisk);
  });

  it("eva accepts a real typed JudgementResult (structural acceptance, compile-time)", () => {
    const real: JudgementResult = {
      verdict: "partial",
      outcomeScore: 0.5,
      trajectoryScore: 0.7,
      details: ["x"],
      failureCategory: "logic",
    };
    const out = toEvaluationResult(real);
    expect(out.verdict).toBe("partial"); // eva `partial` = partial success WITH evidence
    expect(out.attribution).toEqual({ category: "logic" });
  });

  it("rl: good→pass with score intentionally omitted and sampleSize=steps.length", () => {
    const out = toEvaluationResultFromRl(rlFixture);
    expect(out.source).toBe("rl");
    expect(out.verdict).toBe("pass");
    expect(out.sourceVerdict).toBe("good");
    expect("score" in out).toBe(false); // totalReward has no 0..1 bound — never normalized
    expect(out.sampleSize).toBe(3);
  });

  it("rl: neutral→neutral and bad→fail (full table)", () => {
    expect(toEvaluationResultFromRl({ ...rlFixture, finalVerdict: "neutral" }).verdict).toBe("neutral");
    expect(toEvaluationResultFromRl({ ...rlFixture, finalVerdict: "bad" }).verdict).toBe("fail");
  });

  it("cog: caller-supplied verdict, score=type2Accuracy, confidence=meanConfCorrect, sourceVerdict passthrough", () => {
    const out = toEvaluationResultFromCog(cogFixture, { verdict: "pass", sourceVerdict: "calibration-ok" });
    expect(out.source).toBe("cog");
    expect(out.verdict).toBe("pass");
    expect(out.sourceVerdict).toBe("calibration-ok");
    expect(out.score).toBe(0.77);
    expect(out.confidence).toBe(0.68);
  });

  it("cog variant without meanConfCorrect: confidence absent", () => {
    const { meanConfCorrect: _m, ...rest } = cogFixture;
    const out = toEvaluationResultFromCog(rest, { verdict: "neutral" });
    expect("confidence" in out).toBe(false);
    expect(out.verdict).toBe("neutral"); // rl `neutral` semantic: no signal / verdict-neutral
  });

  it("cog without opts is a compile-time error (verdict must be explicit — design §3 ruling)", () => {
    // The @ts-expect-error IS the assertion (enforced by `npm run typecheck`);
    // the closure is never invoked — runtime behavior here is irrelevant.
    // @ts-expect-error opts (with required verdict) is mandatory; no silent default exists
    const forbiddenCall = () => toEvaluationResultFromCog(cogFixture);
    expect(typeof forbiddenCall).toBe("function");
  });
});

// ── B. fixture × schema (ajv 2020-12) ───────────────────────────────────────

describe("B — mapped outputs validate against the 2020-12 schema", () => {
  it("eva fixture mapping passes schema", () => {
    expect(validate(toEvaluationResult(evaFixture))).toBe(true);
  });

  it("rl fixture mapping passes schema", () => {
    expect(validate(toEvaluationResultFromRl(rlFixture))).toBe(true);
  });

  it("cog fixture mapping (with and without confidence) passes schema", () => {
    expect(validate(toEvaluationResultFromCog(cogFixture, { verdict: "pass" }))).toBe(true);
    const { meanConfCorrect: _m, ...rest } = cogFixture;
    expect(validate(toEvaluationResultFromCog(rest, { verdict: "fail" }))).toBe(true);
  });

  it("eva no-failure variant passes schema", () => {
    const { failureCategory: _c, failureReason: _r, ...rest } = evaFixture;
    expect(validate(toEvaluationResult(rest))).toBe(true);
  });

  // Issue 2 (a)+(b): canonical fixtures ARE mapper outputs and must validate on their own.
  it("canonical fixture (eva) validates against the schema", () => {
    expect(validate(fixture("evaluation-result-eva"))).toBe(true);
  });

  it("canonical fixture (rl) validates against the schema", () => {
    expect(validate(fixture("evaluation-result-rl"))).toBe(true);
  });

  it("canonical fixture (cog) validates against the schema", () => {
    expect(validate(fixture("evaluation-result-cog"))).toBe(true);
  });

  it("canonical fixtures equal live mapper outputs (drift lock)", () => {
    expect(fixture("evaluation-result-eva")).toEqual(toEvaluationResult(evaFixture));
    expect(fixture("evaluation-result-rl")).toEqual(toEvaluationResultFromRl(rlFixture));
    expect(fixture("evaluation-result-cog")).toEqual(toEvaluationResultFromCog(cogFixture, { verdict: "pass" }));
  });
});

// ── C. version interlock ────────────────────────────────────────────────────

describe("C — version interlock", () => {
  it("EVALUATION_RESULT_SCHEMA_VERSION === schema.version === schemaVersion fields", () => {
    expect(EVALUATION_RESULT_SCHEMA_VERSION).toBe("1.0.0");
    expect(schema.version).toBe(EVALUATION_RESULT_SCHEMA_VERSION);
    expect(Array.isArray(schema.required) && (schema.required as string[]).includes("schemaVersion")).toBe(true);
  });
});

// ── D. existing faces untouched + barrel additive ───────────────────────────

describe("D — zero-diff on existing faces + additive barrel", () => {
  it("barrel re-exports the mappers and the constant identically (additive)", () => {
    expect(barrelMapper).toBe(toEvaluationResult);
    expect(barrelVersion).toBe(EVALUATION_RESULT_SCHEMA_VERSION);
  });

  it("both EvaluationResult type names coexist in the barrel (alias resolution)", () => {
    // Compile-time proof: the v2.0.0 capability name and the v2.7.0 contract alias both resolve.
    const contract: EvaluationResultContract = toEvaluationResultFromRl(rlFixture);
    const capabilityLike: CapabilityEvaluationResult | null = null; // type-only usage
    const canonical: CanonicalVerdict = contract.verdict;
    expect(canonical).toBe("pass");
    expect(capabilityLike).toBeNull();
  });
});

// ── E. native lossless (input ⊆ native) ─────────────────────────────────────

describe("E — native lossless", () => {
  it("every input key survives into native (all three sources)", () => {
    const pairs: Array<[Record<string, unknown>, EvaluationResult]> = [
      [evaFixture as unknown as Record<string, unknown>, toEvaluationResult(evaFixture)],
      [rlFixture as unknown as Record<string, unknown>, toEvaluationResultFromRl(rlFixture)],
      [cogFixture as unknown as Record<string, unknown>, toEvaluationResultFromCog(cogFixture, { verdict: "pass" })],
    ];
    for (const [input, out] of pairs) {
      for (const key of Object.keys(input)) expect(Object.keys(out.native)).toContain(key);
      expect(out.native).toEqual(input);
    }
  });

  it("nested values are preserved by value (deep equality, not reference copy)", () => {
    const out = toEvaluationResultFromRl(rlFixture);
    expect(out.native).toEqual(rlFixture);
    expect((out.native as PrmResultLike).steps[1].observation).toBe("tests pass");
  });
});

// ── F. schema negative space ────────────────────────────────────────────────

describe("F — schema negative space", () => {
  const base = (): Record<string, unknown> => toEvaluationResultFromRl(rlFixture) as unknown as Record<string, unknown>;

  it("rejects an unknown verdict", () => {
    expect(validate({ ...base(), verdict: "good" })).toBe(false);
  });

  it("rejects an out-of-range score", () => {
    expect(validate({ ...base(), score: 1.5 })).toBe(false);
  });

  it("rejects unknown top-level keys", () => {
    expect(validate({ ...base(), extra: true })).toBe(false);
  });

  it("rejects a missing required field", () => {
    const { native: _n, ...withoutNative } = base();
    expect(validate(withoutNative)).toBe(false);
  });

  it("rejects unknown attribution keys", () => {
    const out = toEvaluationResult(evaFixture) as unknown as Record<string, unknown>;
    expect(validate({ ...out, attribution: { ...(out.attribution as object), extra: "x" } })).toBe(false);
  });
});
