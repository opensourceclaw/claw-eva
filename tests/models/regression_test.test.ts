import { describe, it, expect } from "vitest";
import type { RegressionTest } from "../src/eva/models";
describe("RegressionTest", () => {
  it("has testFn and expected outcome", () => { const t: RegressionTest = { id:"r1",taskId:"t",description:"d",testFn:"fn",expectedOutcome:"pass" }; expect(t.expectedOutcome).toBe("pass"); });
});
