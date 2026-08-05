import { describe, it, expect } from "vitest";
import { TaskGrounding } from "../../src/eva/grounding/task_parser";
import { ReadinessValidator } from "../../src/eva/readiness/sandbox_check";
import { ControlledRunner } from "../../src/eva/execution/controlled_run";
import { OutcomeJudge } from "../../src/eva/judgement/outcome_judge";
describe("Pipeline E2E Basic", () => {
  it("full flow: ground → check → run → judge", () => {
    const spec = { id:"e2e-1", description:"Fix login bug", difficulty:"medium" as const, tags:["bug"] };
    const grounded = new TaskGrounding().ground(spec);
    expect(grounded.successCriteria.length).toBeGreaterThan(0);
    const readiness = new ReadinessValidator().validate(grounded);
    expect(readiness.ready).toBe(true);
    const runner = new ControlledRunner();
    runner.start(spec.id);
    runner.recordStep("analysis","found bug");
    runner.recordToolCall("bash",{cmd:"npm test"});
    const trace = runner.finish(spec.id,"test output");
    expect(trace.steps.length).toBeGreaterThan(0);
    const judgement = new OutcomeJudge().evaluate(trace);
    expect(judgement.verdict).toBeDefined();
  });
});
