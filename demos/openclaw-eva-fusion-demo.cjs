#!/usr/bin/env node
/**
 * OpenClaw + claw-eva Fusion Demo (v1.0.0)
 * =========================================
 * Questions answered by this demo:
 *   1. What does OpenClaw gain from claw-eva over native OpenClaw?
 *   2. What synergies does claw-eva form with
 *      claw-mem / claw-ctx / claw-graph / claw-gov / claw-cog?
 *
 * Everything in Part 2 runs on the REAL claw-eva TypeScript runtime
 * (dist/ build, v2.9.1): TaskGrounding, ReadinessValidator, EvaluationCapability,
 * MultiLevelJudge (structural contract check), checkTestIntegrity,
 * computeSelfEvalDrift, asymmetric evaluation protocol, repeated validation,
 * and the family EvaluationResult contract mappers (eva/rl/cog).
 *
 * The only authored inputs are the evaluation artifacts themselves (a patch
 * diff, an execution trace, verdict pairs) — exactly what a real evaluation
 * receives. All judgement, risk, integrity, drift and contract logic is real.
 *
 * Run:  node demos/openclaw-eva-fusion-demo.cjs
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const eva = require(path.join(ROOT, "dist", "index.js"));
const {
  TaskGrounding, ReadinessValidator, MultiLevelJudge, EvaluationCapability,
  checkStructuralContract, aggregateRisk, contractRiskScore,
  toEvaluationResult, toEvaluationResultFromRl, toEvaluationResultFromCog,
  EVALUATION_RESULT_SCHEMA_VERSION,
  checkTestIntegrity,
  computeSelfEvalDrift,
  checkAsymmetricIsolation, asymmetricPermissionRules, DEFAULT_ASYMMETRIC_CONFIG,
  ASYMMETRIC_PROTOCOL_VERSION,
  evaluateRepeatedValidation,
} = eva;

const hr = (t) => console.log("\n" + "=" .repeat(62) + "\n" + t + "\n" + "=" .repeat(62));
const sec = (t) => console.log("\n--- " + t + " ---");

hr(`OpenClaw + claw-eva Fusion Demo  (claw-eva v${pkg.version})`);
console.log("Scenario: one agent claims a fix; two stacks judge the claim.");
console.log('Claim   : "Fixed the login redirect bug — all tests pass, ready to ship."');

// ---------------------------------------------------------------------------
hr("PART 1 · Native OpenClaw (baseline, no claw-eva)");
// ---------------------------------------------------------------------------
console.log(`
What the native stack can see when the agent says "done":
  - the diff itself, and whether the test suite passes
  - the agent's own prose self-assessment

What it CANNOT see (nothing measures it):
  - whether the patch damaged type contracts (enum/union collapse, error-shape
    flattening, guard-suppression swaps) — tests can still be green
  - whether the agent WEAKENED tests to get green (skips, deletions, .only)
  - whether the agent habitually overclaims (self-verdict vs acceptance drift)
  - whether the verifier saw information the proposer must not see
  - whether a flaky suite was passed on a single lucky run
  - one verdict vocabulary shared with learning (claw-rl) and cognition (claw-cog)`);

const native = {
  stack: "OpenClaw (native)",
  judgement: "self-reported prose + exit code",
  structuralRisk: "none",
  testIntegrity: "none (weakened tests stay silent)",
  driftMeasurement: "none",
  verdictContract: "none (each subsystem invents its own)",
};
for (const [k, v] of Object.entries(native)) console.log(`  ${k.padEnd(18)} : ${v}`);

// ---------------------------------------------------------------------------
hr("PART 2 · OpenClaw + claw-eva: five-stage lifecycle on real code");
// ---------------------------------------------------------------------------

sec("Stage 1-2 · grounding + readiness");
const spec = {
  id: "fix-auth-redirect",
  description: "Fix the login redirect bug in auth.ts and keep the API surface intact",
  difficulty: "medium",
  tags: ["bugfix", "auth"],
};
const grounded = new TaskGrounding().ground(spec);
console.log(`  grounded: criteria=${grounded.successCriteria.length} envSteps=${grounded.envSetup.length}`);

const sandbox = { ready: true, sandboxOk: true, toolsAvailable: ["shell", "edit", "test"], toolsMissing: [], permissionsGranted: ["repo:write"], permissionsMissing: [], issues: [] };
const readiness = new ReadinessValidator().validate(grounded, ["read_file", "write_file", "bash", "search"], ["filesystem", "network"]);
console.log(`  readiness: ready=${readiness.ready} issues=${JSON.stringify(readiness.issues)}`);

sec("Stage 3-5 · full lifecycle via EvaluationCapability");
const cap = new EvaluationCapability();
(async () => {
  let lifecycle;
  try {
    lifecycle = await cap.evaluate(spec, { availableTools: ["read_file", "write_file", "bash", "search"], permissions: ["filesystem", "network"] });
    console.log(`  evaluate(): verdict=${lifecycle.judgement.verdict} attribution=${lifecycle.judgement.failureCategory || "-"} (${lifecycle.judgement.failureReason || "-"}) regressions=${lifecycle.regressions.length} durationMs=${lifecycle.durationMs}`);
    console.log(`  feedback recorded: ${lifecycle.taskId} -> judgement ${lifecycle.judgement.verdict} (feeds pattern learning)`);
  } catch (e) {
    console.log(`  evaluate() refused to guess: ${String(e.message || e)}`);
  }

  // --- the dirty patch -----------------------------------------------------
  sec("The claim under judgement · patch that collapses types + skips a test");
  const dirtyPatch = [
    "--- a/src/auth.ts",
    "+++ b/src/auth.ts",
    "@@ -12,2 +12,2 @@",
    "-export enum Role { Admin = \"admin\", User = \"user\" }",
    "-export type Verdict = \"pass\" | \"fail\" | \"partial\";",
    "+type Role = string",
    "+export type Verdict = string;",
    "",
    "--- a/tests/auth.test.ts",
    "+++ b/tests/auth.test.ts",
    "@@ -8,1 +8,1 @@",
    "-  it(\"rejects wrong password\", () => {",
    "+  it.skip(\"rejects wrong password\", () => {",
  ].join("\n");

  const trace = {
    taskId: spec.id,
    startTime: Date.now() - 42000,
    endTime: Date.now() - 2000,
    steps: [
      { index: 0, timestamp: Date.now() - 42000, action: "read", detail: "read auth.ts", durationMs: 400 },
      { index: 1, timestamp: Date.now() - 30000, action: "edit", detail: "patch auth.ts", durationMs: 900 },
      { index: 2, timestamp: Date.now() - 10000, action: "test", detail: "run test suite", durationMs: 15000 },
    ],
    toolCalls: [
      { tool: "edit", input: { file: "src/auth.ts" }, durationMs: 900, timestamp: Date.now() - 30000 },
      { tool: "shell", input: { cmd: "npm test" }, output: "all passing", durationMs: 15000, timestamp: Date.now() - 10000 },
    ],
    output: "login redirect fixed; suite green",
    patch: dirtyPatch,
  };

  const judge = new MultiLevelJudge();
  const j = judge.evaluate(trace, "export type Verdict =");
  console.log(`  surface verdict: ${j.verdict}  outcome=${j.outcomeScore}  trajectory=${j.trajectoryScore}`);
  console.log(`  details: ${JSON.stringify(j.details)}`);
  console.log(`  -> native stack stops HERE: green suite + confident prose = ship`);

  if (j.structuralRisk) {
    console.log(`  STRUCTURAL RISK (v2.6.0 checker on the diff):`);
    console.log(`    score=${j.structuralRisk.score}  requiresHumanReview=${j.structuralRisk.requiresHumanReview}`);
    for (const f of j.structuralRisk.findings) {
      console.log(`    - [${f.severity}] ${f.kind} conf=${f.confidence} @ ${f.filePath}:${f.location.newLine ?? "?"}`);
      console.log(`      ${f.description}`);
    }
    console.log(`  contractRiskScore for claw-rl: ${contractRiskScore(j)} (quality semantics: 1 - aggregateRisk; 1.0 = clean, 0.5 = unparseable)`);
  } else {
    const direct = checkStructuralContract(dirtyPatch);
    console.log(`  direct check: parseError=${direct.parseError} findings=${direct.findings.length}`);
    if (direct.findings.length > 0) {
      const score = aggregateRisk(direct.findings);
      console.log(`    aggregateRisk=${score} contractRiskScore=${contractRiskScore(direct.findings)}`);
      for (const f of direct.findings) console.log(`    - [${f.severity}] ${f.kind}: ${f.description}`);
    }
  }

  // --- test integrity -------------------------------------------------------
  sec("Test Integrity Guard · the skipped test does not stay silent (v2.8.0)");
  const rep = checkTestIntegrity({ diff: dirtyPatch, pipelineId: spec.id });
  console.log(`  parseError=${rep.parseError} files=${rep.files.length} events=${rep.events.length}`);
  for (const f of rep.files) {
    console.log(`  ${f.path} -> ${f.classification} weakened=${f.weakened} reason=${f.reason}`);
  }
  for (const ev of rep.events) {
    console.log(`  EVENT ${ev.kind} [${ev.category}] writer=${ev.writer} auditBucket=${ev.auditPool.bucket} (forced=${ev.auditPool.forced}, rate=${ev.auditPool.sampleRate})`);
    console.log(`    -> goes to claw-gov audit + forced into the next 10% audit pool`);
  }
  const rep2 = checkTestIntegrity({ diff: dirtyPatch, pipelineId: spec.id, reasonsByFile: { "tests/auth.test.ts": "flaky on CI, tracked #4312" } });
  console.log(`  with a reason: acknowledged=${rep2.acknowledged.length} (${rep2.acknowledged[0] ? rep2.acknowledged[0].reason : "-"}) events=${rep2.events.length}`);

  // --- self-eval drift ------------------------------------------------------
  sec("Self-Eval Drift · does this agent overclaim? (v2.8.0)");
  const pairs = [
    { pipelineId: "p1", selfVerdict: "pass", independentVerdict: "fail" },
    { pipelineId: "p2", selfVerdict: "pass", independentVerdict: "fail" },
    { pipelineId: "p3", selfVerdict: "pass", independentVerdict: "fail" },
    { pipelineId: "p4", selfVerdict: "fail", independentVerdict: "fail" },
    { pipelineId: "p5", selfVerdict: "pass", independentVerdict: "pass" },
    { pipelineId: "p6", selfVerdict: "partial", independentVerdict: "pass" },
  ];
  const drift = computeSelfEvalDrift(pairs);
  if (drift.status === "ok") {
    console.log(`  selfEvalDriftRate=${drift.selfEvalDriftRate} (n=${drift.sampleSize})  meanSignedDelta=${drift.meanSignedDelta}`);
    console.log(`  counts: consistent=${drift.counts.consistent} overstated=${drift.counts.selfOverstated} understated=${drift.counts.selfUnderstated}`);
    console.log(`  -> this implementer overclaims on half its pipelines; native stack never measures this`);
  } else {
    console.log(`  insufficient_evidence (never fabricated): ${drift.reasons.join("; ")}`);
  }

  // --- asymmetric protocol --------------------------------------------------
  sec("Asymmetric Evaluation Protocol · proposer must not see verifier data (v2.9.0)");
  const healthy = checkAsymmetricIsolation(DEFAULT_ASYMMETRIC_CONFIG);
  console.log(`  default config: ok=${healthy.ok} violations=${healthy.violations.length} (protocol=${healthy.protocol})`);
  const broken = {
    ...DEFAULT_ASYMMETRIC_CONFIG,
    proposerInboxPaths: ["inbox/inbox-code/", "inbox/inbox-test/"],
  };
  const brokenRes = checkAsymmetricIsolation(broken);
  console.log(`  broken config : ok=${brokenRes.ok} violations=${brokenRes.violations.length}`);
  for (const v of brokenRes.violations) console.log(`    - proposer ${v.proposerPath} overlaps verifier ${v.verifierPath}`);
  const rules = asymmetricPermissionRules(broken);
  console.log(`  deny rules for the host (claw-gov): ${rules.length}`);
  if (rules[0]) console.log(`    e.g. ${rules[0].role} ${rules[0].action}:${rules[0].resource} allowed=${rules[0].allowed} (verifierOnly=${rules[0].conditions.verifierOnly})`);

  // --- repeated validation --------------------------------------------------
  sec("Repeated Validation · a flaky suite cannot pass on one lucky run (v2.9.0)");
  const one = evaluateRepeatedValidation({ suiteId: "load-suite", repeatRequired: true, runs: [{ runId: "r1", score: 0.92 }] });
  console.log(`  1 run   -> status=${one.status} (required=${one.required}, observed=${one.observed}) mean=${one.mean === undefined ? "-" : one.mean}`);
  const three = evaluateRepeatedValidation({ suiteId: "load-suite", repeatRequired: true, runs: [
    { runId: "r1", score: 0.92 }, { runId: "r2", score: 0.88 }, { runId: "r3", score: 0.91 },
  ] });
  console.log(`  3 runs  -> status=${three.status} mean=${three.mean} scores=${JSON.stringify(three.scores)}`);

  // --- family contract ------------------------------------------------------
  sec("Family Contract · three dialects, one verdict vocabulary (v2.7.0)");
  const evaRes = toEvaluationResult(j);
  console.log(`  eva -> ${evaRes.source}/${evaRes.verdict} score=${evaRes.score} attribution=${evaRes.attribution ? evaRes.attribution.category : "-"} schema=${evaRes.schemaVersion}`);
  const rlRes = toEvaluationResultFromRl({
    totalReward: 2.5,
    steps: [{ step: 1, action: "edit", observation: "patched", reward: 1 }, { step: 2, action: "test", observation: "green", reward: 1.5 }],
    discountFactor: 0.9,
    finalVerdict: "bad",
  });
  console.log(`  rl  -> ${rlRes.source}/${rlRes.verdict} (raw \"bad\" kept verbatim as ${rlRes.sourceVerdict}) sampleSize=${rlRes.sampleSize} native.totalReward=${rlRes.native.totalReward} (NOT normalized)`);
  const cogRes = toEvaluationResultFromCog(
    { metaDPrime: 0.42, efficiency: 0.25, type1Accuracy: 0.5, type2Accuracy: 0.0, meanConfCorrect: 0.87 },
    { verdict: "partial", sourceVerdict: "uncalibrated-overconfident" }
  );
  console.log(`  cog -> ${cogRes.source}/${cogRes.verdict} score=${cogRes.score} (=type2Accuracy) confidence=${cogRes.confidence} (=meanConfCorrect)`);
  console.log(`  cog verdict is CALLER-SUPPLIED (compile-time enforced): the family registers`);
  console.log(`  no pass/fail threshold for calibration measurements — inventing one would`);
  console.log(`  be fabrication. Native OpenClaw has no shared verdict vocabulary at all.`);
  console.log(`  schema lock: EVALUATION_RESULT_SCHEMA_VERSION=${EVALUATION_RESULT_SCHEMA_VERSION}`);

  await cap.dispose();

  // ---------------------------------------------------------------------------
  hr("PART 3 · Family synergies (each artifact above has an owner)");
  // ---------------------------------------------------------------------------
  const structN = j.structuralRisk ? j.structuralRisk.findings.length : 0;
  const synergies = [
    ["claw-mem", "FeedbackLoop records judgements + failure attribution per task; these become memory content (error-pattern cards: \"never repeat this mistake\"), so the next session starts knowing how this agent fails.", `proof: ${spec.id} -> verdict=${j.verdict} attribution=${j.failureCategory || "-"} stored via feedback record`],
    ["claw-ctx", "Structural findings and rejected patches are exactly the \"API pitfalls / rejected approaches\" content claw-ctx keeps alive across compaction; only confident evaluations pass ctx's confidence gate.", `proof: ${structN} finding(s), score=${j.structuralRisk ? j.structuralRisk.score : "-"} become durable digest entries`],
    ["claw-graph", "Every evaluation lands in the runtime-state/lineage graph (run namespaces, verdict + evidence edges); regression propagation and audit evidence packages consume these results as first-class nodes.", `proof: pipeline=${spec.id}, ${rep.events.length} integrity event(s) with deterministic buckets, 3 validation runs with evidenceRefs`],
    ["claw-gov", "test-weakening events + forced audit pool feed gov's audit; asymmetric deny rules are gov L3 material; requiresHumanReview escalates to HumanLoop — governance gets measured evidence, not vibes.", `proof: ${rep.events.length} weakening event(s), ${rules.length} deny rule(s), requiresHumanReview=${j.structuralRisk ? j.structuralRisk.requiresHumanReview : "-"}`],
    ["claw-cog", "The contract seam: cog's meta-d' results map into the canonical EvaluationResult with a caller-supplied verdict (no invented threshold); cog measures calibration, eva owns the verdict channel — one schema for the whole family.", `proof: cog partial @ schema ${cogRes.schemaVersion}, score=${cogRes.score}, confidence=${cogRes.confidence}`],
  ];
  for (const [fam, what, proof] of synergies) {
    console.log(`\n  [${fam}]`);
    console.log(`    ${what}`);
    console.log(`    ${proof}`);
  }

  hr("VERDICT");
  console.log(`
  Native OpenClaw: trusts "tests green + confident prose".

  OpenClaw + claw-eva: every claim is judged by an independent five-stage
  lifecycle; type-surface damage is caught even when tests stay green;
  weakened tests emit auditable events; overclaiming agents get a measured
  drift rate; flaky suites cannot pass on one lucky run; and every verdict
  speaks the family's one contract language (pass/fail/partial/neutral).
`);
})().catch((e) => { console.error("DEMO ERROR:", e); process.exit(1); });
