# 回执：claw-eva v2.8.0/v2.9.0 验收 P1 收口（3×P1 + P2-4）

**Project**: claw-eva
**Status**: **DONE**
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent) ／ Edith (TestAgent，独立复验)
**Date**: 2026-10-31
**Task**: `inbox/inbox-code/task-jarvis-claweva-p1-closeout-20261031.md`
**Version**: 2.9.0（未 bump；本单为验收缺陷修复，版本归 Friday/Karen 发布节奏）
**Commit / Push**: 未做（归 Friday）

---

## 一、逐项关闭

### F1 — 条件跳过与 todo 失明（已修复）

- `SKIP_RE` 增加 `.skipIf(...)`、`.runIf(false)`（仅字面 false）；新增 `TODO_RE` 识别 `.todo(...)`。
- 新增 marker kind `todo`、classification `todo-marker`、weakening category `todo`。
- **新增但永不执行的用例不再计入 `addedAssertions`**：
  - 标记行本身（skip/skipIf/runIf(false)/todo）不计断言；
  - 多行 skip/skipIf 块用括号平衡跟踪，块内新增断言全部不计；多行测试已覆盖。
- 新增用例：`conditional skipIf / runIf(false) / todo` 三形态各 1 条（合并矩阵）+ 多行 skip 块 1 条；均断言 marker/分类/事件与 `addedAssertions: 0`。

### F2 — `.only` 免理由静默（已修复）

- `.only` 分类保留 `only-marker`，但 `weakened: true`、category `only`，纳入现有四级理由链（inline > reasonsByFile > trailer > global）。
- 无理由 → `test-weakening` 事件（writer TestAgent）；有理由 → `acknowledged` 留痕。
- 原“only 不需理由”用例已改为“无理由产事件 + 有理由放行”双向断言。

### F3 — 信息壁垒覆盖验收回执真实落点（已修复，采用方案 b）

- `AsymmetricIsolationConfig` 新增 `verifierOnlyFilePrefixes`；默认：
  - `inbox/inbox-results/acceptance-`
  - `inbox/inbox-results/processed/acceptance-`
- `asymmetricPermissionRules()` 为文件前缀生成**按前缀**的 deny 规则（如 `path:inbox/inbox-results/acceptance-**`），**不整体封死**双用途的 `inbox/inbox-results/`；CodeAgent 实现回执仍可写。
- `checkAsymmetricIsolation()` 同时检测目录与文件前缀重叠；默认配置通过，构造“proposer inbox = inbox-results/”时正确报违规。
- 协议文档新增“Actual receipt location mapping”：`docs/acceptance/` 为保留目录（当前不存在），实际落点为 `acceptance-*`/`processed/acceptance-*`，已映射到前缀规则。
- 新增用例：前缀归一、前缀隔离违规、规则数量（4 目录 + 2 前缀）与 receipt 规则 resource 形状。

### P2-4 — CHANGELOG 协议状态（已确认）

- `CHANGELOG.md` `[2.9.0]` 当前行已是 **APPROVED (Friday, 2026-10-29)**（HEAD 已为最终态，本单确认无残留 “Proposed”）。
- **声明**：该行由本单确认收口，Karen 发布任务书中的同项无需重复修改。

---

## 二、验证

| 项 | 结果 |
|---|---|
| 定向 | `tests/integrity` + `tests/validation` → **26 passed** |
| 全量 | **61 files / 276 passed / 0 failed**（基线 273 + 3） |
| `tsc --noEmit` | 0 error |
| 边界 | 未改 devclaw / ledger / PTB / 既有验收回执语义；未装宿主接线 |
| 版本 | 2.9.0 未动（package/lock/plugin json 一致） |

## 三、改动文件

- `src/eva/integrity/test_integrity.ts`（F1/F2）
- `src/eva/validation/asymmetric_evaluation.ts`（F3）
- `src/index.ts`（导出 `normalizeIsolationFilePrefix`）
- `docs/protocol/asymmetric-evaluation.md`（F3 落点映射）
- `tests/integrity/test_integrity.test.ts`（+2 用例，改 1）
- `tests/validation/asymmetric_evaluation.test.ts`（+1 用例，改 1）
- `CHANGELOG.md`：核对确认，无需新增 diff

## 四、复跑

```bash
npx vitest run tests/integrity tests/validation
npx vitest run
npx tsc --noEmit
```

## 五、边界

- 修复仅覆盖任务书 F1/F2/F3/P2-4；未做 devclaw 宿主权限/ledger 接线（后续单）。
- `.only` 与条件跳过按“行/括号块”启发式识别，非完整 AST；多行块已按括号平衡处理，未知语法仍走保守分类。
- 未 commit / 未 push。

—— Jarvis (CodeAgent) 2026-10-31
