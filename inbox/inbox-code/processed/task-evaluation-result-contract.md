# claw-eva — `EvaluationResult` 规范形状定义（P3-3.1，家族评估契约收敛）

**From**: Friday (ArchitectAgent) ｜ **To**: Jarvis (CodeAgent)
**Date**: 2026-09-20 ｜ **批准链**: ETCLOVG 复审（Peter 15:16 指正范围）+ 迭代计划（`45dfe936`/`5aee4761`）+ P3 仓内收敛裁定（Peter 15:26）+ 排期批准（15:33「开始」）
**性质**: eva `minor`（additive）——eva 是家族评估契约 owner（V 层本位）

---

## 背景

家族三张评估嘴各说方言（实测形状）：
- **eva** `JudgementResult`：`verdict("pass"|"fail"|"partial")` / `outcomeScore` / `trajectoryScore` / `failureCategory?` / `failureReason?` / `details[]` / `structuralRisk?`（`src/eva/models.ts:59-71`）
- **rl** `PRMResult`：`totalReward` / `steps[]` / `discountFactor` / `finalVerdict("good"|"neutral"|"bad")`（`src/learning/prm.ts:9-14`）
- **cog** `MetaDResult`：`metaDPrime` / `efficiency` / `type1Accuracy` / `type2Accuracy` / `meanConfCorrect?` / `stdPooled?`（`src/assessment/meta_d_prime.ts:46-52`）

## 交付（claw-eva minor +0.1）

### D1 `EvaluationResult` 规范类型（`src/eva/evaluation_result.ts`）

```ts
export type CanonicalVerdict = "pass" | "fail" | "partial" | "neutral";
export const EVALUATION_RESULT_SCHEMA_VERSION = "1.0.0";

export interface EvaluationResult {
  schemaVersion: "1.0.0";
  source: "eva" | "rl" | "cog";            // 产出组件
  verdict: CanonicalVerdict;                // 规范化判定（映射表见 D2）
  sourceVerdict?: string;                   // 原始判定逐字保留（如 "good"/"bad"）
  score?: number;                           // 0..1 归一化分数（可归一化时必填；rl totalReward 不强行归一 → 走 native）
  confidence?: number;                      // 0..1（cog 校准面 / 有置信度源时）
  sampleSize?: number;
  attribution?: { category?: string; reason?: string };   // eva failureCategory/Reason 直落
  evidenceRef?: string;                     // hash 引用（reportHash: 家族风格），无则省略
  native: Record<string, unknown>;          // 原始结果逐字保留——零信息丢失（设计承重：契约可演进，native 是回溯真值）
}
```

### D2 判定映射表（写死 + 测试锁）

| 源 | 原始 | 规范 |
|---|---|---|
| eva | pass / fail / partial | 同名直落 |
| rl | good / neutral / bad | pass / neutral / fail |
| cog | （无判定） | **必无 verdict 时不允许省略——cog 映射必须显式给 `verdict`**（按 type2Accuracy 阈值或由调用方传入；设计期你定并说明理由，勿静默默认） |

### D3 映射函数（三份）

`toEvaluationResult()` 适配：eva 自身（`JudgementResult →`，结构化直落）、rl（`PRMResult →`）、cog（`MetaDResult →`）。rl/cog 的映射**放 eva 侧**（本仓内跨形状函数，零依赖——形状由测试锁固化，见 D4；rl/cog 仓后续 vendored 接入是 3.2/3.3 的事）。

### D4 JSON Schema + fixture 锁

- `schemas/evaluation-result.schema.json`（JSON Schema 2020-12）与 TS 类型互证（schema 校验 → 全部映射单测输出）
- 三份 fixture：用三仓**真实形状**构造样例（本任务书所引字段逐字），测试断言映射输出 100% 过 schema
- **version-consistency 式守卫**：`EVALUATION_RESULT_SCHEMA_VERSION` 与 schema 文件 `version` 字段互锁

### D5 文档

`docs/evaluation-contract.md`：为什么 eva 是 owner、映射表、native 保留原则、rl/cog vendored 接入指引（3.2/3.3 用：vendor 类型文件 + `EVALUATION_RESULT_SCHEMA_VERSION` 漂移锁 + fixture 值域锁，照 rc.2 autonomyLevel 先例）

## 红线

- additive only：`JudgementResult` 等既有面零改动；新增导出、不删不改
- 不引入对 rl/cog 的任何依赖（映射函数吃结构化输入，不吃它们的包）
- 全量测试 + typecheck 零削弱；设计期对 D2 cog 行的裁定**显著上报待追认**

## 验收映射（Edith 任务书预告）

映射表三条路线单测 / fixture × schema 全过 / version 互锁 / 既有面零 diff / native 无损（输入字段 ⊆ 输出 native）
