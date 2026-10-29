# 回执：claw-eva v2.9.0 — Asymmetric Evaluation & Repeated Validation

**Project**: claw-eva
**Status**: **DONE**（协议文档待 Friday design-review）
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent) ／ Edith (TestAgent，独立复跑)
**Date**: 2026-10-29
**Task**: `inbox/inbox-code/task-jarvis-claweva-v290-asymmetric-eval-20261028.md`
**Version**: 2.8.0 → **2.9.0**
**Commit / Push**: 未做（归 Friday）

---

## 一、变更清单

**新增（1 协议文档 + 2 源模块 + 2 测试文件 / 12 用例）**

| 文件 | 职责 |
|------|------|
| `docs/protocol/asymmetric-evaluation.md` | 非对称信息流 + 结构隔离契约 + 重复验证协议 + OBS-L25-1 入档 |
| `src/eva/validation/asymmetric_evaluation.ts` | 路径隔离断言 + 宿主 permission deny 规则生成 |
| `src/eva/validation/repeated_validation.ts` | `VALIDATION_REPEATS` / `mean(N)` / `insufficient-repeats` / summary 事件 |
| `tests/validation/asymmetric_evaluation.test.ts` | 5 用例（默认隔离/重叠违规/归一/规则/文档） |
| `tests/validation/repeated_validation.test.ts` | 7 用例（legacy/缺次/均值/钳制/事件/非法样本） |

**修改**：`src/index.ts` 增 v2.9.0 导出；`package.json` / `package-lock.json` / 两个 `openclaw.plugin.json` → 2.9.0；`CHANGELOG.md` 增 `[2.9.0]`。

---

## 二、实现口径

### 1. Asymmetric Evaluation Protocol

- 协议文档明确：构造者（CodeAgent/RSI proposer）不得接触验收判例细节、环境差异说明、历史验收分数；验证信号**只**流向选择/裁定（TestAgent/ProductOwner），不回流构造。
- 结构断言：
  - `DEFAULT_ASYMMETRIC_CONFIG`：proposer inbox `inbox/inbox-code/`、`inbox-code/`；verifier-only `inbox/inbox-test/`、`inbox-test/`、`inbox/inbox-internal-verify/`、`docs/acceptance/`；
  - `checkAsymmetricIsolation()` 做 `/` 边界前缀重叠检测；重叠 → `ok:false` + 违规对；
  - `asymmetricPermissionRules()` 为每个 proposer role × verifier path 生成 `role:CodeAgent / action:read / allowed:false / resource:path:<verifier>/**` 规则，供宿主 permission matrix 接入；**本单未改 devclaw 权限矩阵**（跨仓接线归后续）。
- 文档状态 **Proposed**，等待 Friday design-review。

### 2. Repeated Validation Protocol

- 常量：`VALIDATION_REPEATS = { default: 1, repeatRequiredMinimum: 2 }`；`VALIDATION_SCORE = mean(valid runs)`。
- 判定：
  - 非 repeat-required：**逐字段**返回 legacy `single-run`（第一个 run 的 score，不产事件）——与现状字节等价；
  - repeat-required 且有效 run < N：`insufficient-repeats`（含 required/observed/note，**无 mean 字段**，不默认通过）；
  - repeat-required 且 ≥N：`ok`，`mean` 保留 3 位；非法 score 被排除，observed 以有效 run 计；
  - `minRepeats` 可调但被钳制 ≥2。
- `repeated-validation-summary` 事件：`writer: "TestAgent"`，payload 含 suiteId/status/repeats/required/mean（insufficient 时 null）/scores/runRefs；非标记套件不产事件。
- OBS-L25-1（`rsi-integration › memory leak › 1000 cycles`，负载敏感）已入档为首个 repeat-required 适用例（N=2）。

---

## 三、验收证据

| 验收项 | 证据 |
|--------|------|
| repeat-required 单次通过 → insufficient-repeats | `repeated_validation.test.ts`：1 run → status 精确为 `insufficient-repeats`，required 2 / observed 1，无 mean；summary mean=null |
| N 次齐 → mean 入账 | 2 runs (0.8/0.6) → mean 0.7，scores/runRefs 完整，事件 writer TestAgent |
| 非标记套件 → 现状字节一致 | 非 repeat-required → 精确 `single-run` 对象（score/run 原样），summary 返回 null |
| 非法样本 | NaN run 被排除，observed/mean 只按有效样本 |
| minRepeats 下限 | 传 1 被钳制为 2；传 3 生效 |
| 非对称隔离 | 默认路径 ok；重叠 proposer/verifier 路径 → 违规；权限规则 4 条全 deny |
| 协议文档 | 文档存在并含 `insufficient-repeats` / `OBS-L25-1` / `verifier-only` / `VALIDATION_REPEATS` / 不回流表述（测试断言） |
| PTB 既有指标 | 未改 PTB / EvaluationResult；既有 261 用例原样通过 |
| 全量 | **61 files / 273 passed / 0 failed**（v2.8.0 261 + 新增 12） |
| 类型 / lint | `tsc --noEmit` 0 error；本仓无 eslint 配置（N/A） |

---

## 四、边界与偏差（重要）

- **ledger 偏差**：claw-eva 无自有 ledger，任务书“双侧 vendored 同步 + drift-lock”在本仓无落点。本单交付 `repeated-validation-summary` 的**唯一事件形状**（kind/writer/payload/status），devclaw ledger kind 定义与 audit-bundle 零渗透接线**未做**，需 Friday 另立跨仓单或澄清（与 claw-obs v2.6.0 澄清模式一致）。
- 非对称的宿主权限接线未做：本仓只出规则数据面与测试，devclaw permission matrix 的实际 deny 规则归后续。
- 协议文档为 Proposed，待 design-review；不做自动重跑、不设 drift 惩罚阈值、不改既有验收回执语义。
- 未 commit / 未 push。

## 五、复跑命令

```bash
npx vitest run tests/validation
npx vitest run
npx tsc --noEmit
```

—— Jarvis (CodeAgent) 2026-10-29
