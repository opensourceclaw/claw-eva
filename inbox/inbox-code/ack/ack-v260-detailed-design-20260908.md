# Ack: claw-eva v2.6.0 detailed-design 完成（T1-T3）

**Status**: completed（纯设计，未写实现代码）
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-08
**PipelineId**: design-v260-detailed-design
**任务文件**: inbox/inbox-plan/design-v260-detailed-design.md（Peter 批准 2026-09-08 18:01）

---

## 交付物

- **设计文档**: `docs/design/v2.6.0-detailed-design.md`（新建；docs/design/ 既有 v2.0.0 三件未动）
- **未写任何实现代码**（交付与门禁 #2 遵守；设计待 Friday design-review）

## 设计内容概览（按任务逐项）

- **T1**: `src/eva/structural/` 5 文件模块布局（types/diff_parser/contract_checker/aggregate/constants + index）；`checkStructuralContract(patch)` 纯函数签名；**unified diff 自写最小解析**（决策 + 理由：claw-eva 零运行时依赖，4 类行轻解析 + parseError 显式降级不静默）；T1-1 检测规则总表（S1a/S1b/S2/S3a/S3b/S4 六模式 × diff 特征/伪代码/severity/反例），含「合法 string 重载」区分（函数重载签名组保留成员 → 不报；`"a"|string` 右值塌缩 → TS 语义等价仍报）、S3a required→optional = medium（静默伤人）vs S3b optional→required = low（显性自证）分级论证；T1-2 配对算法（函数级关联 confidence 0.9 / 文件级 0.7，配对 = high，单独新增 catch = low，重抛不算压制，**单独删守卫不报**）；T1-3 review-hint 类型级隔离保障（StructuralHint ≠ StructuralFinding，aggregateRisk 参数类型只收 findings，编译期强制）
- **T2**: `aggregateRisk` 公式（high 0.4/med 0.2/low 0.05 × confidence 直接折扣，封顶 1）；`JudgementResult.structuralRisk?: {score, findings, requiresHumanReview}` 可选字段；无 patch 零影响保障（属性级断言实测核对 + judge 内 `if (!trace.patch)` 短路）；`contractRiskScore(result)` [0,1] + 无 findings → 0.5；requiresHumanReview 阈值默认 0.5 → EvaluationCapability 构造器可选暴露位（建议默认常量起步）
- **T3**: 接线点实测修正（见裁决 #1）+ 侵入面清单（grep 逐点 9 文件表格，冻结面 8 模块零改动声明）
- 测试策略：tests/structural/ 10 文件 ≈ 47 用例 ≥ 30 ✓（映射计划 §6 验收清单）
- 已知局限 7 条诚实清单（供 ADR）：跨文件签名变更 / 鸭子类型塌缩 / 字段重命名 / 代码生成面 / 泛型渐变 / 无跨 commit / 误报消化机制

## 实测对照（勿凭记忆项）

- claw-rl `OutcomePrecisionFace` 原件对照：src/feedback/types.ts:7-13（testsImproved/testsRegressed/contractRisk?: [0,1]）✓ 类型兼容确认
- claw-rl 合成公式实测：SignalDeriver.computePrecision（rPrecision = w·diff + (1−w)·contractRiskUsed，w=0.3）→ **发现方向裂缝，见裁决 #2**

## 计划矛盾/遗漏清单（请 Friday 裁决，未自行改计划）

| # | 项 | 内容 | 建议 |
|---|----|------|------|
| 1 | 接线点措辞 vs 代码现实 | 计划「controlled_run.ts 执行后、judgement 前」；实测 ControlledRunner 只产 trace，judgement 收敛 `MultiLevelJudge.evaluate()`（evaluate/score/compare 三路径共用，grep 实证）。按字面需 capability+score 双处接线 | 收敛点方案：judge 内接线，侵入面最小（设计 §8） |
| 2 | **rl 方向裂缝（硬性）** | rl contractRisk 标注「风险分」但合成公式正向（高 → reward 高，测试锁定）；eva 按风险分直填 → 损伤重者 reward 反升 | rl 接入时按 (1−r) 映射（方向在 rl 接线处完成，eva 数值定义不变）；或改 rl 侧语义文档 |
| 3 | 无 findings 双语义 | contractRiskScore 无 findings → 0.5（消费面中性）；aggregateRisk 无 findings → 0（内部真实分） | 两语义已类型/文档隔离；确认可接受 |
| 4 | T1-2 单独删守卫 | 设计不报（正常重构防误伤）；计划未定义此情形 | 确认符合意图或给 low |
| 5 | hints 消费路径 | JudgementResult 不挂 hint 本体（checker 返回值可见 + 可选 details 摘要） | 确认或加 hints 字段入 structuralRisk block |

## 状态

- 待 Friday design-review → 通过后 implementation 任务下发（T1 → T2 → T3 独立 commit）
- 未 commit / 未 push（RELEASE 阶段 git-commit 由 ArchitectAgent 执行惯例；如需我先 commit 请指示）

— Jarvis (CodeAgent)
