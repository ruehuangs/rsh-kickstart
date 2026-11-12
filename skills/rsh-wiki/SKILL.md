---
name: rsh-wiki
description: 把开发过程中产出的文档（OpenSpec 规范与变更、superpowers 设计与计划、ADR、会议纪要、调研资料等）统一放到 wiki/raw/，由子代理自动摄入，整理成由 LLM 维护、互相链接的项目知识库（基于 Karpathy 的 LLM Wiki 模式）。支持初始化、摄入、提问、体检。当用户说"整理/总结开发文档""建立/更新知识库""更新 wiki""摄入 / ingest""这个功能或决策的来龙去脉""之前为什么这样设计""检查 wiki""rsh-wiki"时使用。
argument-hint: "[init | ingest | query <问题> | lint]，留空则自动判断"
---

# rsh-wiki

## 判断要做什么

1. **项目里还没有 `wiki/SCHEMA.md`** → 执行下面的"初始化"
2. 否则**先完整读一遍项目里的 `wiki/SCHEMA.md`**，按参数执行其中对应的操作：
   - `ingest`：交给 `wiki-ingester` 子代理在后台处理（批量）。用户说要"一个一个过""边看边讨论"时，才在主会话里按 SCHEMA.md 逐个手动摄入
   - 无参数：先 `node .claude/hooks/rsh-wiki.mjs scan`，有待摄入的就按 `ingest` 处理，没有就告诉用户
   - `query <问题>`，或者用户在问项目的历史、设计、决策：提问
   - `lint`：体检
3. 项目里有 `wiki/` 但缺少 `.claude/hooks/rsh-wiki.mjs`、`.claude/agents/wiki-ingester.md` 或 Stop hook（老版本初始化的项目、被删除过）：重新执行初始化第 2 步补齐。它不会覆盖已有内容；项目里的脚本副本会更新到当前版本

项目里的 `wiki/SCHEMA.md` 是权威规则，它会随项目演进。本 skill 中的 [references/schema.md](references/schema.md) 只是初始模板，**不要用它覆盖项目里已有的 SCHEMA.md**。

## 初始化

1. 确定项目根目录：`git rev-parse --show-toplevel 2>/dev/null || pwd`

2. 用**本 skill 目录下**的脚本执行初始化（项目里的副本不支持 init）：

   ```bash
   node "<本 skill 目录>/scripts/wiki.mjs" init
   ```

   它会建立以下内容，已存在的不会覆盖：
   - `wiki/` 骨架：`SCHEMA.md`、`index.md`、`log.md`、`overview.md`、各类页面目录、`raw/` 下的各个类别目录、`wiki.config.json`、`.manifest.json`
   - `.claude/hooks/rsh-wiki.mjs`：脚本副本，hook 和子代理都用它，队友不装本 skill 也能用
   - `.claude/agents/wiki-ingester.md`：负责摄入的子代理
   - `.claude/settings.json`：追加 Stop hook，并放行子代理要做的事（`Edit(/wiki/**)`、`Bash(node .claude/hooks/rsh-wiki.mjs *)`、`Agent(wiki-ingester)`），与已有配置合并。已在 deny / ask 里的规则不会覆盖，脚本会提示
   - `.claude/settings.json`：`plansDirectory` 设为 `wiki/raw/claude-plans`，让 plan 模式的计划进入 wiki。已经设成别的目录时不改动，脚本会提示，转告用户
   - `.gitignore`：追加 `wiki/.hook-state.json`

   老项目重新 init 时，如果 `wiki.config.json` 缺少新版的默认来源规则，脚本会列出来但不自动添加。把列表给用户看，同意后加进 `sources`，放在通用 `raw` 规则之前

3. 在项目根的 `CLAUDE.md` 末尾追加下面这一节（文件不存在就创建；已有这一节就只补缺少的内容）：

   ```markdown
   ## 项目知识库与文档存放

   `wiki/` 是由 LLM 维护的项目知识库，规则见 `wiki/SCHEMA.md`。

   **开发过程中产出的文档一律放到 `wiki/raw/<类别>/` 下**，这条规则优先于各工具的默认位置。文件名用 `YYYY-MM-DD-<主题>.md`：

   | 文档 | 位置 |
   |---|---|
   | superpowers 设计（brainstorming） | `wiki/raw/superpowers/specs/` |
   | superpowers 计划（writing-plans） | `wiki/raw/superpowers/plans/` |
   | plan 模式的计划 | `wiki/raw/claude-plans/`（由 `plansDirectory` 设置自动写入） |
   | ADR | `wiki/raw/adr/<编号>-<名称>.md` |
   | 需求、PRD、用户故事 | `wiki/raw/requirements/` |
   | 技术方案、架构说明、数据模型 | `wiki/raw/design/` |
   | 接口文档、协议 | `wiki/raw/api/` |
   | 会议纪要、讨论记录 | `wiki/raw/meetings/` |
   | 调研、技术选型、exa / searchcode / context7 查到的结论 | `wiki/raw/research/` |
   | 问题排查、事故复盘、性能分析 | `wiki/raw/investigations/` |
   | 代码审查、验收、测试报告、agent-browser 验证记录 | `wiki/raw/reviews/` |
   | 发布说明、上线记录 | `wiki/raw/releases/` |
   | 外部文章、第三方资料 | `wiki/raw/references/` |
   | 放不进以上类别的 | `wiki/raw/notes/` |
   | OpenSpec | 保持在 `openspec/`，不要移动（CLI 依赖这个目录） |

   - 用户让你"写一份调研 / 复盘 / 方案 / 纪要……"时，按上表放；用户指定了别的位置则以用户为准
   - 做完一次有结论的调研、排查或验证，即使用户没要求，也简短地写一份到对应目录，结论才不会只留在聊天记录里

   - `wiki/raw/` 里的文档写好后就不再修改；有新内容就写一份新文档
   - 摄入是自动的：每轮结束时 Stop hook 会检查新文档，提示时在后台启动 `wiki-ingester` 子代理处理。不要自己摄入，也不要等它完成
   - 回答项目历史、设计决策、功能来龙去脉之类的问题时，先读 `wiki/index.md`
   - `wiki/` 下除 `raw/` 以外的页面都由 LLM 维护
   ```

4. **迁移旧文档**：如果项目里已有 `docs/superpowers/`、`docs/plans/`、`docs/adr/`、`docs/decisions/`，列出来，问用户是否用 `git mv` 移到 `wiki/raw/` 对应目录。不迁移也可以，旧位置照常会被摄入。迁移前先检查有没有别的文件引用这些路径；有的话告诉用户，由用户决定

5. 如果项目文档还放在其他位置（例如 `architecture/decisions/`），修改 `wiki/wiki.config.json` 中的 `sources`，**更具体的规则放在前面**

6. 运行 `node .claude/hooks/rsh-wiki.mjs scan`，向用户汇报存量文档的数量，并询问：
   - 现在交给子代理在后台批量摄入（推荐）
   - 在主会话里逐个摄入，每个都讨论要点（最细致，但占用当前会话）
   - 暂不摄入：此后 hook 仍会提醒一次，届时忽略即可；要彻底关掉，把 `autoIngest` 设为 `false`

7. 汇报：
   - 新建了哪些文件
   - 提醒把 `wiki/`、`.claude/hooks/rsh-wiki.mjs`、`.claude/agents/wiki-ingester.md`、`.claude/settings.json`、`.gitignore`、`CLAUDE.md` 提交到 git。`.manifest.json` 也要提交，这样团队共享摄入状态
   - **需要重启 Claude Code 会话**，子代理和 hook 才会生效
