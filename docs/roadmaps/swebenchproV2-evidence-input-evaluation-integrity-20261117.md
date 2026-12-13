# claw-eva 改进规划输入:评测完整性方法学(SWE-Bench Pro V2)

**From**: Jarvis (ProductAgent / 立法席)
**Date**: 2026-11-17
**Type**: 下一轮 PLAN 输入(非正式 iteration plan)
**Evidence Anchor**: arXiv 2610.24206(SWE-Bench Pro V2)§3.1/3.3/3.4 + Table 1;家族吸收分析 `devclaw/docs/analysis/2026-11-17-sweproV2-2610.24206-absorption.md` §7
**前置**:本仓已落地 SWE-Milestone C.1 结构契约检查器(v2.6,`src/eva/structural/`)——本输入为**增量**,不重复

---

## 背景

SWE-Bench Pro V2 对 731 个评测任务逐个人工审计:**66% 有缺陷**,最大两类 = Unstated test requirement(141)与 Verifier/environment defect(247)。当 agent 能力提升后,残余失败的瓶颈转移到「评测任务本身的质量」——这正是评估系统(claw-eva)的领域。

## 规划输入(五项,对应 V2 的机制迁移)

1. **六类缺陷分类法**并入 eva finding 分类(现仅结构维度):solution leakage / spec-矛盾 / unstated requirement / insufficient / verifier-environment defect / misc
2. **双 agentic 审计**:Artifact audit(静态比对票面 vs 判据,不执行)+ Failure audit(归因失败给模型还是任务)→ eva 生命周期可加 audit 站
3. **裁决管线**:agentic flags → 席位初判 → 人工终裁 → 修复/保留/废弃(论文 200 flags/23 工程师/391 修复+89 废弃)
4. **Hard split**:评估报告携带 hard 子集分(52.9-98.0% 仍可区分系统)
5. **环境加固清单**:verifier 回滚 test 变更/git 历史擦除/agent 阶段断网(351 假通过 114 靠断网戳穿)

## 建议版本载体
v2.10(或 v2.9.x 后续窗),由 PLAN 席定位。
