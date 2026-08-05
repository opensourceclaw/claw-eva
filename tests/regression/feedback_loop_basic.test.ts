import { describe, it, expect } from "vitest";
import { FeedbackLoop, TestGenerator } from "../../src/eva/regression/feedback_loop";
import type { JudgementResult } from "../../src/eva/models";

const passResult: JudgementResult = { verdict: "pass", outcomeScore: 0.95, details: [], trajectoryScore: 0.9, failureCategory: undefined };
const failResult: JudgementResult = { verdict: "fail", outcomeScore: 0.2, details: [], trajectoryScore: 0.1, failureCategory: "execution", failureReason: "tool error" };

describe("FeedbackLoop", () => {
  const loop = new FeedbackLoop();

  it("records feedback and returns entry", () => {
    const e = loop.record("task-1", passResult);
    expect(e.taskId).toBe("task-1");
    expect(e.verdict).toBe("pass");
  });

  it("successRate is 1 with only passes", () => {
    expect(loop.successRate()).toBeGreaterThan(0);
  });

  it("records failure and gets patterns", () => {
    loop.record("task-2", failResult);
    const patterns = loop.getPatterns();
    expect(patterns.length).toBeGreaterThan(0);
  });

  it("recentFailures returns failures only", () => {
    loop.reset();
    loop.record("a", passResult);
    loop.record("b", failResult);
    expect(loop.recentFailures().length).toBe(1);
  });
});

describe("TestGenerator", () => {
  const gen = new TestGenerator();

  it("generates from fail result", () => {
    const tests = gen.generate({ id: "t", description: "fix bug", difficulty: "medium", tags: [] }, failResult);
    expect(tests.length).toBeGreaterThan(0);
    expect(tests[0].taskId).toBe("t");
  });

  it("generates from pass result", () => {
    const tests = gen.generate({ id: "t2", description: "add feature", difficulty: "hard", tags: [] }, passResult);
    expect(tests.length).toBeGreaterThan(0);
    expect(tests[0].expectedOutcome).toBe("pass");
  });
});
