import { describe, it, expect } from "vitest";
import type { ExecutionStep } from "../src/eva/models";
describe("ExecutionStep", () => {
  it("has required fields", () => { const s: ExecutionStep = { index:1,timestamp:Date.now(),action:"test",detail:"",durationMs:0 }; expect(s.index).toBe(1); });
  it("tracks duration", () => { const s: ExecutionStep = { index:2,timestamp:1,action:"run",detail:"done",durationMs:150 }; expect(s.durationMs).toBe(150); });
});
