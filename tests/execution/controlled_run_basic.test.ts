import { describe, it, expect } from "vitest";
import { ControlledRunner } from "../../src/eva/execution/controlled_run";

describe("ControlledRunner", () => {
  it("starts and finishes empty run with taskId", () => {
    const r = new ControlledRunner();
    r.start("task-1");
    const t = r.finish("task-1");
    expect(t.taskId).toBe("task-1");
    expect(t.steps).toEqual([]);
  });

  it("records steps with index", () => {
    const r = new ControlledRunner();
    r.start("t");
    const s = r.recordStep("action1", "detail1");
    expect(s.action).toBe("action1");
    expect(s.index).toBe(1);
  });

  it("records multiple steps in order", () => {
    const r = new ControlledRunner();
    r.start("t");
    r.recordStep("a", "d");
    r.recordStep("b", "e");
    const t = r.finish("t");
    expect(t.steps).toHaveLength(2);
    expect(t.steps[0].action).toBe("a");
    expect(t.steps[1].action).toBe("b");
  });

  it("records tool calls with output in trace", () => {
    const r = new ControlledRunner();
    r.start("t");
    r.recordToolCall("bash", { cmd: "ls" }, "file1");
    const t = r.finish("t");
    expect(t.toolCalls).toHaveLength(1);
    expect(t.toolCalls[0].tool).toBe("bash");
  });

  it("records tool call errors", () => {
    const r = new ControlledRunner();
    r.start("t");
    const c = r.recordToolCall("read", { path: "x" }, undefined, "e");
    expect(c.error).toBe("e");
  });
});
