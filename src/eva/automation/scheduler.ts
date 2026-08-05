/** claw-eva v2.3.0 — Automated Evaluation Scheduler */

export interface SchedulerConfig {
  intervalMs: number;
  autoStart: boolean;
}

export type SchedulerStatus = "idle" | "running" | "stopped";

export class EvalScheduler {
  private config: SchedulerConfig;
  private timer: ReturnType<typeof setInterval> | null = null;
  private status: SchedulerStatus = "idle";
  private cycleCount = 0;
  private lastRunAt: string | null = null;

  constructor(config?: Partial<SchedulerConfig>) {
    this.config = { intervalMs: 300000, autoStart: false, ...config };
  }

  start(executor: () => Promise<void>): void {
    if (this.status === "running") return;
    this.status = "running";
    this.timer = setInterval(async () => {
      this.cycleCount++;
      this.lastRunAt = new Date().toISOString();
      try { await executor(); } catch { /* scheduler-level catch */ }
    }, this.config.intervalMs);
  }

  stop(): void {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.status = "stopped";
  }

  getStatus(): { status: SchedulerStatus; cycleCount: number; lastRunAt: string | null } {
    return { status: this.status, cycleCount: this.cycleCount, lastRunAt: this.lastRunAt };
  }
}
