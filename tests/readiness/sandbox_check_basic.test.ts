import { describe, it, expect } from "vitest";
import { ReadinessValidator } from "../../src/eva/readiness/sandbox_check";
import type { GroundedTask } from "../../src/eva/models";

const task: GroundedTask = { spec: { id: "t", description: "t", difficulty: "easy", tags: [] }, successCriteria: [], envSetup: [], repository: { url: "", baseCommit: "" } };

describe("ReadinessValidator", () => {
  const v = new ReadinessValidator();

  it("reports ready with all tools", () => expect(v.validate(task).ready).toBe(true));

  it("reports not ready with missing tool", () => expect(v.validate(task, ["read_file"]).ready).toBe(false));

  it("lists missing tools in report", () => expect(v.validate(task, []).toolsMissing.length).toBeGreaterThan(0));

  it("reports not ready with missing permissions", () => {
    const r = v.validate(task, ["read_file", "write_file", "bash", "search"], []);
    expect(r.ready).toBe(false);
    expect(r.issues.length).toBeGreaterThan(0);
  });
});
