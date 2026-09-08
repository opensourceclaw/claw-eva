# ADR-001: Structural Contract Checker & Risk Score (claw-eva v2.6.0)

**Status**: Accepted (design-review APPROVED 2026-09-08, rulings 5/5)
**Design authority**: `docs/design/v2.6.0-detailed-design.md` (§12 rulings)
**Evidence anchor**: arXiv 2603.13428 v4 (SWE-Milestone) Appendix C.1 — qualitative
mechanism only (plausible-looking diffs that silently break correctness),
no borrowed numbers.

## Context

Agents can produce patches that compile, pass the happy path, and still
damage surface correctness: an enum widened to `string`, a required field
silently made optional, a structured error flattened to a scalar, precise
error guards swapped for blanket catches. The five-stage pipeline had no
signal for this class of damage.

## Decision

1. **Checkable heuristics over semantic analysis.** Six line-pattern modes
   (S1a/S1b/S2/S3a/S3b/S4) plus guard-suppression pairing run over the patch
   inside `MultiLevelJudge.evaluate()` — the single judgement convergence
   point covering evaluate/score/compare. No type-graph reconstruction, no
   cross-commit history (honest limits, design §11).

2. **Self-written minimal diff parser.** claw-eva keeps zero runtime
   dependencies. Only line classes matter; every unparseable input degrades
   explicitly (`parseError`, empty findings — never guess, never crash).

3. **Two score semantics, deliberately separated (rulings #2/#3).**
   - `aggregateRisk` — internal risk [0,1], higher is worse, empty → 0.
   - `contractRiskScore` — consumer quality [0,1], `1 − aggregateRisk`,
     higher is better, aligned with claw-rl's forward synthesis
     (`rPrecision = w·diff + (1−w)·contractRisk`). No findings → 1.0
     (evaluated clean); `parseError` → 0.5 (could not evaluate — an
     unassessable patch neither earns nor loses credit). The original
     "no-findings = 0.5 neutral" proposal was retired by ruling #2: feeding a
     risk-flavored number into rl's forward formula would reward damage.

4. **Paired damage over isolated signals (ruling #4).** Precise-guard removal
   alone is a normal refactor and is not reported; a new empty catch alone is
   low. Their co-occurrence (same diff, same function preferred, confidence
   0.9/0.7) is the high-risk signature of «precise → blanket» conversion.

5. **Hints never score.** Review hints (deep cross-domain imports, domain
   logic sunk into handlers) are a separate type and cannot enter the risk
   aggregate at compile time. `JudgementResult` stays minimal (ruling #5).

6. **Frozen surface.** With no patch — or an unparseable/clean one —
   `structuralRisk` is omitted and every pre-2.6.0 behavior, assertion, and
   score is untouched. The threshold for `requiresHumanReview` is a
   constructor option (session-stable), default 0.5; eva flags, hosts route.

## Consequences

- Weights (0.4/0.2/0.05) and confidences are first-version intuition — to be
  recalibrated against false-positive data (plan D2). All constants live in
  `src/eva/structural/constants.ts`.
- Known blind spots (accepted): cross-file signature breakage, runtime
  duck-type collapse, field renames, generated code, generic-constraint
  drift, and accumulated cross-commit decay. Legitimate defensive catch-alls
  and deliberate API loosening will be flagged — absorbed by confidence +
  human review, never by hard judgment.
- claw-rl v6.6.0 needs a JSDoc correction (quality semantics) in a future
  release; its runtime behavior was never wrong (it never received a real
  eva value).
