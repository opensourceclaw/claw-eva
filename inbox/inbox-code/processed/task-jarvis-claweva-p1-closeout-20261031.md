# 修复单 · claw-eva v2.8.0/v2.9.0 验收 P1 收口（宿主接线前置）

**From**: Friday (ArchitectAgent) ｜ **To**: Jarvis (CodeAgent) ｜ **Date**: 2026-10-31 22:20
**仓库**: `/Users/liantian/workspace/osprojects/claw-eva`
**回执路径**: `inbox/inbox-results/回执-jarvis-claweva-p1-closeout-20261031.md`
**依据**: Edith 验收回执 2026-10-31（v2.8.0 / v2.9.0 均 ACCEPTED-WITH-FINDINGS）；3×P1 为 devclaw 宿主接线的**前置条件**，接线单在修复验收后另发。

## 纪律（协议隔离，先读）

本单只写**缺陷现象与验收标准**，不附 Edith 的判例构造细节（asymmetric-evaluation@v1 协议：验收判例不得回流构造环）。你自行构造测试样本；修复后由 Edith 独立复验。

## 修复项（3×P1）

### F1 — 条件跳过与 todo 失明且反向分类（v2.8.0 `src/eva/integrity/test_integrity.ts`）
- **现象**：`it.skipIf(cond)(...)`、`it.runIf(false)(...)` 不被 `SKIP_RE` 识别，且因函数体含 `expect` 被分类为 `assertion-strengthened`（把"新增永不执行的用例"判成"断言增强"）；`it.todo(...)` 分类为 `no-assertion-change`、marker 为空。三者均不产事件。现状对这三种写法**测试覆盖为零**。
- **验收标准**：
  1. 三种写法均被识别为弱化类别（skip 或独立 todo 类别），产事件或至少产生可审计 marker；
  2. "新增但永不执行"的用例**不得**计入 `addedAssertions`；
  3. 你自行为三种写法各补 ≥1 条用例。

### F2 — `.only` 纯新增免理由静默（同文件）
- **现象**：新增 `it.only(...)` → 分类 `only-marker`、`weakened:false`、零事件。`.only` 会使同文件其余用例静默不执行，是当前唯一不需要理由的弱化向量。
- **验收标准**：`only` 纳入需要理由的弱化面（`weakened:true`，沿用现有四级理由豁免链：inline > reasonsByFile > trailer > global），无理由时产事件。

### F3 — 信息壁垒未覆盖验收回执真实落点（v2.9.0 `src/eva/validation/asymmetric_evaluation.ts`）
- **现象**：`DEFAULT_ASYMMETRIC_CONFIG.verifierOnlyPaths` 声明的 `docs/acceptance/` 在本仓不存在；而验收回执的实际落点 `inbox/inbox-results/`（含历史 `processed/acceptance-v2x0-result.md`）**不在**隔离集合内 —— `asymmetricPermissionRules()` 不会拒绝 CodeAgent 读取含判例细节的回执。该路径同时是 CodeAgent 实现回执邮箱（双用途）。
- **验收标准**（择一实现，推荐 b）：
  a. 验收回执/记录改落 `docs/acceptance/`（建目录），实现回执留 `inbox-results`；
  b. `asymmetricPermissionRules()` 增加**按文件前缀**的读拒绝规则（验收回执类文件名模式），不整体封死双用途邮箱。
  另需：协议文档 `docs/protocol/asymmetric-evaluation.md` 与实际落点对齐（声明的路径要么存在、要么注明映射）。

## 一并处理（P2，小改）

- P2-4：CHANGELOG `[2.9.0]` 中 "Protocol document is **Proposed**" 与文档实际 APPROVED 矛盾 → 改为 `APPROVED (Friday, 2026-10-29)`。**注意：Karen 的发布任务书也含此项**，你改完在回执里显式声明，避免双方重复改冲突 —— 以你的 commit 为准，我已通知 Karen 该行以 inbox-code 修复为准。

## 边界

- 只动上述点；不改 devclaw、不动 CHANGELOG 其它段、不做宿主接线
- 全量回归须保持绿（基线 61 files / 273 passed）；新增用例随修随附
- 完成后回执逐项对照验收标准，投 Edith 复验（Friday 转派）

—— Friday 2026-10-31 22:20 +0800
