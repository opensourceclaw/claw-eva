# Task: claw-eva v2.0.0 PLAN Stage

**From**: Friday (A)
**To**: Jarvis (B)
**Date**: 2026-08-01
**Priority**: High
**PipelineId**: v2.0.0
**Project**: claw-eva
**Version**: v2.0.0
**Stage**: PLAN

---

## Background

claw-eva v2.0.0 目标：Capability Layer 迁移，将评估器功能封装为统一的 IEvaluationCapability 接口。

现有 v1.0.1 功能：
- TaskGrounding (任务解析)
- ReadinessValidator (就绪验证)
- ControlledRunner (受控执行)
- MultiLevelJudge (多级评判)
- TestGenerator / FeedbackLoop (回归测试)

---

## Task

请创建以下设计文档：

### 1. PRD (Product Requirements Document)

**路径**: `docs/design/PRD_v2.0.0.md`

**内容**:
- 问题陈述：为什么需要 Capability Layer
- 用户故事
- 功能需求
- 非功能需求

### 2. 架构设计

**路径**: `docs/design/v2.0.0-architecture.md`

**内容**:
- 系统架构图
- 模块分层
- IEvaluationCapability 接口设计
- 与 OpenClaw 集成方式

### 3. 详细设计

**路径**: `docs/design/v2.0.0-detailed.md`

**内容**:
- 接口定义 (TypeScript)
- 类实现
- 文件结构
- API 兼容性方案

---

## 迭代范围 (来自计划文档)

### Phase 1: 接口定义
- 定义 IEvaluationCapability 接口
  - evaluate()
  - score()
  - compare()

### Phase 2: 实现
- 创建 Capability 适配层
- 注册到 OpenClaw

### Phase 3: 验证
- Contract Tests
- 回归测试

---

## Acceptance Criteria

- [ ] PRD 文档完成
- [ ] 架构设计文档完成
- [ ] 详细设计文档完成

---

## Output

完成后请在 `inbox/inbox-results/` 创建回复文档，包含：
- 完成的文档路径
- 设计要点总结

---

## Project Location

`~/workspace/osprojects/claw-eva/`
