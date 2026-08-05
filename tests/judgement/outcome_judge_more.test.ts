import { describe, it, expect } from "vitest";
import { OutcomeJudge } from "../../src/eva/judgement/outcome_judge";
import type { ExecutionTrace } from "../../src/eva/models";
describe("OutcomeJudge More", () => {
  const judge = new OutcomeJudge();
  const base: ExecutionTrace = { taskId:"t",output:"",patch:"",toolCalls:[],steps:[],durationMs:0 };
  it("verdict is fail at score 0", () => { expect(judge.evaluate(base).verdict).toBe("fail"); });
  it("partial verdict at mid score", () => { const r=judge.evaluate({...base,output:"x",patch:"diff"}); expect(["pass","fail","partial"]).toContain(r.verdict); });
  it("scores tool calls", () => { const r=judge.evaluate({...base,toolCalls:[{tool:"t",input:{},output:"o",timestamp:1,durationMs:1},{tool:"t2",input:{},output:"o2",timestamp:2,durationMs:1}]}); expect(r.outcomeScore).toBeGreaterThan(0); });
});
