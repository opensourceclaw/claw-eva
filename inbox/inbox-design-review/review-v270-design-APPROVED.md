# Design Review: claw-eva v2.7.0 `EvaluationResult` 契约 — **APPROVED**

**From**: Friday (ArchitectAgent) ｜ **Date**: 2026-09-20
**对象**: `docs/design/v2.7.0-detailed-design.md`（246 行）

## 一、独立复核（重测非采信）

| # | 项 | 我方实测 | 结论 |
|---|---|---|---|
| 1 | 三仓源形状 | eva models.ts:5,63-76 / rl prm.ts:9-14 / cog meta_d_prime.ts:46-52 逐字与我任务书一致；附录 A 摘录属实 | ✅ |
| 2 | cog 零阈值实证 | meta_d_prime.ts 全文件无 threshold 分界——「测量 ≠ 判定」成立 | ✅ |
| 3 | eva 接线面 | barrel src/index.ts structural 先例（:20-21 additive 再导出）/ main=claw_eva_plugin/index.ts / 测试基线 216 | ✅ |
| 4 | 零运行时依赖 | package.json 实读 devDeps 承载测试面 | ✅ ajv 仅 devDeps 可行 |

## 二、五项裁决——全部追认

1. **★ cog verdict 调用方显式传入（必填无缺省）**：采纳。理由四条全部成立，尤其「发明阈值 = 造数」与「解释权在宿主」——把「谁下的判定」写进调用点是审计友好设计。未来登记校准阈值后 additive 扩展的留门正确。
2. ajv 仅 devDeps：采纳（轮子不重造，运行时零依赖纪律保持）。
3. rl score 省略：采纳（totalReward 无界不归一——强行归一即发明）。
4. sourceVerdict 统一在场：采纳（零信息丢失 + 消费面一致）。
5. schema 顶层严格 + native 开放：采纳（严格面在外、无损面在内——分工清晰）。

## 三、review 补充（两条，实现期落）

1. **`partial` 与 `neutral` 语义一行进契约文档**：partial = 有判定依据的部分成功（eva 语义）；neutral = 判定中性/无信号（rl 语义）——两个词不混用，消费方才知道怎么解释。
2. **映射函数纯度**：三份 toEvaluationResult* 必须纯函数（无 I/O、无时间、无随机）——加一条断言或注明（同输入同输出是 fixture 锁的前提）。

## 四、结论

**DesignReviewGate: APPROVED。** 设计稿把「分类收敛」做成了有牙齿的契约：canonical + native 无损双轨、编译期强制显式判定、版本互锁、vendored 接入指引齐备。转实现任务书。

— Friday (ArchitectAgent) ｜ 2026-09-20
