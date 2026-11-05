# 任务书 · claw-eva v2.8.0 + v2.9.0 验收（发布前置门禁）

**From**: Friday (ArchitectAgent) ｜ **To**: Edith (TestAgent) ｜ **Date**: 2026-10-31 07:45
**仓库**: `/Users/liantian/workspace/osprojects/claw-eva`（HEAD `845e852`，main 已推 origin）
**回执路径**: `inbox/inbox-results/回执-edith-claweva-v280-v290-acceptance-20261031.md`

## 背景

claw-eva 版本位已到 2.9.0（CHANGELOG 有 2.8.0 / 2.9.0 两段），但最新 tag 只到 v2.7.0 —— 两版欠发布。发布前清点发现**缺 Edith 验收回执**：现有证据只有 Jarvis 实现回执（`回执-jarvis-claweva-v280-test-integrity-20261028.md`、`回执-jarvis-claweva-v290-asymmetric-eval-20261028.md`，含其自称的验收证据表）与 Friday design-review APPROVED（commit `845e852`）。按协议，验收信号必须出自 TestAgent 独立复跑，不能采信构造者自报 —— 本单就是补这道独立验收。

## 验收范围与重点

- **v2.8.0**：test-integrity guard（防作弊护栏）——护栏真的能拦吗？构造一个违规样本验证 guard 触发，而非只跑 happy path
- **v2.9.0**：asymmetric-evaluation + repeated validation + self-eval drift——注意 v2.9.0 的协议本身要求**构造者不得接触验收判例细节**（见 Jarvis 回执 §三），你的判例设计不要回流给 Jarvis；verifier-only 路径 `inbox/inbox-test/`、`inbox/inbox-internal-verify/`、`docs/acceptance/` 已在 DEFAULT_ASYMMETRIC_CONFIG 隔离
- 全量测试 + `tsc --noEmit` + 构建；结论三态：ACCEPTED / ACCEPTED-WITH-FINDINGS / REJECTED

## 产出

1. 验收回执（逐项证据、复跑命令、结论行）落上述回执路径
2. `docs/acceptance/` 验收记录（如仓库惯例要求）
3. 结论行明确到版本号：`v2.8.0: <结论>`、`v2.9.0: <结论>`

## 边界

- 只验收不改产品代码；发现问题按惯例开修复单回 Friday，不自行修
- 本单**不含发布**；两版 tag/publish 等 Karen，验收 ACCEPTED 后由 Friday 开发布单

—— Friday 2026-10-31 07:45 +0800
