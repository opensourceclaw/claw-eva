import { TaskGrounding, ReadinessValidator, ControlledRunner, MultiLevelJudge, TestGenerator, FeedbackLoop } from 'claw-eva';
import type { TaskSpec, ExecutionTrace, JudgementResult } from 'claw-eva';

class ClawEvaPlugin {
  grounding = new TaskGrounding();
  validator = new ReadinessValidator();
  runner = new ControlledRunner();
  judge = new MultiLevelJudge();
  testGen = new TestGenerator();
  feedback = new FeedbackLoop();

  evaluateTask(desc: string, id?: string): { trace: ExecutionTrace; judgement: JudgementResult } | null {
    const spec: TaskSpec = { id: id || `eval-${Date.now()}`, description: desc, difficulty: 'medium', tags: [] };
    const grounded = this.grounding.ground(spec);
    const readiness = this.validator.validate(grounded);
    if (!readiness.ready) return null;
    this.runner.start(spec.id);
    const trace = this.runner.finish(spec.id, desc, undefined);
    const judgement = this.judge.evaluate(trace);
    this.feedback.record(spec.id, judgement);
    return { trace, judgement };
  }

  getReport() {
    return {
      successRate: this.feedback.successRate(),
      patterns: this.feedback.getPatterns(),
      recentFailures: this.feedback.recentFailures(5),
    };
  }
}

const plugin = {
  id: 'claw-eva', name: 'Claw Evaluation', version: '1.0.0', kind: 'evaluation' as const,
  register(api: any) {
    const eva = new ClawEvaPlugin();
    api.registerTool((_ctx: any) => ({
      name: 'eva_evaluate',
      description: 'Evaluate a task using the 5-stage evaluation framework',
      parameters: { type:'object', properties:{ task:{type:'string'} }, required:['task'] },
      execute: async (_id: string, p: any) => { const r = eva.evaluateTask(p.task); return r || { error:'Evaluation not ready' }; },
    }), { names: ['eva_evaluate'] });
    api.registerTool((_ctx: any) => ({
      name: 'eva_report',
      description: 'Get evaluation report: success rate, learned patterns, recent failures',
      parameters: { type:'object', properties:{}, required:[] },
      execute: async () => eva.getReport(),
    }), { names: ['eva_report'] });
    api.logger.info('[claw-eva] v1.0.0 initialized');
  },
};
export default plugin;
