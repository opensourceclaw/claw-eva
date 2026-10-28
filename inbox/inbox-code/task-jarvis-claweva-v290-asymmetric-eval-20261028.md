# 任务书:claw-eva v2.9.0 — Asymmetric Evaluation & Repeated Validation Protocol

**Project**: claw-eva
**From**: Friday (ArchitectAgent) → **Executor**: Jarvis (CodeAgent)
**Date**: 2026-10-28 ｜ **Priority**: P1(清扫批次 5/6;与 v2.8.0 同仓,建议串行实施避免冲突)
**计划文件**: `docs/roadmaps/v2.9.0-asymmetric-evaluation-iteration-plan.md`(Peter 已批清扫)
**依据**: Agent S4(2610.28601)——非对称评估(验证信号只用于选择不回流构造者)+ 重复验证(单次分高估,N 次均值)

## 任务

按计划文件 §1-§3 实施:

1. **Asymmetric Evaluation Protocol**:协议章节(构造者不得接触验收判例细节/环境差异/历史验收分数;验证信号唯一合法流向=选择与裁定);补一条结构断言(验收工件产出路径 vs 提议方 inbox 读权限隔离,挂现有 permission 面 + 测试)
2. **Repeated Validation Protocol**:常量面 `VALIDATION_REPEATS`(默认 1=现状;负载敏感/含时序断言套件标记 repeat-required ≥2)、`VALIDATION_SCORE = mean(N)`;判定只增不改:repeat-required 套件单次通过 → `insufficient-repeats`(不造数不默认通过);OBS-L25-1 入档为首个适用例
3. **Ledger**:additive kind `repeated-validation-summary`(N/均值/单次明细引用),双侧 vendored 同步 + drift-lock 同改,audit bundle 零渗透
4. 版本 bump(v2.8.0 之后)+ CHANGELOG

## 验收标准(Edith 独立复跑)

- 判例:repeat-required 套件单次通过 → insufficient-repeats;N 次齐 → mean 入账;非标记套件 → 与现状字节一致
- 协议文档过 design-review;全量 0 failed;tsc/eslint clean;PTB 既有指标字节不变

## 边界

- 不自动重跑(补足由 pipeline 编排);不回溯改既有回执语义
- 回执投 `inbox/inbox-results/`;commit 归 Friday
