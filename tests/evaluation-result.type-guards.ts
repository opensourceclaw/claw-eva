/**
 * claw-eva v2.7.0 — compile-time locks for the EvaluationResult contract.
 *
 * Compiled by `npm run typecheck:contract-guards` (the repo's tsconfig `include`
 * covers src/** only, so vitest test files are not typechecked by default —
 * this file carries the type-level assertions, mirroring claw-rsi's
 * `typecheck:replay-guards` precedent). Not a vitest test (no .test suffix).
 */
import { toEvaluationResultFromCog } from "../src/eva/evaluation_result";
import type { MetaDResultLike } from "../src/eva/evaluation_result";

const cog: MetaDResultLike = { metaDPrime: 0.8, efficiency: 0.7, type1Accuracy: 0.9, type2Accuracy: 0.77 };

// Design §3 ruling: opts (with required verdict) is mandatory — no silent default.
// @ts-expect-error calling without opts must be a compile-time error
toEvaluationResultFromCog(cog);

// The explicit form compiles.
toEvaluationResultFromCog(cog, { verdict: "pass" });
