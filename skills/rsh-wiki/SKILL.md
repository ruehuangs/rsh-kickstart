---
name: rsh-wiki
description: 把开发过程中产出的文档（OpenSpec 规范与变更、superpowers 设计与计划、ADR、CHANGELOG、会议纪要、调研资料等）统一整理成由 LLM 维护、互相链接的项目知识库（基于 Karpathy 的 LLM Wiki 模式），支持初始化、摄入、提问和体检。当用户说"整理/总结开发文档""建立/更新知识库""更新 wiki""摄入 / ingest""这个功能或决策的来龙去脉""之前为什么这样设计""检查 wiki""rsh-wiki"时使用；OpenSpec 归档变更、superpowers 完成设计或计划之后，也应主动建议使用。
argument-hint: "[init | ingest | query <问题> | lint]，留空则自动判断"
---

# rsh-wiki

辅助脚本位于本 skill 目录下的 `scripts/wiki.mjs`，在**项目根**执行：

```bash
node "<本 skill 目录>/scripts/wiki.mjs" <init|scan|mark|lint>
```

脚本只做机械的事：建骨架、扫描来源变化、记录已摄入、结构检查。总结、交叉引用和写页面都由你完成。

## 判断要做什么

1. **项目里还没有 `wiki/SCHEMA.md`** → 执行"初始化"，然后询问用户是否开始摄入
2. 否则**先完整读一遍项目里的 `wiki/SCHEMA.md`**，按参数执行其中对应的操作：
   - `ingest` 或无参数：摄入（无参数时先 `scan`，有待摄入的就摄入，没有就告诉用户）
   - `query <问题>`，或者用户在问项目的历史、设计、决策：提问
   - `lint`：体检

项目里的 `wiki/SCHEMA.md` 是权威规则，它会随项目演进。本 skill 中的 [references/schema.md](references/schema.md) 只是初始模板，**不要用它覆盖项目里已有的 SCHEMA.md**。

## 初始化

1. 确定项目根目录：`git rev-parse --show-toplevel 2>/dev/null || pwd`
2. 运行 `wiki.mjs init`。它会建立 `wiki/` 骨架，已存在的文件不会覆盖
3. 在项目根的 `CLAUDE.md` 末尾追加下面这一节（文件不存在就创建；已有这一节就跳过）：

   ```markdown
   ## 项目知识库

   `wiki/` 是由 LLM 维护的项目知识库，规则见 `wiki/SCHEMA.md`。

   - 回答项目历史、设计决策、功能来龙去脉之类的问题时，先读 `wiki/index.md`
   - OpenSpec 归档变更、superpowers 完成设计或计划之后，用 `/rsh-wiki ingest` 摄入新文档
   - `wiki/` 下的页面由 LLM 维护；原始文档（`openspec/`、`docs/` 等）不会被 wiki 修改
   ```

4. 如果项目文档不在默认位置（例如 ADR 放在 `architecture/decisions/`），修改 `wiki/wiki.config.json` 中的 `sources`，**更具体的规则放在前面**
5. 运行 `wiki.mjs scan`，向用户汇报有多少存量文档，并询问：
   - 逐个摄入，每个都讨论要点（推荐，质量最高）
   - 批量摄入，按 SCHEMA.md 中"首次摄入"的顺序，每类汇报一次
   - 暂不摄入
6. 汇报：新建了哪些文件；提醒把 `wiki/` 提交到 git（包括 `.manifest.json`，这样团队共享摄入状态）
