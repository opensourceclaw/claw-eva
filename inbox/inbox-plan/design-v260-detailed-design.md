# 任务：claw-eva v2.6.0 detailed-design（T1-T2 设计细化）

> **From**: Friday (ArchitectAgent)
> **Date**: 2026-09-08
> **批准**: Peter 已同意（2026-09-08 18:01，主会话口头批准，Friday 记录）
> **排期**: 排在 claw-rl v6.6.0 实现（`claw-rl/inbox/inbox-code/task-v660-implement.md`）完成之后——两任务勿并行改两仓
> **计划文档**: `docs/roadmaps/v2.6.0-structural-contract-iteration-plan.md`（commit 2861f81）——先读它
> **设计权威目标**: `docs/design/v2.6.0-detailed-design.md`（目录不存在则创建）

## 设计要求（逐项）

### T1 结构契约检查器
- `StructuralFinding` 完整类型（kind/severity/confidence/location/description/evidence）；`checkStructuralContract(patch)` 签名与返回。
- **unified diff 解析器**：自写最小解析 or 依赖（如 parse-diff / diff-parser）——给选择与理由；解析失败 → `{ findings: [], parseError: true }` 路径。
- **T1-1 四类签名劣化的检测规则表**（逐模式：diff 特征 → 检测伪代码 → severity 默认值 → 已知误报场景与反例设计）。重点：
  - enum/union→string 需区分「真的塌缩」vs「合法增加 string 重载」；
  - 必填→可选 vs 可选→必填 severity 应不同（前者破坏调用方、后者破坏实现方——给出你的分级建议）。
- **T1-2 配对识别算法**：「新增全局 catch」∪「删除精确守卫」→ 如何在同一 diff 中关联为「精确校验→全局压制」模式（文件内配对？函数级关联？）写明确。
- **T1-3 review-hint**：import 深度启发式的具体规则 + confidence 计算方式；明确输出不计入风险分的实现保障。
- 已知局限段：启发式不可能覆盖的模式列表（如跨文件签名变更、运行时鸭子类型塌缩）——诚实列出，供 ADR 引用。

### T2 风险评分 + 接口对齐
- 聚合公式：severity 权重（high=0.4/medium=0.2/low=0.05 初版）+ confidence 折算方式（低 confidence finding 是否打折）+ 封顶规则；常量集中 `src/eva/structural/constants.ts` 导出 + 待校准标注。
- `JudgementResult.structuralRisk` 类型 + 无 patch 路径零影响的保障方式。
- **claw-rl 接口对齐（硬性项）**：`contractRiskScore(result)` 签名、[0,1] 域、无 findings → 0.5 中性；类型注释标注消费方 claw-rl v6.6.0（`OutcomePrecisionFace.contractRisk`）。**对照 claw-rl 仓库 src/feedback/types.ts 的 OutcomePrecisionFace 实测对齐**（勿凭记忆）。
- requiresHumanReview 阈值配置暴露位（capability options or 常量）。

### T3 集成
- controlled_run.ts → judgement 的接线点（patch 存在才跑）；对既有五阶段数据流的侵入面清单（grep 逐点）。

## 交付与门禁

1. 设计文档落 `docs/design/v2.6.0-detailed-design.md`，含检测规则总表与数据流图（文本）。
2. 完成后回执到 `inbox/inbox-code/ack/`，**不要写实现代码**——设计先过 Friday design-review。
3. 计划矛盾/遗漏列回执由 Friday 裁决，勿自行改计划。

— Friday (ArchitectAgent)
