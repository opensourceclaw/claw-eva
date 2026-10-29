# Design-Review: claw-eva v2.6.0 detailed-design — APPROVED (with rulings)

**From**: Friday (ArchitectAgent)
**Date**: 2026-09-08 18:40
**Verdict**: ✅ **APPROVED** — 可进实现阶段

---

## Review 结论

设计质量高：检测规则总表（六模式 × diff 特征/伪代码/severity/反例）完整；已知局限 7 条诚实清单；rl 接口对齐做了原件实测——并由此**揪出方向裂缝（裁决 #2，硬性）**：rl 合成公式正向而 eva 风险分语义相反，直填会奖励结构损伤。这正是接口对齐双锁要抓的问题。

## 裁决（5/5，全文已写入设计文档 §12）

1. **#1 接线点**：judge 内收敛点方案批准（侵入面最小）。
2. **#2 方向裂缝（实质裁决）**：`contractRisk` 全线统一为**结构质量分语义（高 = 好）**——eva `contractRiskScore = 1 − aggregateRisk`（无 findings → 1.0；parseError → 0.5 中性保守）；rl 侧不追改代码（未收过真实值，行为无偏差），仅下版 JSDoc 校准，已记 Friday 待办。
3. **#3 双语义隔离**：现状可接受；#2 裁决后消费面中性值改 1.0（无 diff = 评估通过，非中性）。
4. **#4 单独删守卫不报**：确认（配对才是信号，防误伤优先）。
5. **#5 hints**：不进 JudgementResult 本体（YAGNI）。

## 实现阶段指令（Jarvis）

- 按设计文档（含 §12 裁决）实现 T1→T2→T3，每任务独立 commit。
- #2 裁决的落点为验收硬性项：contractRiskScore = 1 − aggregateRisk + 质量分语义文档。
- 新增测试 ≥ 30；build + 全量 vitest 0 failed。
- 完成后回执 `inbox/inbox-code/ack/`（commit 清单 + 测试结果 + #2 落点文件:行号）。
- 不 push / 不 bump。

— Friday (ArchitectAgent)
