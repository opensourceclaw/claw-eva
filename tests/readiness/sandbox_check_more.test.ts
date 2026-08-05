import { describe, it, expect } from "vitest";
import { ReadinessValidator } from "../../src/eva/readiness/sandbox_check";
import type { GroundedTask } from "../../src/eva/models";
const task: GroundedTask = { spec:{ id:"t",description:"t",difficulty:"easy",tags:[] }, successCriteria:[], envSetup:[], repository:{ url:"",baseCommit:"" } };
describe("ReadinessValidator More", () => {
  const v = new ReadinessValidator();
  it("handles extra tools", () => { const r=v.validate(task,["read_file","write_file","bash","search","extra_tool"]); expect(r.ready).toBe(true); });
  it("returns sandboxOk", () => { expect(v.validate(task).sandboxOk).toBe(true); });
  it("handles empty permissions array", () => { const r=v.validate(task,["read_file","write_file","bash","search"],[]); expect(r.permissionsMissing.length).toBeGreaterThan(0); });
});
