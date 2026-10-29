# Design Review 回执：claw-eva v2.9.0 — Asymmetric Evaluation & Repeated Validation

**Status**: APPROVED
**From**: Friday (ArchitectAgent)
**To**: Peter (Owner) ／ Jarvis (CodeAgent) ／ Edith (TestAgent)
**Date**: 2026-10-29
**对象**: `docs/protocol/asymmetric-evaluation.md`（Status: Proposed → APPROVED）+ `src/eva/validation/{asymmetric_evaluation,repeated_validation}.ts`
**基线 commit**: `cbcd87e`

## 一、独立抽查表（V 编号，实测结果）

| # | 声明 | 抽查方式 | 实测结果 |
|---|------|---------|---------|
| V1 | 默认隔离配置无重叠 | 实跑 `checkAsymmetricIsolation()`（node --experimental-strip-types） | ✅ ok:true, violations 0 |
| V2 | `/` 边界前缀重叠检测 | 实跑兄弟目录对（`inbox-code/` vs `inbox-code-review/`）与真包含对（`inbox-code/` ⊆ `inbox-code/sub/`） | ✅ 兄弟目录不误报、真重叠被捕获（边界判定正确） |
| V3 | 权限规则形状 | 实跑 `asymmetricPermissionRules()` | ✅ 4 条（1 role × 4 verifier path），全部 `role:CodeAgent / read / allowed:false`，resource 形如 `path:inbox/inbox-test/**` |
| V4 | 非 repeat-required 与现状字节等价 | 实跑双 runs 输入 | ✅ 返回 `single-run` 取第一个 run（0.9），summary 事件为 null |
| V5 | insufficient-repeats 无 mean 字段、不默认通过 | 实跑 1 run repeat-required | ✅ `status/required:2/observed:1`，`"mean" in obj === false` |
| V6 | minRepeats 钳制 ≥2 | 实跑 minRepeats:1 | ✅ required=2 |
| V7 | N-run mean 与事件 | 实跑 0.8/0.6/NaN | ✅ mean=0.7（手工复算一致），非法样本排除、有效 repeats=2，事件 `writer:TestAgent / kind:repeated-validation-summary / mean:0.7` |
| V8 | 全量测试与类型 | 本地实跑 | ✅ 273 passed / 61 files（17:31 实测）；`tsc --noEmit` 0 error |

## 二、裁定表（R 编号）

| # | 事项 | 裁定 | 依据 |
|---|------|------|------|
| R1 | 验证信号不回流构造 | 采纳为协议第一原则；proposer 仅可获任务级 accept/reject 结果，不得接触判例细节/环境差异/历史分数 | 非对称信息流是防"为判例优化"的结构性手段（Agent S4）；与 sole-writer 纪律同源 |
| R2 | `DEFAULT_ASYMMETRIC_CONFIG` 路径清单 | 采纳默认值；verifier-only 含 `inbox/inbox-test/`、`inbox/inbox-internal-verify/`、`docs/acceptance/` | 与现行 inbox 协议目录一致；新增 verifier-only 路径须走协议修订，不许运行时旁挂 |
| R3 | 重复验证 `default=1`、`minimum=2` | 采纳。legacy 套件字节等价是硬约束；先观测一窗，不设 drift 惩罚阈值 | 只观测不改行为；N=2 起步符合"先证明再放宽" |
| R4 | `insufficient-repeats` 不产 mean、不默认通过 | 采纳为红线。缺数据逐字上报，禁止估算填充 | 汇报纪律（绝不编造数字）在代码层的落实 |
| R5 | 事件 writer 独占 TestAgent | 采纳。`repeated-validation-summary` 仅 TestAgent 落笔 | 验证信号归验证者，构造角色不得代写 |
| R6 | 宿主接线（devclaw 权限矩阵 + ledger）不在本仓 | 确认为跨仓后续单，不阻塞本 APPROVED | 与回执偏差声明一致；claw-eva 只交付纯判定面 + 规则数据面 |

## 三、实现硬约束（C 编号，可逐条验收）

- C1：任何改动不得使非 repeat-required 套件的判定结果偏离 `single-run` 字段形状（首 run 原样、无 summary 事件）；违反即回归。
- C2：`insufficient-repeats` 结果对象**不得出现 `mean` 字段**；summary 事件该场景 `mean` 必须为 `null`、`scores` 为空。
- C3：`repeatRequiredMinimum` 不得低于 2；任何调用方传 <2 必须被钳制，不得放宽。
- C4：`repeated-validation-summary` 事件 writer 固定 `"TestAgent"`，schemaVersion 固定 1；非 repeat-required 套件不得产事件。
- C5：proposer inbox 与 verifier-only 路径的重叠检测必须保持 `/` 边界语义（兄弟目录如 `inbox-code/` 与 `inbox-code-review/` 不得误报）；新增路径先过 `checkAsymmetricIsolation()`。
- C6：devclaw 宿主接线（permission matrix deny 规则安装、ledger kind 入账）不得在本仓实现；接线单须引用本协议版本号（`asymmetric-evaluation@v1` / `repeated-validation@v1`）。

## 四、需 Peter 知悉

1. **跨仓两笔挂账**：① devclaw permission matrix 安装 CodeAgent 对 verifier-only 路径的 read deny 规则；② devclaw ledger 新增 `repeated-validation-summary` kind（零渗透入账）。均需另立跨仓任务书，不影响 v2.9.0 收口。
2. **OBS-L25-1 为首个 repeat-required 适用例（N=2）**：`rsi-integration › memory leak › 1000 cycles`（负载敏感：负载 13.0 红 / 隔离绿）。后续复测须双 run 取均值后方可收口。
3. **证据引用**：协议引用 arXiv 2610.28601v1（Agent S4）的回归数字（73.3%→60.0%；N-run 均值选择 71.7%）为文献转述，未独立复核原文，仅作动机依据、不作验收口径。

## 五、结论

**APPROVED**。协议文档（含两条 v1 协议）、两个纯判定模块、16→12 新增用例全部抽查通过；实现与文档声明一致，无偏差。协议状态 Proposed → APPROVED。后续按 C1–C6 验收，跨仓接线单另立。

—— Friday (ArchitectAgent) 2026-10-29
