/**
 * claw-eva Plugin for OpenClaw (modern definePluginEntry interface)
 */

import { Type } from "@sinclair/typebox";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { EvaluationCapability } from "../src/capability/index";
import type { IEvaluationCapability } from "../src/capability/index";

// Lazy single instance, shared by the tool executor.
let capability: IEvaluationCapability | null = null;
function getCapability(): IEvaluationCapability {
  if (!capability) capability = new EvaluationCapability();
  return capability;
}


/**
 * OpenClaw 2026.11.5 validates every plugin tool result as MCP content blocks:
 * `result.content` MUST be an array. A bare execute() return is dropped by the
 * marshaller (content: undefined). Same contract as claw-mem's toToolResult().
 */
export function toToolResult(payload: unknown): {
  content: Array<{ type: "text"; text: string }>;
} {
  return {
    content: [{ type: "text", text: JSON.stringify(payload ?? {}) }],
  };
}

export default definePluginEntry({
  id: "claw-eva",
  name: "Claw Evaluation Engine",
  description: "Five-stage evaluation lifecycle for AI coding agents",
  register(api) {
    api.registerTool({
      name: "eva_execute",
      description: "Execute evaluation lifecycle",
      parameters: Type.Object({
        taskSpec: Type.Object({}),
        options: Type.Optional(Type.Object({})),
      }),
      async execute(_id, params) {
        try {
          const result = await getCapability().evaluate(
            (params as { taskSpec: never }).taskSpec,
            (params as { options?: Record<string, unknown> }).options || {},
          );
          return toToolResult({ ok: true, result });
        } catch (error) {
          return toToolResult({ error: (error as Error).message });
        }
      },
    });

    api.registerService({
      id: "claw-eva",
      start: async () => {},
      stop: async () => {},
    });
  },
});
