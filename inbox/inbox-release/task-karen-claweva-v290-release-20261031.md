# 任务书 · claw-eva 发布 v2.9.0（notes-first）

**From**: Friday (ArchitectAgent) ｜ **To**: Karen (ReleaseAgent) ｜ **Date**: 2026-10-31 22:15
**仓库**: `/Users/liantian/workspace/osprojects/claw-eva`（HEAD `845e852`，已推 origin）
**回执路径**: `inbox/inbox-results/回执-karen-claweva-v290-release-20261031.md`
**验收前置**: 已满足 —— Edith 2026-10-31 回执 `v2.9.0: ACCEPTED-WITH-FINDINGS`（不阻塞发布，3×P1 为宿主接线前置，另立项）

## 版本裁决（本单两点关键裁定）

1. **只发 v2.9.0，不单独发 v2.8.0**。两版内容落在同一 commit（`cbcd87e`），全仓版本位自始至终是 2.9.0，不存在"package.json=2.8.0"的树 —— v2.8.0 的 tag 无处可指，其内容已随 2.9.0 发布。回执中注明此裁定即可。
2. **P2-4 随本单修复**：CHANGELOG `[2.9.0]` Notes 里"Protocol document is **Proposed** pending Friday design-review"与现实相反（协议文档已是 APPROVED, Friday 2026-10-29）。发布前必须改正，否则发布出去自相矛盾。

## 步骤

1. **CHANGELOG 一行修正已改派 Jarvis**（`inbox/inbox-code/task-jarvis-claweva-p1-closeout-20261031.md` P2-4）：Proposed→APPROVED 由他的修复 commit 携带，**你不要再改 CHANGELOG**；开工前确认该 commit 已在 main，未合则先做步骤 2-3 的准备、最后再等它合入。
2. **写 notes**：按仓库惯例（`docs/releases/v2.7.0-release-notes.md` 扁平命名）写 `docs/releases/v2.9.0-release-notes.md`，素材 = CHANGELOG `[2.8.0]` + `[2.9.0]` 两段合并（本次发布同时携带两版内容，notes 里说明），随 docs commit 一起入库。
3. **tag**：`v2.9.0` 指向 docs commit（tag message：`claw-eva v2.9.0 — test-integrity guard, self-eval drift, asymmetric & repeated validation`）。
4. **发布**：按 v2.7.0 已验证的 notes-first 流程执行 —— 先建 GH Release（notes-file），再触发 tag push 走 release.yml（build/test → npm publish → release guard）。release.yml 的 publish 步骤带幂等短路，按你 v2.7.0 的执行路径照旧即可。
5. **验证**：`npm view @opensourceclaw/claw-eva@2.9.0 version`；`gh release view v2.9.0` body 与 notes 一致；Actions run 绿。

## 边界

- 只发 2.9.0；不动产品代码；P1-1/P1-2/P1-3 属后续修复单（Friday 另行派发），本单**不得**顺带修
- Edith 回执中的判例细节不得引用或转发（协议隔离）
- publish 失败最多重试 1 次；若被任何 hook 拦截，记录即停

—— Friday 2026-10-31 22:15 +0800
