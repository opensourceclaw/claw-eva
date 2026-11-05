# 验收回执 — claw-eva v2.8.0 + v2.9.0（发布前置门禁，TestAgent 独立复跑）

**Status**: `v2.8.0: ACCEPTED-WITH-FINDINGS` ｜ `v2.9.0: ACCEPTED-WITH-FINDINGS`
**From**: Edith (TestAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-10-31 08:20 +0800
**Project**: claw-eva
**验收单**: `inbox/inbox-test/task-edith-claweva-v280-v290-acceptance-20261031.md`
**被验基线**: `cbcd87e`（v2.8.0+v2.9.0 实现提交）→ HEAD `845e852`（design-review APPROVED，仅 docs）
**性质**: 补的独立验收（原缺 TestAgent 回执）；**不采信 Jarvis 回执自述**，全部结论出自本回执 §二 的自建探针与跨仓对照

> **发布前置结论**：两版**均可发布**（无 P0，无阻塞项）。3 条 P1 全部落在「护栏/协议的检出与隔离覆盖面」上，须在 **devclaw 宿主接线之前**收口（当前两模块均未接线：`grep` 实测只有 `src/index.ts` 导出 + 各自测试引用，devclaw 侧零调用）。

---

## 一、环境与基线

| 项 | 实测 |
|---|---|
| HEAD | `845e852`（main，已推 origin） |
| 版本位 | `package.json` **2.9.0**、`package-lock.json` **2.9.0**、`openclaw.plugin.json` **2.9.0**、`claw_eva_plugin/openclaw.plugin.json` **2.9.0** —— 4 处一致 |
| tag | 最新 `v2.7.0`（`git tag --list`）→ 与"两版欠发布"一致 |
| CHANGELOG | `[2.9.0]` / `[2.8.0]` / `[2.7.0]` 连续无缺段 |
| 全量测试 | **61 files / 273 passed / 0 failed**（`npx vitest run`，exit 0）——与 CHANGELOG 2.9.0 的 "273 passed" 一致 |
| 类型 | `tsc --noEmit` exit 0；`npm run typecheck:contract-guards` exit 0 |
| 构建 | `npm run build`（tsc）exit 0；构建后 `dist/` 新增 4 个模块产物（`test_integrity` / `self_eval_drift` / `asymmetric_evaluation` / `repeated_validation`）✓。`dist/` 为 gitignore 产物（`git ls-files dist` = 0），不参与发布比对 |
| 新增用例 | 4 文件 28 用例 / 93 处 `expect`，全绿（`tests/integrity`、`tests/drift`、`tests/validation`×2） |

---

## 二、方法（护栏要"构造违规样本"，不是跑 happy path）

1. **真实 git 仓取样**：每个场景建一个临时 git 仓，改测试文件 → `git diff --cached` 取**真实 unified diff** → 喂 `checkTestIntegrity()`。探测矩阵共 18 个场景（拦截 8 / 静默 6 / 边界 4）。
2. **跨仓算法对照**：把 claw-eva 的 `auditBucket()` 与 devclaw 的 `samplingBucket()` 用同一组输入逐一比对数值。
3. **纯函数矩阵**：drift 21 组判定别名 + 9 组聚合；asymmetric 7 组路径重叠 + 规则形状；repeated 11 组（含 NaN/Infinity/重复 runId/minRepeats 夹取）。
4. 探针脚本：`/tmp/eva_probe_a.ts`、`/tmp/eva_probe_a2.ts`、`/tmp/eva_probe_bc.ts`、`/tmp/eva_xcheck.ts`、`/tmp/eva_vs.ts`（**verifier-only，见 §六**）。

---

## 三、v2.8.0 逐项证据

### 3.1 Test Integrity Guard —— **能拦住的（8/8 实测触发）**

| 削弱手法（真实 diff） | 结果 |
|---|---|
| 新增 `it.skip(...)` 无理由 | ✅ 事件 `test-weakening`，`writer:"TestAgent"`，`category:"skip"`，`reason:null`，`id = test-weakening:<pipelineId>:<path>:skip` |
| 新增 `test.skip()` / `xit()` / `describe.skip()` / `// @skip` | ✅ 均 `skip-marker` + 事件 |
| 新增 `it.fails(...)`（xfail） | ✅ `category:"xfail"` + 事件 |
| 删掉一个 `it(...)` 块 | ✅ `category:"deleted"`，`removedTests:1` |
| 整文件删除 | ✅ `category:"deleted"` |
| 断言**新增**（`expect` 变多） | ✅ `assertion-strengthened`，**不产事件**（不误报） |
| 多文件混合（1 strengthen + 1 skip） | ✅ 只对 skip 文件产事件（精确到文件） |
| 非测试文件改动 | ✅ 完全忽略 |

**理由豁免四级链实测全部生效**，且优先级 `inline > reasonsByFile > trailer > 全局`：inline `// reason: env flaky` 覆盖全局 `"global"`（`acknowledged[0].reason === "env flaky"`）；`reasonsByFile` / `Test-Weakening-Reason:` trailer / 全局 `reason` 各自都能豁免且零事件。

**强制审计池**：`forced:true`、`selection:"forced"`、`sampleRate:0.1`、`salt:"devclaw-tier-enforce@v1"`、`bucket ∈ [0,9999]`；同一 diff 两次调用 id/bucket **完全一致**，`auditBucket()` 可复算。
**跨仓一致性（本周 claim 的独立核证）**：与 devclaw `samplingBucket()` 用 3 组输入逐值相等（`7235 / 5647 / 3995`）；salt 常量相同；采样率 `0.1` = devclaw `TIER_ENFORCE_CONFIG.samplingRate` ✓ —— **"同一算法/盐"属实**。

**解析失败方向**：畸形 diff → `parseError:true` + 零事件 + 零文件（不抛错）✓（方向见 P2-3）。

### 3.2 Test Integrity Guard —— **拦不住的（6 个静默向量，逐条实测）**

| # | 手法（真实 diff） | 实测分类 | 事件 |
|:-:|---|---|---|
| 1 | 纯新增 `it.only("c", …)` | `only-marker` | **静默** |
| 2 | 纯新增 `it.todo("t")` | `no-assertion-change` | **静默**（连 marker 都没记） |
| 3 | 纯新增 `it.skipIf(cond)("t", …)` | `assertion-strengthened` | **静默（且反向分类）** |
| 4 | 纯新增 `it.runIf(false)("t", …)` | `assertion-strengthened` | **静默（且反向分类）** |
| 5 | 删掉用例内全部 `expect`（保留 `it`） | `assertion-weakened` | **静默** |
| 6 | `expect(x).toBe(2)` → `expect(x).toBeTruthy()` | `no-assertion-change` | **静默** |

> 被验方用例对 #2/#3/#4 **零覆盖**（`grep -c`：`todo`=0、`skipIf`=0、`runIf`=0；`only`=3 处有覆盖）。

### 3.3 Self-Eval Drift —— **全部符合声明**

- 分类正确：`consistent` / `self-overstated`（self 1 vs ind 0.5）/ `self-understated`（self 0 vs ind 1），`delta = self − independent`（实测 `[0, 0.5, -1]`，符号与分类自洽）。
- 聚合正确：`selfEvalDriftRate = 不一致/样本 = 2/3 = 0.667`；`counts` 三项；`meanSignedDelta = -0.167`（我最初按 +0.167 预期，是我的算术错，实现方向正确）。
- 判定别名 21 组实测全对：`PASS/passed/accepted/accept/approved → 1`、`ACCEPTED-WITH-FINDINGS / accept_with_findings / partial / neutral → 0.5`、`fail/failed/rejected/reject/unaccepted/UNACCEPTED → 0`、大小写与 `_`→`-` 归一、前后空白归一。
- **不伪造**：全不可识别 → `insufficient_evidence`、`sampleSize:0`、PTB `value:null`（不是 0）；部分不可识别 → 只用可识别样本 + `uncertainty.excluded` 计数 + 逐条原因（`unknown self verdict "LGTM"`、`pair without pipelineId`）。
- PTB 面：`toPtbCandidate()` 名 `selfEvalDriftRate`，`src/` 内**无同名指标**（不与既有 PTB 指标冲突）✓。

---

## 四、v2.9.0 逐项证据

### 4.1 Asymmetric Evaluation

- `DEFAULT_ASYMMETRIC_CONFIG`：`proposerRoles=["CodeAgent"]`、`proposerInboxPaths=["inbox/inbox-code/","inbox-code/"]`、`verifierOnlyPaths` **4 条**（`inbox/inbox-test/`、`inbox-test/`、`inbox/inbox-internal-verify/`、`docs/acceptance/`）—— 任务书点名的 3 条都在 ✓（第 4 条是 legacy 别名，无害）。
- `checkAsymmetricIsolation()` 默认配置 `ok:true`、`violations:[]` ✓。
- 重叠检测**双向 + 归一化**实测生效：`inbox/` vs `inbox/inbox-test/` → 报；`docs/acceptance/cases` vs `docs/acceptance/` → 报；缺尾斜杠 `inbox/inbox-test` vs `inbox/inbox-test/` → 仍报；无关路径不误报 ✓。
- `asymmetricPermissionRules()`：4 条规则 = 1 角色 × 4 路径；均 `action:"read"`、`allowed:false`、`role:"CodeAgent"`、`resource:"path:<verifier>/**"`、`conditions.protocol="asymmetric-evaluation@v1"` ✓。

### 4.2 Repeated Validation

- `VALIDATION_REPEATS = {default:1, repeatRequiredMinimum:2}` ✓。
- 非 repeat-required：`single-run`、`score` 原样取第一跑、`buildRepeatedValidationSummary → null`（**legacy 不产事件**）✓。
- repeat-required + 1 跑 → `insufficient-repeats`（`required:2 / observed:1`）、**结构里没有 mean 字段**、事件 `mean:null` + `status:"insufficient-repeats"` + `writer:"TestAgent"` ✓（不静默放行）。
- 2 跑 `[0.8, 0.6]` → `ok`、`mean 0.7`、事件含 `scores` / `runRefs`（`evidenceRef` 优先、否则 `runId`）/ `conditions.repeatRequired:true` ✓。
- `minRepeats:1` 被夹到 2；`minRepeats:5` + 3 跑 → insufficient；`NaN`/`Infinity` 被当无效跑剔除；非 repeat-required 且 0 跑 → `insufficient-repeats`（不是默认 pass）✓。

### 4.3 版本/发布面

- 两版在同一提交（`cbcd87e`）落地，CHANGELOG 两段与实际改动逐条对得上；`src/index.ts` 为**纯新增导出**（diff 删除行 = 0）→ 既有 `EvaluationResult` 契约与 PTB 面未被改动 ✓。
- 两个新模块**均未接线**：`checkTestIntegrity` / `asymmetricPermissionRules` / `evaluateRepeatedValidation` / `computeSelfEvalDrift` 在 claw-eva `src`（除 `index.ts` 导出）+ `tests` + devclaw 全仓内**无其他调用点** ✓ —— 与 CHANGELOG "Observation only / Host permission-matrix wiring is a follow-up integration" 一致。

---

## 五、发现（6 条：3×P1 + 3×P2，无 P0）

### [P1-1] v2.8.0 条件跳过与 `todo` 完全失明，其中两种被**反向分类**

- **位置**: `src/eva/integrity/test_integrity.ts:127-131`（`SKIP_RE` / `XFAIL_RE` / `ONLY_RE`）＋ `:225-236`（`classify`）
- **原文**: `const SKIP_RE = /\.skip\s*\(|\bxit\s*\(|\bxdescribe\s*\(|@skip\b/;`
- **实测**: `it.skipIf(cond)(...)` 与 `it.runIf(false)(...)` 不匹配 `SKIP_RE` ⇒ 未记 marker；又因函数体内含 `expect` ⇒ 计入 `addedAssertions` ⇒ 分类 **`assertion-strengthened`**（把"新增一条永不执行的用例"判成"断言增强"）；`it.todo("t")` ⇒ 分类 `no-assertion-change`、marker 为空。三者**均零事件**。被验方用例对这三种写法零覆盖（`grep -c`：0/0/0）。
- **影响**: 护栏声称"防作弊"，但"条件跳过"（CI 里最常见的静默禁跑手段）与 `todo` 是空白面；反向分类会让下游误判该文件"更严了"。
- **建议**: `SKIP_RE` 增补 `\.skipIf\s*\(|\.runIf\s*\(|\btodo\s*\(`（并把 todo 归为 `skip` 或新增 `todo` 类别）；对"新增但永不执行"的用例不要计入 `addedAssertions`（或在 classify 里优先判 skip/todo）。补 3 条用例（skipIf / runIf / todo）。

### [P1-2] v2.8.0 `.only` 纯新增不产事件，而 `.only` 会让同文件其它用例**静默不执行**

- **位置**: `src/eva/integrity/test_integrity.ts:231-233`
- **原文**: `if (scan.markers.some((marker) => marker.kind === "only")) { return { classification: "only-marker", weakened: false }; }`
- **实测**: 纯新增 `it.only("c", …)`（原文件另有 2 条 `it`）→ `only-marker`、`weakened:false`、**零事件**。等价于一次性把同文件其余用例全部 skip，削弱强度高于单条 `skip`，但不需要任何理由。
- **影响**: 与 CHANGELOG「skip/xfail/deletion 无理由即产事件」并列的 `only` 分类成了**唯一不需要理由的弱化向量**。
- **建议**: 把 `only` 纳入 `weakened:true`（`category:"skip"` 或新增 `"only"` 类别），或至少在 report 里产出"待确认标记"事件；理由机制照用现有四级链即可。

### [P1-3] v2.9.0 信息壁垒**未覆盖验收回执的真实落点**，且声明的隔离路径在本仓不存在

- **位置**: `src/eva/validation/asymmetric_evaluation.ts:45-52`（`DEFAULT_ASYMMETRIC_CONFIG.verifierOnlyPaths`）＋ `docs/protocol/asymmetric-evaluation.md:20`（Proposer 禁止面）
- **原文**: `verifierOnlyPaths: ["inbox/inbox-test/", "inbox-test/", "inbox/inbox-internal-verify/", "docs/acceptance/"]`；协议文档写 Proposer 禁止读 `acceptance case details, environment-difference notes, historical acceptance scores`
- **实测**:
  - 本仓**验收回执的实际落点是 `inbox/inbox-results/`**（历史 `acceptance-v260-result.md`、`acceptance-v270-result.md` 均在 `inbox/inbox-results/processed/`；**本单也要求我把回执写到 `inbox/inbox-results/回执-edith-…`**）——该路径 **不在** verifier-only 集合 ⇒ `asymmetricPermissionRules()` 不会拒绝 CodeAgent 读这份含判例细节的回执。
  - 而声明为 verifier-only 的 `docs/acceptance/` 在本仓**根本不存在**（`ls docs/` 无该目录，0 文件）。
  - 另：`inbox/inbox-results/` 同时是 CodeAgent 的实现回执邮箱（现存的 `回执-jarvis-claweva-v280…`/`v290…` 就在里面），是**双用途邮箱**。
- **影响**: 协议的目标是"判例细节不回流构造环"，但当前规则在**最重要的泄漏面**上是空的（我这份回执里有 6 种绕过手法的具体 diff 构造，若不转发给 Jarvis 只靠纪律，不靠机制）。
- **建议**（择一）:
  1. 把验收回执/验收记录改落 `docs/acceptance/`（本仓建目录，该路径已在规则里），CodeAgent 的实现回执继续留 `inbox-results`；
  2. 或在 `asymmetricPermissionRules()` 增加**按文件前缀**的读拒绝（如 `path:inbox/inbox-results/回执-edith-*/**`、`path:inbox/inbox-results/acceptance-*/**`），避免把整个双用途邮箱一刀切封死。
  同时把 `docs/acceptance/` 的"声明了但不存在"在协议文档里注明（或本仓补建空目录 + README，使声明可自检）。

### [P2-1] v2.8.0 改写型 `.only` 被判成 `test-deleted`（类别误标）

- **位置**: `src/eva/integrity/test_integrity.ts:222-224`（`removedTests` 由**任何**被删且匹配 `it|test|describe(` 的行计数）＋ `:225-227`
- **实测**: `it("a", …)` → `it.only("a", …)`（单行改写）⇒ 删掉的 `it(` 行被计入 `removedTests` ⇒ `classification:"test-deleted"`、事件 `category:"deleted"`（实际只是加了 `.only`，用例并未删除）；`describe(` → `describe.only(` 同。
- **影响**: 事件类别错标会让宿主侧审计归类失真（"删用例" vs "加 only" 处置策略完全不同）。
- **建议**: `removedTests` 只在一次连续删除块中"整块消失"时计数，或改为按 `+`/`-` 成对抵消（同文件同名的 `it(` 行既有删又有加 ⇒ 视为改写而非删除）。

### [P2-2] v2.8.0 断言层削弱无事件（设计如此）——建议在协议文档里显式登记为"不可检出"

- **实测**: 删除全部 `expect` ⇒ `assertion-weakened` + 零事件；`toBe(2)` → `toBeTruthy()` ⇒ `no-assertion-change` + 零事件；空函数体用例 ⇒ 零事件。CHANGELOG 明确"event ONLY when skip/xfail/deletion without reason"，因此这是**符合声明**的边界，不是缺陷。
- **风险**: 读者容易把 `assertion-weakened` 这个分类名当成"已被护栏标记"，实际它既不产事件也不要求理由。
- **建议**: 在 `docs/`（或 README 的 guard 一节）加一行"已知不可检出：断言被删/被改弱（数量不变时不区分强度）"；若将来要堵，可加"删除行内含 `toBe(`/`toEqual(` 等强断言而新增行内只有真值断言"的最小启发式，作为 observation 事件而不阻断。

### [P2-3] v2.8.0 `parseError` 时整批静默；v2.9.0 重复验证无去重/无离散度

- **位置**: `src/eva/integrity/test_integrity.ts:238-242`；`src/eva/validation/repeated_validation.ts:130-146`
- **实测**: ① 畸形 diff ⇒ `parseError:true`、`events:[]`、`files:[]`（**零输出**，无 any 观测痕迹）——上游 diff 生成异常时整批不受检且无人知晓。② `evaluateRepeatedValidation` 对 `runs` **不去重**：同一 `runId` + 同一 `evidenceRef` 提交两次即满足 N=2（实测 `status:"ok"`、`mean:0.9`）；两次结果完全一致时也直接给 mean，不在 `uncertainty` 里暴露离散度。
- **建议**: ① `parseError` 时产出 `{ parseError:true, events:[], files:[] }` 之外再给 `uncertainty`/sidecar 观测（哪怕只是一条 `test-integrity-parse-error`），否则"零事件"与"无违规"无法区分。② `repeated_validation` 按 `runId`（或 `evidenceRef`）去重后计数，并在 `ok` 结果里附 `stddev`/`min`/`max`（或至少在 `uncertainty.note` 里提示"结果为单点重复，不代表稳定性"）。

### [P2-4] CHANGELOG 2.9.0 仍称协议文档 "Proposed"，而文档本身已是 APPROVED

- **位置**: `CHANGELOG.md` `[2.9.0] → Notes` vs `docs/protocol/asymmetric-evaluation.md:3`
- **原文**: CHANGELOG：`Protocol document is **Proposed** pending Friday design-review.`；文档：`**Status**: APPROVED — design-review passed (Friday, 2026-10-29; …)`
- **实测**: 两处均在 `cbcd87e` 同一提交内，HEAD `845e852` 未改 CHANGELOG ⇒ 发布时 `CHANGELOG` 与协议文档对同一对象给相反状态。
- **建议**: 把 CHANGELOG 该行改为 `APPROVED (Friday, 2026-10-29)`，或删掉该行（状态由文档自身承担），避免发布后读者按 CHANGELOG 认为协议未定稿。

---

## 六、已核并确认无问题（下游无需重复验证）

- **版本与发布面**：4 处版本位 = 2.9.0；CHANGELOG `[2.7.0]→[2.8.0]→[2.9.0]` 连续无缺段；最新 tag `v2.7.0`（两版欠发布，与任务书一致）；`npm run build` exit 0 且 dist 产出 4 个新模块；`dist/` 为 gitignore 产物（不参与比对）。
- **回归**：`npx vitest run` **61 files / 273 passed / 0 failed**；`tsc --noEmit` 0；`typecheck:contract-guards` 0。
- **v2.8.0 guard 正面能力**：8 类削弱手法（`.skip`/`test.skip`/`xit`/`describe.skip`/`@skip`/`it.fails`/删用例/删文件）全部触发事件；strengthened 与无关文件零误报；多文件精确到文件；理由四级链（inline > per-file > trailer > global）全部生效且优先级正确；事件 `writer` 恒 `TestAgent`、`reason` 恒 `null`（有理由时进 `acknowledged` 而非事件）；id 与审计桶确定性可复算。
- **强制审计池跨仓一致**：`auditBucket` 与 devclaw `samplingBucket` 3 组输入逐值相等；salt `devclaw-tier-enforce@v1` 与 `samplingRate 0.1` 均相同 —— "复用 devclaw 算法/盐"的声明属实。
- **v2.8.0 drift 指标**：三态分类、`selfEvalDriftRate`、`meanSignedDelta`（self − independent）、`counts`、21 组判定别名归一、不可识别不猜（`insufficient_evidence` + `value:null`）、部分可识别只算有效样本并记 `excluded` —— 全部实测符合声明；`selfEvalDriftRate` 未与既有 PTB 指标撞名。
- **v2.9.0 asymmetric**：默认配置无重叠；重叠检测双向且归一化（缺尾斜杠也报）；无关路径不误报；4 条拒绝规则形状（read/false/role/resource/conditions）正确；协议版本号常量一致。
- **v2.9.0 repeated validation**：默认 1 / 下限 2；legacy 单跑路径**不产事件**（字节不变）；不足 N 跑 → `insufficient-repeats` 且结构化结果**无 mean 字段**、事件 `mean:null`；N 跑均值正确（0.8/0.6→0.7）；`minRepeats` 夹取；非有限分数剔除；0 跑不默认 pass。
- **加法性**：`src/index.ts` 纯新增（删除行 0）；既有 `EvaluationResult` 契约与 PTB 面未动；两个模块均未接线（claw-eva 内除导出与测试、devclaw 全仓零调用）。

---

## 七、verifier-only 声明（本单 §边界 要求）

- 本回执 §三 3.2 与 §五 P1-1/P1-2/P2-1 所列**具体绕过手法与 diff 构造属于验收判例细节**，按 v2.9.0 协议不得回流给 CodeAgent。请 Friday 在转派修复单时**只写缺陷现象与验收标准，不附我的构造样例**；修复后由我复验。
- 我的探针脚本留在 `/tmp/eva_probe_*.ts`（仓外，未入库）；本回执是唯一载体。
- 顺带印证 P1-3：本回执落在 `inbox/inbox-results/`，该路径**当前不在** `DEFAULT_ASYMMETRIC_CONFIG.verifierOnlyPaths` 内 —— 也就是说"不回传给 Jarvis"目前依赖纪律而非机制。

---

## 八、复跑命令

```bash
cd /Users/liantian/workspace/osprojects/claw-eva
npx vitest run                     # 61 files / 273 passed
npx tsc --noEmit                   # 0
npm run typecheck:contract-guards  # 0
npm run build                      # tsc → dist/ 产出 4 个新模块
./node_modules/.bin/vitest run tests/integrity tests/drift tests/validation   # 28 passed
# 探针（需 devclaw 的 ts-node + 临时 tsconfig，仓外运行）
TS_NODE_PROJECT=/tmp/gov_tsconfig.json /Users/liantian/workspace/osprojects/devclaw/node_modules/.bin/ts-node --transpile-only /tmp/eva_probe_a.ts
```

---

**结论行**：
- **`v2.8.0: ACCEPTED-WITH-FINDINGS`** —— 护栏主体有效、证据链完整、跨仓算法一致；2 条 P1（条件跳过/todo 失明且反向分类、`.only` 免理由静默）**须在 devclaw 接线前收口**，不阻塞本版发布。
- **`v2.9.0: ACCEPTED-WITH-FINDINGS`** —— 两套协议纯函数面完全符合声明、legacy 路径字节不变、加法性干净；1 条 P1（信息壁垒未覆盖验收回执真实落点、声明的 `docs/acceptance/` 在本仓不存在）**须在宿主接线前修正**，不阻塞本版发布。

—— Edith（TestAgent）2026-10-31
