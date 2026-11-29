// claw-eva — host marshalling contract for the eva_execute tool.
// OpenClaw 2026.11.5 drops bare execute() returns; the result must be an MCP
// content-block envelope. This test drives the real plugin registration.
import { describe, it, expect } from "vitest";
import plugin from "../claw_eva_plugin/index";

interface Tool {
  name: string;
  execute(id: string, params: Record<string, unknown>): Promise<unknown>;
}

function registerFake(): Tool[] {
  const tools: Tool[] = [];
  const api = {
    registerTool: (tool: Tool) => tools.push(tool),
    registerService: () => {},
    on: () => {},
    logger: { info: () => {}, warn: () => {}, error: () => {} },
    pluginConfig: {},
  };
  (plugin as any).register(api);
  return tools;
}

describe("claw-eva eva_execute marshalling", () => {
  it("registers exactly the contract tool", () => {
    expect(registerFake().map((t) => t.name)).toEqual(["eva_execute"]);
  });

  it("returns MCP content blocks even when evaluation fails (error path)", async () => {
    const tool = registerFake().find((t) => t.name === "eva_execute")!;
    const envelope = (await tool.execute("shape", { taskSpec: {} })) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    expect(Array.isArray(envelope.content), "result.content must be an array").toBe(true);
    expect(envelope.content).toHaveLength(1);
    expect(envelope.content![0].type).toBe("text");
    expect(() => JSON.parse(envelope.content![0].text!)).not.toThrow();
  });
});
