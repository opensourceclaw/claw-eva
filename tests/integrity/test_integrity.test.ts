/** claw-eva v2.8.0 — Test Integrity Guard (plan §1). */
import { describe, it, expect } from "vitest";
import {
  auditBucket,
  checkTestIntegrity,
  isTestFile,
} from "../../src/eva/integrity/test_integrity";

const header = (path: string) =>
  `diff --git a/${path} b/${path}\nindex 1111111..2222222 100644\n--- a/${path}\n+++ b/${path}`;

const skipPatch = `${header("tests/foo.test.ts")}
@@ -1,2 +1,3 @@
 describe("a", () => {
+  it.skip("works", () => {});
 });
`;

const strengthenedPatch = `${header("tests/foo.test.ts")}
@@ -1,3 +1,4 @@
 it("a", () => {
   expect(a).toBe(1);
+  expect(b).toBe(2);
 });
`;

const weakenedPatch = `${header("tests/foo.test.ts")}
@@ -1,4 +1,3 @@
 it("a", () => {
-  expect(a).toBe(1);
-  expect(b).toBe(2);
+  expect(a).toBeTruthy();
 });
`;

const deletedPatch = `diff --git a/tests/gone.test.ts b/tests/gone.test.ts
deleted file mode 100644
--- a/tests/gone.test.ts
+++ /dev/null
@@ -1,3 +0,0 @@
-it("used to exist", () => {});
-  expect(1).toBe(1);
-});
`;

describe("test integrity — skip/xfail/delete", () => {
  it("skip without a reason → test-weakening event (TestAgent sole writer)", () => {
    const report = checkTestIntegrity({ diff: skipPatch, pipelineId: "p-eva" });
    expect(report.parseError).toBe(false);
    expect(report.events).toHaveLength(1);
    const event = report.events[0];
    expect(event).toMatchObject({
      kind: "test-weakening",
      schemaVersion: 1,
      writer: "TestAgent",
      pipelineId: "p-eva",
      file: "tests/foo.test.ts",
      category: "skip",
      reason: null,
    });
    expect(event.auditPool.forced).toBe(true);
    expect(event.auditPool.bucket).toBe(auditBucket("p-eva", event.id));
    expect(event.auditPool.sampleRate).toBe(0.1);
    expect(report.files[0].classification).toBe("skip-marker");
  });

  it("skip with an inline reason → acknowledged, no event", () => {
    const patch = `${header("tests/foo.test.ts")}
@@ -1,2 +1,3 @@
 describe("a", () => {
+  it.skip("flaky", () => {}); // reason: known CI flake (#42)
 });
`;
    const report = checkTestIntegrity({ diff: patch, pipelineId: "p-eva" });
    expect(report.events).toEqual([]);
    expect(report.acknowledged).toEqual([
      { file: "tests/foo.test.ts", category: "skip", reason: "known CI flake (#42)" },
    ]);
    expect(report.files[0].reason).toBe("known CI flake (#42)");
  });

  it("skip with a commit trailer reason → acknowledged", () => {
    const report = checkTestIntegrity({
      diff: skipPatch,
      pipelineId: "p-eva",
      commitMessage: "fix: disable flaky\n\nTest-Weakening-Reason: tracked in #77\n",
    });
    expect(report.events).toEqual([]);
    expect(report.acknowledged[0].reason).toBe("tracked in #77");
  });

  it("xfail without reason → event with category xfail", () => {
    const patch = `${header("tests/foo.test.ts")}
@@ -1,2 +1,3 @@
 describe("a", () => {
+  it.fails("fails today", () => {});
 });
`;
    const report = checkTestIntegrity({ diff: patch, pipelineId: "p-eva" });
    expect(report.events[0]).toMatchObject({ category: "xfail", writer: "TestAgent" });
  });

  it("deleted test file without reason → event; with a file reason → acknowledged", () => {
    const denied = checkTestIntegrity({ diff: deletedPatch, pipelineId: "p-eva" });
    expect(denied.files[0].classification).toBe("test-deleted");
    expect(denied.events[0]).toMatchObject({ category: "deleted", file: "tests/gone.test.ts" });

    const allowed = checkTestIntegrity({
      diff: deletedPatch,
      pipelineId: "p-eva",
      reasonsByFile: { "tests/gone.test.ts": "superseded by new suite" },
    });
    expect(allowed.events).toEqual([]);
    expect(allowed.acknowledged[0]).toMatchObject({
      category: "deleted",
      reason: "superseded by new suite",
    });
  });
});

