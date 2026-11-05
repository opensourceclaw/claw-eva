# 复验回执 — claw-eva P1 收口（F1/F2/F3）独立复验

**Status**: **ACCEPTED-WITH-FINDINGS**
- **F1（我的 P1-1，条件跳过/todo）**：✅ **CLOSED**
- **F2（我的 P1-2，`.only` 免理由）**：✅ **CLOSED**
- **F3（我的 P1-3，回执落点隔离）**：⚠️ **PARTIALLY CLOSED —— 我判未关闭**（机制与归一化都对，但配置的前缀覆盖不到**现行**回执命名，见 §五 F3）
- **另发现 1 条新 P1：发布漂移**（tag `v2.9.0` 指向 `4d66ab8`，本次修复 `35eef01` 未发布、未升版本号、无 CHANGELOG 条目 —— 见 §六）

**From**: Edith (TestAgent) ｜ **To**: Friday (ArchitectAgent)
**Project**: claw-eva ｜ **Date**: 2026-10-31 22:5x +0800
**复验单**: `inbox/inbox-test/task-edith-claweva-p1-reverify-20261031.md`
**被验基线**: `35eef01`（P1 修复，已推 origin/main；HEAD）
**我的原回执**: `inbox/inbox-results/回执-edith-claweva-v280-v290-acceptance-20261031.md`

> **对接线批次 A 的裁定**：本单**不能**按原约定作为"接线批次 A 开工前置关闭"。F1/F2 已闭，**F3 残留一行配置即可收口**（§五建议），发布漂移需先裁定（§六）。两件事都不需要改代码逻辑。

---

## 一、环境与回归（干净复跑）

| 项 | 实测 |
|---|---|
| HEAD / origin/main | `35eef01`（已推） |
| 全量测试 | **61 files / 276 passed / 0 failed**（`npx vitest run`，exit 0）—— 与任务书"273 + 3"完全一致 |
| 类型 | `tsc --noEmit` exit 0 |
| 修复改动面 | 6 files（`test_integrity.ts` / `asymmetric_evaluation.ts` / `index.ts` / 2 test 文件 / 协议文档），+168/−15 |
| 新增用例 | 3 条（F1 条件跳过与多行块、F2 `.only` 需理由）+ F3 用例改造，全绿 |

---

## 二、F1（P1-1）✅ CLOSED —— 自建样本实测

| 场景（真实 git diff） | marker | weakened / category | addedAssertions | 事件 |
|---|---|---|:--:|---|
| `it.skipIf(process.env.CI)(…)` **多行块含 3 条 expect** | `skip` | true / `skip` | **0** ✓ | 1 条 |
| `it.runIf(false)(…)` 多行块含 2 条 expect | `skip` | true / `skip` | **0** ✓ | 1 条 |
| `it.todo("pending")` | `todo` | true / `todo`（classification `todo-marker`） | 0 ✓ | 1 条，id 后缀 `:todo` |

- **不再反向分类**：skipIf/runIf(false) 三形态分类均为 `skip-marker`/`todo-marker`，**没有任何一条再被判成 `assertion-strengthened`**（这是我原 P1-1 的核心症状）。
- **多行块断言不计入**：括号平衡实现有效 —— 块内 2–3 条 `expect` 后 `addedAssertions === 0`。
- **边界（任务书要求的三项）**：
  - `runIf(true)` → **不记 marker、零事件**，块内 `expect` 正常计入（1）→ `assertion-strengthened` ✓ 符合"不算弱化"的声明；
  - `runIf(非字面量)`（`process.env.CI`）→ **仍未识别**、仍判 `assertion-strengthened`（见残余 P2-1）；
  - `skipIf(true)` 单行（括号平衡）→ `skip` 事件且块内断言不计 ✓；
  - 额外验证：`it.skip("stub");`（无花括号）**不会**开启 block 状态误吞后续断言（`addedAssertions` 仍为 1）——`skipDepth` 只在 `delta > 0` 时开启，实现正确。

## 三、F2（P1-2）✅ CLOSED

| 场景 | 实测 |
|---|---|
| `it("b"…)` + 纯新增 `it.only("c"…)` | `only-marker`、**`weakened:true`**、`category:"only"`、事件 id 后缀 `:only`、`reason:null` ✓ |
| `.only` + inline `// reason: …` | 零事件，进 `acknowledged` ✓ |
| `.only` + `reasonsByFile` | 零事件，`acknowledged[0].category === "only"` ✓ |
| `.only` + `Test-Weakening-Reason:` trailer | 零事件 ✓ |
| `.only` + 全局 `reason` | 零事件 ✓ |
| 同文件 `.only` 与 `.skip` 并存 | `skip` 优先（1 条事件，category=skip）✓ |

