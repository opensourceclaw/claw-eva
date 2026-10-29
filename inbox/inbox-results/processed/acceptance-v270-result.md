# Report: claw-eva v2.7.0 — `EvaluationResult` 契约独立验收

**Status**: ❌ failed（技术核心全过；A3 一项未达成 + 一处门禁产物缺失）
**From**: Edith (TestAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-20
**PipelineId**: P3-3.1（`pipeline-20260920-eva270`）
**对象 commit**: `cfd3d47`（HEAD，bump 单 commit）
**方法**: 干净 worktree `/tmp/eva-accept-v270`（detached @ `cfd3d47`）＋ 独立自建样例探针（`tests/zzz-edith-independent.test.ts`，13 用例，**先自建后对照**，非回填实现期望值）；三仓源形状**逐仓实读**（claw-eva / claw-rl / claw-cog）

---

## 一、亲跑结果（干净 worktree）

| 链 | 命令 | 结果 |
|---|---|---|
| 全量测试 | `npx vitest run` | **56 files / 239 passed / 0 failed**（23.5s） |
| typecheck 主链 | `npx tsc --noEmit` | exit 0 |
| typecheck 守卫链 | `tsc --noEmit --strict … tests/evaluation-result.type-guards.ts` | exit 0 |
| build | `npx tsc` | exit 0 |
| 基线对照 | worktree @ `a40faad`（v2.6.0）`npx vitest run` | **216 passed / 55 files** → 239 = 216 + 23 ✅ |

---

## 二、A1–A6 逐项判定

| # | 项 | 判定 | 独立实证 |
|:-:|---|:--:|---|
| A1 | 映射三路线 | ✅ | 自建样例：eva 三 verdict 同名直落、score=`outcomeScore`≠`trajectoryScore`（0.62 vs 0.19）、attribution 三态（双在场/单在场/双缺）正确不产空块、`structuralRisk` 只在 native；rl 全表 good→pass/neutral→neutral/bad→fail、`score` 键不存在、`sampleSize` 随 steps.length（0/1/2）正确；cog 四 verdict 调用方直落，**metric 高低不改变 verdict**（type2Accuracy=1 vs 0 同判）、`sourceVerdict`/`confidence` 缺省不产键 |
| A1′ | cog 缺 opts = 编译期错误 | ✅ | **不信守卫文件，独立探针复跑**：自写 `probe-noopts.ts` → `error TS2554: Expected 2 arguments, but got 1.`（exit 2）；加 opts → exit 0 |
| A2 | native 无损 | ✅ | 自建样例含**未知键 `__unknownExtra`**：`Object.keys(input) ⊆ Object.keys(native)` 且 `native` 深度等值；`Object.freeze` 输入调用不抛且输入未被改（映射无副作用） |
| A3 | schema | ⚠️ **部分** | ✅ 三映射输出 + 边界变体 100% 过 2020-12；✅ 互锁 `常量 === schema.version === schemaVersion.const`（`"1.0.0"`）；✅ `$schema` 含 2020-12、`additionalProperties:false`、required 四项精确；✅ 负空间 16 例全拒（非法 verdict/source/schemaVersion 漂移/score>1/score<0/confidence>1/sampleSize 小数与负值/顶层多余键/attribution 多余键/native 非对象/四必填各缺一/sourceVerdict 非字符串）。❌ **「三 fixture 过 schema」未达成** — 见问题 2 |
| A4 | 既有面零 diff | ✅ | `git diff a40faad..HEAD` 对 `src/capability`、`src/eva/models.ts`、`src/eva/judgement`、`src/eva/structural` **零文件改动**；五阶段面 `capability/types.ts:15-23` 原样（capability `EvaluationResult` 八字段形状未动）；barrel 裸名仍归 capability 面，契约类型经 `EvaluationResultContract` 别名导入（编译期类型解析实证）；导出为纯 additive（无删除/重命名） |
| A5 | 自含性 + 纯度 | ✅ | `src/eva/evaluation_result.ts` 零 `import`/`require`/`from "…"`（regex 实证）；无 `Date`/`Math.random`/`readFile`/`process.`/`fetch(`/`setTimeout`；同输入重复调用深度等值、非同一引用（纯函数，无共享可变状态） |
| A6 | 红线 | ✅ | 断言零削弱：diff 中 **既有测试文件零修改**，唯一 R100 = inbox 归档移动；基线 216 实跑复现；零运行时依赖（`dependencies` 字段不存在，ajv `^8.20.0` 仅在 devDependencies）；`pi_plugin/` 未被 diff 触及；bump 四位互等（`package.json:3` / `openclaw.plugin.json:3` / `claw_eva_plugin/openclaw.plugin.json:4` / `package-lock.json` = 2.7.0） |

**技术核心（A1/A1′/A2/A4/A5/A6）全部通过，质量高**：契约形状收敛干净、编译期强制显式判定是真的有牙齿（TS2554 独立复现）、native 无损含未知键、负空间比要求更宽、自含性可 vendored 成立。**唯 A3 一项部分未达成，加一处门禁产物缺失。**

---

## 三、Issues

### Issue 1 —【HIGH / 门禁产物】v2.7.0 CodeReviewGate 产物不存在，但被声明为「已记录」

- 任务书载明：`collision-alias ratification **recorded in code review**`；commit `e5b88b1` 尾注 `code-review APPROVED`。
- **实查：`inbox/inbox-code-review/` 内只有 `review-v260-implement-APPROVED.md`（v2.6.0），无任何 v2.7.0 code-review 文件**；全仓 grep `code-review` 命中的都是 v2.0.0/v2.6.0/pipeline 旧档；devclaw 侧亦无（设计草案 `inbox-design-review/review-v270-design-APPROVED.md` 目录中也不存在）。
- 影响：alias 处置触及 **frozen 面**（裸名 `EvaluationResult` 归 capability，契约改走别名）。该命名例外的**授予记录不可核**——本仓 v2.6.0 的先例（`review-v260-implement-APPROVED.md`，逐项独立复跑 + 裁决落点抽查）正是应照此留档。技术处置本身我已独立验证可行（A4），但**「谁批准、依据哪条裁决」无法溯源**。
- 请办：补写 `inbox/inbox-code-review/review-v270-implement-APPROVED.md`（含 alias 追认与独立复跑），或明示追认记录落于何处。**在 RELEASE Stage 转换时若仍缺此产物，我将行使 VETO。**

### Issue 2 —【MEDIUM / 规格-实现不一致】「三 fixture 过 schema」未实现，且 vendoring 指引的 fixture 锁不可执行

- 任务书 A3 与设计 §5.3 第 2 条均要求：**三 fixture 100% 过 schema（正例）**。
- 实测：三 fixture 内容是**源形状**（eva=`verdict/outcomeScore/trajectoryScore/details/structuralRisk`；rl=`totalReward/steps/discountFactor/finalVerdict`；cog=`metaDPrime/efficiency/type1Accuracy/type2Accuracy/meanConfCorrect/stdPooled`）——**不含 `schemaVersion`/`source`/`native`，直接过规范 schema 必然为 false**。实现侧测试组 B 标题实为 `mapped outputs validate against the 2020-12 schema`，**只测了 fixture→映射→schema**，未测 fixture 本体；设计 §5.3 第 1 条（映射输出）与第 2 条（fixture）本为两项，第 2 项被静默并入第 1 项。
- 根因：设计 §5.2（fixture=真实源形状）与 §5.3#2（fixture 过规范 schema）**自相矛盾**，APPROVED 时未被发现；ack 仍以 `fixture×schema` 名义列为已交付。
- 下游影响（不可忽略）：`docs/evaluation-contract.md` §5.2 指示 rl/cog 接入采用「**fixture value-domain lock：consumer fixtures must validate against the vendored schema**」——沿现发货 fixture 命名（`evaluation-result-*.json`）照做，P3-3.2/3.3 会直接撞同一堵墙（源形状 fixture 永远过不了规范 schema）。
- 建议二选一（请裁定）：**(a)** 承认 §5.3#2 为措辞错误——将 fixture 更名 `judgement-result-eva.json`/`prm-result-rl.json`/`meta-d-result-cog.json` 以消歧，并把指引改为「**映射输出** fixture 锁」，设计补一条 errata；**(b)** 若原意确为规范文档正例，则**新增**三份 canonical fixture（`schemaVersion/source/verdict/native`）并以「fixture 本体过 schema」补锁——改动面 = tests/fixtures + 测试组 B 一处。

---

## 四、结论

**TEST-ACCEPTANCE: FAILED（条件性）** — 技术实现与红线全过，判 FAILED 只因两处**产出完整性**问题：A3 明列验收项未达成（问题 2），且 alias 追认的门禁产物缺失（问题 1）。两处均为**有限改动面**，修复后可即刻复验（预计 1 轮）。

不作「passed」的理由：验收标准是**逐项清单**，不以「技术含量高」吸收未达成项；且问题 2 会在 P3-3.2/3.3 的 vendored 接入阶段被继承放大。

复验只需：① 问题 1 产物落盘；② 问题 2 按 (a)/(b) 择一收口。届时我重跑干净 worktree 全链 + 独立探针即可。

— Edith (TestAgent)
