import { describe, it, expect } from "vitest";
import { FeedbackLoop, TestGenerator } from "../../src/eva/regression/feedback_loop";
import type { JudgementResult } from "../../src/eva/models";
describe("Feedback Cycle", () => {
  it("records patterns and generates tests", () => {
    const loop = new FeedbackLoop();
    const fail: JudgementResult = { verdict:"fail",outcomeScore:0.1,details:[],trajectoryScore:0,failureCategory:"execution",failureReason:"tool crash" };
    loop.record("task-1", fail);
    const patterns = loop.getPatterns();
    expect(patterns.length).toBeGreaterThan(0);
    const tests = new TestGenerator().generate({ id:"task-1",description:"test",difficulty:"hard",tags:[] }, fail);
    expect(tests.length).toBeGreaterThan(0);
  });
});
