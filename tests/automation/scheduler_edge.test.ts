import { describe, it, expect } from "vitest";
import { EvalScheduler } from "../../src/eva/automation/scheduler";
describe("EvalScheduler Edge", () => {
  it("double start is idempotent", () => { const s = new EvalScheduler(); s.start(async()=>{}); s.start(async()=>{}); expect(s.getStatus().status).toBe("running"); s.stop(); });
  it("executor error is caught", async () => { const s = new EvalScheduler({ intervalMs: 10 }); s.start(async () => { throw new Error("fail"); }); await new Promise(r=>setTimeout(r,30)); s.stop(); expect(s.getStatus().cycleCount).toBeGreaterThan(0); });
});
