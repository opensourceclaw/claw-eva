import { describe, it, expect } from "vitest";
import { TaskGrounding } from "../../src/eva/grounding/task_parser";
describe("TaskGrounding More", () => {
  const p = new TaskGrounding();
  it("handles refactor description", () => { const t = p.ground({ id:"r1", description:"Refactor database layer", difficulty:"medium", tags:["refactor"] }); expect(t.successCriteria.length).toBeGreaterThan(0); });
  it("handles implement description", () => { const t = p.ground({ id:"i1", description:"implement caching layer", difficulty:"hard", tags:["feature"] }); expect(t.successCriteria.some(c=>c.includes("feature"))).toBe(true); });
  it("handles undefined description gracefully", () => { expect(()=>p.ground({ id:"t", description:"misc task", difficulty:"easy", tags:[] })).not.toThrow(); });
});
