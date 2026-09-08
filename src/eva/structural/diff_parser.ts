/**
 * claw-eva v2.6.0 — Minimal unified diff parser (self-written, design §3).
 *
 * Rationale (design §3): claw-eva has zero runtime deps; structural checking
 * only needs 4 line classes (+/-/context/@@ header). Parse failures are
 * explicit ({ parseError: true }) — never guess, never crash (plan R2).
 */
import type { DiffChange, DiffFile, DiffHunk, ParsedDiff } from "./types";

/** `@@ -a[,b] +c[,d] @@` hunk header (trailing @@ optional for leniency). */
const HUNK_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))?(?: @@.*)?$/;

/** Extended git headers + tolerated header lines (skipped outside hunks). */
const HEADER_RE = /^(diff --git |index |old mode |new mode |deleted file mode |new file mode |rename from |rename to |similarity index |dissimilarity index |copy from |copy to |Binary files .* differ|GIT binary patch|-- )/;

const stripPath = (raw: string): string => {
  const p = raw.split("\t")[0].trim();
  if (p === "/dev/null") return p;
  return p.replace(/^[ab]\//, "");
};

export function parseUnifiedDiff(patch: string): ParsedDiff {
  const files: DiffFile[] = [];
  if (patch === undefined || patch === null) {
    return { files: [], parseError: true, parseErrorMessage: "patch is not a string" };
  }
  const trimmed = patch.trim();
  if (trimmed === "") {
    return { files: [], parseError: false };
  }

  const lines = patch.replace(/\r\n/g, "\n").split("\n");
  let cur: DiffFile | null = null;
  let binary = false;          // current file is binary (no hunks, legal skip)
  let inHunk = false;
  let oldCursor = 0;
  let newCursor = 0;
  let remainingOld = 0;        // declared hunk line counts — the hunk ends when
  let remainingNew = 0;        // both hit 0 (guards against eating the next file's headers)

  const closeFile = (): boolean => {
    // returns false when the file block is malformed (header without hunks)
    if (!cur) return true;
    if (cur.hunks.length > 0) {
      files.push(cur);
      return true;
    }
    return binary; // binary diff with no hunks is legal; anything else is not
  };

  for (const rawLine of lines) {
    const line = rawLine;

    if (cur && inHunk) {
      if (line.startsWith("+")) {
        const change: DiffChange = { type: "add", text: line.slice(1), newLine: ++newCursor };
        cur.hunks[cur.hunks.length - 1].changes.push(change);
        remainingNew--;
      } else if (line.startsWith("-")) {
        const change: DiffChange = { type: "del", text: line.slice(1), oldLine: ++oldCursor };
        cur.hunks[cur.hunks.length - 1].changes.push(change);
        remainingOld--;
      } else if (line.startsWith(" ")) {
        const change: DiffChange = {
          type: "context", text: line.slice(1),
          oldLine: ++oldCursor, newLine: ++newCursor,
        };
        cur.hunks[cur.hunks.length - 1].changes.push(change);
        remainingOld--;
        remainingNew--;
      } else if (line === "" && remainingOld + remainingNew > 0) {
        // some tools drop the leading space on empty context lines — tolerate
        const change: DiffChange = {
          type: "context", text: "",
          oldLine: ++oldCursor, newLine: ++newCursor,
        };
        cur.hunks[cur.hunks.length - 1].changes.push(change);
        remainingOld--;
        remainingNew--;
      } else if (line.startsWith("\\")) {
        continue; // "\ No newline at end of file"
      } else {
        return {
          files: [], parseError: true,
          parseErrorMessage: `unexpected line inside hunk: ${line.slice(0, 60)}`,
        };
      }
      if (remainingOld <= 0 && remainingNew <= 0) inHunk = false;
      continue;
    }

    // Not inside a hunk: file headers / tolerated lines / garbage
    if (line.startsWith("--- ")) {
      const ok = closeFile();
      if (!ok) return { files: [], parseError: true, parseErrorMessage: "file header without hunks (non-binary)" };
      const path = stripPath(line.slice(4));
      cur = { oldPath: path === "/dev/null" ? null : path, newPath: null, hunks: [] };
      binary = false;
      inHunk = false;
      continue;
    }
    if (line.startsWith("+++ ")) {
      if (!cur) {
        return { files: [], parseError: true, parseErrorMessage: "+++ header without --- header" };
      }
      const path = stripPath(line.slice(4));
      cur.newPath = path === "/dev/null" ? null : path;
      continue;
    }
    const hunkMatch = HUNK_RE.exec(line);
    if (hunkMatch) {
      if (!cur) {
        return { files: [], parseError: true, parseErrorMessage: "hunk without file headers" };
      }
      const oldStart = Number(hunkMatch[1]);
      const oldLines = hunkMatch[2] ? Number(hunkMatch[2]) : 1;
      const newStart = Number(hunkMatch[3]);
      const newLines = hunkMatch[4] ? Number(hunkMatch[4]) : 1;
      oldCursor = oldStart;
      newCursor = newStart;
      remainingOld = oldLines;
      remainingNew = newLines;
      const hunk: DiffHunk = {
        oldStart, oldLines, newStart, newLines, changes: [],
      };
      cur.hunks.push(hunk);
      inHunk = true;
      continue;
    }
    if (/^Binary files /.test(line)) {
      binary = true;
      continue;
    }
    if (HEADER_RE.test(line) || line === "" || line.startsWith("\\")) {
      continue; // tolerated headers, blanks, and dangling "\ No newline" markers
    }
    return {
      files: [], parseError: true,
      parseErrorMessage: `unsupported content outside hunks: ${line.slice(0, 60)}`,
    };
  }

  const ok = closeFile();
  if (!ok) {
    return { files: [], parseError: true, parseErrorMessage: "file header without hunks (non-binary)" };
  }
  return { files, parseError: false };
}
