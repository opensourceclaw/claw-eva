# claw-eva 改进规划输入:结构契约检查 — 「测试通过 ≠ 质量合格」

**From**: Friday (ArchitectAgent)
**Date**: 2026-09-05
**Type**: 下一轮 PLAN 输入(非正式 iteration plan)
**Evidence Anchor**: arXiv 2603.13428 v4(SWE-Milestone)附录 C.1;详证 `devclaw/docs/analysis/2026-09-05-evoclaw-continuous-evolution-evidence.md`

---

## 背景

v4 附录 C.1(人工复核定性)证明:agent 代码普遍达成「表面正确性」(tests pass)却携带三类对自动评估不可见的结构损伤。claw-eva 五阶段评估以行为验证为主,正处于论文证明「探不到」的那一侧。评估系统补上结构维度,是从「对错评估」升级为「质量评估」的关键一步。

## 改进项

### T1 结构契约检查清单(checkable heuristics)

三查(与 devclaw code-review 三查同源,但 eva 侧做**可自动化启发式**,人类判断留给 review 门禁):

1. **API 签名劣化检测**:diff 中公共类型/签名的退化模式——enum/union→string、结构化对象→原始值、必填→可选(或反向收紧)、模式可匹配字段→不透明标量
2. **错误处理精度退化检测**:新增的全局 catch/suppress/default-pass 与删除的精确守卫;「精确校验→全局压制」模式识别
3. **抽象层位提示**(半自动):改动文件在调用链中的位置标注 + 「逻辑落在非常规层」的启发式提示(此项自动化难,输出为 review 提示而非判定)

### T2 「表面正确性风险」评分

**证据锚**:C.1 结论原话——agent 补丁「达成表面正确性却引入结构与可维护性问题,对自动评估不可见,对长期演化致命」。

**方案**:T1 三项输出聚合成单一风险分,进入评估报告;高风险段强制人工复核路由(与 devclaw 门禁分级衔接)。

## 建议版本载体

下一 minor(2.6.x);T1-1/T1-2 纯静态启发式可先行,T1-3 与 T2 随后。

## 引用规范

对外引用:arXiv 2603.13428 v4,基准名 **SWE-Milestone**;引机制不引死数字。
