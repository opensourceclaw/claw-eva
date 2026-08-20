# claw-eva Performance Baseline

> Generated: 2026-08-20 · macOS Darwin 20.6.0 · Node v22.23.1
> Run: `node scripts/perf-baseline.mjs`

## Paths measured

1. **Plugin cold load** — require(compiled `openclaw_plugin/index.js`) + `new EvaluationPlugin()` + `initialize()` (10 subprocess samples)
2. **Tool call** — `eva_execute` (full evaluate pipeline: grounding → readiness → trace → judgement), 20 in-process samples (warmup 1)

## Numbers

| Path | n | mean (ms) | p95 (ms) | p99 (ms) | min (ms) | max (ms) |
|------|---|-----------|----------|----------|----------|----------|
| pluginColdLoad | 10 | 9.078 | 12.162 | 12.162 | 7.632 | 12.162 |
| eva_execute | 20 | 0.071 | 0.286 | 0.292 | 0.012 | 0.292 |

## Method notes

- `openclaw_plugin/` is not in `tsconfig include`; the script compiles it with
  `npx tsc` to a tmp dir before measuring (no new npm dependencies).
- TaskSpec: `{ id, description, difficulty: "easy", tags: ["perf"] }`;
  EvalOptions: `{ availableTools: [read_file, write_file, search, bash], permissions: [filesystem, network] }`.
- Baseline date: 2026-08-20 (MDT B-ALL-2).
