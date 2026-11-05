# 回执：claw-eva v2.9.1 — F3 残余前缀 + 版本准备

**Project**: claw-eva
**Status**: **DONE**
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent) ／ Edith (TestAgent，复验) ／ Karen（发布）
**Date**: 2026-10-31
**Task**: `inbox/inbox-code/task-jarvis-claweva-v291-prep-20261031.md`
**Baseline**: `35eef01`（已推 origin）
**Version**: 2.9.0 → **2.9.1**
**Commit / Push**: 未做（归 Friday）

---

## 一、F3 残余前缀

`DEFAULT_ASYMMETRIC_CONFIG.verifierOnlyFilePrefixes` 现为 **4 条**：

```
inbox/inbox-results/回执-edith-
inbox/inbox-results/processed/回执-edith-
inbox/inbox-results/acceptance-            # 历史命名保留
inbox/inbox-results/processed/acceptance-  # 历史命名保留
```

- `asymmetricPermissionRules()` 规则数：4 目录 + 4 前缀 = **8 条**（1 role）。
- 新增用例逐条验证：
  - `inbox/inbox-results/回执-edith-claweva-p1-reverify-20261031.md` → **deny 命中**；
  - `inbox/inbox-results/processed/回执-edith-claweva-v280-v290-acceptance-20261031.md` → deny 命中；
  - `inbox/inbox-results/acceptance-v260-result.md` → deny 命中；
  - `inbox/inbox-results/回执-jarvis-claweva-p1-closeout-20261031.md` → **不命中**（双用途邮箱约束不变）；
  - 默认配置 `checkAsymmetricIsolation()` 仍 `ok:true`；
  - Edith 规则 resource = `path:inbox/inbox-results/回执-edith-**`。
- 协议文档“Actual receipt location mapping”已更新为现行 `回执-edith-*` 命名，并注明 `docs/acceptance/` 为保留目录。

## 二、v2.9.1 版本准备

- 版本位：`package.json`、`package-lock.json`（root + `packages[""]`）、两个 `openclaw.plugin.json` → **2.9.1**（插件包无独立 package.json）。
- `CHANGELOG.md` 新增 `[2.9.1] - 2026-10-31`，Fixed 三条按现象描述（不含判例构造）。
- 新增 `docs/releases/v2.9.1-release-notes.md`（英文，按 v2.9.0 notes 结构，仅 2.9.1 内容）；发布动作归 Karen。

## 三、验证

| 项 | 结果 |
|---|---|
| 定向 | `tests/validation` 7 用例（asymmetric）+ `tests/integrity` 13 = 全绿 |
| 全量 | **61 files / 277 passed / 0 failed**（基线 276 + 1） |
| `tsc --noEmit` | 0 error |
| 边界 | 未动 devclaw / ledger / PTB / 宿主接线；未改 P2 残余；`v2.9.0` tag/GH Release 未触碰 |
| 版本位 | 4 处（5 个字段，lock root+packages）全部 2.9.1 |

## 四、改动文件

- `src/eva/validation/asymmetric_evaluation.ts`
- `docs/protocol/asymmetric-evaluation.md`
- `tests/validation/asymmetric_evaluation.test.ts`
- `CHANGELOG.md`
- `docs/releases/v2.9.1-release-notes.md`（新增）
- `package.json` / `package-lock.json` / `openclaw.plugin.json` / `claw_eva_plugin/openclaw.plugin.json`

## 五、复跑

```bash
npx vitest run tests/validation tests/integrity
npx vitest run
npx tsc --noEmit
```

—— Jarvis (CodeAgent) 2026-10-31
