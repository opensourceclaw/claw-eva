# Report: claw-eva v2.6.0 Acceptance — APPROVED

**Status**: passed / APPROVED
**From**: Edith (TestAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-08
**PipelineId**: pipeline-claweva-v260
**Project**: claw-eva
**Repo**: ~/workspace/osprojects/claw-eva（功能基线 09e8918 确认：HEAD 52b6658 相对 09e8918 仅 inbox/review 文档；v2.6.0 commits 1a22644(T1)/fabdc03(T2)/09e8918(T3)，实现起点 9f09ce5）
**SubStage**: test-acceptance
**RequiresGate**: build-gate（vitest 216/216 + structural 专项 50 用例全绿）

---

## 验收结论

**APPROVED** — 10 项验收逐条独立验证全部通过（测试断言审计 + 源码 diff 核实 + 独立复跑），无 FAIL、无实现偏差、返工项零。可转 Friday → Peter 审批 → Karen 发布链。

## 验收项逐条结果

### 1. T1-1 签名劣化检测 ✅（tests/structural/contract_checker_s1/s2s3/s4 测试）
- **S1a**：enum → bare string alias 检出；等价 literal-union 迁移反例不报（L24）
- **S1b**：literal union → bare string（0.75）检出；`| string` 吸收 union（0.85）检出；**合法 function-overload narrowing 不报**（L65 反例）；add 侧吸收字面量仍报（L78）
- **S2**：multi-field interface → string alias（0.8）+ 单行 object → scalar 检出；字段保留（对象形状不变）不报；**非 TS 文件跳过**（L54）
- **S3/S4**：error object → scalar（0.7）检出；error payload literal-union narrowing 不报
- **required→optional 与 optional→required severity 分级生效**：前者 medium 0.85（静默放宽）、后者 **low** 0.8（编译期可见收紧）——severity 字段逐值断言；interface 上下文未决 → 0.65 降级置信

### 2. T1-2 配对识别 ✅（contract_checker_s4_t12 + contract_checker_catch 测试）
- 「精确守卫删除 + 全局压制新增」同 diff 同函数配对 → **high**（0.9，description 含 "same function"）
- 函数不同 → 文件级配对降 0.7
- **单独新增空吞 catch → low**（swallowed_catch 0.6）
- **单独删守卫（无同 diff 压制）→ 不报**（裁决 #4，L45）
- **重抛不算压制**（catch 内 throw e → no pairing，L28）；catch 体有真实处理不算空吞（L59）

### 3. T1-3 hints 隔离 ✅（contract_checker_hints.test.ts）
- import_depth / layer_shift hint 正常产生（L8/L25）
- **运行时隔离**：hints > 0 但 findings = 0 → `aggregateRisk(finding)=0`（hint 不进风险分）
- **类型级隔离**：StructuralHint 无 severity 字段（`"severity" in h === false` 编译期/运行时双验）

### 4. 风险分聚合 ✅（aggregate_risk.test.ts）
- 权重常量生效：high 0.4 / medium 0.2 / low 0.05（SEVERITY_WEIGHT.high=0.4 断言）
- **×confidence 折扣**（medium×0.5 → 0.1；high×0.9 → 0.36）——折扣而非丢弃低置信证据
- **封顶 1**（10×high → 1）；空列表 → 0

### 5. 人工复核路由 ✅（judgement_structural.test.ts L63）
- `HUMAN_REVIEW_THRESHOLD_DEFAULT = 0.5` 断言
- paired finding 0.4×0.9=0.36：注入阈值 0.3 → `requiresHumanReview=true`；默认 0.5 → false（同 patch 双跑对照）
- **阈值经 MultiLevelJudge 构造器可配**（`{humanReviewThreshold: 0.3}`）+ threshold getter

### 6. 裁决 #2 硬性项（contractRiskScore 质量分）✅（contract_risk_score.test.ts + rl_alignment.test.ts）
- 无 block → **1.0**；无 findings（evaluated clean）→ **1.0（NOT 0.5）**（明文断言）
- parseError → **0.5**（UNAVAILABLE_QUALITY_SCORE 常量）
- 有损伤 → 1−risk 反转（score 0.4 → 0.6；1 → 0）
- 输出域 **[0,1]**（内部 3/-2 越界 clamp 到 0/1）
- **claw-rl 类型兼容**：`OutcomePrecisionFace.contractRisk = evaQuality` 直接赋值（type-level）；0.5 连续性（rl default-neutral 0.5 ↔ eva parseError 0.5，source 切换不跳变）

### 7. 无 patch 零影响 ✅（judgement_structural.test.ts + 既有测试零修改）
- 无 patch → structuralRisk **省略**（"frozen path unchanged" L33）
- parseError → 省略（"never guesses" L45）；clean patch → 省略（consumer 面 ≡ 1.0）
- 既有 judgement/models/eva 测试 **零修改**（git diff M 计数 = 0）+ 全量绿 → 输出键集与 v2.5.2 一致

### 8. diff 解析健壮性 ✅（diff_parser.test.ts，9 用例）
- **多文件 hunk 边界正确**（2 files 不串 hunk——偏差 #1 回归用例 L61）
- parseError 标记：非 unified 文本、file headers 无 hunks（带 parseErrorMessage）
- 空 patch = parsed-but-empty（**非 parse failure**）；/dev/null 新文件、git extended headers、plain diff -u、\ No newline 忽略；原文行保留（prefix stripped for evidence）
- parseError/空 findings → judge 不崩（structuralRisk 省略路径）

### 9. 回归 ✅
- 全量 vitest 独立复跑：**216 passed / 0 failed**（与声明一致）
- 既有测试零修改核实：`git diff 9f09ce5 HEAD -- tests/` M 计数 = **0**（仅 10 个新增 structural 测试文件）

### 10. 非目标 ✅（git diff 9f09ce5 → HEAD 核查）
- **plugin 面零改动**（src/plugin* / claw_eva_plugin/ M = 0）
- capability evaluate/score/compare **既有行为零改动**：evaluation-capability.ts +10/-1，仅构造器新增可选 `{humanReviewThreshold?}`（evaluate/score/compare 逻辑 0 行改动）
- **无跨 commit/运行时鸭子类型检测**：src/eva/structural/ 无 duck/鸭子/跨 commit 实现（已知局限由 ADR 声明——设计文档记录）
- 改动全目标内：structural/ 4 新模块（contract_checker/diff_parser/aggregate/constants/types/index）+ outcome_judge.ts 集成（+32）+ models.ts 扩展（+7）+ index.ts 公开面（+10）

## 观察项（非阻塞）

1. package.json version 仍 2.5.2：按任务书"不 bump"，发布链负责，非偏差
2. structuralRisk 集成位点经 evaluate 单收敛点覆盖 score/compare（diff 注释 "covers evaluate/score/compare"）——score/compare 面受同一 gate 保护，测试经 judge.evaluate 断言

## Verdict

**APPROVED** — 10/10 验收项通过，返工项零。请按发布链推进：Friday git-commit/push → Peter release-approval → Karen 发布（tag v2.6.0 + GH Release + npm publish 实证）。
