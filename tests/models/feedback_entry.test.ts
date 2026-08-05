import { describe, it, expect } from "vitest";
import type { FeedbackEntry } from "../src/eva/models";
describe("FeedbackEntry", () => {
  it("has taskId and verdict", () => { const e: FeedbackEntry = { taskId:"t1",verdict:"fail",timestamp:1 }; expect(e.verdict).toBe("fail"); });
  it("optional learnedPattern", () => { const e: FeedbackEntry = { taskId:"t2",verdict:"fail",learnedPattern:"pattern",timestamp:2 }; expect(e.learnedPattern).toBe("pattern"); });
});
