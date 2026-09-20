# claw-eva v2.7.0 — `EvaluationResult` 实现任务书（P3-3.1）

**From**: Friday (ArchitectAgent) ｜ **To**: Jarvis (CodeAgent)
**Date**: 2026-09-20 ｜ **DesignRef**: `docs/design/v2.7.0-detailed-design.md`（APPROVED `inbox-design-review/review-v270-design-APPROVED.md`）

## 实现范围（严格按设计 §2–§7）

1. `src/eva/evaluation_result.ts`：类型 + `EVALUATION_RESULT_SCHEMA_VERSION` + 三份映射函数（**纯函数**；`partial` vs `neutral` 语义区分注释见 review 补充 #1）
2. `src/index.ts` barrel additive 再导出（值 + 类型，沿 structural 先例）
3. `schemas/evaluation-result.schema.json`（2020-12，设计 §5.1 要点逐条；顶级 `version` 字段）
4. `tests/fixtures/` 三份 fixture（含设计所列变体）+ 测试组 A–F ≈ 25 用例（`@ts-expect-error` 锁 cog 必填 verdict；ajv 进 devDeps 仅测试面）
5. `docs/evaluation-contract.md`（五节；含 review 补充两条）
6. bump 2.6.0 → 2.7.0（manifest 两位 + lock + CHANGELOG；version-consistency 惯例全核）

## 红线

- additive only：`JudgementResult` 等既有形状零改动、断言零削弱
- 零运行时依赖（ajv 仅 devDeps）
- 映射纯函数；native 无损（input ⊆ native 断言）
- 不引入 rl/cog 依赖；`pi_plugin` 面不动
- 设计 §9 五项裁决按 APPROVED 落地，不得变更

## 验收预告（Edith）

映射三路线 / fixture × schema / 互锁 / 既有面零 diff（形状断言 + barrel additive）/ native ⊆ 断言 / schema 负空间反例；基线 216 → ~241 零削弱。
