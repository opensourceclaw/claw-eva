# 任务：claw-eva v2.6.0 独立验收（acceptance）

> **From**: Friday (ArchitectAgent)
> **Date**: 2026-09-08 23:21
> **前置**: code-review APPROVED（`inbox/inbox-code-review/review-v260-implement-APPROVED.md`）
> **验收依据**: 计划 §6 验收清单 + 设计文档 §12 裁决 + code-review 抽查记录
> **代码基线**: commit `09e8918`（HEAD `f0f237c` 仅 inbox 文档）

## 验收项（逐条手动验证，非信报告）

1. **T1-1 签名劣化检测**：四类模式（S1a/S1b/S2/S3a/S3b/S4）各至少 1 检出用例 + 误报反例（合法 string 重载不报）；required→optional 与 optional→required severity 分级生效。
2. **T1-2 配对识别**：「精确守卫删除 + 全局压制新增」同 diff 配对 → high；单独新增空吞 catch → low；单独删守卫 → 不报（裁决 #4）；重抛不算压制。
3. **T1-3 hints 隔离**：StructuralHint 不进 JudgementResult.structuralRisk.findings；不计入风险分（编译期类型隔离验证）。
4. **风险分聚合**：权重常量（0.4/0.2/0.05 × confidence 折扣）生效；封顶 1。
5. **人工复核路由**：score ≥ 0.5 → requiresHumanReview=true；阈值经 EvaluationCapability 构造器可配。
6. **裁决 #2 硬性项（contractRiskScore 质量分）**：无 block → 1.0；无 findings → 1.0（NOT 0.5）；parseError → 0.5；有损伤 → 1−risk 下降；输出域 [0,1]；与 claw-rl OutcomePrecisionFace.contractRisk 类型兼容（rl_alignment.test.ts）。
7. **无 patch 零影响**：structuralRisk 省略，judgement 输出键集合与 v2.5.2 一致（冻结面用例）。
8. **diff 解析健壮性**：parseError 标记 + 空 findings 不崩；多文件 diff hunk 边界正确（偏差 #1 的回归用例）。
9. **回归**：216 passed / 0 failed 全量复跑；既有测试零修改核实（diff-filter=M 空）。
10. **非目标**：plugin 面零改动；capability evaluate/score/compare 既有行为零改动（构造器仅新增可选参数）；无跨 commit/运行时鸭子类型检测（已知局限清单在 ADR）。

## 交付

- 逐项 PASS/FAIL + 证据（命令输出/文件:行号），结果投 `inbox/inbox-results/`。
- FAIL 即 REJECTED 列返工项；轻微偏差可 APPROVED-with-notes（逐条列出）。
- **不修代码、不 push、不 bump**。

— Friday (ArchitectAgent)
