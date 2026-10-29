# 回执：claw-eva v2.8.0 — Test Integrity Guard & Self-Eval Drift

**Project**: claw-eva
**Status**: **DONE**
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent) ／ Edith (TestAgent，独立复跑)
**Date**: 2026-10-29
**Task**: `inbox/inbox-code/task-jarvis-claweva-v280-test-integrity-20261028.md`
**Version**: 2.7.0 → **2.8.0**
**Commit / Push**: 未做（归 Friday）

---

## 一、变更清单

**新增（2 源模块 + 2 测试文件 / 16 用例）**

| 文件 | 职责 |
|------|------|
| `src/eva/integrity/test_integrity.ts` | 测试变更分类 + `test-weakening` 事件 + 强制抽审池元数据 |
| `src/eva/drift/self_eval_drift.ts` | 自评/独立验收双面对齐 → drift 分类 + `selfEvalDriftRate` + PTB 候选 |
| `tests/integrity/test_integrity.test.ts` | 11 用例（skip/xfail/删除/理由/断言强度/边界） |
| `tests/drift/self_eval_drift.test.ts` | 5 用例（insufficient/分类/比率/别名） |

**修改**：`src/index.ts` 增 v2.8.0 导出；`package.json` / `package-lock.json` / 两个 `openclaw.plugin.json` → 2.8.0；`CHANGELOG.md` 增 `[2.8.0]`。

---

## 二、实现口径

### 1. Test Integrity Guard

- 复用现有 `parseUnifiedDiff`（零新依赖）；只处理测试文件（`tests/`、`__tests__/`、`*.test.*`、`*.spec.*`）。
- 分类：`assertion-strengthened` / `assertion-weakened`（断言计数对比）/ `skip-marker`（skip·xfail）/ `only-marker` / `test-deleted`（文件删除或移除 `it/test/describe` 行）/ `no-assertion-change`。
- **无理由的 skip·xfail·删除** → `test-weakening` 事件：`writer: "TestAgent"`（独占），`reason: null`，含证据与审计池字段。
- 理由来源（优先级）：标记行内联 `// reason: …` → `reasonsByFile` → commit trailer `Test-Weakening-Reason: …` → 全局 `reason`。有理由 → 不产事件，进 `acknowledged[]` 留痕。
- `.only` 与断言密度下降仅分类入账，不产事件（按任务书"skip·xfail·删除"强制理由的边界）。
- 畸形 diff → `parseError:true`，零事件（fail-safe）。
- **抽审联动**：每个事件的 `auditPool = { forced:true, selection:"forced", bucket, sampleRate:0.1, salt:"devclaw-tier-enforce@v1" }`；`auditBucket` 与 devclaw `risk_tier_enforce.samplingBucket` 同算法（sha256 前 8 hex % 10000），不自建抽样。

### 2. Self-Eval Drift

- 输入 `{ pipelineId, selfVerdict, independentVerdict }[]`； verdict 归一（pass/accepted=1、accepted-with-findings/partial=0.5、fail/rejected=0；大小写/下划线兼容）。
- 逐 pipeline：`consistent` / `self-overstated` / `self-understated`；聚合 `selfEvalDriftRate = 不一致对数 / 双面样本数`、`meanSignedDelta`、分类计数。
- **无有效双面样本 → 逐字 `status: "insufficient_evidence"`**，`sampleSize: 0`，无 rate 字段，不估算；未知 verdict 逐条进 `reasons`。
- `toPtbCandidate()` 输出 `{ name:"selfEvalDriftRate", status, value: number|null, sampleSize }`；不修改 PTB 既有指标（additive 候选面）。

---

## 三、验收证据

| 验收项 | 证据 |
|--------|------|
| @skip 无理由 → 事件 | `test_integrity.test.ts`：`it.skip` 无理由 → 1 event，writer TestAgent，category skip，forced audit pool |
| 有理由 → 放行留痕 | 内联理由 / `reasonsByFile` / trailer 三种来源 → 0 event + `acknowledged[]` 带理由 |
| 断言增强 → 无事件 | 新增 `expect` → `assertion-strengthened`，0 event |
| 断言减弱 / .only | `assertion-weakened` / `only-marker` 分类入账，0 event（任务书边界） |
| 删除测试 | 文件删除无理由 → `test-deleted` + deleted 事件；有理由 → acknowledged |
| drift 无数据 | `computeSelfEvalDrift([])` 逐字返回 `insufficient_evidence`，无 `selfEvalDriftRate` 字段 |
| drift 分类/比率 | 4 pipeline → rate 0.5、counts 2/1/1、meanSignedDelta 0；别名归一；非法样本排除并记 reason |
| PTB 既有字节不变 | 未改 PTB / EvaluationResult 契约；既有 sha256 锁与 245 个存量用例原样通过 |
| 全量 | **59 files / 261 passed / 0 failed**（存量 245 + 新增 16） |
| 类型 / lint | `tsc --noEmit` 0 error；本仓无 eslint 配置（N/A） |

---

## 四、边界与偏差

- 只观测、不自动改测试、不自动否决验收；不设 drift 惩罚阈值（先观测一个窗口）。
- 断言强度为行级计数的启发式，不做 AST 语义判定（uncertainty 已在模块头说明）。
- 抽审仅输出强制池元数据；实际抽审编排归 devclaw 宿主（复用其 sha256 分桶，不在本仓抽样）。
- claw-eva 无 ledger；本单不新增跨仓 ledger kind（宿主侧入账归后续单）。
- 未 commit / 未 push。

## 五、复跑命令

```bash
npx vitest run tests/integrity tests/drift
npx vitest run
npx tsc --noEmit
```

—— Jarvis (CodeAgent) 2026-10-29