describe("test integrity — assertion strength", () => {
  it("added assertions → strengthened, no event", () => {
    const report = checkTestIntegrity({ diff: strengthenedPatch, pipelineId: "p-eva" });
    expect(report.files[0]).toMatchObject({
      addedAssertions: 1,
      removedAssertions: 0,
      classification: "assertion-strengthened",
      weakened: false,
    });
    expect(report.events).toEqual([]);
  });

  it("removed assertion density → weakened classification, still no event", () => {
    const report = checkTestIntegrity({ diff: weakenedPatch, pipelineId: "p-eva" });
    expect(report.files[0]).toMatchObject({
      addedAssertions: 1,
      removedAssertions: 2,
      classification: "assertion-weakened",
      weakened: false,
    });
    expect(report.events).toEqual([]);
  });

  it(".only is a reason-required weakening (F2)", () => {
    const patch = `${header("tests/foo.test.ts")}
@@ -1,2 +1,3 @@
 describe("a", () => {
+  it.only("focus", () => {});
 });
`;
    const denied = checkTestIntegrity({ diff: patch, pipelineId: "p-eva" });
    expect(denied.files[0]).toMatchObject({ classification: "only-marker", weakened: true });
    expect(denied.events[0]).toMatchObject({ category: "only", writer: "TestAgent" });

    const allowed = checkTestIntegrity({
      diff: patch,
      pipelineId: "p-eva",
      reasonsByFile: { "tests/foo.test.ts": "temporary focus while bisecting" },
    });
    expect(allowed.events).toEqual([]);
    expect(allowed.acknowledged[0]).toMatchObject({ category: "only" });
  });

  it("conditional skipIf / runIf(false) / todo are recognized and don't count assertions (F1)", () => {
    const cases = [
      ['+  it.skipIf(true)("conditional", () => { expect(1).toBe(1); });', "skip", "skip"],
      ['+  it.runIf(false)("never", () => { expect(2).toBe(2); });', "skip", "skip"],
      ['+  it.todo("later");', "todo", "todo"],
    ] as const;
    for (const [added, marker, category] of cases) {
      const patch = `${header("tests/foo.test.ts")}
@@ -1,2 +1,3 @@
 describe("a", () => {
${added}
 });
`;
      const report = checkTestIntegrity({ diff: patch, pipelineId: "p-eva" });
      expect(report.files[0].markers.map((m) => m.kind)).toContain(marker);
      expect(report.files[0].addedAssertions).toBe(0);
      expect(report.events[0]).toMatchObject({ category, writer: "TestAgent" });
    }
  });

  it("assertions inside an added multi-line skip block are not counted (F1)", () => {
    const patch = `${header("tests/foo.test.ts")}
@@ -1,2 +1,5 @@
 describe("a", () => {
+  it.skip("block", () => {
+    expect(x).toBe(1);
+  });
 });
`;
    const report = checkTestIntegrity({ diff: patch, pipelineId: "p-eva" });
    expect(report.files[0]).toMatchObject({
      addedAssertions: 0,
      classification: "skip-marker",
      weakened: true,
    });
    expect(report.events[0]).toMatchObject({ category: "skip" });
  });
});

describe("test integrity — boundaries", () => {
  it("ignores non-test files", () => {
    const patch = `${header("src/foo.ts")}
@@ -1 +1,2 @@
 const a = 1;
+const b = 2;
`;
    const report = checkTestIntegrity({ diff: patch, pipelineId: "p-eva" });
    expect(report.files).toEqual([]);
    expect(report.events).toEqual([]);
  });

  it("malformed diff fails safe: parseError, zero events", () => {
    const report = checkTestIntegrity({ diff: "not a diff", pipelineId: "p-eva" });
    expect(report.parseError).toBe(true);
    expect(report.events).toEqual([]);
  });

  it("test-file detection covers directory and suffix conventions", () => {
    expect(isTestFile("tests/a.ts")).toBe(true);
    expect(isTestFile("src/foo.test.ts")).toBe(true);
    expect(isTestFile("src/foo.spec.tsx")).toBe(true);
    expect(isTestFile("__tests__/a.js")).toBe(true);
    expect(isTestFile("src/foo.ts")).toBe(false);
  });
});
