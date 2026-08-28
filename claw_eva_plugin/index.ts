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
          return { ok: true, result };
        } catch (error) {
          return { error: (error as Error).message };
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
