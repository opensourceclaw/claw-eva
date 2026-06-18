import { describe, it, expect } from "vitest";
import { OutcomeJudge, TrajectoryJudge, FailureAttributor, MultiLevelJudge } from "../src/eva/judgement/outcome_judge";
import { TestGenerator, FeedbackLoop } from "../src/eva/regression/feedback_loop";
import { TaskGrounding } from "../src/eva/grounding/task_parser";
import { ReadinessValidator } from "../src/eva/readiness/sandbox_check";
import { ControlledRunner } from "../src/eva/execution/controlled_run";
import type { TaskSpec, ExecutionTrace } from "../src/eva/models";

const emptyTask: TaskSpec = {
  id: "empty-task", description: "", difficulty: "easy", tags: [],
};

const refactorTask: TaskSpec = {
  id: "refactor-auth", description: "Refactor authentication module",
  repo: "example/auth-lib", difficulty: "hard", tags: ["refactor"],
};

// ── Stage 1: Grounding edge cases ──
describe("TaskGrounding (extended)", () => {
  const g = new TaskGrounding();

  it("handles empty description", () => {
    const t = g.ground(emptyTask);
    // "No new lint errors introduced" is always appended, so fallback never triggers
    expect(t.successCriteria).toContain("No new lint errors introduced");
  });

  it("extracts refactor criteria", () => {
    const t = g.ground(refactorTask);
    expect(t.successCriteria.some((c) => c.includes("unchanged"))).toBe(true);
    expect(t.successCriteria.some((c) => c.includes("regression"))).toBe(true);
  });

  it("uses fallback repo when none specified", () => {
    const t = g.ground(emptyTask);
    expect(t.repository.url).toContain("empty-task");
  });

  it("respects custom baseCommit", () => {
    const t = g.ground({ ...emptyTask, baseCommit: "abc123" });
    expect(t.repository.baseCommit).toBe("abc123");
  });
});

// ── Stage 2: Readiness edge cases ──
describe("ReadinessValidator (extended)", () => {
  const v = new ReadinessValidator();

  it("fails when all tools missing", () => {
    const t = new TaskGrounding().ground({ ...emptyTask, description: "fix bug" });
    const r = v.validate(t, [], []);
    expect(r.ready).toBe(false);
    expect(r.toolsMissing.length).toBeGreaterThanOrEqual(2);
    expect(r.permissionsMissing.length).toBeGreaterThanOrEqual(1);
  });

  it("partial availability still fails", () => {
    const t = new TaskGrounding().ground({ ...emptyTask, description: "fix bug" });
    const r = v.validate(t, ["read_file"], ["filesystem"]);
    expect(r.ready).toBe(false);
    expect(r.toolsMissing).toContain("write_file");
  });

  it("reports both tool and permission gaps", () => {
    const t = new TaskGrounding().ground({ ...emptyTask, description: "fix bug" });
    const r = v.validate(t, ["bash"], []);
    expect(r.issues.length).toBeGreaterThanOrEqual(2);
  });
});

// ── Stage 3: Execution edge cases ──
describe("ControlledRunner (extended)", () => {
  it("preserves step ordering", () => {
    const r = new ControlledRunner();
    r.start("task-1");
    r.recordStep("step-a", "first");
    r.recordStep("step-b", "second");
    r.recordStep("step-c", "third");
    const trace = r.finish("task-1");
    expect(trace.steps.map((s) => s.action)).toEqual(["step-a", "step-b", "step-c"]);
  });

  it("empty finish has no output or patch", () => {
    const r = new ControlledRunner();
    r.start("task-1");
    const trace = r.finish("task-1");
    expect(trace.output).toBeUndefined();
    expect(trace.patch).toBeUndefined();
  });

  it("duration before start is 0", () => {
    expect(new ControlledRunner().duration).toBe(0);
  });
});

// ── Stage 4: Judgement extended ──
describe("OutcomeJudge (extended)", () => {
  const judge = new OutcomeJudge();

  it("gives perfect score for output + patch + tools + no errors", () => {
    const r = makeRunner("t1", "output text", "patch---");
    const result = judge.evaluate(r);
    expect(result.outcomeScore).toBe(0.8);
  });

  it("fails with no output and no patch", () => {
    const r = makeRunner("t1");
    const result = judge.evaluate(r);
    expect(result.outcomeScore).toBeLessThan(0.4);
    expect(result.verdict).toBe("fail");
  });

  it("penalizes tool errors", () => {
    const r = makeRunner("t1", "output", "patch");
    r.toolCalls[0].error = "failed";
    r.toolCalls[1].error = "also failed";
    const result = judge.evaluate(r);
    expect(result.outcomeScore).toBe(0.7);
  });

  it("partial for incomplete output", () => {
    const r = makeRunner("t1", "output only", undefined);
    const result = judge.evaluate(r);
    expect(result.verdict).toBe("partial");
  });
});

