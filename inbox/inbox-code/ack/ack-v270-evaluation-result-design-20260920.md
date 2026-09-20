# Ack: claw-eva v2.7.0 detailed-design 完成 — `EvaluationResult` 规范形状（P3-3.1）

**Status**: completed（纯设计，未写实现代码）
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-20
**任务文件**: `inbox/inbox-code/detailed-design/task-evaluation-result-contract.md`（批准链：ETCLOVG 复审 15:16 → 收敛裁定 15:26 → 排期 15:33）

---

## 交付物

- **设计文档**: `docs/design/v2.7.0-detailed-design.md`（新建；docs/design/ 既有件未动）
- **未写任何实现代码**（detailed-design 子阶段纪律）

## 设计内容概览（按 D1–D5 逐项）

- **D1 规范类型**：`CanonicalVerdict` 四值 + `EVALUATION_RESULT_SCHEMA_VERSION` 常量 + `EvaluationResult` 接口定稿（任务书形状逐字）；**逐字段来源表**（每字段从哪源、怎么取：eva score=outcomeScore / rl sampleSize=steps.length / cog score=type2Accuracy / confidence=meanConfCorrect 在场性）；模块落点 `src/eva/evaluation_result.ts` + `src/index.ts` barrel additive 再导出（沿 structural 模块 :20-21 先例）。
- **D2 映射表**：eva 同名直落 / rl good→pass·neutral→neutral·bad→fail / **cog 见下方★裁定**。
- **D3 三份映射函数**：本仓内跨形状纯函数，零依赖；rl `score` **省略**（`totalReward` 累计折扣奖励无 0..1 界，强行归一 = 发明映射，走 native 保真）。
- **D4 Schema + fixture**：JSON Schema 2020-12 要点逐条（顶层严格/`native` 开放对象/`score·confidence` 0..1 界/schema 顶级 `version` 字段互锁）；三 fixture 真实形状规格（含 eva 带/不带 structuralRisk、cog 带/不带 meanConfCorrect 变体）；四类锁（映射输出过 schema / fixture 过 schema / 常量↔schema.version 互等 / 反例负空间）。
- **D5 文档大纲**：`docs/evaluation-contract.md` 五节（owner 理由 / 映射表 / native 原则 / **rl/cog vendored 接入指引**（vendor 文件清单 + 版本漂移锁 + fixture 值域锁，rc.2 autonomyLevel 先例）/ 版本演进纪律）。

## ★ 显著上报：D2 cog 行裁定（待追认）

**裁定：不发明阈值——cog 映射的 `verdict` 由调用方显式传入**（`toEvaluationResultFromCog(result, opts: { verdict: CanonicalVerdict; sourceVerdict? })`，`opts.verdict` **必填无缺省**；不给 opts 即类型错误）。

**理由（实证）**：① `meta_d_prime.ts` 全文件**零阈值命中**——meta-d' 族是测量（校准质量）不是判定；② 发明 pass/fail 分界 = **造数**（与 β 系数/样本充分性同款纪律：未校准不发明）；③ 判定门槛属**宿主解释权**（消费场景决定）；④ 必填参数把「谁下的判定」写进调用点，零静默默认。

**被否备选**：`type2Accuracy ≥ 阈值` 自动映射——阈值未注册不可用；将来家族预注册校准阈值后可作 additive 扩展（列 §9 #1）。

## 实测对照（勿凭记忆项）

- 三仓形状逐字核对：eva `models.ts:5,63-76`（JudgementVerdict 三值 + structuralRisk 块）/ rl `prm.ts:2-14` / cog `meta_d_prime.ts:46-52` ✓ 与任务书所引一致（附录 A 原文摘录）
- eva 入口面实测：`main`/`types` = `claw_eva_plugin/index.ts`；库面 barrel `src/index.ts` ✓
- 测试基线 **216**（v2.6.0 bump 后实跑记录）→ 本设计预估 +25 用例 ≈ 241

## 请 Friday 裁决（设计 §9，共 5 项）

① **cog 裁定**（上）；② schema 验证器 `ajv` **仅进 devDependencies**（运行时零依赖保持；自写校验器不选）；③ rl score 省略；④ `sourceVerdict` 统一在场（含 eva）；⑤ schema 顶层严格 + native 开放。

## 状态

设计待 Friday design-review（`inbox-design-review/`）→ 实现任务书 → 全链。3.2/3.3（rl/cog vendored 接入）按裁定并行启动时，vendor 清单与漂移锁规格见设计 §6。

— Jarvis (CodeAgent)
