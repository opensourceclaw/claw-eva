/**
 * claw-eva v1.x — pi agent Runtime Plugin Entry
 *
 * Wraps the evaluation tool as pi agent AgentTool definition.
 * Executes via EvaluationCapability (self-initializing).
 */

import type { AgentTool, AgentToolResult } from "@earendil-works/pi-agent-core";
import { Type } from "@sinclair/typebox";
import { EvaluationCapability } from "../src/capability/evaluation-capability";

const capability = new EvaluationCapability();

// ── Run helper ───────────────────────────────────────────────────────────
async function run<T>(fn: () => Promise<T>): Promise<AgentToolResult<T>> {
  try {
    const result = await fn();
    return { content: [{ type: "text", text: JSON.stringify(result ?? {}) }], details: {} as T };
  } catch (e) {
    return {
      content: [{ type: "text", text: JSON.stringify({ error: String(e) }) }],
      details: {} as T,
    };
  }
}

// ── Tool definitions ─────────────────────────────────────────────────────

export const evaTools: AgentTool[] = [
  {
    name: "eva_execute",
    label: "Eva Execute",
    description:
      "Execute an evaluation lifecycle: ground the task, verify readiness, trace execution, judge quality, check regressions",
    parameters: Type.Object({
      taskSpec: Type.Object({}, { description: "Task specification" }),
      options: Type.Optional(Type.Object({}, { description: "Evaluation options" })),
    }),
    execute: async (id, params) =>
      run(() => {
        const p = params as { taskSpec: unknown; options?: unknown };
        return capability.evaluate(p.taskSpec as never, p.options as never);
      }),
  },
];

export default evaTools;
