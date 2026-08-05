import { describe, it, expect } from "vitest";
import { TaskGrounding } from "../../src/eva/grounding/task_parser";
import { ReadinessValidator } from "../../src/eva/readiness/sandbox_check";
import { ControlledRunner } from "../../src/eva/execution/controlled_run";
import { OutcomeJudge } from "../../src/eva/judgement/outcome_judge";
describe("Pipeline E2E Errors", () => {
  it("readiness fails with missing tools", () => {
    const t = new TaskGrounding().ground({ id:"e",description:"test",difficulty:"easy",tags:[] });
    expect(new ReadinessValidator().validate(t,[]).ready).toBe(false);
  });
  it("empty execution returns fail verdict", () => {
    const runner = new ControlledRunner();
    runner.start("empty");
    const trace = runner.finish("empty");
    expect(new OutcomeJudge().evaluate(trace).verdict).toBe("fail");
  });
});
