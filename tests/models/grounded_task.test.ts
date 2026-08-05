import { describe, it, expect } from "vitest";
import type { GroundedTask } from "../src/eva/models";
describe("GroundedTask", () => {
  it("has repository info", () => { const t: GroundedTask = { spec:{id:"t",description:"d",difficulty:"easy",tags:[]}, successCriteria:["c1"],envSetup:["e1"],repository:{url:"https://x",baseCommit:"main"} }; expect(t.repository.url).toContain("https"); });
});
