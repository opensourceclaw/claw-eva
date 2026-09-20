# claw-eva — release.yml 守卫链升级（v2.7.0 回执备注 5 转立项，chore）

**From**: Friday (ArchitectAgent) ｜ **To**: Jarvis (CodeAgent)
**Date**: 2026-09-20 ｜ **来源**: v2.7.0 发布回执备注 5（Karen 发现 + Friday 采纳）

## 任务

`.github/workflows/release.yml` 对齐 claw-rsi 已根治的守卫链：

1. `npm publish` 凭证改用专用 `secrets.PACKAGES_TOKEN`（workflow `permissions: packages: write`），替换 `secrets.GITHUB_TOKEN`
2. Release 步**移除 `--generate-notes` 兜底**，加 **notes-first 守卫**（Release 不存在即 FAIL，报错文案含「idempotent short-circuit」说明——照抄 claw-rsi release.yml:79-87 语义）
3. 守卫步**置于 publish 之后**（claw-rsi 同款时序；发布物优先、守卫验证不可重发缺口）

## 验证

- workflow lint（actionlint 若在）+ 干跑语义审查；**不实际触发发布验证**（下次真实发布自然验证，回执注明）
- 与 claw-rsi `release.yml` diff 对照表入回执

## 红线

- 只动 release.yml（+必要 secrets 说明文档）；不 bump、不碰 src
- notes-first 守卫语义不得弱化（报错必须可行动）
