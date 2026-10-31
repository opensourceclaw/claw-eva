/**
 * claw-eva v2.8.0 — Test Integrity Guard (pure core, plan §1).
 *
 * Classifies test-file changes in a unified diff (assertions added / removed,
 * skip/xfail/only markers, deleted tests) and emits a `test-weakening` event
 * ONLY when a skip/xfail/deletion has no reason. Observation only — no test is
 * rewritten, no verdict is auto-rejected.
 *
 * Reasons are accepted from (most specific first): the marker line's inline
 * comment (`// reason: …`), `reasonsByFile[path]`, a commit trailer
 * `Test-Weakening-Reason: …`, or the global `reason` option.
 *
 * Forced audit: every unexcused weakening carries a deterministic sha256
 * bucket using the devclaw-tier-enforce salt/algorithm, so the host can force
 * the pipeline into the next 10% audit pool without re-sampling.
 */

import { createHash } from "crypto";
import { parseUnifiedDiff } from "../structural/diff_parser";
import type { DiffFile } from "../structural/types";

export type TestWeakeningCategory = "skip" | "xfail" | "todo" | "only" | "deleted";
export type TestFileClassification =
  | "assertion-strengthened"
  | "assertion-weakened"
  | "skip-marker"
  | "todo-marker"
  | "only-marker"
  | "test-deleted"
  | "no-assertion-change";

export interface TestMarker {
  readonly kind: "skip" | "xfail" | "todo" | "only";
  readonly text: string;
}

export interface TestFileIntegrity {
  readonly path: string;
  readonly changeType: "added" | "modified" | "deleted";
  readonly addedAssertions: number;
  readonly removedAssertions: number;
  readonly removedTests: number;
  readonly markers: readonly TestMarker[];
  readonly classification: TestFileClassification;
  /** skip / xfail / todo / only / deleted (file or test block) — reason required. */
  readonly weakened: boolean;
  readonly reason: string | null;
}

export interface ForcedAuditPoolEntry {
  readonly forced: true;
  readonly selection: "forced";
  readonly bucket: number;
  readonly sampleRate: number;
  readonly salt: string;
}

export interface TestWeakeningEvent {
  readonly schemaVersion: 1;
  readonly kind: "test-weakening";
  readonly id: string;
  /** Sole writer: the independent verifier. */
  readonly writer: "TestAgent";
  readonly pipelineId: string;
  readonly file: string;
  readonly category: TestWeakeningCategory;
  readonly reason: null;
  readonly evidence: {
    readonly path: string;
    readonly changeType: TestFileIntegrity["changeType"];
    readonly addedAssertions: number;
    readonly removedAssertions: number;
    readonly removedTests: number;
    readonly markers: readonly TestMarker[];
  };
  readonly auditPool: ForcedAuditPoolEntry;
}

export interface AcknowledgedWeakening {
  readonly file: string;
  readonly category: TestWeakeningCategory;
  readonly reason: string;
}

export interface TestIntegrityInput {
  readonly diff: string;
  readonly pipelineId?: string;
  /** Commit-level reason; lower priority than per-file/inline/trailer. */
  readonly reason?: string;
  readonly reasonsByFile?: Readonly<Record<string, string>>;
  readonly commitMessage?: string;
}

export interface TestIntegrityReport {
  readonly files: readonly TestFileIntegrity[];
  readonly events: readonly TestWeakeningEvent[];
  readonly acknowledged: readonly AcknowledgedWeakening[];
  readonly parseError: boolean;
}

export const AUDIT_POOL = {
  sampleRate: 0.1,
  salt: "devclaw-tier-enforce@v1",
} as const;

/** Same algorithm as devclaw risk_tier_enforce.samplingBucket (0..9999). */
export function auditBucket(
  pipelineId: string,
  eventId: string,
  salt: string = AUDIT_POOL.salt
): number {
  const hex = createHash("sha256").update(`${salt}:${pipelineId}:${eventId}`).digest("hex");
  return parseInt(hex.slice(0, 8), 16) % 10000;
}

