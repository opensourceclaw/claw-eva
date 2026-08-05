import { describe, it, expect } from "vitest";
import { FeedbackLoop, TestGenerator } from "../../src/eva/regression/feedback_loop";
import type { JudgementResult } from "../../src/eva/models";
const f: JudgementResult = { verdict:"fail",outcomeScore:0.1,details:[],trajectoryScore:0,failureCategory:"logic",failureReason:"wrong" };
describe("TestGenerator More", () => {
  const g = new TestGenerator();
  it("ids are unique", () => { const a=g.generate({id:"a",description:"desc",difficulty:"easy",tags:[]},f); const b=g.generate({id:"b",description:"desc2",difficulty:"easy",tags:[]},f); expect(a[0].id).not.toBe(b[0].id); });
  it("expectedOutcome is pass for regression", () => { expect(g.generate({id:"t",description:"d",difficulty:"medium",tags:[]},f)[0].expectedOutcome).toBe("pass"); });
});
describe("FeedbackLoop More", () => {
  const loop = new FeedbackLoop();
  it("reset clears entries", () => { loop.record("a",f); loop.reset(); expect(loop.successRate()).toBe(1); });
  it("successRate is 0 with all failures", () => { loop.reset(); loop.record("a",f); loop.record("b",f); expect(loop.successRate()).toBe(0); });
});
