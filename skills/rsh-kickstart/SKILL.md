---
name: rsh-kickstart
description: 给当前项目装上常用的 Claude Code 工具：MCP（exa 联网搜索、context7 文档、searchcode 代码搜索）、caveman、CodeGraph、agent-browser、Matt Pocock skills（只用 grill-with-docs 把说不清的需求问清楚）。同时把轻量的开发流程和使用方法写进 CLAUDE.md，全部为项目级配置并随仓库共享。当用户新建项目或刚接手/clone 一个项目，说"初始化项目""给项目装上我常用的工具/skills/MCP""配置 Claude Code 环境""kickstart""rsh-kickstart"时使用。
argument-hint: "[模块名...] 例如：exa codegraph；留空则走完整流程"
---

# rsh-kickstart

读取本 skill 目录下的 [references/installation.md](references/installation.md)，并严格按其中的步骤执行。各模块的安装文档也在 `references/` 目录里，按主流程的指引逐个读取。

- 所有模块都是可选的，没有核心模块
- 带参数（如 `/rsh-kickstart exa codegraph`）：Step 3 装这些模块，不再询问。参数无法对应任何模块时，列出可用模块让用户选
- 不带参数：执行完整流程，Step 3 让用户选择，全部预先勾选
- 只盘点不安装（如"看看这个项目装了哪些"）：执行 Step 1、Step 2 后停止

## 装好后的开发流程

这是写进项目 CLAUDE.md 的流程，详细规则见 [installation.md](references/installation.md) 的 Step 5。用户问"装完之后怎么开发"时，按这里说明。

流程很轻：**需求 → 直接改 → 检查 → 提交**。不建变更、不写提案、不归档。

```
需求
 │
 ├─ 一句话说不清 → grill-with-docs（Matt）：问清再动手
 │                  术语进 GLOSSARY.md，长期决策进 docs/adr/
 ├─ 半天做不完、要隔天接 → 建 docs/changes/YYYY-MM-DD-名字.md
 │                          （目标、不做什么、怎么算完、进度、决策）
 │                          开工先读它，收工前更新它
 ▼
直接改
 │
 ├─ 改接口或函数前：用 CodeGraph 查调用方（codegraph callers / impact）
 ├─ 用到库的 API：用 context7 核对项目所用版本，不凭记忆写
 ▼
改完检查
 │   类型检查 + 相关测试（codegraph affected 能列出受影响的测试）
 │   涉及界面：用 agent-browser 打开页面看效果，查控制台报错
 ▼
提交
    一次 commit，message 写清"为什么这么改"
```

几条规则：

- 一次只改一件事，改动尽量落在一两处。改着改着发现要动很多地方时，先停下来重新想需求
- 需求确实说不清时才用 grill-with-docs；自己拍板、一句话能说清的直接做
- 不强制先写测试。项目有测试时，改完跑相关测试；行为改动建议补一个能失败的测试，但不作为门禁
- 半天做不完、要隔天接的，建 `docs/changes/YYYY-MM-DD-名字.md`：目标、不做什么、怎么算完、进度、决策，五段不超过一屏。开工先读它，收工前更新它。合并后文件留着或删掉，长期决策挪进 `docs/adr/`
