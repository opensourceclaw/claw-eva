/**
 * claw-eva v2.6.0 — T2 risk aggregation + consumer quality score.
 *
 * Two distinct semantics (design §7, ruling #3):
 *  - aggregateRisk: INTERNAL risk score [0,1], 0 findings → 0 (higher = worse).
 *  - contractRiskScore: OUTWARD consumer face for claw-rl
 *    OutcomePrecisionFace.contractRisk. RULING #2 (design-review 2026-09-08):
 *    quality semantics — 1 − aggregateRisk, HIGHER IS BETTER, directly aligned
 *    with claw-rl's forward synthesis rPrecision = w·diff + (1−w)·contractRisk.
 *    No findings → 1.0 (evaluated clean); parseError → 0.5 (unavailable,
 *    conservative neutral). Never feed aggregateRisk straight into rl.
 */
import type { JudgementResult } from "../models";
import type { StructuralFinding } from "./types";
import {
  RISK_SCORE_CAP,
  SEVERITY_WEIGHT,
  UNAVAILABLE_QUALITY_SCORE,
} from "./constants";

const round3 = (n: number): number => Math.round(n * 1000) / 1000;
const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/**
 * Internal structural risk aggregate [0,1] (higher = worse). Empty → 0.
 * Confidence acts as a discount (keeps evidence value, damps noise), not a
 * filter — the 0.6 floor already filtered at detection time. Capped at 1.
 */
export function aggregateRisk(findings: StructuralFinding[]): number {
  if (findings.length === 0) return 0;
  let raw = 0;
  for (const f of findings) {
    raw += SEVERITY_WEIGHT[f.severity] * f.confidence;
  }
  return round3(Math.min(raw, RISK_SCORE_CAP));
}

/**
 * Structural contract quality score [0,1] for claw-rl consumption.
 *
 * QUALITY SEMANTICS: higher is better — directly aligned with claw-rl's
 * forward synthesis (`rPrecision = w·diffComponent + (1−w)·contractRiskUsed`,
 * rl v6.6.0 SignalDeriver). This is ruling #2: the score is `1 − aggregateRisk`.
 *
 *  - No structuralRisk block or no findings → 1.0 (evaluated clean — not a
 *    neutral midpoint; «no diff» is itself evidence of no damage, ruling #3).
 *  - parseError (unparseable patch) → 0.5, conservative "could not evaluate",
 *    so an unassessable patch neither earns nor loses quality credit.
 *  - Otherwise 1 − aggregateRisk, clamped to [0,1] as a second guard.
 */
export function contractRiskScore(result: JudgementResult): number {
  const block = result.structuralRisk;
  if (!block) return 1.0; // no block = no patch → no damage evidence → clean 1.0
  if (block.parseError) return UNAVAILABLE_QUALITY_SCORE;
  return clamp01(round3(1 - clamp01(block.score)));
}
