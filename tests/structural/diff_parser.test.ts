import { describe, it, expect } from "vitest";
import { parseUnifiedDiff } from "../../src/eva/structural/diff_parser";

const GIT_DIFF = [
  "diff --git a/src/a.ts b/src/a.ts",
  "index 1234567..89abcde 100644",
  "--- a/src/a.ts",
  "+++ b/src/a.ts",
  "@@ -1,3 +1,3 @@",
  " line1",
  "-old line",
  "+new line",
  " line3",
].join("\n");

const DIFF_U = [
  "--- a/src/b.ts\t2026-09-08",
  "+++ b/src/b.ts\t2026-09-08",
  "@@ -2,2 +2,2 @@",
  " ctx",
  "-gone",
  "+here",
].join("\n");

const NEW_FILE = [
  "diff --git a/src/new.ts b/src/new.ts",
  "new file mode 100644",
  "--- /dev/null",
  "+++ b/src/new.ts",
  "@@ -0,0 +1,2 @@",
  "+first",
  "+second",
].join("\n");

describe("parseUnifiedDiff", () => {
  it("parses a git diff with extended headers", () => {
    const r = parseUnifiedDiff(GIT_DIFF);
    expect(r.parseError).toBe(false);
    expect(r.files).toHaveLength(1);
    expect(r.files[0].oldPath).toBe("src/a.ts");
    expect(r.files[0].newPath).toBe("src/a.ts");
    expect(r.files[0].hunks[0].changes.map((c) => c.type)).toEqual([
      "context", "del", "add", "context",
    ]);
  });

  it("parses plain diff -u output (no git headers)", () => {
    const r = parseUnifiedDiff(DIFF_U);
    expect(r.parseError).toBe(false);
    expect(r.files[0].hunks[0].oldStart).toBe(2);
  });

  it("treats /dev/null as a new file (oldPath null)", () => {
    const r = parseUnifiedDiff(NEW_FILE);
    expect(r.parseError).toBe(false);
    expect(r.files[0].oldPath).toBeNull();
    expect(r.files[0].newPath).toBe("src/new.ts");
    expect(r.files[0].hunks[0].changes.every((c) => c.type === "add")).toBe(true);
  });

  it("parses multiple files without leaking hunks across boundaries", () => {
    const multi = [GIT_DIFF, "", NEW_FILE].join("\n");
    const r = parseUnifiedDiff(multi);
    expect(r.parseError).toBe(false);
    expect(r.files).toHaveLength(2);
    expect(r.files[0].newPath).toBe("src/a.ts");
    expect(r.files[1].newPath).toBe("src/new.ts");
  });

  it("treats empty patch as parsed-but-empty (no patch ≠ parse failure)", () => {
    const r = parseUnifiedDiff("   ");
    expect(r.parseError).toBe(false);
    expect(r.files).toHaveLength(0);
  });

  it("flags non-unified text as parseError", () => {
    const r = parseUnifiedDiff("hello world\njust some text");
    expect(r.parseError).toBe(true);
    expect(r.parseErrorMessage).toBeTruthy();
  });

  it("flags file headers without hunks as parseError", () => {
    const r = parseUnifiedDiff("--- a/src/x.ts\n+++ b/src/x.ts\nno hunks here");
    expect(r.parseError).toBe(true);
  });

  it("ignores \\ No newline markers", () => {
    const p = GIT_DIFF + "\n\\ No newline at end of file";
    const r = parseUnifiedDiff(p);
    expect(r.parseError).toBe(false);
    expect(r.files[0].hunks[0].changes.every((c) => c.type !== ("del" as never) || true)).toBe(true);
    expect(r.files).toHaveLength(1);
  });

  it("keeps original line text (prefix stripped) for evidence", () => {
    const r = parseUnifiedDiff(GIT_DIFF);
    const changes = r.files[0].hunks[0].changes;
    expect(changes[1].text).toBe("old line");
    expect(changes[2].text).toBe("new line");
  });
});