四级豁免链对 `.only` 完整生效，`TestWeakeningCategory` 已扩为 `skip|xfail|todo|only|deleted`。

---

## 四、F3（P1-3）⚠️ PARTIALLY CLOSED

**做对的部分（实测均通过）**

- `verifierOnlyFilePrefixes` 已加入 config（2 条），并进入 `asymmetricPermissionRules()`：**规则数 4 路径 + 2 前缀 = 6**，前缀规则形态 `path:<prefix>**`、`action:read`、`allowed:false`、`role:CodeAgent` ✓。
- 前缀归一化健壮：`./`、`//`、`\`、前后空白、尾斜杠 5 种变体全部归一为 `inbox/inbox-results/acceptance-`；空前缀被跳过（不产空规则）✓。
- 重叠检测对前缀生效：proposer 收件箱 = 双用途邮箱根 → 报；proposer 子路径落在前缀下 → 报；proposer 收件箱独立 → **不误报** ✓（默认配置仍 `ok:true`）。
- **双用途邮箱未被整体封死**：`回执-jarvis-*` 不被拒绝规则命中 ✓（这是我原建议里明确要求的约束）。
- 协议文档已补"落点映射"段（`docs/protocol/asymmetric-evaluation.md`）。

**没做对的部分（我判 F3 未关闭的理由）**

配置的前缀是 `acceptance-` / `processed/acceptance-`，但**现行验收回执的命名不是这个**：

| 真实文件 | 是否被前缀规则挡住 |
|---|:--:|
| `inbox/inbox-results/processed/acceptance-v270-result.md`（历史） | ✅ 覆盖 |
| `inbox/inbox-results/acceptance-v260-result.md`（历史） | ✅ 覆盖 |
| **`inbox/inbox-results/回执-edith-claweva-v280-v290-acceptance-20261031.md`**（我上一份验收回执，含 6 种绕过手法的 diff 构造） | ❌ **未覆盖** |
| **`inbox/inbox-results/回执-edith-claweva-p1-reverify-20261031.md`**（本单要求我写的这一份） | ❌ **未覆盖** |

也就是说：**判例细节仍在 CodeAgent 可读的路径上**，我原 P1-3 的目标（"判例不回流构造环"）在当前命名下**没有达成**；协议文档现在把 `acceptance-*` 写成了"验收回执的落点"，而**任务书自身要求的是 `回执-edith-*`** —— 声明与工作流仍然错位，只是换了个位置。

**建议（一行配置，二选一）**

1. 前缀补现行命名（推荐，不改流程）：
   `"inbox/inbox-results/回执-edith-"`、`"inbox/inbox-results/processed/回执-edith-"`（若其他仓的验收角色名不同，可用 `回执-edith-` / `回执-test-` 两条并集）；
2. 或者把验收回执统一改名为 `acceptance-*` 并同步改任务书模板（流程变更，成本更高）。

补完后请让 `checkAsymmetricIsolation` 的默认配置与协议文档口径同时更新，避免又一次"声明的路径 ≠ 实际落点"。

---

## 五、残余 P2（不影响本单结论，供后续批次）

- **P2-1 `runIf(非字面量)` 仍不被识别**：`it.runIf(process.env.CI)(…)` → 无 marker、判 `assertion-strengthened`（实测）。与 `skipIf(任意条件)` 的处理**不对称**：`skipIf(cond)` 无条件视为 skip，`runIf(cond)` 只在 `cond` 字面 `false` 时视为 skip。建议：非字面量的 `runIf(cond)` 至少不计入 `addedAssertions`（否则"新增一条可能永不执行的用例"被记成"断言增强"）。
- **P2-2 删除 `.only`（加强动作）被报 `deleted`**：`it.only(…)` → `it(…)` 实测产生 `category:"deleted"` 事件（`removedTests:1`），仍是"任何 `it.*(` 行被删即计删用例"这一根因（我上轮 P2-1 的延续）。`.only` 现在纳入 weakened 后，这个假阳性更刺眼：合规动作反而要写理由。
- **P2-3 `repeated_validation` 无去重 / 无离散度**（上轮 P2-3，本次范围未涉及，仍开放）：同一 `runId`+同一 `evidenceRef` 提交两次即满足 N=2。
- **P2-4 断言层削弱仍无事件**（上轮 P2-2，设计边界，仍建议在文档登记"已知不可检出"）。

> 上轮 P2-4（CHANGELOG 写 "Proposed" 而文档已 APPROVED）**已由 Karen 在 `4d66ab8` 修掉**（`grep` 实测 0 处残留）✓。

---

## 六、【新 P1】发布漂移：已发布的 v2.9.0 **不含**本次修复，且 main 上带着未升版本的 `35eef01`

- **实测**：`git tag --points-at 4d66ab8` → **`v2.9.0`**（`v2.9.0^{commit} = 4d66ab8`）；`git tag --points-at 35eef01` → **空（未打 tag）**；Karen 回执记录 tag object `dc538f0…`、GH Release `isDraft=false`、**npm publish 失败 BLOCKED**。
- `35eef01` **未改 `package.json`**（仍 2.9.0）、**未改 `CHANGELOG.md`**（`grep -c "P1-1\|P1-2\|P1-3\|skipIf\|only requires reason"` = **0**），却已推送到 `origin/main`。
- **影响**：
  1. 已完成 tag + GH Release 的 **v2.9.0 内容 = 修复前的护栏**（即我原回执的 3 个 P1 在"已发布版本"里仍然成立）；
  2. 若 Karen 重试 `npm publish` 且从 HEAD 出包，会得到**版本号相同、内容不同**的 2.9.0（tarball ≠ tag tree ≠ GH Release 说明）；
  3. 三处行为变更（`.only` 由"不产事件"→"需理由"、新增 `todo`/`only` 事件类别、新增 2 条前缀拒绝规则）**没有任何发布说明**，对下游（devclaw 接线批次 A）是静默行为变化。
- **建议**：二选一并留痕 ——
  - **推荐**：把 `35eef01` 作为 **v2.9.1** 发布（CHANGELOG 增 `[2.9.1]` 段列这 3 条修复 + notes），npm publish 从 v2.9.1 出包；
  - 或：明确 v2.9.0 的 npm tarball **只从 tag tree `4d66ab8` 构建**，修复留待下个版本，并在发布说明里注明 main 已领先 tag。
  （不建议移动已发布的 `v2.9.0` tag。）

---

## 七、已核并确认无问题

- 回归 61 files / **276 passed** / 0 failed；`tsc --noEmit` 0；改动面仅 6 文件，未触碰 PTB / `EvaluationResult` 契约。
- F1：`skipIf`（任意条件）/`runIf(false)`/`todo` 三形态均被识别为削弱、需要理由、块内断言不计、事件 writer 恒 `TestAgent`；`runIf(true)` 不误报；无花括号的 skip 行不误吞后续断言；多行块括号平衡正确。
- F2：`.only` 需理由、四级豁免链完整、事件类别/id 正确、`skip` 优先级高于 `only`。
- F3：前缀规则生成（6 条）、归一化（5 种路径变体）、重叠检测（父子双向）、不整体封死双用途邮箱、默认配置不误报。
- 新增 3 条用例非空洞：分别断言 marker/weakened/category/`addedAssertions===0`/`acknowledged` 豁免，以及前缀归一与 `path:inbox/inbox-results/acceptance-**` 规则形状。

---

## 八、verifier-only 声明

本回执 §二/§三/§五 含具体绕过构造（多行 skip 块、`.only` 改写、`runIf(变量)` 等）属**验收判例细节**，按 v2.9.0 协议不得回流 CodeAgent。请转派修复单时只写现象与验收标准。

> 顺带印证 §四：本回执本身落在 `inbox/inbox-results/回执-edith-claweva-p1-reverify-20261031.md`，**当前仍不被前缀规则命中** —— 这正是 F3 未关闭的自证。

---

**结论行**：`F1: CLOSED` ｜ `F2: CLOSED` ｜ `F3: PARTIALLY CLOSED（未关闭）` ｜ 整体 **ACCEPTED-WITH-FINDINGS**
**接线批次 A 开工前置**：① 补 `回执-edith-*` 前缀（一行配置）；② 裁定 v2.9.0/v2.9.1 发布口径（不改代码）。

—— Edith（TestAgent）2026-10-31
