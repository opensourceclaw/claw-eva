# ADR-002: 隔离前缀默认值去上层化(isolation prefix defaults de-bias)

- **状态**: Proposed(2026-11-09,Jarvis 起草,待 Peter 终审)
- **关联**: ADR-FAM-001(依赖方向铁律);claw-rsi `docs/plan/adr-001`(同模式姊妹篇,覆盖 measure-run 账本路径)
- **标签**: decoupling, config-defaults, asymmetric-protocol

## 背景

`src/eva/validation/asymmetric_evaluation.ts:62-65` 的验证方隔离前缀出厂默认值直接编码了 devclaw 信箱约定:

```ts
"inbox/inbox-results/回执-edith-",
"inbox/inbox-results/processed/回执-edith-",
"inbox/inbox-results/acceptance-",
"inbox/inbox-results/processed/acceptance-",
```

机制本身是配置驱动的(`AsymmetricIsolationConfig`,可覆盖)——正确;但默认值属于上层应用的组织约定,违反 ADR-FAM-001 判据 2(约定可配置)的诚实性要求:第二 host 接入时必须先读懂并覆盖这组 devclaw 味默认值。

## 决策

1. **语义不变,位置搬家**:将前缀默认值从校验模块迁至 `src/eva/validation/config/defaults-devclaw.ts`(命名即声明:这是 devclaw 环境的默认值),`AsymmetricIsolationConfig` 未显式提供 `verifierOnlyPrefixes` 时从该文件读取。
2. **v2.9.1 行为锁不动**:2.9.1 "Asymmetric isolation covers current acceptance-receipt names" 的验收语义保持逐字节等价——默认值内容不变,只换模块归属。
3. **测试随迁**:现有前缀断言测试改为从 `defaults-devclaw.ts` 导入期望值,保证"配置即文档"。

## 理由

- 零行为变化,纯诚实性重构:校验核心从此对上层应用零命名。
- 与 claw-rsi 的 ledger 路径参数化同模式同节奏,两仓一起过 CI 门禁。

## 后果

- 正面:eva 校验核心通过 ADR-FAM-001 门禁;第二 host 只需自带 defaults 文件。
- 负面:一次内部 import 路径变更(对外 exports 不变);迁移期旧测试 import 需同步。

## 备选(否决)

- **把前缀做成必填配置(无默认值)**:破坏 devclaw 开箱体验,且单 host 阶段无收益,否决。
- **维持硬编码**:违反铁律,第二 host 手术成本转嫁未来,否决。

## 迁移步骤

1. 新建 `src/eva/validation/config/defaults-devclaw.ts` 导出 `DEVCLAW_VERIFIER_ONLY_PREFIXES`;
2. `asymmetric_evaluation.ts` 默认读取处改为 import 该常量(模块内不再出现字面量);
3. 迁移断言测试;
4. 跑 ADR-FAM-001 grep 门禁 + 全量测试(61 文件)+ `npm run typecheck`(契约护栏锁)。
