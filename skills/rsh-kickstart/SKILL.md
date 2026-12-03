---
name: rsh-kickstart
description: 给当前项目建立以 OpenSpec 为主的开发流程，并引入配套工具：MCP（exa 联网搜索、context7 文档、searchcode 代码搜索）、caveman、CodeGraph、agent-browser、Matt Pocock skills（补 OpenSpec 的环节：提案前追问需求、TDD、分两个方面审查代码、排查难查的 bug、开发后复盘）。同时应用默认配置，把开发流程和使用方法写进 CLAUDE.md，全部为项目级配置并随仓库共享。当用户新建项目或刚接手/clone 一个项目，说"初始化项目""给项目装上我常用的工具/skills/MCP""配置 Claude Code 环境""kickstart""rsh-kickstart"时使用。
argument-hint: "[模块名...] 例如：exa codegraph；留空则走完整流程"
---

# rsh-kickstart

读取本 skill 目录下的 [references/installation.md](references/installation.md)，并严格按其中的步骤执行。各模块的安装文档也在 `references/` 目录里，按主流程的指引逐个读取。

- OpenSpec 是核心模块，始终安装，除非用户明确说不要
- 带参数（如 `/rsh-kickstart exa codegraph`）：Step 3 装这些模块，再加上 OpenSpec，不再询问。参数无法对应任何模块时，列出可用模块让用户选
- 不带参数：执行完整流程，Step 3 让用户选择，全部预先勾选
- 只盘点不安装（如"看看这个项目装了哪些"）：执行 Step 1、Step 2 后停止

## 装好后的开发流程

这是写进项目 CLAUDE.md 的流程，详细规则见 [installation-openspec.md](references/installation-openspec.md) 的"开发流程"一节和 [installation-mattpocock.md](references/installation-mattpocock.md) 的"使用方法"一节。用户问"装完之后怎么开发"时，按这里说明。

**先判断是不是小改动**。同时满足三条：不改变规范里写明的行为（接口、数据结构、交互逻辑、配置项）、改动集中在一两处、一句话说得清。例如修 bug、样式微调、文案和错别字、补测试。小改动**直接改，不触发任何流程**：不建 OpenSpec 变更，不调用 grill、tdd、code-review，改完跑一下相关检查即可。

其余改动走标准流程（标"Matt"的步骤只在装了 mattpocock 模块时才有）：

```
需求
 │
 ├─ 小改动 ──────────────────────────────→ 直接改，跑相关检查
 │
 ▼
① 问清需求（需求说不清时才做，不写代码）
 │   · 说不清 → grill-with-docs（Matt）：术语进 GLOSSARY.md，长期决策进 docs/adr/
 │   · 大到一个会话装不下 → wayfinder（Matt）
 │   · 只想自由讨论 → /opsx:explore
 ▼
② /opsx:propose            生成 proposal / specs / design / tasks（OpenSpec）
 │   · proposal 写明不做什么
 │   · design 写清为什么这么选、各方案的取舍
 │   · tasks 按功能纵向切片，每项能单独交付
 ▼
③ 用户确认提案              确认前不写实现代码
 │   ①～③ 在同一个上下文里做完，中途不 /clear、不 /compact（Matt）
 ▼
④ /opsx:apply              按 tasks.md 逐项实现并勾选（OpenSpec）
 │   · 每项用 tdd：先写会失败的测试 → 写最少的代码让它通过（Matt）
 │   · 上下文快满时，在两项任务之间（不在任务中途）由用户 /clear，
 │     再 /opsx:apply，从没勾选的任务接着做（Matt）
 ▼
⑤ code-review              分两个方面并行审查（Matt）
 │   · 是否符合项目编码规范
 │   · 是否符合本变更的 specs / design
 ▼
⑥ /opsx:verify → /opsx:archive    验证并归档，合并进 openspec/specs/（OpenSpec）
 ▼
⑦ /mattpocock-skills:retro 在同一会话里、/clear 之前复盘（Matt）
     只改开发环境，不改代码：机械性错误加成自动检查（lint、pre-commit、CI），
     需要判断的规则写进 CODING_STANDARDS.md，由 code-review 执行
     过程不顺（返工、审查查出问题、同类错误反复出现）时必做，顺利时可跳过
```

用 `diagnosing-bugs` 修完难查的 bug 后，也在同一会话里运行 retro，看怎样能提前发现这类 bug。
