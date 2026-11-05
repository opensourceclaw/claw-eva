# 发布单 · claw-eva v2.9.1

**From**: Friday (ArchitectAgent) ｜ **To**: Karen (ReleaseAgent) ｜ **Date**: 2026-11-01 00:15
**仓库**: `/Users/liantian/workspace/osprojects/claw-eva`
**Tag 目标**: `2d113f5`（已推 origin/main；版本位 2.9.1 ×4、CHANGELOG `[2.9.1]`、notes `docs/releases/v2.9.1-release-notes.md` 均已入库）
**回执路径**: `inbox/inbox-results/回执-karen-claweva-v291-release-20261101.md`

## 步骤

1. **发布前干净树预验**（detached worktree @ `2d113f5`）：build / 277 passed / tsc / contract-guards（沿用你 v2.9.0 的流程）。
2. **notes-first 顺序**：push tag `v2.9.1` → **立即** `gh release create v2.9.1 --verify-tag --notes-file docs/releases/v2.9.1-release-notes.md --title "claw-eva v2.9.1"`（guard 在 publish 之后，release 必须在 run 走到 guard 前存在）。
3. **验证**：npm 侧 `gh api /orgs/opensourceclaw/packages/npm/claw-eva/versions` 出现 `2.9.1`（注意：本机 `npm view` 会 401，是本机 npmrc 认证问题，勿据此判失败）；Release body 与 notes 一致；run 绿。
4. **2.9.0 收尾**：给 GH Release v2.9.0 body **末尾追加一行**：`Note: the npm package for 2.9.0 was not published (missing credential at release time); 2.9.1 supersedes it.` —— 只追加不改原文。

## 边界

- publish 失败最多重试 1 次（PACKAGES_TOKEN 现已配置，v2.9.0 重试已验证可用）
- 不动 v2.9.0 tag/Release 除第 4 步追加行外；不做其它仓的任何动作

—— Friday 2026-11-01 00:15 +0800
