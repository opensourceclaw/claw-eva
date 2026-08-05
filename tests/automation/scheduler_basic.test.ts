import { describe, it, expect } from "vitest";
import { EvalScheduler } from "../../src/eva/automation/scheduler";
describe("EvalScheduler", () => {
  it("starts idle", () => expect(new EvalScheduler().getStatus().status).toBe("idle"));
  it("start transitions to running", async () => { const s = new EvalScheduler({ intervalMs: 50 }); s.start(async () => {}); expect(s.getStatus().status).toBe("running"); s.stop(); });
  it("stop transitions to stopped", () => { const s = new EvalScheduler(); s.start(async()=>{}); s.stop(); expect(s.getStatus().status).toBe("stopped"); });
  it("tracks cycle count", async () => { const s = new EvalScheduler({ intervalMs: 10 }); let count=0; s.start(async()=>{count++}); await new Promise(r=>setTimeout(r,50)); s.stop(); expect(count).toBeGreaterThan(0); });
});
