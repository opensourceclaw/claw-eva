/** claw-eva Stage 3 — Controlled Execution & Trace Capture */
import type { ExecutionStep, ExecutionTrace, ToolCall } from "../models";

export class ControlledRunner {
  private steps: ExecutionStep[] = [];
  private toolCalls: ToolCall[] = [];
  private stepIndex = 0;
  private startTime = 0;

  start(taskId: string): void {
    this.startTime = Date.now();
    this.steps = [];
    this.toolCalls = [];
    this.stepIndex = 0;
  }

  recordStep(action: string, detail: string, durationMs = 0): ExecutionStep {
    const step: ExecutionStep = {
      index: ++this.stepIndex,
      timestamp: Date.now(),
      action,
      detail,
      durationMs,
    };
    this.steps.push(step);
    return step;
  }

  recordToolCall(tool: string, input: Record<string, unknown>, output?: string, error?: string, durationMs = 0): ToolCall {
    const call: ToolCall = { tool, input, output, error, durationMs, timestamp: Date.now() };
    this.toolCalls.push(call);
    return call;
  }

  finish(taskId: string, output?: string, patch?: string): ExecutionTrace {
    return {
      taskId,
      startTime: this.startTime,
      endTime: Date.now(),
      steps: this.steps,
      toolCalls: this.toolCalls,
      output,
      patch,
    };
  }

  get duration(): number {
    return this.startTime > 0 ? Date.now() - this.startTime : 0;
  }
}
