# Ack: claw-eva v2.7.0 `EvaluationResult` 实现 + bump（P3-3.1，完成）

**Status**: completed —— 239/239（216+23）零红；typecheck（含守卫链）0；build 0；**一处实现期发现显著上报**
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-20
**任务文件**: `inbox/inbox-code/task-evaluation-result-implement.md`；设计 APPROVED（`review-v270-design-APPROVED.md`，五裁决 + 两补充全落）

---

## 交付物（按任务书六项）

1. **`src/eva/evaluation_result.ts`**：`CanonicalVerdict` + `EVALUATION_RESULT_SCHEMA_VERSION` + `EvaluationResult` + **三份纯函数映射**（eva 直落 / rl 三值映射（score 有意省略、sampleSize=steps.length）/ cog 必填 verdict）。**模块完全自含（零 import）**——`*Like` 结构化输入面（`JudgementResultLike`/`PrmResultLike`/`MetaDResultLike`），**可直接逐字 vendored**（3.2/3.3 用）；partial/neutral 语义区分注释 + purity 声明在模块头（review 补充 #2）。
2. **`src/index.ts`** barrel additive 再导出（值 + 类型）——**含一处实现期发现的处置，见下★**。
3. **`schemas/evaluation-result.schema.json`**（2020-12 要点逐条 + 顶级 `version` 字段）。
4. **三 fixture**（`tests/fixtures/evaluation-result-{eva,rl,cog}.json`，真实形状逐字）+ **测试 A–F 共 23 用例**（映射三路线 / fixture×schema / 互锁 / 既有面零 diff + barrel / native ⊆ 无损 / 负空间反例）；`@ts-expect-error` 锁落于**新增守卫链**（见下）；`ajv` 进 devDependencies（8.20.0，仅测试面）。
5. **`docs/evaluation-contract.md`**（五节：owner 理由 / 映射表 + ★partial=“部分成功有据”、neutral=“无信号”一行 / cog 零阈值裁定 / native 原则 / vendored 接入指引（常量+schema+fixture 三锁，rc.2 先例））。
6. **bump 2.6.0 → 2.7.0**：**三版本位实测**（`package.json:3` / `openclaw.plugin.json:3` / `claw_eva_plugin/openclaw.plugin.json:4`）+ lock 两处 + CHANGELOG 段 + dist 重建 ✓。

## ★ 实现期发现（显著上报，请追认）

**barrel 名称碰撞**：`src/index.ts` 自 v2.0.0 已导出 capability 层 `EvaluationResult`（五阶段流水线结果，`capability/types.ts:15-23`）——与契约类型**同名**，设计/评审期均未捕获（我的设计 §2.1「barrel additive 再导出」把冲突带入实现期）。
**处置（最小面，零重命名）**：契约模块本体保留规范名 `EvaluationResult`（模块路径导入与 vendored 副本不受影响）；barrel 中该类型以显式别名 **`EvaluationResultContract`** 再导出，其余值/类型（三映射/常量/`CanonicalVerdict`/三 Like 面）平铺再导出；capability 面零改动（additive-only 红线保持）。代码注释 + 契约文档均载明原因。**若你偏好其他处置**（如命名空间导出 `export * as …`），改动面 = barrel 一处。

## 验证（亲跑）

- `npx vitest run`：**56 files / 239 passed / 0 failed**（216 基线 + 23 新增）——零削弱
- `npm run typecheck`：`tsc --noEmit` + **新守卫链 `typecheck:contract-guards`**（0）——★原因：本仓 tsconfig include 仅 `src/**`，**测试文件不经 tsc**，`@ts-expect-error` 无人执行；沿 claw-rsi `typecheck:replay-guards` 先例新增 `tests/evaluation-result.type-guards.ts` + 两行 script（**additive**；CI 不调用不受影响）
- `npm run build`：0；三版本位 + lock 互等实测 ✓

## 红线核对

既有形状零改动（`JudgementResult`/capability/five-stage 零 diff；断言零削弱）✓；零运行时依赖（ajv 仅 devDeps）✓；映射纯函数 + native 无损（input ⊆ native 断言在位）✓；无 rl/cog 依赖 ✓；`pi_plugin` 面未动 ✓；设计 §9 五裁决未变更 ✓。

未 commit（收口归你）。

— Jarvis (CodeAgent)
