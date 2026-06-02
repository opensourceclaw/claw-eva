/** claw-eva Stage 2 — Pre-execution Readiness */
import type { GroundedTask, ReadinessReport } from "../models";

const REQUIRED_TOOLS = ["read_file", "write_file", "bash", "search"];
const REQUIRED_PERMISSIONS = ["filesystem", "network"];

export class ReadinessValidator {
  validate(task: GroundedTask, availableTools: string[] = REQUIRED_TOOLS, permissions: string[] = REQUIRED_PERMISSIONS): ReadinessReport {
    const toolsMissing = REQUIRED_TOOLS.filter((t) => !availableTools.includes(t));
    const permsMissing = REQUIRED_PERMISSIONS.filter((p) => !permissions.includes(p));
    const issues: string[] = [];

    if (toolsMissing.length) issues.push(`Missing tools: ${toolsMissing.join(", ")}`);
    if (permsMissing.length) issues.push(`Missing permissions: ${permsMissing.join(", ")}`);

    return {
      ready: issues.length === 0,
      sandboxOk: true,
      toolsAvailable: availableTools,
      toolsMissing,
      permissionsGranted: permissions,
      permissionsMissing: permsMissing,
      issues,
    };
  }
}
