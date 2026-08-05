import { describe, it, expect } from "vitest";
import type { ToolCall } from "../src/eva/models";
describe("ToolCall", () => {
  it("with output and no error", () => { const t: ToolCall = { tool:"bash",input:{},output:"ok",timestamp:1,durationMs:10 }; expect(t.error).toBeUndefined(); });
  it("with error and no output", () => { const t: ToolCall = { tool:"read",input:{},error:"not found",timestamp:1,durationMs:5 }; expect(t.error).toBe("not found"); });
});
