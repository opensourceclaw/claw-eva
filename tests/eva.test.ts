import { describe, it, expect } from "vitest";
import { TaskGrounding } from "../src/eva/grounding/task_parser";
import { ReadinessValidator } from "../src/eva/readiness/sandbox_check";
import { ControlledRunner } from "../src/eva/execution/controlled_run";
import { MultiLevelJudge, OutcomeJudge, TrajectoryJudge, FailureAttributor } from "../src/eva/judgement/outcome_judge";
import { TestGenerator, FeedbackLoop } from "../src/eva/regression/feedback_loop";
import type { TaskSpec } from "../src/eva/models";

const fixBug: TaskSpec = {
  id: "fix-n1-query", description: "Fix Django N+1 query bug",
  repo: "example/django-app", difficulty: "medium", tags: ["bug", "django"],
};

const implementFeature: TaskSpec = {
  id: "add-auth", description: "Implement authentication module",
  difficulty: "hard", tags: ["feature"],
};

// ── Stage 1: Grounding ──
describe("TaskGrounding", () => {
  const g = new TaskGrounding();

  it("grounds fix task with criteria", () => {
    const t = g.ground(fixBug);
    expect(t.successCriteria.some((c) => c.toLowerCase().includes("bug"))).toBe(true);
    expect(t.successCriteria.some((c) => c.toLowerCase().includes("tests pass"))).toBe(true);
  });

  it("grounds feature task", () => {
    const t = g.ground(implementFeature);
    expect(t.successCriteria.some((c) => c.includes("feature"))).toBe(true);
  });

  it("infers env setup", () => {
    const t = g.ground(fixBug);
    expect(t.envSetup.some((s) => s.includes("git clone"))).toBe(true);
  });

  it("sets repository info", () => {
    const t = g.ground(fixBug);
    expect(t.repository.url).toContain("example/django-app");
  });
});

// ── Stage 2: Readiness ──
describe("ReadinessValidator", () => {
  const v = new ReadinessValidator();

  it("passes when all tools available", () => {
    const t = new TaskGrounding().ground(fixBug);
    const r = v.validate(t);
    expect(r.ready).toBe(true);
  });

  it("fails when tools missing", () => {
    const t = new TaskGrounding().ground(fixBug);
    const r = v.validate(t, ["read_file"], ["filesystem"]);
    expect(r.ready).toBe(false);
    expect(r.toolsMissing.length).toBeGreaterThan(0);
  });

  it("reports issues", () => {
    const t = new TaskGrounding().ground(fixBug);
    const r = v.validate(t, ["read_file"], []);
    expect(r.issues.length).toBeGreaterThan(0);
  });
});

// ── Stage 3: Execution ──
describe("ControlledRunner", () => {
  it("records steps and tool calls", () => {
    const r = new ControlledRunner();
    r.start("task-1");
    r.recordStep("analyze", "Reading codebase");
    r.recordToolCall("read_file", { path: "models.py" }, "class User...");
    r.recordStep("fix", "Applied select_related");
    const trace = r.finish("task-1", "Fixed", "patch content");
    expect(trace.steps.length).toBe(2);
    expect(trace.toolCalls.length).toBe(1);
    expect(trace.patch).toBe("patch content");
  });

  it("records tool errors", () => {
    const r = new ControlledRunner();
    r.start("task-1");
    r.recordToolCall("bash", { cmd: "rm -rf /" }, undefined, "Permission denied");
    const trace = r.finish("task-1");
    expect(trace.toolCalls[0].error).toBe("Permission denied");
  });

  it("tracks duration", () => {
    const r = new ControlledRunner();
    r.start("task-1");
    expect(r.duration).toBeGreaterThanOrEqual(0);
  });
});

// ── Stage 4: Judgement ──
describe("OutcomeJudge", () => {
  const judge = new OutcomeJudge();

  it("passes successful trace", () => {
    const r = makeRunner("task-1", "output text", "patch---");
    const result = judge.evaluate(r);
    expect(result.verdict).toBe("pass");
    expect(result.outcomeScore).toBeGreaterThan(0.7);
  });

  it("partial for incomplete trace", () => {
    const r = makeRunner("task-1", "output", undefined);
    const result = judge.evaluate(r);
    expect(["partial", "fail"]).toContain(result.verdict);
  });
});

describe("TrajectoryJudge", () => {
  const judge = new TrajectoryJudge();

  it("deducts for few steps", () => {
    const r = makeRunner("t1", "ok");
    r.steps.length = 1;
    const result = judge.evaluate(r);
    expect(result.score).toBeLessThan(1);
  });

  it("deducts for tool errors", () => {
    const r = makeRunner("t1", "ok");
    r.toolCalls[0].error = "fail";
    const result = judge.evaluate(r);
    expect(result.score).toBeLessThan(1);
  });
});

describe("FailureAttributor", () => {
  const attr = new FailureAttributor();

  it("attributes tool errors", () => {
    const r = makeRunner("t1");
    const result = attr.attribute(r, ["1 tool errors"]);
    expect(result!.category).toBe("tool_use");
  });

  it("returns null when no issues", () => {
    const r = makeRunner("t1", "ok");
    expect(attr.attribute(r, [])).toBeNull();
  });
});

describe("MultiLevelJudge", () => {
  const judge = new MultiLevelJudge();

  it("evaluates complete trace", () => {
    const r = makeRunner("t1", "output text", "patch-fix");
    const result = judge.evaluate(r);
    expect(result.verdict).toBeDefined();
    expect(result.outcomeScore).toBeGreaterThan(0);
    expect(result.trajectoryScore).toBeDefined();
  });
});

// ── Stage 5: Regression ──
describe("TestGenerator", () => {
  const gen = new TestGenerator();

  it("generates regression tests for failures", () => {
    const tests = gen.generate(fixBug, { verdict: "fail", outcomeScore: 0.2, trajectoryScore: 0.3, failureCategory: "tool_use", failureReason: "Tool error", details: [] });
    expect(tests.length).toBeGreaterThan(0);
    expect(tests[0].description).toContain("tool_use");
  });
});

describe("FeedbackLoop", () => {
  it("records and retrieves feedback", () => {
    const loop = new FeedbackLoop();
    loop.record("t1", { verdict: "fail", outcomeScore: 0.2, trajectoryScore: 0.3, failureCategory: "tool_use", failureReason: "bash failed", details: [] });
    loop.record("t2", { verdict: "pass", outcomeScore: 0.9, trajectoryScore: 1.0, details: [] });
    expect(loop.successRate()).toBe(0.5);
    expect(loop.recentFailures()).toHaveLength(1);
  });

  it("extracts learned patterns", () => {
    const loop = new FeedbackLoop();
    loop.record("t1", { verdict: "fail", outcomeScore: 0.1, trajectoryScore: 0.2, failureCategory: "tool_use", failureReason: "bash failed", details: [] });
    const patterns = loop.getPatterns();
    expect(patterns.some((p) => p.includes("bash failed"))).toBe(true);
  });

  it("success rate starts at 1", () => {
    expect(new FeedbackLoop().successRate()).toBe(1);
  });
});

// ── Helpers ──
function makeRunner(taskId: string, output?: string, patch?: string) {
  const r = new ControlledRunner();
  r.start(taskId);
  r.recordStep("analyze", "Reading code");
  r.recordToolCall("read_file", { path: "x.py" }, "content");
  r.recordStep("edit", "Applied fix");
  r.recordToolCall("write_file", { path: "x.py" }, "updated");
  r.recordStep("verify", "Ran tests");
  return r.finish(taskId, output, patch);
}
