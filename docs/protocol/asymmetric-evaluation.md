# Asymmetric Evaluation & Repeated Validation Protocol (v2.9.0)

**Status**: APPROVED — design-review passed (Friday, 2026-10-29; receipt: `inbox/inbox-design-review/friday-design-review-claweva-v290-asymmetric-eval-APPROVED-20261029.md`).
**Scope**: verification information flow and N-run validation ruling for the
DevClaw family. claw-eva defines the protocol and the pure ruling surfaces;
devclaw owns permission enforcement and ledger persistence.

**Evidence**: arXiv 2610.28601v1 (Agent S4): (1) asymmetric evaluation — the
proposer sees only training trajectories, while validation tasks/trajectories/
scores stay hidden; the verification signal pressures candidates only through
selection/ruling; (2) repeated validation — first-attempt high scores regress
on re-measurement (73.3% → mean 60.0%; selection on the N-run mean 71.7%).

---

## 1. Asymmetric information flow

| Actor | May read | Must not read |
|-------|----------|---------------|
| Proposer — `CodeAgent` / RSI proposer | own inbox (`inbox/inbox-code/`), task file, implementation evidence | acceptance case details, environment-difference notes, historical acceptance scores |
| Verifier — `TestAgent` | verification artifacts (`inbox/inbox-test/`, `inbox/inbox-internal-verify/`, `docs/acceptance/`, and acceptance receipts `inbox/inbox-results/回执-edith-*` / `inbox/inbox-results/processed/回执-edith-*`, plus historical `acceptance-*` names), implementation evidence | — |
| Ruler — `ProductOwner` | everything needed for release ruling | — |

**Legal flow only**: verification signals flow to selection and ruling. They
never flow back into construction as a signal the proposer can read. A
proposer may receive a task-level accept/reject outcome, not the case
internals or the score history.

### Structural assertion

`src/eva/validation/asymmetric_evaluation.ts` declares the isolation contract:

- `DEFAULT_ASYMMETRIC_CONFIG` lists proposer inboxes and verifier-only paths;
- `checkAsymmetricIsolation()` fails if any path pair overlaps (prefix overlap
  on `/` boundaries);
- `asymmetricPermissionRules()` emits the deny rules the host permission
  matrix should install (`role: CodeAgent`, `action: read`, `allowed: false`,
  `resource: path:<verifier-only>/**`).

**Actual receipt location mapping (v2.9.0 P1-F3, current naming v2.9.1)**:
acceptance receipts live in `inbox/inbox-results/` under the current
`回执-edith-*` convention (and historical `acceptance-*` names), which is also
the CodeAgent implementation-receipt mailbox. The config therefore uses
`verifierOnlyFilePrefixes` for `回执-edith-*` and `acceptance-*` (including
`processed/`) and the host deny rules use those file prefixes, e.g.
`path:inbox/inbox-results/回执-edith-**`; the whole dual-purpose mailbox is
**not** blocked, and `回执-jarvis-*` implementation receipts stay readable.
`docs/acceptance/` remains a reserved directory (not created in this repo);
the prefix rules are its operative mapping.

Tests assert the default config is isolated and that an overlap is caught.
Host wiring in the devclaw permission matrix is a follow-up integration; this
protocol does not silently widen or weaken existing permission semantics.

---

## 2. Repeated validation (N-run mean)

Constants (`src/eva/validation/repeated_validation.ts`):

- `VALIDATION_REPEATS.default = 1` — non-repeat-required suites keep the
  current single-run behavior byte-for-byte;
- `VALIDATION_REPEATS.repeatRequiredMinimum = 2` — load-sensitive or
  timing-assertion suites must supply ≥2 runs;
- `VALIDATION_SCORE = mean(valid runs)`.

Ruling:

| Suite | Runs | Result |
|-------|------|--------|
| not repeat-required | any | `single-run` (first run, no summary event) |
| repeat-required | < N | `insufficient-repeats` — closure blocked; no mean, no default pass |
| repeat-required | ≥ N | `ok` — mean + per-run evidence refs |

- Missing runs are reported verbatim as `insufficient-repeats`; no estimate or
  default pass is fabricated.
- Re-running is pipeline orchestration, not claw-eva. Existing acceptance
  receipts are not rewritten.

**First applicable case**: OBS-L25-1 (`rsi-integration › memory leak ›
1000 cycles`, load-sensitive: load 13.0 red / isolated green). It is
repeat-required with the protocol minimum N=2; the δ-band calibration remains
the long-term target.

---

## 3. Ledger / observation event

`buildRepeatedValidationSummary()` produces the additive event
`repeated-validation-summary` (writer `TestAgent`, pipelineId, suiteId,
status, repeats, required, mean|null, scores, run evidence refs). It is
emitted only for repeat-required suites; legacy single-run suites emit
nothing.

claw-eva has no ledger of its own. The event shape is the single source for
host-side ledger wiring; audit-bundle integration belongs to devclaw and must
keep the frozen bundle schema (observation-only, zero penetration).

---

## 4. Non-goals

- No automatic reruns.
- No threshold or penalty for drift in this observation window.
- No semantic rewrite of plans, tests, or acceptance receipts.
- No change to existing PTB metrics (additive candidates only).
