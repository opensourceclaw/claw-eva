/** claw-eva v2.3.0 — Trend Tracker */

import type { MultiMetricResult } from "../metrics/multi_metric";

export interface TrendEntry {
  timestamp: string;
  overallScore: number;
  dimensions: Record<string, number>;
}

export type TrendDirection = "improving" | "declining" | "stable";

export interface TrendReport {
  direction: TrendDirection;
  delta: number;
  dimensionTrends: Record<string, TrendDirection>;
}

export class TrendTracker {
  private history: TrendEntry[] = [];
  private maxHistory: number;

  constructor(maxHistory: number = 100) {
    this.maxHistory = maxHistory;
  }

  record(result: MultiMetricResult): void {
    this.history.push({
      timestamp: new Date().toISOString(),
      overallScore: result.overallScore,
      dimensions: { ...result.dimensions },
    });
    if (this.history.length > this.maxHistory) this.history.shift();
  }

  analyze(windowSize: number = 10): TrendReport {
    if (this.history.length < 2) return { direction: "stable", delta: 0, dimensionTrends: {} };
    const recent = this.history.slice(-Math.min(windowSize, this.history.length));
    const first = recent[0].overallScore;
    const last = recent[recent.length - 1].overallScore;
    const delta = Math.round((last - first) * 100) / 100;

    let direction: TrendDirection = "stable";
    if (delta > 0.05) direction = "improving";
    else if (delta < -0.05) direction = "declining";

    const dimTrends: Record<string, TrendDirection> = {};
    for (const dim of Object.keys(recent[0].dimensions)) {
      const d = (recent[recent.length - 1].dimensions[dim] ?? 0) - (recent[0].dimensions[dim] ?? 0);
      dimTrends[dim] = d > 0.03 ? "improving" : d < -0.03 ? "declining" : "stable";
    }

    return { direction, delta, dimensionTrends: dimTrends };
  }

  getHistory(): TrendEntry[] { return [...this.history]; }

  exportForRSI(): { type: string; metrics: TrendEntry[]; trend: TrendReport } {
    return { type: "evaluation_trend", metrics: this.getHistory(), trend: this.analyze() };
  }
}