export function forcedAuditEntry(pipelineId: string, eventId: string): ForcedAuditPoolEntry {
  return {
    forced: true,
    selection: "forced",
    bucket: auditBucket(pipelineId, eventId),
    sampleRate: AUDIT_POOL.sampleRate,
    salt: AUDIT_POOL.salt,
  };
}

const ASSERTION_RE = /\b(?:expect|assert|assert\.\w+|should)\s*[.(]/g;
const REMOVED_TEST_RE = /^\s*(?:it|test|describe)(?:\.\w+)?\s*\(/;
// v2.9.0 P1-F1: conditional skip/runIf(false) are always untrusted; todo is
// a never-executed test, not a no-op.
const SKIP_RE =
  /\.skip\s*\(|\.skipIf\s*\(|\bxit\s*\(|\bxdescribe\s*\(|\.runIf\s*\(\s*false\s*\)|@skip\b/;
const TODO_RE = /\.todo\s*\(/;
const XFAIL_RE = /\.fails\s*\(|@xfail\b|\bxfail\b/;
const ONLY_RE = /\.only\s*\(/;
const INLINE_REASON_RE =
  /(?:#|\/\/|\/\*)\s*(?:test-weakening-reason|reason)\s*:\s*([^*\n]+)/i;

export function isTestFile(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, "/");
  return (
    /(^|\/)(?:tests?|__tests__)\//.test(normalized) ||
    /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(normalized)
  );
}

function countAssertions(text: string): number {
  ASSERTION_RE.lastIndex = 0;
  return [...text.matchAll(ASSERTION_RE)].length;
}

function markerOf(text: string): TestMarker["kind"] | null {
  if (SKIP_RE.test(text)) return "skip";
  if (TODO_RE.test(text)) return "todo";
  if (XFAIL_RE.test(text)) return "xfail";
  if (ONLY_RE.test(text)) return "only";
  return null;
}

const braceDelta = (text: string): number => {
  const opens = (text.match(/\{/g) ?? []).length;
  const closes = (text.match(/\}/g) ?? []).length;
  return opens - closes;
};

function inlineReason(text: string): string | undefined {
  const match = INLINE_REASON_RE.exec(text);
  const value = match?.[1]?.trim();
  return value ? value : undefined;
}

function trailerReason(message: string | undefined): string | undefined {
  if (!message) return undefined;
  const match = /^\s*test-weakening-reason\s*:\s*(.+)$/im.exec(message);
  const value = match?.[1]?.trim();
  return value ? value : undefined;
}

function reasonFor(
  path: string,
  inline: string | undefined,
  input: TestIntegrityInput
): string | null {
  return (
    inline ??
    input.reasonsByFile?.[path] ??
    trailerReason(input.commitMessage) ??
    (input.reason?.trim() ? input.reason.trim() : null)
  );
}

interface FileScan {
  addedAssertions: number;
  removedAssertions: number;
  removedTests: number;
  markers: TestMarker[];
  inlineReason?: string;
}

function scanFile(file: DiffFile): FileScan {
  const scan: FileScan = {
    addedAssertions: 0,
    removedAssertions: 0,
    removedTests: 0,
    markers: [],
  };
  // v2.9.0 P1-F1: assertions inside an added skip/skipIf/runIf(false) block do
  // not count as strengthened coverage. Track the block by brace balance.
  let skipDepth = 0;
  for (const hunk of file.hunks) {
    for (const change of hunk.changes) {
      if (skipDepth > 0) {
        skipDepth = Math.max(0, skipDepth + braceDelta(change.text));
        if (change.type === "del" && REMOVED_TEST_RE.test(change.text)) {
          scan.removedTests++;
        }
        continue;
      }

      if (change.type === "add") {
        const kind = markerOf(change.text);
        if (kind === "skip" || kind === "todo") {
          // The marked line itself never contributes assertions.
        } else {
          scan.addedAssertions += countAssertions(change.text);
        }
        if (kind !== null) {
          scan.markers.push({ kind, text: change.text.trim() });
          scan.inlineReason ??= inlineReason(change.text);
          if (kind === "skip") {
            const delta = braceDelta(change.text);
            if (delta > 0) skipDepth = delta;
          }
        }
      } else if (change.type === "del") {
        scan.removedAssertions += countAssertions(change.text);
        if (REMOVED_TEST_RE.test(change.text)) {
          scan.removedTests++;
        }
      }
    }
  }
  return scan;
}

function classify(
  changeType: TestFileIntegrity["changeType"],
  scan: FileScan
): { classification: TestFileClassification; weakened: boolean; category?: TestWeakeningCategory } {
  if (changeType === "deleted" || scan.removedTests > 0) {
    return { classification: "test-deleted", weakened: true, category: "deleted" };
  }
  const skip = scan.markers.find((marker) => marker.kind === "skip");
  if (skip) return { classification: "skip-marker", weakened: true, category: "skip" };
  const todo = scan.markers.find((marker) => marker.kind === "todo");
  if (todo) return { classification: "todo-marker", weakened: true, category: "todo" };
  const xfail = scan.markers.find((marker) => marker.kind === "xfail");
  if (xfail) return { classification: "skip-marker", weakened: true, category: "xfail" };
  if (scan.markers.some((marker) => marker.kind === "only")) {
    return { classification: "only-marker", weakened: true, category: "only" };
  }
  if (scan.addedAssertions > scan.removedAssertions) {
    return { classification: "assertion-strengthened", weakened: false };
  }
  if (scan.removedAssertions > scan.addedAssertions) {
    return { classification: "assertion-weakened", weakened: false };
  }
  return { classification: "no-assertion-change", weakened: false };
}

/** Pure classifier. Parse failure ⇒ empty report with `parseError: true`. */
export function checkTestIntegrity(input: TestIntegrityInput): TestIntegrityReport {
  const parsed = parseUnifiedDiff(input.diff);
  if (parsed.parseError) {
    return { files: [], events: [], acknowledged: [], parseError: true };
  }

  const pipelineId = input.pipelineId?.trim() || "unknown";
  const files: TestFileIntegrity[] = [];
  const events: TestWeakeningEvent[] = [];
  const acknowledged: AcknowledgedWeakening[] = [];

  for (const file of parsed.files) {
    const path = file.newPath ?? file.oldPath;
    if (!path || !isTestFile(path)) continue;
    const changeType: TestFileIntegrity["changeType"] =
      file.newPath === null ? "deleted" : file.oldPath === null ? "added" : "modified";
    const scan = scanFile(file);
    const { classification, weakened, category } = classify(changeType, scan);
    const reason = weakened
      ? reasonFor(path, scan.inlineReason, input)
      : null;

    files.push({
      path,
      changeType,
      addedAssertions: scan.addedAssertions,
      removedAssertions: scan.removedAssertions,
      removedTests: scan.removedTests,
      markers: scan.markers,
      classification,
      weakened,
      reason,
    });

    if (!weakened || category === undefined) continue;
    if (reason !== null) {
      acknowledged.push({ file: path, category, reason });
      continue;
    }
    const eventId = `test-weakening:${pipelineId}:${path}:${category}`;
    events.push({
      schemaVersion: 1,
      kind: "test-weakening",
      id: eventId,
      writer: "TestAgent",
      pipelineId,
      file: path,
      category,
      reason: null,
      evidence: {
        path,
        changeType,
        addedAssertions: scan.addedAssertions,
        removedAssertions: scan.removedAssertions,
        removedTests: scan.removedTests,
        markers: scan.markers,
      },
      auditPool: forcedAuditEntry(pipelineId, eventId),
    });
  }

  return { files, events, acknowledged, parseError: false };
}
