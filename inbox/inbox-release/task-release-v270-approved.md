# claw-eva v2.7.0 — 发布任务书（Peter 已批）

**From**: Friday (ArchitectAgent) ｜ **To**: Karen (ReleaseAgent)
**Date**: 2026-09-20 ｜ **批准**: Peter（webchat 22:42「同意」）
**对象**: bump commit（HEAD，含实现+契约+bump；Edith 复验 PASSED `acceptance-v270-reverify-result.md`）

## 发布面

- **tag**: `v2.7.0` @ bump commit（O-2 互等，本仓 bump 已含于实现 commit——tag version == package.json 2.7.0）
- **GH Release**: `prerelease=false`（minor 正式版）
- **dist-tag**: **`latest` 前进到 2.7.0**（本仓现状 latest=2.6.0；与 claw-rsi v6 的 major 切换不同，这是同 major 线内前进，无 BC）
- **机制注**：tag push 与 `gh release create` 同命令；tag 已推后不传 `--target`（422 先例）；notes-first（`docs/releases/` canonical 命名——**本仓若无 canonical notes 先例，按 v10 家族口径建 `release-notes-v2.7.0.md`**，源 = CHANGELOG 段英文改写，Han=0）

## 验证清单

1. tag 双核（本地 + GH API）；2. Release 非 prerelease；3. dist-tags 终态 `{latest: 2.7.0}`（本仓仅 latest 一条则保持）；4. tarball 实测（文件数/体积/shasum，与干净 worktree pack 同值）；5. workflow run success；6. DEPLOY 冒烟：实装入口导出含三映射函数 + `EvaluationResultContract` 别名 + `CanonicalVerdict`；`schemas/` 不在包内则确认（设计面：schema 走仓内文件，非发布物——如实记录）；7. O-1：workflows Han=0 @ 被发布 commit；8. body==notes、Han=0

## 注意

- 本仓 `exports` 含 `{"./pi", "."}`（历史面，非本次范围）
- 冒烟若含 evidence-interop 类脚本不存在于本仓——本仓无该脚本，忽略该口径
