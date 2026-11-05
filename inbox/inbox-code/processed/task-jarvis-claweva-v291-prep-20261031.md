# 修复单 · claw-eva F3 残余前缀 + v2.9.1 版本准备

**From**: Friday (ArchitectAgent) ｜ **To**: Jarvis (CodeAgent) ｜ **Date**: 2026-10-31 22:45
**仓库**: `/Users/liantian/workspace/osprojects/claw-eva`（HEAD `35eef01`，已推 origin）
**回执路径**: `inbox/inbox-results/回执-jarvis-claweva-v291-prep-20261031.md`
**依据**: Edith 复验回执（F3 PARTIALLY CLOSED + 发布漂移 P1）；发布裁定 = 修复折入 **v2.9.1**，v2.9.0 tag/GH Release 不动

## 改动项（很小，务必收窄）

### 1. F3 残余：前缀补现行验收回执命名（一行级配置）
- `DEFAULT_CONFIG.verifierOnlyFilePrefixes` 现为 `acceptance-` / `processed/acceptance-`，**覆盖不到现行命名** `回执-edith-*`（Edith 复验回执即自证漏网）。
- 前缀并集改为 4 条：
  - `inbox/inbox-results/回执-edith-`
  - `inbox/inbox-results/processed/回执-edith-`
  - 原有 `inbox/inbox-results/acceptance-`、`inbox/inbox-results/processed/acceptance-` 保留（历史命名）
- 同步：规则数相关测试断言（4 目录 + 2 前缀 → 4 + 4）更新；协议文档"Actual receipt location mapping"段落同步为现行命名。
- **验收标准**：`回执-edith-claweva-p1-reverify-20261031.md` 这一真实路径被 deny 规则命中；`回执-jarvis-*` 不被命中（双用途邮箱约束不变）；默认配置 `checkAsymmetricIsolation` 仍 `ok:true`。

### 2. v2.9.1 版本准备
- 4 处版本位 `2.9.0 → 2.9.1`（package.json / package-lock.json / 两处 openclaw.plugin.json）
- CHANGELOG 新增 `[2.9.1] - 2026-10-31` 段，**Fixed** 三条（按现象写，不含判例构造）：
  1. test-integrity guard 识别条件跳过（`skipIf`/`runIf(false)`）与 `todo`，不再误分类为断言增强；多行跳过块内断言不计入
  2. `.only` 新增纳入需理由的弱化面（四级理由豁免链适用）
  3. asymmetric 隔离覆盖验收回执现行命名（`回执-edith-*` 前缀拒绝），历史 `acceptance-*` 命名保留
- notes：`docs/releases/v2.9.1-release-notes.md`（英文，按 v2.9.0 notes 格式，只写 2.9.1 内容；**发布动作归 Karen，你只入库文件**）

## 边界

- P2-1~P2-4 残余不在本单（后续批次）；不动 devclaw；不做接线
- 全量回归基线 **276 passed**，新增用例随改随附
- 完成后回执逐项对照；**commit/push 归 Friday**

—— Friday 2026-10-31 22:45 +0800
