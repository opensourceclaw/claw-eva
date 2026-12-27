## [2.10.0] - 2026-11-30

### Added

- **reload.turnHandover (#2)** — manifest opts into OpenClaw 2026.11.5 reload handover.

## [2.9.1] - 2026-10-31

### Fixed

- **Test-integrity conditional skip and todo detection** — `skipIf(...)`, `runIf(false)`, and `todo(...)` are now recognized as weakening markers instead of being miscounted as assertion strengthening. Assertions inside newly added skipped blocks (including multi-line bodies) are not counted as added coverage.
- **`.only` requires a reason** — a newly added `.only` is now a reason-required weakening (the existing inline / per-file / trailer / global reason chain applies); without a reason it emits a `test-weakening` event.
- **Asymmetric isolation covers current acceptance-receipt names** — verifier-only file prefixes now include `inbox/inbox-results/receipt-edith-*` and `processed/receipt-edith-*`, while historical `acceptance-*` names remain; `receipt-jarvis-*` implementation receipts in the shared mailbox stay readable.

### Notes

- No host wiring, ledger, or PTB changes; observation semantics are unchanged.
- Full suite 277 passed / 0 failed; `tsc --noEmit` clean.

## [2.9.0] - 2026-10-29

### Added

- **Asymmetric Evaluation Protocol** (`docs/protocol/asymmetric-evaluation.md`, `src/eva/validation/asymmetric_evaluation.ts`): the proposer/verifier information barrier is stated as a declarative contract, with `checkAsymmetricIsolation()` (path-overlap assertion) and `asymmetricPermissionRules()` producing host deny rules (`CodeAgent` read=false over verifier-only paths). Host permission-matrix wiring is a follow-up integration.
- **Repeated Validation Protocol** (`src/eva/validation/repeated_validation.ts`): `VALIDATION_REPEATS` (default 1, repeat-required minimum 2), `VALIDATION_SCORE = mean(N)`. Non-repeat-required suites keep the exact single-run result (no event); repeat-required suites with fewer than N runs report `insufficient-repeats` with no mean and no default pass; N runs produce the mean and an additive `repeated-validation-summary` event (writer `TestAgent`, per-run evidence refs). OBS-L25-1 is documented as the first applicable case.
- Public index exports; no PTB metric or existing acceptance semantics changed.

### Notes

- claw-eva has no ledger of its own: the summary event shape is the single source for host-side ledger wiring (devclaw); audit-bundle zero-penetration applies there.
- Protocol document is **APPROVED** (Friday, 2026-10-29).
- Full suite 273 passed / 0 failed; `tsc --noEmit` clean.

## [2.8.0] - 2026-10-29

### Added

- **Test Integrity Guard** (`src/eva/integrity/test_integrity.ts`): classifies test-file diffs into assertion-strengthened / assertion-weakened / skip·xfail·only markers / test deletion. Skip/xfail/deletion without a reason emits a `test-weakening` event with writer `TestAgent`; reasons are accepted inline, per-file, as a `Test-Weakening-Reason` commit trailer, or globally. Parse failures fail safe (no events). Weakening hits carry a forced audit-pool entry using the devclaw sha256 bucket algorithm/salt.
- **Self-Eval Drift Metric** (`src/eva/drift/self_eval_drift.ts`): pairs the implementer's self-verdict with the independent acceptance verdict per pipeline → consistent / self-overstated / self-understated, aggregate `selfEvalDriftRate`, mean signed delta, and a PTB candidate surface. No dual-face data yields exactly `insufficient_evidence` with no fabricated value.
- Exports added to the public index; existing `EvaluationResult` contract and PTB surfaces are untouched (additive only).

### Notes

- Observation only: no test is rewritten, no verdict is auto-rejected, and no drift threshold is enforced in this window.
- Full suite 261 passed / 0 failed; `tsc --noEmit` clean.

## [2.7.0] - 2026-09-20

### Added

- **Family evaluation contract — `EvaluationResult`** (`src/eva/evaluation_result.ts`,
  P3-3.1): eva becomes the contract owner (Peter ruling; no standalone
  claw-contracts repo). Canonical verdict set (`pass`/`fail`/`partial`/`neutral`)
  + raw `sourceVerdict` verbatim + lossless `native` payload (the contract can evolve, native
  preserves ground truth for backtracking) + schema/type interlock constant `EVALUATION_RESULT_SCHEMA_VERSION`.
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

- **pi agent adapter** (`pi_plugin/`): tools wrapped as pi `AgentTool` definitions (TypeBox schema), `package.json` exports `./pi`, `tsconfig.pi.json` isolates type checking. Depends on `@earendil-works/pi-agent-core >= 0.84.2` (peer), `@sinclair/typebox` (dev).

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
