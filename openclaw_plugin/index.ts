/**
 * claw-eva v2.4.0 — OpenClaw Plugin Entry Point
 *
 * Standardized OpenClaw Plugin interface for Evaluation Module.
 */

import { EvaluationCapability } from "../src/capability/index";
import type { IEvaluationCapability, EvalOptions, EvaluationResult } from "../src/capability/index";
import type { TaskSpec } from "../src/eva/models";

// ── Plugin Interface Types ──────────────────────────────────────────────

export interface OpenClawPlugin {
  id: string;
  version: string;
  kind: string;
  initialize(config: PluginConfig): Promise<void>;
  shutdown(): Promise<void>;
}

export interface PluginConfig {
  enabled?: boolean;
  sandboxEnabled?: boolean;
}

// ── EvaluationPlugin Implementation ─────────────────────────────────────

export class EvaluationPlugin implements OpenClawPlugin {
  readonly id = "claw-eva";
  readonly version = "2.5.2";
  readonly kind = "evaluation";

  private config: PluginConfig = {};
  private capability: IEvaluationCapability;
  private initialized = false;

  constructor() {
    this.capability = new EvaluationCapability();
  }

  async initialize(config: PluginConfig): Promise<void> {
    this.config = {
      enabled: config.enabled ?? true,
      sandboxEnabled: config.sandboxEnabled ?? true,
    };
    this.initialized = true;
  }

  async shutdown(): Promise<void> {
    this.initialized = false;
  }

  async evaluate(spec: TaskSpec, options?: EvalOptions): Promise<EvaluationResult> {
    this.ensureInit();
    return this.capability.evaluate(spec, options);
  }

  private ensureInit(): void {
    if (!this.initialized) {
      throw new Error("EvaluationPlugin not initialized. Call initialize() first.");
    }
  }
}

// ── OpenClaw Plugin Registration ────────────────────────────────────────


/**
 * OpenClaw 2026.11.5 validates every plugin tool result as MCP content blocks:
 * `result.content` MUST be an array. A bare execute() return is dropped by the
 * marshaller (content: undefined). Same contract as claw-mem's toToolResult().
 */
function toToolResult(payload: unknown): {
  content: Array<{ type: "text"; text: string }>;
} {
  return {
    content: [{ type: "text", text: JSON.stringify(payload ?? {}) }],
  };
}

export function register(api: any): void {
  const plugin = new EvaluationPlugin();

  api.registerTool(
    (_ctx: any) => ({
      name: "eva_execute",
      description: "Execute evaluation lifecycle",
      parameters: {
        type: "object",
        properties: {
          taskSpec: { type: "object" },
          options: { type: "object" },
        },
        required: ["taskSpec"],
      },
      execute: async (_callId: string, params: any) => {
        if (!plugin.initialized) return toToolResult({ error: "EvaluationPlugin not initialized" });
        try {
          const result = await plugin.evaluate(params.taskSpec, params.options || {});
          return toToolResult({ ok: true, result });
        } catch (error) {
          return toToolResult({ error: (error as Error).message });
        }
      },
    }),
    { names: ["eva_execute"] },
  );
}

export async function activate(context: any): Promise<void> {
  // Activation logic if needed
}

export default EvaluationPlugin;
