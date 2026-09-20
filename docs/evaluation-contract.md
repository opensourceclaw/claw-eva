# Family Evaluation Contract — `EvaluationResult` (v2.7.0, P3-3.1)

Owner: **claw-eva** (E-layer; Peter ruling `5aee4761` — no standalone
claw-contracts repo). Source of truth: `src/eva/evaluation_result.ts` +
`schemas/evaluation-result.schema.json`. Consumers (claw-rl, claw-cog) adopt via
**vendored copies + drift locks** (P3-3.2 / 3.3) — never via a cross-repo
dependency.

## 1. Why eva is the owner

The family has three evaluation dialects (`JudgementResult` / `PRMResult` /
`MetaDResult`). eva already owns the E-layer contract surface (ADR-205 §2.1);
the convergence ruling keeps ownership in-repo instead of spinning up a new
repo whose only content would be one type and one schema.

## 2. Verdict mapping table (write-locked by tests)

| Source | Raw | Canonical | Notes |
|---|---|---|---|
| eva | `pass` / `fail` / `partial` | same names, direct | — |
| rl | `good` → `pass`; `neutral` → `neutral`; `bad` → `fail` | full three-value coverage | raw kept in `sourceVerdict` |
| cog | (none — measurement only) | **caller-supplied, required** | see §3 |

**`partial` vs `neutral` (distinct semantics — never conflated):**
`partial` = eva's *partial success with evidence*; `neutral` = rl's
*verdict-neutral / no signal*.

### 3. cog: no invented thresholds

`MetaDResult` carries calibration measurements (meta-d', type-1/2 accuracy) and
has no pass/fail boundary anywhere in claw-cog (`meta_d_prime.ts` — zero
threshold hits). The family registers no threshold for it, and inventing one
would be fabrication (same discipline as the uncalibrated β/sample thresholds).
Therefore `toEvaluationResultFromCog(result, opts)` demands `opts.verdict` —
explicit, no default; the consuming host owns that call. A future
pre-registered calibration threshold may add an additive convenience mapper.

## 4. Lossless payload — `native`

Every input field survives verbatim in `native` (asserted by tests:
`input ⊆ native`, deep equality). The contract may evolve (`schemaVersion`),
but `native` is the retrospective ground truth. Mappers are **pure** — no I/O,
no clock, no randomness (fixture/schema locks depend on determinism).

## 5. Vendored adoption guide (for P3-3.2 rl / 3.3 cog)

1. Vendor **verbatim**: `src/eva/evaluation_result.ts` (self-contained — zero
   imports, structural `*Like` inputs) + `schemas/evaluation-result.schema.json`.
2. **Drift locks** (mirroring the rc.2 `autonomyLevel` precedent):
   - constant lock: vendored `EVALUATION_RESULT_SCHEMA_VERSION` === eva's
     published value (asserted in the consumer repo's tests);
   - schema lock: vendored schema file `version` === the same constant;
   - fixture value-domain lock: consumer **mapping-output** fixtures must
     validate against the vendored schema (canonical examples:
     `tests/fixtures/evaluation-result-{eva,rl,cog}.json` — real mapper
     outputs; source-shape samples such as `judgement-result-eva.json` are
     mapper *inputs* and are NOT contract positives — Issue 2 disambiguation).
3. Version evolution: additive changes bump the minor of the schemaVersion;
   breaking changes bump major and require a coordinated vendored refresh.

### Field semantics (per source)

| Field | eva | rl | cog |
|---|---|---|---|
| `score` | `outcomeScore` | **omitted** (`totalReward` is unbounded — never normalized) | `type2Accuracy` (only 0..1-bounded primary metric) |
| `confidence` | — | — | `meanConfCorrect` (when present) |
| `sampleSize` | — | `steps.length` | — |
| `attribution` | `{category: failureCategory, reason: failureReason}` by presence | — | — |
| `sourceVerdict` | raw verdict verbatim | raw `finalVerdict` | caller's raw label (optional) |
