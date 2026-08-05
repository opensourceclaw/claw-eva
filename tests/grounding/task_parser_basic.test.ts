import { describe, it, expect } from "vitest";
import { TaskGrounding } from "../../src/eva/grounding/task_parser";

describe("TaskGrounding Basic", () => {
  const p = new TaskGrounding();

  it("grounds fix bug with criteria", () => {
    const t = p.ground({ id: "fix-1", description: "Fix memory leak", difficulty: "medium", tags: ["bug"] });
    expect(t.successCriteria.some(c => c.includes("Bug"))).toBe(true);
    expect(t.successCriteria.some(c => c.includes("tests pass"))).toBe(true);
  });

  it("grounds feature with criteria", () => {
    const t = p.ground({ id: "feat-1", description: "Implement search API", difficulty: "hard", tags: ["feature"] });
    expect(t.successCriteria.some(c => c.includes("feature"))).toBe(true);
  });

  it("infers env setup with git clone", () => {
    const t = p.ground({ id: "t1", description: "refactor", difficulty: "easy", tags: [] });
    expect(t.envSetup.some(s => s.includes("git clone"))).toBe(true);
  });

  it("sets default repo when not provided", () => {
    const t = p.ground({ id: "t2", description: "test", difficulty: "easy", tags: [] });
    expect(t.repository.url).toContain("github.com");
  });
});
