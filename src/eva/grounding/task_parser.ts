/** claw-eva Stage 1 — Task & Benchmark Grounding */
import type { GroundedTask, TaskSpec } from "../models";

export class TaskGrounding {
  ground(spec: TaskSpec): GroundedTask {
    const criteria = this.extractCriteria(spec);
    return {
      spec,
      successCriteria: criteria,
      envSetup: this.inferEnvSetup(spec),
      repository: {
        url: spec.repo ?? `https://github.com/example/${spec.id}`,
        baseCommit: spec.baseCommit ?? "main",
      },
    };
  }

  private extractCriteria(spec: TaskSpec): string[] {
    const criteria: string[] = [];
    const desc = spec.description.toLowerCase();

    if (desc.includes("fix") || desc.includes("bug")) {
      criteria.push("All existing tests pass");
      criteria.push("Bug is resolved");
    }
    if (desc.includes("implement") || desc.includes("add")) {
      criteria.push("New feature works as specified");
      criteria.push("Tests cover the new functionality");
    }
    if (desc.includes("refactor")) {
      criteria.push("Behavior is unchanged");
      criteria.push("Code quality improves (no regressions)");
    }
    criteria.push("No new lint errors introduced");
    return criteria.length > 0 ? criteria : ["Task completed successfully"];
  }

  private inferEnvSetup(spec: TaskSpec): string[] {
    const setup: string[] = ["git clone repository"];
    if (spec.repo) setup.push(`cd ${spec.repo.split("/").pop()}`);
    setup.push("pip install -e . 2>/dev/null || npm install 2>/dev/null || true");
    return setup;
  }
}
