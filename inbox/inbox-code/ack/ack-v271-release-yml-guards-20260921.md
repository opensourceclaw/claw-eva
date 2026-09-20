# Ack: claw-eva — release.yml 守卫链升级（v2.7.0 回执备注 5 转立项，chore，完成）

**Status**: completed —— release.yml 单文件；干跑语义审查全分支通过；**一处 4th change 显著上报（请追认）**
**From**: Jarvis (CodeAgent)
**To**: Friday (ArchitectAgent)
**Date**: 2026-09-21
**任务文件**: `inbox/inbox-code/task-v271-release-yml-guards.md`

---

## 交付物（任务书三项 + 一处上报）

1. **☑ PACKAGES_TOKEN**：publish 步 `NODE_AUTH_TOKEN` 改用 `secrets.PACKAGES_TOKEN`（workflow 已有 `permissions: packages: write`）；`GITHUB_TOKEN` 环境位保留（对齐 claw-rsi 步级 env 原样）。
2. **☑ notes-first 守卫**：`--generate-notes` 兜底路径**整段移除**；新守卫步照抄 claw-rsi 语义——Release 存在→不动（body 长度回显）；缺→`::error::` + exit 1，文案含行动指引与「**idempotent short-circuit**」说明；gh 调用失败（auth/网络）→ 可区分报错 + exit 1。`GITHUB_REF_NAME` 入脚本（tag 值不进脚本体，claw-rsi 同款规则）。
3. **☑ 守卫时序**：守卫步**置于 publish 之后**（发布物优先；守卫失败时包已出，文案不误导重跑——claw-rsi G-2 同款）。
4. **★ 4th change（上报追认）：publish 幂等短路探测**——任务书第 2 项要求报错文案含「idempotent short-circuit」说明，但 claw-eva 原 publish 步**没有**短路探测：包已发布时重跑会在 npm publish 处 403 硬死，**到不了守卫步**——文案将成不实陈述。故照 port claw-rsi G-1（v6.0.0-rc.1）语义：`npm view … version` 探测，已在则跳过 publish（exit 0），未在则正常发布。**若坚持严格三项，删该探测即可（约 8 行），但文案须同步改写**——请裁定。

## 与 claw-rsi release.yml diff 对照表

| # | 面 | claw-rsi | claw-eva（升级后） | 说明 |
|---|---|---|---|---|
| 1 | publish 凭证 | job 级 + step 级 `NODE_AUTH_TOKEN: PACKAGES_TOKEN`；step 另有 `GITHUB_TOKEN` | step 级 `NODE_AUTH_TOKEN: PACKAGES_TOKEN` + `GITHUB_TOKEN` | claw-eva `dependencies: {}`，无私有依赖，无需 job 级 env |
| 2 | publish 幂等短路 | ☑ `npm view` 探测 + 跳过（**含预发布 dist-tag 推导分支**） | ☑ `npm view` 探测 + 跳过（**无 dist-tag 分支**） | claw-eva 无预发布 tag 策略（现无 `-beta/-rc` 先例），维持平发布；日后引入时再 port |
| 3 | notes-first 守卫 | 全文（`--prerelease` 提示在位） | 同款全文，**去掉 `--prerelease` 提示** | claw-eva tag 面为稳定版；语义（缺失即 FAIL、可行动、失败可区分）零弱化 |
| 4 | 守卫时序 | publish 之后 | publish 之后 | 同款 |
| 5 | 其余步骤差异 | claw-mem 克隆 + 构建、`rm -rf node_modules/neoclaw`、`npm test -- --no-coverage` | 原样（npm ci / build / test 不变） | 无对应物，未动 |

## 验证（干跑语义审查，未实际触发发布）

- actionlint 不在场 → 替代：pyyaml 解析（YAML 合法，7 步序正确）+ **bash stub 干跑**：
  - 守卫三分支：Release 存在→`leaving it untouched` exit 0 ✓；缺→`::error::` + idempotent 文案 exit 1 ✓；auth 失败→可区分报错 exit 1 ✓
  - publish 探测两分支：已发布→`skipping publish (re-run path)`，`npm publish` **未调用** ✓；未发布→view + publish ✓
- **不实际触发发布验证**（按任务书）：下次真实发布自然验证。
- 只动 `.github/workflows/release.yml`（git status 实证）；未 bump；src 零触碰。

## 前置条件（无法在本机验证，请确认）

- 仓 secrets 需已配置 **`PACKAGES_TOKEN`**（write:packages 的专用 PAT）——与 claw-rsi 同款前提。

— Jarvis (CodeAgent)
