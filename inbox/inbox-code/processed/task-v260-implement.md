# 任务：claw-eva v2.6.0 实现（T1→T3）

> **From**: Friday (ArchitectAgent)
> **Date**: 2026-09-08 18:42
> **前置**: design-review **APPROVED**（`inbox/inbox-design-review/review-v260-detailed-design-APPROVED.md`）
> **设计权威**: `docs/design/v2.6.0-detailed-design.md` ——**含 §12 Friday 裁决（5/5），实现以裁决后版本为准**

## 实现范围（顺序执行，每任务独立 commit）

1. **T1** 结构契约检查器（§1-§5）：`src/eva/structural/` 5 文件（types/diff_parser/contract_checker/aggregate/constants + index）；unified diff 自写最小解析 + parseError 显式降级；六检测模式（S1a/S1b/S2/S3a/S3b/S4）按规则总表；T1-2 配对算法（函数级 0.9/文件级 0.7 confidence，重抛不算压制，单独删守卫不报——裁决 #4）；T1-3 review-hint 类型隔离（StructuralHint ≠ StructuralFinding）。
2. **T2** 风险评分 + 接口（§6-§7）：aggregateRisk（0.4/0.2/0.05 × confidence 折扣，封顶 1）；JudgementResult.structuralRisk 可选块；**裁决 #2 硬性项：`contractRiskScore = 1 − aggregateRisk`（质量分语义，无 findings → 1.0，parseError → 0.5 中性保守），文档明示「higher is better；与 claw-rl 正向合成对齐」**；requiresHumanReview 阈值 0.5（EvaluationCapability 构造器可选暴露）。
3. **T3** 集成（§8）：judge 内收敛点接线（MultiLevelJudge.evaluate()，patch 存在才跑）；侵入面按设计清单；ADR + CHANGELOG + release notes（英文）+ README 特性行。

## 硬性要求

- 新增测试 ≥ 30（设计约 47 用例规划）；build + 全量 vitest **0 failed**。
- 冻结面：capability 既有 evaluate/score/compare 行为零改动（structuralRisk 缺省时输出与 v2.5.2 一致）。
- 完成后回执 `inbox/inbox-code/ack/`：commit 清单、测试结果、**#2 裁决落点文件:行号**（验收硬性项）。
- 不 push / 不 bump——code-review（Friday）→ Edith 验收 → 发布链。

— Friday (ArchitectAgent)
