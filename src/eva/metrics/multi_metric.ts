/** claw-eva v2.2.0 — Multi-Dimensional Evaluation Metrics */

export type MetricDimension = "quality" | "latency" | "cost" | "reliability";
export type MetricFunction = (input: Record<string, unknown>) => number;

export interface MultiMetricResult {
  overallScore: number;
  dimensions: Record<MetricDimension, number>;
  weights: Record<string, number>;
  raw: Record<string, unknown>;
}

export interface CustomMetric {
  name: string;
  fn: MetricFunction;
  weight: number;
}

const DEFAULT_WEIGHTS: Record<MetricDimension, number> = {
  quality: 0.5,
  latency: 0.2,
  cost: 0.15,
  reliability: 0.15,
};

export class MultiMetricEvaluator {
  private customMetrics: CustomMetric[] = [];
  private weights: Record<string, number>;

  constructor(weightOverrides?: Partial<Record<MetricDimension, number>>) {
    this.weights = { ...DEFAULT_WEIGHTS, ...weightOverrides };
  }

  addCustomMetric(name: string, fn: MetricFunction, weight: number): void {
    this.customMetrics.push({ name, fn, weight });
  }

  evaluate(input: Record<string, unknown>): MultiMetricResult {
    const scores: Partial<Record<MetricDimension, number>> = {
      quality: this.evaluateQuality(input),
      latency: this.evaluateLatency(input),
      cost: this.evaluateCost(input),
      reliability: this.evaluateReliability(input),
    };

    // Apply custom metrics
    const raw: Record<string, unknown> = {};
    let totalWeight = Object.values(this.weights).reduce((a, b) => a + b, 0);

    for (const cm of this.customMetrics) {
      scores[cm.name as MetricDimension] = cm.fn(input);
      this.weights[cm.name] = cm.weight;
      totalWeight += cm.weight;
    }

    // Weighted aggregation
    let overallScore = 0;
    for (const [dim, score] of Object.entries(scores)) {
      const w = this.weights[dim] ?? 0;
      overallScore += (score as number) * (w / totalWeight);
    }

    return {
      overallScore: Math.round(overallScore * 100) / 100,
      dimensions: scores as Record<MetricDimension, number>,
      weights: { ...this.weights },
      raw,
    };
  }

  // ── Built-in dimensional evaluators ─────────────────────────────

  private evaluateQuality(input: Record<string, unknown>): number {
    const passed = (input.testsPassed as number) ?? 0;
    const total = (input.testsTotal as number) ?? 1;
    return total > 0 ? Math.min(1, passed / total) : 0;
  }

  private evaluateLatency(input: Record<string, unknown>): number {
    const durationMs = (input.durationMs as number) ?? 60000;
    return Math.max(0, 1 - durationMs / 60000);
  }

  private evaluateCost(input: Record<string, unknown>): number {
    const tokens = (input.tokensUsed as number) ?? 100000;
    return Math.max(0, 1 - tokens / 100000);
  }

  private evaluateReliability(input: Record<string, unknown>): number {
    const attemptCount = (input.attemptCount as number) ?? 1;
    const failureCount = (input.failureCount as number) ?? 0;
    return attemptCount > 0
      ? Math.max(0, 1 - failureCount / attemptCount)
      : 0;
  }
}
