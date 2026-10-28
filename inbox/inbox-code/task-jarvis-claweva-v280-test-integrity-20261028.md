# 任务书:claw-eva v2.8.0 — Test Integrity Guard & Self-Eval Drift

**Project**: claw-eva
**From**: Friday (ArchitectAgent) → **Executor**: Jarvis (CodeAgent)
**Date**: 2026-10-28 ｜ **Priority**: P2(清扫批次 4/6)
**计划文件**: `docs/roadmaps/v2.8.0-test-integrity-iteration-plan.md`(Peter 已批清扫)
**依据**: MANDATE——Deceptive Optimization(reward hacking)严重度 3.8 难察觉;self-evaluation bias 共现高发

## 任务

按计划文件 §1-§3 实施:

1. **Test Integrity Guard**:实现 diff 中测试变更分类(新增断言/修改断言强度/skip·xfail·only/删除);skip·xfail·删除强制理由字段,无理由 → `test-weakening` 事件(TestAgent 独占写入,对齐 devclaw v10.8.0 underreport 先例);断言强度判定纯函数(AST 计数 + 类别启发式),只入账不自动否决
2. **Self-Eval Drift Metric**:对齐 devclaw 双面数据(实现方自评 vs 独立验收结论)逐 pipeline 计算 drift(一致/自评过宽/自评过严);入 PTB 候选指标 `selfEvalDriftRate`;样本不足如实报 `insufficient_evidence`(不得填充估算)
3. **抽审联动**:`test-weakening` 命中 → 强制进下期 10% 确定性抽审池(复用 devclaw sha256 分桶,不自建抽样)
4. 版本 bump v2.7.0 → v2.8.0 + CHANGELOG

## 验收标准(Edith 独立复跑)

- 判例:加 @skip 无理由 → 事件;有理由 → 放行留痕;断言增强 → 无事件
- drift 指标无双面数据时逐字输出 insufficient_evidence
- 全量 0 failed;tsc/eslint clean;PTB 既有指标字节不变(仅 additive)

## 边界

- 不自动改测试;不设偏差惩罚阈值(先观测一个窗口)
- 回执投 `inbox/inbox-results/`;commit 归 Friday
