## [2.7.0] - 2026-09-20

### Added

- **Family evaluation contract — `EvaluationResult`** (`src/eva/evaluation_result.ts`,
  P3-3.1): eva becomes the contract owner (Peter ruling; no standalone
  claw-contracts repo). Canonical verdict set (`pass`/`fail`/`partial`/`neutral`)
  + raw `sourceVerdict` verbatim + lossless `native` payload (契约可演进、native
  回溯真值) + schema/type interlock constant `EVALUATION_RESULT_SCHEMA_VERSION`.
- **Three pure mappers** (self-contained module — zero imports, vendorable
  verbatim): eva drop-in; rl `good/neutral/bad → pass/neutral/fail` (with
  `sampleSize = steps.length`; `totalReward` deliberately NOT normalized — no
  0..1 bound); **cog requires a caller-supplied verdict** (`opts.verdict`,
  compile-time enforced) — cog measures calibration and the family registers no
  threshold for it; inventing one would be fabrication (zero-threshold evidence
  in `meta_d_prime.ts`).
- **JSON Schema 2020-12** (`schemas/evaluation-result.schema.json`) + three
  real-shape fixtures + schema/type/constant interlock + negative-space tests
  (ajv test-only devDependency — runtime stays zero-dep).
- **Vendored adoption guide** (`docs/evaluation-contract.md`): rl/cog (P3-3.2/3.3)
  vendor the module + schema with constant/schema/fixture drift locks (rc.2
  `autonomyLevel` precedent).

### Changed

- `src/index.ts` barrel: additive re-exports (mappers + constant + types); the
  canonical type arrives as alias **`EvaluationResultContract`** — the bare name
  `EvaluationResult` has been owned by the v2.0.0 capability face (frozen).
- `package.json` scripts: adds `typecheck` / `typecheck:contract-guards`
  (compile-time locks for the cog explicit-verdict ruling).
- Nothing in the frozen surface: `JudgementResult` / capability / five-stage
  behavior unchanged (zero-diff, covered by tests).

## [2.6.0] - 2026-09-08

### Added
- **Structural contract checker** (`src/eva/structural/`): self-written unified
  diff parser (explicit `parseError` degradation, zero new dependencies) plus
  six heuristic damage modes — union/enum collapse (S1a/S1b), object-to-scalar
  collapse (S2), required↔optional shifts (S3a medium / S3b low), error-shape
  flattening (S4), and guard-removal ∪ suppression pairing (T1-2, high).
  Review hints (import depth, layer shift) are type-isolated and never scored.
- **Risk scoring**: `aggregateRisk` (severity-weighted, confidence-discounted,
  capped at 1) and `contractRiskScore` — a **quality** score for claw-rl
  `OutcomePrecisionFace.contractRisk` (`1 − aggregateRisk`, higher is better;
  no findings → 1.0, unparseable → conservative 0.5) per design-review ruling #2.
- **JudgementResult.structuralRisk?** optional block (`score`, `findings`,
  `requiresHumanReview`) — mounted only when a trace patch exists and parses;
  unparseable diffs and clean patches leave the block omitted (frozen path).
- **Human review routing**: `requiresHumanReview` flag at score ≥ threshold;
  threshold injectable via `EvaluationCapability`/`MultiLevelJudge`
  constructor (default 0.5).

### Changed
- Nothing in the frozen surface: grounding / readiness / execution /
  regression and all existing evaluate/score/compare behavior are unchanged
  when no patch is present (covered by regression tests).

## [2.5.0] - 2026-08-22

### Added

- **pi agent adapter** (`pi_plugin/`): tools wrapped as pi `AgentTool` definitions（TypeBox schema），`package.json` exports `./pi`，`tsconfig.pi.json` 隔离类型检查。依赖 `@earendil-works/pi-agent-core >= 0.84.2`（peer），`@sinclair/typebox`（dev）。

# Changelog

## [2.0.0] - 2026-08-01

### Added
- **Capability Layer** — `IEvaluationCapability` interface for OpenClaw Runtime
  - `evaluate(spec, options?)` — Full 5-stage evaluation pipeline
  - `score(trace, expectedPatch?)` — Score an execution trace (0-1)
  - `compare(traceA, traceB)` — A/B comparison
  - `dispose()` — Resource cleanup
- **EvaluationCapability** class wrapping all 5 evaluation stages

### Changed
- All v1.0.1 public API remains backward-compatible

## [1.0.1] - 2026-07-01

- Initial release
