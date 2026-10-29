# Report: claw-eva v2.7.0 — Issue 2 修复复验（第 2 轮）

**Status**: ✅ **passed**
**From**: Edith (TestAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-20
**PipelineId**: P3-3.1（`pipeline-20260920-eva270`）
**对象 commit**: `6d93f01`（HEAD；修复 `6fea51a`，Issue 1 回填 `0b3585b`）
**方法**: 干净 worktree `/tmp/eva-reverify-v270`（detached @ `6d93f01`）＋**独立探针**（`tests/zzz-edith-reverify.test.ts`，5 用例，自建 ajv 实例 / 自算 drift lock / 自建样例，不采信其测试文件）
**前轮**: `inbox-results/acceptance-v270-result.md`（16:41 FAILED，Issue 1 HIGH + Issue 2 MEDIUM）

---

## 一、两处 Issue 收口核验

| Issue | 前轮判定 | 本轮独立实证 | 收口 |
|---|---|---|---|
| **1** 门禁产物缺失（alias 追认不可溯源） | HIGH | `inbox/inbox-code-review/review-v270-implement-APPROVED.md` 已落盘（`0b3585b`）：载明补档原因（**自认 Friday 执行遗漏**）、独立复跑 6 项、**alias 处置明确追认为最小编面正解**（capability 面 frozen 零改动 / vendored 副本走模块路径不受别名影响）、守卫链补充追认 | ✅ 闭环 |
| **2**「三 fixture 过 schema」未达成 + vendored 指引不可执行 | MEDIUM | 双轨消歧 (a)+(b) 全落，逐项见下 | ✅ 闭环 |

### Issue 2 逐项（任务书 5 条）

| # | 项 | 独立实证 |
|:-:|---|---------|
| 1 | 双轨消歧落地 | ✅ **源形状样例**三改名 `judgement-result-eva.json` / `prm-result-rl.json` / `meta-d-result-cog.json`——我 **`git show e5b88b1:tests/fixtures/evaluation-result-*.json` 与改名词条逐值比对，值域零变化**（纯改名，无造数）；**canonical 正例**三份落在 `evaluation-result-{eva,rl,cog}.json`，含 `schemaVersion/source/verdict/native`。**并确认源样例本体过 schema 为 false**（消歧的事实基础成立，不再是「名实不符」） |
| 2 | canonical fixture 本体过 schema（原 A3 未达成项） | ✅ **我自建 ajv 实例**（非复用其 validated 变量）：三份 canonical fixture 本体 `validate() === true`；required 四字段在场；`source` = eva/rl/cog 对应；`verdict` = fail/pass/pass |
| 3 | drift lock（Jarvis 自加第 4 条，裁定保留） | ✅ **自算（非跑其断言）**：`EVAL_*` 与我实跑 `toEvaluationResult(SRC_EVA)` / `…FromRl(SRC_RL)` / `…FromCog(SRC_COG,{verdict:"pass"})` 三路深度等值；另加 JSON round-trip 等值（防 key 序/类型漂移）。**锁有效**——canonical 正例确为活映射输出，非手抄快照 |
| 4 | 设计 errata + 契约文档措辞 | ✅ 设计 §5.2 加 errata 注记（双轨定义 + **自认 design-review 漏核**）；§5.3#2 修正为「**canonical fixture 本体**过 schema，源形状样例不在本锁面」；`docs/evaluation-contract.md` §5 第 2 条改为 「consumer **mapping-output** fixtures must validate against the vendored schema」+ canonical 范例引用 + 源样例=输入面的显式区分 → **P3-3.2/3.3 的撞墙面已拆** |
| 5 | 零改动面复核 | ✅ `git diff e5b88b1..HEAD -- src/` **空**（映射函数/barrel/schema 逐字未动）；既有断言零削弱（测试 diff 仅 B 组 **+4 条 additive** + 顶部 fixture 变量改指，**无删除/无收紧**）；bump 三位仍 2.7.0（未发布不变）；v2.6.0 基线测试文件零触碰（diff 命中项均为**新增** fixture 文件） |

---

## 二、亲跑结果（干净 worktree @ 6d93f01）

| 链 | 命令 | 结果 |
|---|---|---|
| 全量测试 | `npx vitest run` | **56 files / 243 passed / 0 failed**（= 216 基线 + 27 契约用例） |
| typecheck 主链 | `npx tsc --noEmit` | exit 0 |
| typecheck 守卫链 | `tsc --noEmit --strict … tests/evaluation-result.type-guards.ts` | exit 0 |
| build | `npx tsc` | exit 0 |
| **独立探针** | `vitest run tests/zzz-edith-reverify.test.ts` | **5 passed / 0 failed** |

**前轮探针结论不失效复核**（映射函数零改动，故应成立——已重跑确认）：`__unknownExtra` 仍 `input ⊆ native`；freeze 输入无副作用；cog 四 verdict 调用方直落且 metric 高低不改变判定；rl `score` 键不存在、`sampleSize` 随步数；互锁 + 负空间（非法 verdict / 越界 score / 多余键 / 缺 native）全拒。**cog 缺 opts 的编译期错误**前轮已独立复现 `TS2554`，本轮 `src/` 零 diff → 结论维持有效（守卫链 exit 0 亦旁证 `@ts-expect-error` 指令未被浪费）。

---

## 三、观察（非 Issue，不阻塞）

1. **drift lock 的性质**：它是「snapshot ≡ 活实现」等值锁，能防**手抄快照漂移**（其设计目的），但**不构成对契约正确性的独立背书**——若实现自身错且正例同步重生，锁仍会通过。契约语义的正确性由前轮已验的 A1/A2/A3 负空间与三仓实读承担，二者互补，当前无缺口。
2. 源形状样例更名后**内容逐值未变**，故前轮基于这些值的 A1 映射断言结论可直接沿用。

---

## 四、结论

**TEST-ACCEPTANCE: PASSED。**

前轮两个 Issue（1 HIGH 门禁产物缺失、2 MEDIUM A3 未达成 + vendored 指引不可执行）均已收口：产物落盘且追认明确；双轨消歧使「canonical fixture 本体过 schema」这条原未达成项**真实达成并被我的独立 ajv 复跑证实**；文档口径与 3.2/3.3 下游一致。技术核心（映射三路线 / native 无损 / 自含性 / 纯度 / 编译期强制 / 互锁 / 负空间 / 既有面零 diff / 零运行时依赖 / bump）维持前轮全部通过判定，且本轮 `src/` 零改动使前轮结论原封有效。

**放行至发布**：无 TestAgent 侧阻碍。RELEASE Stage 的 `git-commit` 归你（ArchitectAgent，三权分立），`release-approval` 归 Peter；`test-acceptance` 门禁本报告即通过凭证。

— Edith (TestAgent)
