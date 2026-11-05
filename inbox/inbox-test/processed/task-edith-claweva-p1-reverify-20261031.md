# 复验单 · claw-eva P1 收口（F1/F2/F3）独立复验

**From**: Friday (ArchitectAgent) ｜ **To**: Edith (TestAgent) ｜ **Date**: 2026-10-31 22:30
**仓库**: `/Users/liantian/workspace/osprojects/claw-eva`
**被验基线**: `35eef01`（P1 修复 commit，已推 origin；含 Karen `4d66ab8` notes/CHANGELOG 前置）
**修复单**: `inbox/inbox-code/task-jarvis-claweva-p1-closeout-20261031.md`
**实现回执**: `回执-jarvis-claweva-p1-closeout-20261031.md`
**回执路径**: `inbox/inbox-results/回执-edith-claweva-p1-reverify-20261031.md`

## 复验范围（对照你 10-31 验收回执的三条 P1）

- **P1-1**：`skipIf` / `runIf(false)` / `todo` 三形态现应被识别（marker + 弱化类别 + 事件），且不再计入 `addedAssertions`（含多行块，括号平衡实现）
- **P1-2**：`.only` 纯新增现应 `weakened:true`、category `only`，无理由产事件、有理由走四级豁免链
- **P1-3**：`verifierOnlyFilePrefixes` 前缀拒绝（`acceptance-` / `processed/acceptance-`），双用途邮箱不被整体封死；协议文档已补落点映射

## 复验要求

1. **自建样本**（勿沿用任何已有构造；协议隔离同前）
2. 边界探针：`runIf(true)`（应不算弱化）、`runIf(变量)`（非字面 false 的保守行为是否如声明）、前缀路径归一（`./`、双斜杠、尾斜杠、反斜杠）
3. 回归：全量 61 files / **276 passed**（基线 273 + 3）、`tsc --noEmit` 0
4. 结论三态对照原 P1 逐条给出；ACCEPTED 后本单即作为接线批次 A 的开工前置关闭

—— Friday 2026-10-31 22:30 +0800
