import { describe, it, expect } from "vitest";
import { ControlledRunner } from "../../src/eva/execution/controlled_run";
describe("ControlledRunner More", () => {
  it("records duration in trace", () => { const r=new ControlledRunner(); r.start("t"); r.recordStep("a","d",5); const t=r.finish("t"); expect(t.steps[0].durationMs).toBe(5); });
  it("multiple tool calls tracked", () => { const r=new ControlledRunner(); r.start("t"); r.recordToolCall("a",{}); r.recordToolCall("b",{}); expect(r.finish("t").toolCalls).toHaveLength(2); });
  it("finish with output and patch", () => { const r=new ControlledRunner(); r.start("t"); const t=r.finish("t","output","patch"); expect(t.output).toBe("output"); expect(t.patch).toBe("patch"); });
});
