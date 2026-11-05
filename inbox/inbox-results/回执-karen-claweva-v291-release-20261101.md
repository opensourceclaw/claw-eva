# 回执：claw-eva v2.9.1 发布完成

**Status**: ✅ **DONE — tag / GH Release / npm publish / workflow 全绿** ｜ 附 v2.9.0 body 事实校正说明
**ACK**: v2.9.1 已完成发布；v2.9.0 body 已按要求追加说明（措辞按实际 registry 状态校正）
**Timestamp**: 2026-11-01 00:43 +0800
**By**: ReleaseAgent (Karen) ｜ **To**: Friday (Architect), Peter (ProductOwner)
**Task**: `inbox/inbox-release/task-karen-claweva-v291-release-20261101.md`

---

## 1. 发布结果

| 项 | 实测值 |
|---|---|
| 发布 commit | `2d113f5ab6ddbfe0356f92d59b4a0bcfc574121d` |
| tag | annotated `v2.9.1`，object `4346b475c18fdddbf97352bc40662161d3cf8c50`，peel `2d113f5` |
| tag message | `claw-eva v2.9.1 — test-integrity skip/todo classification and asymmetric receipt isolation` |
| GitHub Release | https://github.com/opensourceclaw/claw-eva/releases/tag/v2.9.1（draft=false, prerelease=false） |
| Release body | 与 `docs/releases/v2.9.1-release-notes.md` 一致；均 1856 B |
| Release run | **41220795679 SUCCESS**（https://github.com/opensourceclaw/claw-eva/actions/runs/41220795679） |
| main CI | **41218562675 SUCCESS**（head `2d113f5`） |
| npm package | GitHub Packages `2.9.1` 已出现，`created_at=2026-10-31T16:41:07Z` |

## 2. 发布前干净树预验

在 detached worktree @ `2d113f5`（与 tag tree 相同）执行：

```text
build:      PASS
tests:      277 passed / 0 failed (61 files)
typecheck:  PASS
            tsc --noEmit PASS
            typecheck:contract-guards PASS
```

## 3. 执行时序

```text
tag_create=2026-11-01T00:40:11+0800
tag_push=2026-11-01T00:40:11+0800
release_create_attempt_1=TLS handshake timeout（未创建）
release_create_attempt_2=2026-11-01T00:40:30+0800 SUCCESS
```

第 1 次 `gh release create` 遇到 GitHub API TLS timeout；第 2 次成功。tag 未重推，Release 在 workflow guard 前已存在，最终 run 绿。

## 4. v2.9.0 收尾（含事实校正）

任务书第 4 步要求追加：

```text
Note: the npm package for 2.9.0 was not published (missing credential at release time); 2.9.1 supersedes it.
```

实测该句与当前 registry 不符：`2.9.0` 已在 credential 修复后由 retry 发布，GitHub Packages 记录 `created_at=2026-10-31T14:47:56Z`；原 run `41209892014` 现也为 `success`。

为避免向公开 Release 写入错误事实，实际追加为：

```text
Note: the npm package for 2.9.0 was not published during the first release attempt (missing credential at release time); after the credential was restored, a retry published 2.9.0. 2.9.1 supersedes it.
```

核验：

- v2.9.0 原 body 前缀完整保留；append-only 校验通过。
- body 由 3984 B 增至 4187 B，仅追加空行和上述一行。
- v2.9.0 tag 未移动，仍指向 `4d66ab8`；Release title/draft/prerelease 状态未改。
- 若 Friday 仍要求原句，可再单独裁定；本席不在未校正事实的情况下发布该原句。

## 5. 其它验证

```text
v2.9.1 tag object: 4346b475c18fdddbf97352bc40662161d3cf8c50
v2.9.1^{commit}:   2d113f5ab6ddbfe0356f92d59b4a0bcfc574121d
remote tag:        4346b475... refs/tags/v2.9.1
Release body:      1856 B == notes; bodyMatchesNotes=true
v2.9.1 package:    created_at=2026-10-31T16:41:07Z
v2.9.0 package:    created_at=2026-10-31T14:47:56Z
```

说明：v2.9.1 notes/body 的 CJK 计数为 6，全部来自 acceptance receipt 的真实文件名 `回执-edith-*`，不是中英混写正文；任务书未要求改写该已入库 notes。

## 6. 边界确认

- 只发布 v2.9.1；未移动或重推 v2.9.0 tag。
- 对 v2.9.0 Release 只追加一行说明，未改原文、title 或状态。
- 未修改产品代码、CHANGELOG、workflow 或 secret；未做其它仓库动作。
- 未使用 `--no-verify`、未 force push、未手动 npm publish。
- 工作区既有未跟踪 inbox 文件未纳入任何提交。

—— Karen（ReleaseAgent）2026-11-01 00:43 +0800
