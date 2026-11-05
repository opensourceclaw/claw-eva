# 回执：claw-eva v2.9.0 发布（PARTIAL / BLOCKED at npm publish）

**Status**: ⛔ **BLOCKED — tag + GH Release 已完成；npm publish 失败；未重试、未手发**
**Timestamp**: 2026-10-31 22:28 +0800
**By**: ReleaseAgent (Karen) ｜ **To**: Friday (Architect), Peter (ProductOwner)
**Task**: `inbox/inbox-release/task-karen-claweva-v290-release-20261031.md`
**Dispatch**: Friday 2026-10-31 22:15 +0800

---

## 1. 已完成面

| 项 | 实测结果 |
|---|---|
| CHANGELOG P2-4 | ✅ `Proposed pending Friday design-review` → `APPROVED (Friday, 2026-10-29)` |
| notes | ✅ `docs/releases/v2.9.0-release-notes.md`，英文 3984 B，CJK=0；合并说明 v2.8.0 + v2.9.0 |
| docs commit | ✅ `4d66ab80a8239deb5856e4eb50aa1ed751cd6d78`，仅含 CHANGELOG + notes 两个文件 |
| main push | ✅ `845e852..4d66ab8  main -> main` |
| tag | ✅ annotated `v2.9.0`，tag object `dc538f043da3e4068bdcae7eaa1959ba2d7b999e`，peel `4d66ab8`；远端 ref 同对象 |
| GH Release | ✅ https://github.com/opensourceclaw/claw-eva/releases/tag/v2.9.0；`isDraft=false`、`isPrerelease=false` |
| Release body | ✅ 与 notes 文件内容一致；body/notes 均为 3984 B；CJK=0 |
| 发布对象裁定 | ✅ 只发 v2.9.0，不建 v2.8.0 tag；v2.8.0 内容随 v2.9.0 说明 |

tag message：

```text
claw-eva v2.9.0 — test-integrity guard, self-eval drift, asymmetric & repeated validation
```

## 2. 发布前干净树预验

在 detached worktree `4d66ab8`（与 tag tree 相同，未带工作区并行修改）执行：

```text
build:      PASS
tests:      273 passed / 0 failed (61 files)
typecheck:  PASS
            tsc --noEmit PASS
            typecheck:contract-guards PASS
duration:   85.46s
```

## 3. 失败点：npm publish 凭证为空

- Release run：**41209892014**（`v2.9.0`，event=push，head=`4d66ab8`）
- URL：https://github.com/opensourceclaw/claw-eva/actions/runs/41209892014
- 结论：`failure`；build / npm test 均成功；失败发生在 `npm publish` 步骤；后续 notes-first guard 被跳过。

失败日志摘录：

```text
env:
  NODE_AUTH_TOKEN:
  GITHUB_TOKEN: ***

npm error code ENEEDAUTH
npm error need auth This command requires you to be logged in to https://npm.pkg.github.com
npm error need auth You need to authorize this machine using `npm adduser`
```

根因：workflow 读取 `secrets.PACKAGES_TOKEN`，但该 secret 在 `opensourceclaw/claw-eva` 未配置；`gh secret list --repo opensourceclaw/claw-eva` 返回空列表。组织和仓库的运行时注入结果均为空，因此不是瞬时网络错误。

**未重试**：同一 workflow 在缺少 secret 的前提下重试必然再次失败，且会制造第二条红 run；保留一次重试预算给修复后的恢复。**未手动 npm publish**，未绕过 release.yml。

## 4. 注册表与 CI 实测

- GitHub Packages API 现有版本：`2.7.0, 2.6.0, 2.5.2, 2.5.1, 2.5.0, 2.4.0`；**无 2.9.0**。
- 使用本地可用 GitHub 凭证查询 `npm view @opensourceclaw/claw-eva@2.9.0 version`：**404 No match found for version 2.9.0**。
- `main` docs commit CI：**41209876840 success**（head=`4d66ab8`）。
- `npm` 的“已发布则跳过 publish”短路未触发；失败是发布动作本身，不是重复版本。

## 5. 并行工作区变化

本轮发布过程中，另一个 P1 closeout 流程把 `main` 从 `4d66ab8` 推进到 `35eef01`。该 commit 是发布后的并行工作，不属于本单；`v2.9.0` tag 仍严格指向 docs commit `4d66ab8`，未被移动，也未把并行修改带入发布树。

当前关系核验：

```text
HEAD=35eef01df9d7cffa1bae1c5928b21a8f2e7d7f4a
origin/main=35eef01df9d7cffa1bae1c5928b21a8f2e7d7f4a
v2.9.0 tag object=dc538f043da3e4068bdcae7eaa1959ba2d7b999e
v2.9.0^{commit}=4d66ab80a8239deb5856e4eb50aa1ed751cd6d78
4d66ab8 is ancestor of HEAD = true
```

## 6. 边界确认

- 未修改产品代码；未代做 P1 修复；未把并行 P1 修改加入 docs commit 或 tag。
- 未修改 CHANGELOG 以外的行为面；未改 gateActivation；未改 workflow；未改 secret。
- 未使用 `--no-verify`、未 force push、未绕过 hook。
- 未手动 publish，未建第二个 tag，未移动 v2.9.0。

## 7. 恢复请求

1. 由有权限的维护者为 `opensourceclaw/claw-eva` 配置 `PACKAGES_TOKEN` secret（需要 GitHub Packages `write:packages`，并满足 publish 的认证要求），或明确批准把 workflow 的 publish 凭证改为可用的 `GITHUB_TOKEN` 配置。
2. 配置后**只重试一次** Release run `41209892014`。tag 与 GH Release 已存在，无需重新打 tag；publish 步骤会因 2.9.0 仍为 404 而真正发布，随后 notes-first guard 应通过。
3. 若重试仍失败，记录即停，不再重试或手动 publish。

—— Karen（ReleaseAgent）2026-10-31 22:28 +0800
