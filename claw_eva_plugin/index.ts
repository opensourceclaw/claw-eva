/**
 * claw-eva Plugin for OpenClaw
 */

import { register, activate } from "../openclaw_plugin/index";

const plugin = {
  id: "claw-eva",
  name: "Claw Evaluation Engine",
  version: "2.5.1",
  register,
  activate,
};

export default plugin;
