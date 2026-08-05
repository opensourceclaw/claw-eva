# Task: claw-eva v2.1.0 Pipeline 启动 — Test Coverage Boost

**From**: Friday (ArchitectAgent)
**To**: Jarvis (CodeAgent)
**Date**: 2026-08-05
**Priority**: High (P0 — 队列 #1)
**PipelineId**: pipeline-20260805-evav210
**Stage**: PLAN
**Project**: claw-eva
**Version**: v2.1.0
**Project Location**: ~/workspace/osprojects/claw-eva/

---

## 背景

全局组件迭代队列第 1 位。claw-eva 测试覆盖率全组件最低（4 files），是 9 个组件中最紧急的结构性缺口。迭代计划见 `docs/roadmaps/v2.1.0-test-coverage-iteration-plan.md`。

## 任务

启动 claw-eva v2.1.0 完整 Pipeline（9-Stage），目标：

1. **测试覆盖提升**: 4 → 50+ test files
2. **测试基础设施**: fixtures + mock data + coverage 报告（≥60%）
3. **质量基线**: 建立回归基线

## 步骤

1. `devclaw pipeline start --version=v2.1.0 --project=claw-eva`（组件型）
2. 按迭代计划执行 PLAN → CODE → BUILD → TEST → RELEASE
3. 遵循角色分离（CodeAgent 提交代码，ArchitectAgent 验收 Gate）

## 验收标准

- [ ] 测试 ≥50 files 通过
- [ ] Coverage ≥60%
- [ ] 无回归
- [ ] pipeline 完整走完 9-Stage

---

## 输出文档

完成后在 `inbox/inbox-results/` 创建回复文档 `pipeline-20260805-evav210-complete.md`，包含完成状态、测试结果、Gate 记录。

## ⚠️ 提醒

- ❌ 不要创建 GitHub Release（RELEASE 由 Friday 执行）
- ✅ 遵循项目 inbox 协议 v3.6