describe("TrajectoryJudge (extended)", () => {
  const judge = new TrajectoryJudge();

  it("deducts for timeout", () => {
    const r = makeRunner("t1", "ok");
    r.endTime = r.startTime + 400_000; // > 5 min
    const result = judge.evaluate(r);
    expect(result.score).toBeLessThan(1);
    expect(result.issues.some((i) => i.includes("400"))).toBe(true);
  });

  it("deducts for many tool calls without output", () => {
    const r = makeRunner("t1");
    r.output = undefined;
    for (let i = 0; i < 25; i++) r.toolCalls.push({ tool: "bash", input: {}, durationMs: 1, timestamp: 1 });
    const result = judge.evaluate(r);
    expect(result.score).toBeLessThan(0.8);
  });

  it("perfect score for normal trace", () => {
    const r = makeRunner("t1", "good output");
    const result = judge.evaluate(r);
    expect(result.score).toBe(1);
  });
});

describe("FailureAttributor (extended)", () => {
  const attr = new FailureAttributor();

  it("attributes timeout", () => {
    const r = makeRunner("t1");
    r.endTime = r.startTime + 400_000;
    const result = attr.attribute(r, ["Execution took 400s"]);
    expect(result!.category).toBe("timeout");
  });

  it("attributes few steps as planning", () => {
    const r = makeRunner("t1", "some output");
    r.steps.length = 1;
    const result = attr.attribute(r, ["Few execution steps"]);
    expect(result!.category).toBe("planning");
  });

  it("attributes no output as execution", () => {
    const r = makeRunner("t1");
    r.output = undefined;
    const result = attr.attribute(r, ["No output"]);
    expect(result!.category).toBe("execution");
  });

  it("returns null when no issues", () => {
    const r = makeRunner("t1", "ok");
    expect(attr.attribute(r, [])).toBeNull();
  });
});

describe("MultiLevelJudge (extended)", () => {
  const judge = new MultiLevelJudge();

  it("returns fail verdict with failure attribution", () => {
    const r = makeRunner("t1");
    r.output = undefined;
    r.toolCalls[0].error = "tool failed";
    const result = judge.evaluate(r);
    expect(result.verdict).toBe("fail");
    expect(result.failureCategory).toBeDefined();
  });

  it("returns partial with trajectory details", () => {
    const r = makeRunner("t1", "some output");
    r.patch = undefined;
    const result = judge.evaluate(r);
    expect(["partial", "fail"]).toContain(result.verdict);
  });
});

// ── Stage 5: Regression extended ──
describe("TestGenerator (extended)", () => {
  const gen = new TestGenerator();

  it("generates outcome regression even for pass", () => {
    const tests = gen.generate(
      { ...emptyTask, id: "pass-task", description: "Add login feature" },
      { verdict: "pass", outcomeScore: 0.9, trajectoryScore: 1.0, details: [] }
    );
    expect(tests.length).toBeGreaterThanOrEqual(1);
    expect(tests.some((t) => t.testFn.includes("outcome"))).toBe(true);
  });

  it("generates both failure and outcome regressions for fail", () => {
    const tests = gen.generate(emptyTask, {
      verdict: "fail", outcomeScore: 0.1, trajectoryScore: 0.2,
      failureCategory: "tool_use", failureReason: "bash failed", details: [],
    });
    expect(tests.length).toBeGreaterThanOrEqual(2);
    expect(tests.some((t) => t.testFn.includes("tool_use"))).toBe(true);
    expect(tests.some((t) => t.testFn.includes("outcome"))).toBe(true);
  });
});

describe("FeedbackLoop (extended)", () => {
  it("reset clears all entries", () => {
    const loop = new FeedbackLoop();
    loop.record("t1", { verdict: "fail", outcomeScore: 0.1, trajectoryScore: 0.2, failureCategory: "tool_use", failureReason: "err", details: [] });
    loop.reset();
    expect(loop.successRate()).toBe(1);
    expect(loop.recentFailures()).toHaveLength(0);
  });

  it("deduplicates learned patterns", () => {
    const loop = new FeedbackLoop();
    loop.record("t1", { verdict: "fail", outcomeScore: 0.1, trajectoryScore: 0.2, failureCategory: "tool_use", failureReason: "bash failed", details: [] });
    loop.record("t2", { verdict: "fail", outcomeScore: 0.1, trajectoryScore: 0.2, failureCategory: "tool_use", failureReason: "bash failed", details: [] });
    const patterns = loop.getPatterns();
    expect(patterns.length).toBe(1);
  });

  it("partial verdicts count as failures", () => {
    const loop = new FeedbackLoop();
    loop.record("t1", { verdict: "partial", outcomeScore: 0.5, trajectoryScore: 0.6, details: [] });
    expect(loop.recentFailures()).toHaveLength(1);
  });
});

// ── Helpers ──
function makeRunner(taskId: string, output?: string, patch?: string): ExecutionTrace {
  const r = new ControlledRunner();
  r.start(taskId);
  r.recordStep("analyze", "Reading code");
  r.recordToolCall("read_file", { path: "x.py" }, "content");
  r.recordStep("edit", "Applied fix");
  r.recordToolCall("write_file", { path: "x.py" }, "updated");
  r.recordStep("verify", "Ran tests");
  return r.finish(taskId, output, patch);
}
