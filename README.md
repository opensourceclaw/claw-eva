# claw-eva

<div align="center">

**Evaluation Module for Agent**

*Ground · Verify · Judge · Learn*

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Version](https://img.shields.io/badge/Version-2.10.0-blue.svg)](https://github.com/opensourceclaw/claw-eva/releases/tag/v2.10.0)
[![CI](https://github.com/opensourceclaw/claw-eva/actions/workflows/ci.yml/badge.svg)](https://github.com/opensourceclaw/claw-eva/actions/workflows/ci.yml)

</div>

---

## Project Overview

claw-eva is the **Evaluation Module** for AI coding agents. It runs a five-stage
evaluation lifecycle — grounding, readiness, execution, judgement, regression —
so that "the agent claims it is done" becomes "an independent evaluator judged
the trace and the evidence holds".

claw-eva is also the **owner of the family evaluation contract**: the canonical
`EvaluationResult` (verdict `pass` / `fail` / `partial` / `neutral` + raw
`sourceVerdict` + lossless `native` payload) that claw-rl and claw-cog adopt
via vendored copies with drift locks — never via a cross-repo dependency.

### Core Features

| Feature | Description |
|---------|-------------|
| **Five-Stage Lifecycle** | TaskGrounding → ReadinessValidator → ControlledRunner → MultiLevelJudge → FeedbackLoop |
| **Multi-Level Judgement** | Outcome + trajectory scoring, failure attribution (planning / execution / tool_use / logic / timeout) |
| **Structural Contract Checker** (v2.6.0) | Six heuristic damage modes on patch diffs (union/enum collapse, object-to-scalar, optional shifts, error-shape flattening, guard-suppression swaps); quality score for claw-rl |
| **Family Evaluation Contract** (v2.7.0) | Canonical `EvaluationResult` + JSON Schema 2020-12 + three pure mappers (eva / rl / cog); schema/type/constant interlock |
| **Test Integrity Guard** (v2.8.0) | Classifies test diffs (strengthened / weakened / skip·xfail·only / deleted); unexplained weakening emits `test-weakening` with forced audit-pool entry |
| **Self-Eval Drift Metric** (v2.8.0) | Pairs implementer self-verdict with independent acceptance verdict; `selfEvalDriftRate` + PTB candidate surface |
| **Asymmetric Evaluation Protocol** (v2.9.0) | Proposer/verifier information barrier as a declarative contract, with host deny-rule generation |
| **Repeated Validation Protocol** (v2.9.0) | `VALIDATION_REPEATS` (repeat-required minimum 2), mean-of-N scoring, `insufficient-repeats` fails safe |
| **Dual Plugin Surfaces** | OpenClaw plugin (`eva_execute`) + pi agent adapter; TypeScript, in-process, zero runtime dependencies |

### Why claw-eva?

Agent stacks usually fake evaluation with "rate your work 1-10" prompts or a
unit-test gate. claw-eva implements the evaluation machinery instead:

- **Independent judgement**: outcome, trajectory, and failure attribution are
  computed from the trace — not self-reported by the implementer
- **Contract-first**: the whole family converges on one verdict contract that
  eva owns and tests write-lock
- **Integrity-aware**: test weakening, self-eval drift, and asymmetric isolation
  are first-class observation surfaces, not afterthoughts
- **Fail-safe degradation**: unparseable diffs and insufficient evidence produce
  explicit degradation (`parseError`, `insufficient_evidence`,
  `insufficient-repeats`) — never a guessed verdict

---

## Competitive Analysis

We compare claw-eva against the most common evaluation approaches for coding
agents: **single-shot LLM-as-judge**, **test-suite-only CI gates**, and
**ad-hoc eval scripts**.

Note: these are prompt/engineering patterns; claw-eva is a dedicated evaluation
runtime. The comparison highlights where a structured runtime differs from
patterns.

### Comprehensive Comparison

| Dimension | claw-eva | Single-shot LLM-as-judge | Test-suite-only CI gate | Ad-hoc eval scripts |
|----------|-----------|--------------------------|-------------------------|---------------------|
| Verdict model | Five-stage lifecycle, multi-level judge | One prompt, one score | pass/fail from tests | Per-script, inconsistent |
| Failure attribution | Categorized (planning / execution / tool_use / logic / timeout) | Verbal guess | None (red/green) | Rarely |
| Structural risk | Heuristic diff damage modes + human-review routing | None | None | None |
| Test integrity | Weakening detection with reason chain + audit pool | None | Trusts the diff | None |
| Cross-agent contract | `EvaluationResult` owned + schema-locked | None | None | None |
| Self-eval drift | Measured (`selfEvalDriftRate`) | None | None | None |
| Fail-safe behavior | Explicit degradation, no fabricated verdicts | Hallucination risk | Blind to quality-without-tests | Silent divergence |

### When to Choose Which

| Use Case | Recommended |
|----------|-------------|
| Judging agent traces with attribution and evidence | claw-eva |
| Family-wide verdict interoperability (rl / cog) | claw-eva |
| Detecting gamed or weakened tests | claw-eva |
| Quick one-off rubric scoring in a prompt | LLM-as-judge |
| Pure regression safety net for stable products | Test-suite-only CI gate |

### Summary

Judge prompts approximate the *output* of evaluation with extra prompts; claw-eva
implements the *machinery* — stages, judges, integrity guards, contracts — and
exposes it as schema-locked, auditable results.

---

## Milestones and Progress

| Version | Date | Theme | Status |
|---------|------|-------|--------|
| v2.10.0 | 2026-11-30 | reload.turnHandover (#2) | Current |
| v2.9.1 | 2026-10-31 | Test-integrity conditional skip/todo detection; `.only` requires a reason; asymmetric isolation covers acceptance-receipt names | |
| v2.9.0 | 2026-10-29 | Asymmetric Evaluation Protocol + Repeated Validation Protocol (APPROVED protocol docs) | |
| v2.8.0 | 2026-10-29 | Test Integrity Guard + Self-Eval Drift Metric (observation-only window) | |
| v2.7.0 | 2026-09-20 | Family `EvaluationResult` contract — eva becomes contract owner (P3-3.1) | |
| v2.6.0 | 2026-09-08 | Structural contract checker + risk scoring + human-review routing | |
| v2.5.0 | 2026-08-22 | pi agent adapter (`pi_plugin/`) | |
| v2.0.0 | 2026-08-01 | Capability Layer (`IEvaluationCapability` for OpenClaw Runtime) | |
| v1.0.1 | 2026-07-01 | Initial release | |

### Upcoming

- Host permission-matrix wiring for the Asymmetric Evaluation Protocol
  (deny-rule generation shipped in v2.9.0; host wiring is the follow-up integration)
- Host-side ledger wiring for the `repeated-validation-summary` event (devclaw;
  claw-eva itself keeps no ledger)

---

## Installation

### Prerequisites

- **Node.js**: 18 or higher
- **npm**: Latest version
- Optional peer: `@earendil-works/pi-agent-core >= 0.84.2` (pi adapter only)

### Quick Install

```bash
# Clone the repository
git clone https://github.com/opensourceclaw/claw-eva.git
cd claw-eva

# Install dependencies
npm install

# Build the project
npm run build
```

### As OpenClaw Plugin

The plugin **id** is `claw-eva` (kind `evaluation`), entry
`./openclaw_plugin/index.ts`, `activation.onStartup: true` — the
`eva_execute` tool registers automatically at gateway startup.

claw-eva is a **standalone (slot-less) plugin**: slot keys
(`plugins.slots.`) only exist for `memory` (claw-mem) and `contextEngine`
(claw-ctx). Evaluation has no runtime slot, so claw-eva is enabled by id —
the sanctioned enable path is the plugin CLI, which writes
`plugins.entries.claw-eva.enabled: true` for you:

```bash
openclaw plugins install <claw-eva.tgz-or-dir> --force --accept-capabilities
```

If your config uses the exclusive `plugins.allow` list, the id to list is
`claw-eva`:

```json
{
  "plugins": {
    "allow": ["claw-eva"]
  }
}
```

### As Pi Agent Plugin

claw-eva also ships a **pi agent** adapter (`pi_plugin/`, since v2.5.0). The
`eva_execute` tool is wrapped as a pi agent `AgentTool` definition (TypeBox
schema) and executes through `EvaluationCapability` (self-initializing).

- **Entry**: `pi_plugin/index.ts`, exported as `./pi` from the package.
- **Peer dependency**: `@earendil-works/pi-agent-core >= 0.84.2`.

### Verify Installation

```bash
# Run the test suite (vitest, 61 test files; 277 passed at v2.9.1)
npm test

# Typecheck including contract-guard locks
npm run typecheck

# Check version
node -p "require('./package.json').version"
```

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    claw-eva                                  │
│                                                              │
│  Stage 1  TaskGrounding      task parsing + success criteria │
│     ↓                                                         │
│  Stage 2  ReadinessValidator sandbox / tool / permission     │
│     ↓                                                         │
│  Stage 3  ControlledRunner   step + tool-call tracing        │
│     ↓                                                         │
│  Stage 4  MultiLevelJudge    outcome + trajectory +          │
│           │                   failure attribution            │
│           │  └─ Structural checker (v2.6.0): damage modes,   │
│           │     contractRiskScore, requiresHumanReview       │
│     ↓                                                         │
│  Stage 5  FeedbackLoop       regression tests + patterns     │
│                                                              │
│  Guards: Test Integrity (v2.8.0) · Self-Eval Drift (v2.8.0)  │
│          Asymmetric Isolation + Repeated Validation (v2.9.0) │
│                                                              │
│  Contract: EvaluationResult (canonical verdicts + schema)    │
│            vendored by claw-rl and claw-cog with drift locks │
└──────────────────────────────────────────────────────────────┘
        ↗ plugin face: eva_execute (OpenClaw, onStartup)
        ↗ pi face:     eva_execute (pi agent AgentTool)
```

---

## Usage

### Capability API

```typescript
import { EvaluationCapability } from '@opensourceclaw/claw-eva';

// Optional session-level human-review threshold (v2.6.0, default 0.5)
const eva = new EvaluationCapability({ humanReviewThreshold: 0.5 });

const result = await eva.evaluate(
  {
    id: 'fix-auth-bug',
    description: 'Fix the login redirect bug in auth.ts',
    difficulty: 'medium',
    tags: ['bugfix', 'auth'],
    expectedPatch: '<diff>',          // optional — enables structural checks
    timeoutMs: 120000,
  },
  { availableTools: ['shell', 'edit'], permissions: ['repo:write'] },
);

result.judgement.verdict;         // 'pass' | 'fail' | 'partial'
result.judgement.outcomeScore;    // 0-1
result.judgement.trajectoryScore; // 0-1
result.judgement.failureCategory; // on failure: planning/execution/tool_use/logic/timeout
result.judgement.structuralRisk;  // mounted only when a patch parses
result.regressions;               // generated regression tests
result.durationMs;

// Score or A/B compare existing traces
await eva.score(trace, expectedPatch?);      // 0-1
await eva.compare(traceA, traceB);           // { winner, delta, ... }

// Deterministic resource cleanup
await eva.dispose();
```

Readiness failures throw explicitly (`Task not ready: ...`) instead of
guessing — fix the environment, then re-run.

### Stages Standalone

```typescript
import { TaskGrounding, ReadinessValidator, MultiLevelJudge } from '@opensourceclaw/claw-eva';

const grounded = new TaskGrounding().ground(spec);
const readiness = new ReadinessValidator().validate(grounded, tools, permissions);
const judgement = new MultiLevelJudge().evaluate(trace, expectedPatch?);
```

### Structural Contract Checking

```typescript
import {
  checkStructuralContract, parseUnifiedDiff,
  aggregateRisk, contractRiskScore,   // quality score for claw-rl (higher is better)
} from '@opensourceclaw/claw-eva';
```

### Family Contract Mappers (v2.7.0)

```typescript
import {
  toEvaluationResult,            // eva JudgementResult -> canonical
  toEvaluationResultFromRl,      // rl good/neutral/bad -> pass/neutral/fail
  toEvaluationResultFromCog,     // cog requires a caller-supplied verdict (compile-time enforced)
  EVALUATION_RESULT_SCHEMA_VERSION,
} from '@opensourceclaw/claw-eva';
// The canonical type is aliased EvaluationResultContract — the bare name
// EvaluationResult belongs to the frozen v2.0.0 capability face.
```

### Integrity, Drift, Protocols (v2.8.0 / v2.9.0)

```typescript
import {
  checkTestIntegrity,              // test-weakening events + forced audit pool
  computeSelfEvalDrift,            // self-overstated / self-understated / consistent
  checkAsymmetricIsolation,        // proposer/verifier path-overlap assertion
  asymmetricPermissionRules,       // host deny rules (CodeAgent read=false)
  evaluateRepeatedValidation,      // mean-of-N; insufficient-repeats fails safe
} from '@opensourceclaw/claw-eva';
```

---

## Family Evaluation Contract

Since v2.7.0, claw-eva owns the family's evaluation contract
(`docs/evaluation-contract.md`):

- **Canonical verdict set**: `pass` / `fail` / `partial` / `neutral` —
  `partial` (partial success with evidence) and `neutral` (verdict-neutral,
  rl's no-signal) are never conflated; the raw verdict is preserved verbatim in
  `sourceVerdict`, with a lossless `native` payload for backtracking truth.
- **Three pure mappers**, self-contained and vendorable verbatim: eva drop-in;
  rl `good/neutral/bad` mapping with `sampleSize`; cog requires a
  **caller-supplied verdict** (compile-time enforced) — cog measures
  calibration and the family registers no threshold for it, so inventing one
  would be fabrication.
- **Schema interlock**: JSON Schema 2020-12
  (`schemas/evaluation-result.schema.json`), real-shape fixtures, and
  `EVALUATION_RESULT_SCHEMA_VERSION` locked together by tests.
- **Adoption model**: claw-rl and claw-cog vendor the module + schema with
  constant/schema/fixture drift locks — never a cross-repo dependency.

---

## Testing

```bash
# Full suite (61 test files)
npm test

# Typecheck + contract-guard compile-time locks
npm run typecheck
```

Observation discipline: integrity, drift, and protocol modules are
observation-only in this window — no test is rewritten, no verdict is
auto-rejected, and no drift threshold is enforced (see CHANGELOG v2.8.0/v2.9.0).

---

## Contributing

We welcome contributions from the community!

### How to Contribute

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Development Setup

```bash
git clone https://github.com/opensourceclaw/claw-eva.git
cd claw-eva
npm install
npm test
npm run build
```

---

## License

This project is licensed under the [Apache License 2.0](./LICENSE).

### Why Apache 2.0?

- **Permissive**: Allows commercial use and modifications
- **Safe**: Provides patent protections for contributors
- **Compatible**: Works well with other open source licenses
- **Industry Standard**: Used by Google, IBM, and other major projects

---

## Support

- **Issue Tracker**: [github.com/opensourceclaw/claw-eva/issues](https://github.com/opensourceclaw/claw-eva/issues)
- **Discussions**: [github.com/opensourceclaw/claw-eva/discussions](https://github.com/opensourceclaw/claw-eva/discussions)

---

<div align="center">

Made with love by the OpenSourceClaw Community

</div>
