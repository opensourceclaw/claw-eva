/**
 * claw-eva v2.9.0 — Repeated Validation Protocol (N-run mean).
 *
 * Default repeats = 1 (current behavior, byte-identical). Suites marked
 * repeat-required (load-sensitive / timing-sensitive) must supply at least 2
 * runs before closure; a single pass is reported as `insufficient-repeats`,
 * never silently promoted. The score is the arithmetic mean of the valid
 * runs. This module only defines the ruling; re-running belongs to the
 * pipeline host.
 *
 * `repeated-validation-summary` is an additive observation event (writer:
 * TestAgent). It is emitted for repeat-required suites only; non-required
 * suites keep the single-run result with no event.
 */

export const VALIDATION_REPEATS = {
  default: 1,
  repeatRequiredMinimum: 2,
} as const;

export const REPEATED_VALIDATION_PROTOCOL_VERSION = "repeated-validation@v1";
export const REPEATED_VALIDATION_EVENT_KIND = "repeated-validation-summary";

export interface ValidationRun {
  readonly runId: string;
  readonly score: number;
  /** Evidence pointer for this run (receipt/report path). */
  readonly evidenceRef?: string;
}

export interface RepeatedValidationInput {
  readonly suiteId: string;
  readonly repeatRequired?: boolean;
  readonly runs: readonly ValidationRun[];
  /** Repeat-required minimum; clamped to ≥2. */
  readonly minRepeats?: number;
}

export interface SingleRunValidation {
  readonly status: "single-run";
  readonly suiteId: string;
  readonly repeats: 1;
  readonly score: number;
  readonly run: ValidationRun;
}

export interface InsufficientRepeats {
  readonly status: "insufficient-repeats";
  readonly suiteId: string;
  readonly required: number;
  readonly observed: number;
  readonly runs: readonly ValidationRun[];
  readonly note: string;
}

export interface RepeatedValidationOk {
  readonly status: "ok";
  readonly suiteId: string;
  readonly repeats: number;
  readonly required: number;
  readonly mean: number;
  readonly scores: readonly number[];
  readonly runs: readonly ValidationRun[];
}

export type RepeatedValidationResult =
  | SingleRunValidation
  | InsufficientRepeats
  | RepeatedValidationOk;

export interface RepeatedValidationSummaryEvent {
  readonly schemaVersion: 1;
  readonly kind: typeof REPEATED_VALIDATION_EVENT_KIND;
  readonly id: string;
  /** The independent verifier owns this summary. */
  readonly writer: "TestAgent";
  readonly pipelineId: string;
  readonly suiteId: string;
  readonly status: "ok" | "insufficient-repeats";
  readonly repeats: number;
  readonly required: number;
  /** null on insufficient evidence — never a fabricated mean. */
  readonly mean: number | null;
  readonly scores: readonly number[];
  readonly runRefs: readonly string[];
  readonly conditions: {
    readonly protocol: typeof REPEATED_VALIDATION_PROTOCOL_VERSION;
    readonly repeatRequired: true;
  };
  readonly uncertainty: {
    readonly note: string;
  };
}

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

const isFiniteScore = (run: ValidationRun): boolean =>
  typeof run?.score === "number" && Number.isFinite(run.score);

function requiredRepeats(input: RepeatedValidationInput): number {
  const requested = Math.floor(input.minRepeats ?? VALIDATION_REPEATS.repeatRequiredMinimum);
  return Math.max(VALIDATION_REPEATS.repeatRequiredMinimum, Number.isFinite(requested) ? requested : 0);
}

/**
 * Ruling:
 * - non-repeat-required → single-run, using the first run exactly (legacy);
 * - repeat-required + fewer valid runs than required → insufficient-repeats;
 * - repeat-required + enough runs → ok with the mean.
 */
export function evaluateRepeatedValidation(
  input: RepeatedValidationInput
): RepeatedValidationResult {
  const runs = Array.isArray(input.runs) ? input.runs : [];
  const suiteId = input.suiteId?.trim() || "unknown";

  if (input.repeatRequired !== true) {
    if (runs.length === 0) {
      return {
        status: "insufficient-repeats",
        suiteId,
        required: VALIDATION_REPEATS.default,
        observed: 0,
        runs: [],
        note: "no validation run supplied",
      };
    }
    return {
      status: "single-run",
      suiteId,
      repeats: 1,
      score: runs[0].score,
      run: runs[0],
    };
  }

  const required = requiredRepeats(input);
  const validRuns = runs.filter(isFiniteScore);
  if (validRuns.length < required) {
    return {
      status: "insufficient-repeats",
      suiteId,
      required,
      observed: validRuns.length,
      runs,
      note: `repeat-required suite needs ${required} valid runs; ${validRuns.length} supplied — closure blocked, no default pass`,
    };
  }

  const scores = validRuns.map((run) => run.score);
  return {
    status: "ok",
    suiteId,
    repeats: validRuns.length,
    required,
    mean: round3(scores.reduce((sum, score) => sum + score, 0) / scores.length),
    scores,
    runs: validRuns,
  };
}

export interface RepeatedValidationEventContext {
  readonly pipelineId: string;
  readonly writtenAt: number;
}

/** Additive summary for repeat-required suites; null for legacy single-run. */
export function buildRepeatedValidationSummary(
  result: RepeatedValidationResult,
  context: RepeatedValidationEventContext
): RepeatedValidationSummaryEvent | null {
  if (result.status === "single-run") return null;
  const pipelineId = context.pipelineId?.trim() || "unknown";
  const runRefs = result.runs.map((run) => run.evidenceRef ?? run.runId);
  return {
    schemaVersion: 1,
    kind: REPEATED_VALIDATION_EVENT_KIND,
    id: `${REPEATED_VALIDATION_EVENT_KIND}:${pipelineId}:${result.suiteId}`,
    writer: "TestAgent",
    pipelineId,
    suiteId: result.suiteId,
    status: result.status,
    repeats: result.status === "ok" ? result.repeats : result.observed,
    required: result.required,
    mean: result.status === "ok" ? result.mean : null,
    scores: result.status === "ok" ? [...result.scores] : [],
    runRefs,
    conditions: { protocol: REPEATED_VALIDATION_PROTOCOL_VERSION, repeatRequired: true },
    uncertainty: {
      note:
        result.status === "ok"
          ? "decision input is the N-run mean; rerun orchestration is host-side"
          : result.note,
    },
  };
}
