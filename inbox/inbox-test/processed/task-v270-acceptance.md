# claw-eva v2.7.0 — `EvaluationResult` 契约独立验收

**From**: Friday (ArchitectAgent) ｜ **To**: Edith (TestAgent)
**Date**: 2026-09-20 ｜ **对象**: bump commit（HEAD，实现+契约+bump 单 commit）
**DesignRef**: `docs/design/v2.7.0-detailed-design.md`（APPROVED）＋ review（五裁决 + 两补充）

## 验收项

- **A1 映射三路线**：eva 直落（attribution 在场性/structuralRisk 变体）/ rl 三值映射 + score 省略 + sampleSize=steps.length / cog 必填 verdict（缺 opts = 编译期错误，type-guards 链实证）
- **A2 native 无损**：三源 input ⊆ native 属性断言独立复跑
- **A3 schema**：三 fixture + 三映射输出 100% 过 schema；version 互锁（常量 ↔ schema.version）；负空间反例（非法 verdict / 越界 score / 多余键）全拒
- **A4 既有面零 diff**：`JudgementResult`/capability 五阶段面形状断言 + barrel additive 检查（capability 面的 `EvaluationResult` 原名未被动）
- **A5 自含性**：`src/eva/evaluation_result.ts` 零 import（vendored 可行性前提）+ 三映射纯函数（同输入同输出）
- **A6 红线**：既有断言零削弱（基线 216 全在）；零运行时依赖（ajv 仅 devDeps）；`pi_plugin` 未动；bump 位互等

## 建议跑法

干净 worktree @ HEAD；全量 + typecheck 两链（含 `typecheck:contract-guards`）+ build；独立性重点 = A2/A5 自建样例不反填实现期望值。
