/**
 * claw-eva v2.6.0 — Structural contract checker shared types.
 *
 * T1/T2 per design `docs/design/v2.6.0-detailed-design.md` (approved with rulings).
 * Layering: this file is the dependency bottom of src/eva/structural/* — it must
 * never import eva models (models.ts imports StructuralRiskBlock from here).
 */

/** T1-1/T1-2 structural damage patterns (checkable heuristics, C.1 evidence). */
export type FindingKind =
  | "union_collapse"      // T1-1a enum/union literal set → string
  | "object_to_scalar"    // T1-1b structured object → primitive
  | "optional_shift"      // T1-1c required↔optional (both directions)
  | "opaque_error"        // T1-1d matchable error object → opaque scalar
  | "guard_suppression"   // T1-2 paired «precise guard removal ∪ blanket suppression»
  | "swallowed_catch";    // T1-2 unpaired new empty catch (low risk only)

export type Severity = "low" | "medium" | "high";

export interface StructuralFinding {
  kind: FindingKind;
  severity: Severity;
  /** (0,1] detector-set; findings below CONFIDENCE_FLOOR are not produced. */
  confidence: number;
  filePath: string;
  location: { hunkIndex: number; oldLine?: number; newLine?: number };
  description: string;
  /** Triggering raw diff lines (evidence for review). */
  evidence: { removed: string[]; added: string[] };
}

/** T1-3 review hints — deliberately NOT findings (type-level isolation, no risk weight). */
export interface StructuralHint {
  kind: "layer_shift" | "import_depth";
  filePath: string;
  /** 0.5–0.8, linear mapping from evidence count. */
  confidence: number;
  description: string;
}

export interface StructuralCheckResult {
  findings: StructuralFinding[];
  hints: StructuralHint[];
  /** true → findings/hints are empty: diff could not be parsed, never guess. */
  parseError: boolean;
  parseErrorMessage?: string;
}

/** Unified diff parse output (see diff_parser.ts). */
export type DiffChangeType = "add" | "del" | "context";

export interface DiffChange {
  type: DiffChangeType;
  /** Raw line content with the +/-/space prefix stripped. */
  text: string;
  /** Absolute-ish line numbers within the file (hunk-relative cursor). */
  oldLine?: number;
  newLine?: number;
}

export interface DiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  changes: DiffChange[];
}

export interface DiffFile {
  /** null for new files (`--- /dev/null`). */
  oldPath: string | null;
  /** null for deleted files (`+++ /dev/null`). */
  newPath: string | null;
  hunks: DiffHunk[];
}

export interface ParsedDiff {
  files: DiffFile[];
  parseError: boolean;
  parseErrorMessage?: string;
}

/**
 * T2 — structural risk block mounted on JudgementResult (optional field).
 * score is the INTERNAL risk score (aggregateRisk, higher = worse); the
 * outward consumer face `contractRiskScore` = 1 − score (quality, higher is
 * better) per ruling #2 — see aggregate.ts.
 */
export interface StructuralRiskBlock {
  score: number;
  findings: StructuralFinding[];
  requiresHumanReview: boolean;
  /**
   * true only when the patch could not be parsed (parseError). Carried so the
   * consumer face can distinguish «evaluated clean» from «could not evaluate»
   * (ruling #2c: unparseable → conservative 0.5, not a clean 1.0).
   */
  parseError?: boolean;
}
