/** claw-eva v2.3.0 — Evaluation Reporter */

import type { MultiMetricResult } from "../metrics/multi_metric";

export interface ReportConfig {
  format: "markdown" | "json";
  includeRaw: boolean;
}

export class EvalReporter {
  generate(result: MultiMetricResult, config?: Partial<ReportConfig>): string {
    const fmt = config?.format ?? "markdown";
    return fmt === "json" ? this.jsonReport(result, config?.includeRaw) : this.markdownReport(result);
  }

  private markdownReport(r: MultiMetricResult): string {
    return [
      `## Evaluation Report`,
      ``,
      `**Overall Score**: ${r.overallScore}`,
      ``,
      `| Dimension | Score | Weight |`,
      `|-----------|-------|--------|`,
      ...Object.entries(r.dimensions).map(([d, s]) => `| ${d} | ${s} | ${r.weights[d] ?? "-"} |`),
    ].join("\n");
  }

  private jsonReport(r: MultiMetricResult, includeRaw?: boolean): string {
    return JSON.stringify({
      overallScore: r.overallScore,
      dimensions: r.dimensions,
      weights: r.weights,
      ...(includeRaw ? { raw: r.raw } : {}),
    }, null, 2);
  }

  summarizeHistory(results: MultiMetricResult[]): string {
    if (results.length === 0) return "No evaluations yet.";
    const avg = results.reduce((s, r) => s + r.overallScore, 0) / results.length;
    return `**${results.length} evaluations** | Average score: ${Math.round(avg * 100) / 100}`;
  }
}
