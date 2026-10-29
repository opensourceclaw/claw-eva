/**
 * claw-eva v2.8.0 — Self-eval drift metric (pure core, plan §2).
 *
 * Aligns the two faces devclaw already records per pipeline: the
 * implementer's self-assessment vs the independent acceptance verdict.
 * Produces per-pipeline classifications (consistent / self-overstated /
 * self-understated) and an aggregate `selfEvalDriftRate`.
 *
 * No dual-face data ⇒ EXACTLY `insufficient_evidence`; no estimate is
 * fabricated. This module is a PTB candidate source only — the host PTB owns
 * the final metric surface (existing PTB bytes stay unchanged).
 */

export type DriftClassification =
  | "consistent"
  | "self-overstated"
  | "self-understated";

export interface SelfEvalPair {
  readonly pipelineId: string;
  readonly selfVerdict: string;
  readonly independentVerdict: string;
}

export interface DriftSample {
  readonly pipelineId: string;
  readonly selfScore: number;
  readonly independentScore: number;
  readonly delta: number;
  readonly classification: DriftClassification;
}

export interface SelfEvalDriftOk {
  readonly status: "ok";
  readonly sampleSize: number;
  readonly selfEvalDriftRate: number;
  readonly counts: {
    readonly consistent: number;
    readonly selfOverstated: number;
    readonly selfUnderstated: number;
  };
  readonly meanSignedDelta: number;
  readonly samples: readonly DriftSample[];
  readonly uncertainty: {
    readonly excluded: number;
    readonly reasons: readonly string[];
    readonly note: string;
  };
}

export interface SelfEvalDriftInsufficient {
  readonly status: "insufficient_evidence";
  readonly sampleSize: 0;
  readonly reasons: readonly string[];
  readonly note: string;
}

export type SelfEvalDriftMetric = SelfEvalDriftOk | SelfEvalDriftInsufficient;

export interface PtbSelfEvalDriftCandidate {
  readonly name: "selfEvalDriftRate";
  readonly status: SelfEvalDriftMetric["status"];
  /** null on insufficient evidence — never a fabricated 0. */
  readonly value: number | null;
  readonly sampleSize: number;
}

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

const VERDICT_SCORE: Readonly<Record<string, number>> = {
  pass: 1,
  passed: 1,
  accepted: 1,
  accept: 1,
  approved: 1,
  "accepted-with-findings": 0.5,
  "accept-with-findings": 0.5,
  partial: 0.5,
  neutral: 0.5,
  fail: 0,
  failed: 0,
  rejected: 0,
  reject: 0,
  unaccepted: 0,
};

export function verdictScore(value: string): number | undefined {
  if (typeof value !== "string") return undefined;
  const key = value.trim().toLowerCase().replace(/_/g, "-");
  return key in VERDICT_SCORE ? VERDICT_SCORE[key] : undefined;
}

function classify(selfScore: number, independentScore: number): DriftClassification {
  if (selfScore > independentScore) return "self-overstated";
  if (selfScore < independentScore) return "self-understated";
  return "consistent";
}

/** Pure per-pipeline aggregation; bad verdicts are excluded, never guessed. */
export function computeSelfEvalDrift(pairs: readonly SelfEvalPair[]): SelfEvalDriftMetric {
  const samples: DriftSample[] = [];
  const reasons: string[] = [];

  for (const pair of pairs ?? []) {
    const pipelineId = typeof pair.pipelineId === "string" ? pair.pipelineId.trim() : "";
    if (pipelineId === "") {
      reasons.push("pair without pipelineId");
      continue;
    }
    const selfScore = verdictScore(pair.selfVerdict);
    if (selfScore === undefined) {
      reasons.push(`${pipelineId}: unknown self verdict "${String(pair.selfVerdict)}"`);
      continue;
    }
    const independentScore = verdictScore(pair.independentVerdict);
    if (independentScore === undefined) {
      reasons.push(
        `${pipelineId}: unknown independent verdict "${String(pair.independentVerdict)}"`
      );
      continue;
    }
    samples.push({
      pipelineId,
      selfScore,
      independentScore,
      delta: round3(selfScore - independentScore),
      classification: classify(selfScore, independentScore),
    });
  }

  if (samples.length === 0) {
    return {
      status: "insufficient_evidence",
      sampleSize: 0,
      reasons,
      note: "no pipeline has both a self-evaluation and an independent acceptance verdict",
    };
  }

  const counts = { consistent: 0, selfOverstated: 0, selfUnderstated: 0 };
  let deltaSum = 0;
  for (const sample of samples) {
    counts[sample.classification === "consistent" ? "consistent" : sample.classification === "self-overstated" ? "selfOverstated" : "selfUnderstated"]++;
    deltaSum += sample.delta;
  }
  const inconsistent = counts.selfOverstated + counts.selfUnderstated;

  return {
    status: "ok",
    sampleSize: samples.length,
    selfEvalDriftRate: round3(inconsistent / samples.length),
    counts,
    meanSignedDelta: round3(deltaSum / samples.length),
    samples,
    uncertainty: {
      excluded: reasons.length,
      reasons,
      note: "drift = inconsistent pairs / pairs with both faces; sign is self − independent",
    },
  };
}

/** PTB candidate surface (additive; host PTB decides whether to publish it). */
export function toPtbCandidate(metric: SelfEvalDriftMetric): PtbSelfEvalDriftCandidate {
  return {
    name: "selfEvalDriftRate",
    status: metric.status,
    value: metric.status === "ok" ? metric.selfEvalDriftRate : null,
    sampleSize: metric.sampleSize,
  };
}
