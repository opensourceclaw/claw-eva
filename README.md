# claw-eva

**ClawEva** — Five-stage evaluation lifecycle for AI coding agents

## Features

Five-stage evaluation pipeline:

1. **TaskGrounding** — Task parsing + success criteria extraction
2. **ReadinessValidator** — Sandbox/tool/permission checks
3. **ControlledRunner** — Step + tool call tracing
4. **MultiLevelJudge** — Result + trajectory + failure attribution
5. **FeedbackLoop** — Regression testing + pattern learning

## Installation

```bash
npm install claw-eva
```

## Usage

```typescript
import { EvaluationPipeline } from 'claw-eva';

const pipeline = new EvaluationPipeline();

// Run full evaluation
const result = await pipeline.evaluate({
  task: 'Fix the bug in auth.ts',
  agent: 'dev-agent',
  sandbox: 'docker'
});

console.log(result.score);      // 0.85
console.log(result.failures);    // []
console.log(result.learnings);   // ['pattern-1', 'pattern-2']
```

## API

### EvaluationPipeline
- `evaluate(context)` — Run full 5-stage evaluation
- `getReport(runId)` — Get evaluation report
- `getHistory(agent)` — Get evaluation history for agent

### Stages
Each stage can be used independently:

```typescript
import { TaskGrounding, ReadinessValidator } from 'claw-eva';

const grounding = new TaskGrounding();
const criteria = grounding.extract('Fix the login bug');

const validator = new ReadinessValidator();
const ready = validator.check({ sandbox: 'docker' });
```

## License

Apache-2.0
