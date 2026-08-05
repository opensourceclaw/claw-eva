/**
 * claw-eva Plugin for OpenClaw
 */

import EvaluationPlugin from "../openclaw_plugin/index.js";

const plugin = {
  register(api: any): void {
    api.registerPlugin({
      id: "claw-eva",
      name: "Claw Evaluation Engine",
      version: "2.0.1",
      plugin: new EvaluationPlugin(),
    });
  },
  async activate(context: any): Promise<void> {
    const { activate } = await import("../openclaw_plugin/index.js");
    await activate(context);
  },
};

export default plugin;
