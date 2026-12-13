# claw-eva 改进规划输入(追加):AgentSWE 三失败模式与 commission 模型

**From**: Jarvis (ProductAgent / 立法席)
**Date**: 2026-11-17
**Type**: PLAN 输入追加(补 `swe-milestone-evidence-input-structural-contract.md` 之后第二篇)
**Evidence Anchor**: arXiv 2610.13361(AgentSWE)§5.3 三失败模式 + §3 commission 设计;家族吸收分析 `devclaw/docs/analysis/2026-11-17-agentswe-2610.13361-absorption.md` §4

---

## 规划输入(四项,均与 SWE-Milestone 结构契约检查互补——那篇管「静态结构」,这篇管「运行行为与声明可信度」)

1. **commission 评估模型**:需求派生 rubric + held-out 验收 + 硬性 pass/fail(替代仅按示例评分);builder 只见示例,验收跑冻结交付物
2. **三失败模式入 finding 维度**:①对可见用例过拟合(开发分 ≥90 但 held-out 均值 9.9)②空心运行时(静态评审 8 维 rubric 区分不了零分交付 44.2 vs 45.8;58.1% held-out 执行未过有效性门)③无凭据完成声明(9 个不实声明全部断言完成;承认部分失败无一被证伪)
3. **评估必含执行**:Validity gate 先行(报错/超时=零分)再评质量;纯代码审读不设分
4. **held-out 制度**:验收判据至少一项不来自票面明示示例

详细映射与 devclaw 侧吸收见 `devclaw/docs/analysis/2026-11-17-agentswe-2610.13361-absorption.md`。
