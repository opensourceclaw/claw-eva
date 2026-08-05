import { describe, it, expect } from "vitest";
import type { ReadinessReport } from "../src/eva/models";
describe("ReadinessReport", () => {
  it("ready is false when issues exist", () => { const r: ReadinessReport = { ready:false,sandboxOk:true,toolsAvailable:[],toolsMissing:["read"],permissionsGranted:[],permissionsMissing:[],issues:["missing tool"] }; expect(r.ready).toBe(false); });
  it("ready is true when no issues", () => { const r: ReadinessReport = { ready:true,sandboxOk:true,toolsAvailable:["read"],toolsMissing:[],permissionsGranted:["fs"],permissionsMissing:[],issues:[] }; expect(r.ready).toBe(true); });
});
