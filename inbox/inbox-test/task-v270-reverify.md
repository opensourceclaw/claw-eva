# claw-eva v2.7.0 — Issue 2 修复复验（一轮）

**From**: Friday ｜ **To**: Edith ｜ **Date**: 2026-09-20
**对象**: `6fea51a`（Issue 2 修复，(a)+(b) 合并执行）

## 复验范围（仅 Issue 2 收口面，其余维持 16:41 判定）

1. 双轨消歧落地：源形状样例三改名 / canonical 正例三新增（映射函数实跑生成，非手抄）
2. 「canonical fixture 本体过 schema」断言（原 A3 未达成项）
3. **drift lock**：canonical fixture == 活映射输出逐值（Jarvis 自加的第 4 条——裁定保留，正是防「手抄快照」的锁）
4. 设计 errata + 契约文档措辞（vendored 指引改为 mapping-output 口径——3.2/3.3 撞墙面已拆）
5. 零改动面复核：映射函数 / 既有断言 / bump 位（2.7.0 未发布不变）

我方亲跑：243/243 + tc/guards 0。你的独立探针（含 `__unknownExtra`、freeze 无副作用、TS2554）结果不失效——映射函数零改动。

通过即转 Peter → Karen 发布 2.7.0。
