/**
 * claw-eva v2.6.0 — Structural checker constants (centralized, 待校准 per plan D2).
 * First-version weights are intuitive from arXiv 2603.13428 v4 Appendix C.1's
 * three damage classes; recalibrate against false-positive data later.
 */
import type { FindingKind, Severity } from "./types";

/** T2 aggregate weights — effective risk = weight × confidence. 待校准. */
export const SEVERITY_WEIGHT: Record<Severity, number> = {
  high: 0.4,
  medium: 0.2,
  low: 0.05,
};

/** Detector floor: below this confidence a candidate is not emitted as a finding. */
export const CONFIDENCE_FLOOR = 0.6;

/** Aggregate risk cap (multi-findings never exceed 1). */
export const RISK_SCORE_CAP = 1.0;

/** JudgementResult.structuralRisk requiresHumanReview threshold (configurable via EvaluationCapability ctor). */
export const HUMAN_REVIEW_THRESHOLD_DEFAULT = 0.5;

/**
 * Ruling #2 (design-review 2026-09-08): consumer face is a QUALITY score,
 * 1 − aggregateRisk. Unparseable diff (parseError) → conservative 0.5
 * ("could not evaluate"), not the clean 1.0.
 *
 * NOTE: the old NEUTRAL_CONTRACT_RISK = 0.5 (no-findings midpoint) is retired
 * by ruling #2/#3 — no findings now maps to a clean 1.0 on the consumer face.
 * 0.5 survives only here, as the "cannot evaluate" value.
 */
export const UNAVAILABLE_QUALITY_SCORE = 0.5;

/** T1-1 mode defaults from the rule table (design §4). 待校准. */
export const MODE_SEVERITY: Record<FindingKind, Severity> = {
  union_collapse: "medium",
  object_to_scalar: "medium",
  optional_shift: "medium",   // per-case: S3a medium / S3b low (see optional_shift_conf)
  opaque_error: "medium",
  guard_suppression: "high",
  swallowed_catch: "low",
};

/** Detector confidence defaults per rule-table row. */
export const CONFIDENCE_DEFAULTS = {
  s1a: 0.8,
  s1b: 0.75,
  s1b_absorbed_string: 0.85, // `"a" | string` right-hand side ≡ string in TS
  s2: 0.8,
  s3a_interface: 0.85, // required→optional inside a resolved interface context
  s3b_interface: 0.8,  // optional→required inside a resolved interface context
  s3_file_fallback: 0.65, // interface context unresolved → file-level pairing
  s4: 0.7,
  guard_suppression_function: 0.9, // paired within same function
  guard_suppression_file: 0.7,     // paired at file level
  swallowed_catch: 0.6,
  hint_import_depth: 0.6,
  hint_layer_shift: { base: 0.5, step: 0.1, cap: 0.7 }, // evidence identifiers ≥2
  hint_cross_layer: 0.55,
} as const;

/** T1-3 naming heuristics (design §6.1). */
export const HANDLER_NAMES = /(handler|controller|api|route|cli)/i;
export const DOMAIN_NAMES = /(domain|policy|rule|contract|validate)/i;
export const ERROR_NAMES = /(error|err|failure|reason)/i;
export const IMPORT_DEPTH_THRESHOLD = 3;
export const IMPORT_DEPTH_MAX_EVIDENCE = 3;

/** Files whose type syntax supports T1-1 signature detection. */
export const TYPE_FILE_EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".cts"]);
