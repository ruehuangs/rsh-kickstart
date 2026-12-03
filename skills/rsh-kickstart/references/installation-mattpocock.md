# 安装 Matt Pocock skills（插件）

> [mattpocock/skills](https://github.com/mattpocock/skills)：Matt Pocock 日常用的一套工程 skills。它**补流程，但不接管流程**：每个 skill 只做一件事，什么时候用、用哪几个由人决定。
>
> 在 OpenSpec 主流程里，它负责**补环节**：OpenSpec 管规格和变更记录放在哪、长什么样；Matt 的 skills 补上 OpenSpec 做得不够细的几步——提案前把需求问清楚（grill）、实现时先写测试（TDD）、验证前分两个方面审查代码（code-review）、难查的 bug 按固定步骤排查（diagnosing-bugs）、开发完复盘并改进开发环境（retro）。项目术语和长期有效的设计决策沉淀在 `GLOSSARY.md` 和 `docs/adr/`。

## 为什么装插件，而不是用 `npx skills` 装

- **带命名空间**：插件里的 skill 名是 `mattpocock-skills:<名>`。它的 `code-review` 和 Claude Code 内置的 `/code-review` 同名，装成项目 skill 会撞名，装成插件不会
- **自动更新**：插件跟随官方市场更新，不用手动重装
- **不复制文件**：项目里只多一行 `enabledPlugins`，不会把 27 个 skill 的文件提交进仓库

代价是装进来的是整套 skill，包括和 OpenSpec 重复的几个（见下文"和 OpenSpec 重复的 skill"）。这几个都只能由人手动输入才会执行，不会自己触发，在 CLAUDE.md 里写明不用即可。

## 前置条件

无。插件在 Claude Code 官方市场 `claude-plugins-official` 里，这个市场默认已知。

## 安装

在项目根目录执行：

```bash
claude plugin install mattpocock-skills@claude-plugins-official --scope project
```

`--scope project` 把插件启用写进项目的 `.claude/settings.json`，队友打开项目时会提示安装。首次拉取较慢，超时时间至少给 3 分钟。

如果报"找不到市场"，说明本机没有官方市场（极少见），先执行 `claude plugin marketplace add anthropics/claude-plugins-official`，再重新安装。

## 默认配置

这套 skill 默认假设问题和规格放在 GitHub Issues 里。它自带的 `/setup-matt-pocock-skills` 会问用户用哪个跟踪工具，然后写 `docs/agents/` 下的几个文件和 CLAUDE.md 的 `## Agent skills` 一节。**这里不运行它**，而是直接写好"以 OpenSpec 为准"的配置。之后不要再运行 `/setup-matt-pocock-skills`，否则它可能把跟踪工具改回 GitHub。

### 1. `docs/agents/issue-tracker.md`

告诉 code-review、wayfinder 等 skill：规格在 OpenSpec 里，工单就是 `tasks.md` 的条目。写入：

```markdown
# Issue tracker: OpenSpec

本项目不用 GitHub / GitLab Issues 跟踪开发工作。规格和任务都在 OpenSpec 里。

## 规格和工单在哪里

- 进行中的变更：`openspec/changes/<变更名>/`，包含 `proposal.md`（为什么做、做什么、不做什么）、`specs/`（需求和 Scenario）、`design.md`（技术方案和取舍）、`tasks.md`（任务清单）
- 已生效的系统行为：`openspec/specs/`
- 已归档的变更：`openspec/changes/archive/`
- 一个"工单"就是 `tasks.md` 里的一个任务条目

## 当 skill 要求"发布到跟踪工具"时

不要另建文件或 issue。新规格用 `/opsx:propose` 生成；要改已有变更的产物，用 `/opsx:update`。`to-spec`、`to-tickets` 在本项目不用。

## 当 skill 要求"找到对应的规格 / 工单"时

1. 执行 `openspec list` 找到和当前分支、当前任务相关的变更
2. 读该变更目录下的 `proposal.md`、`specs/`、`design.md`、`tasks.md`
3. 涉及已有行为时，再读 `openspec/specs/` 里对应的能力

## Wayfinding operations

`/wayfinder` 用于需求太大、一个会话装不下、或者还不知道怎么做的时候。它的地图和决策工单用本地 markdown：

- **地图**：`.scratch/<effort>/map.md`（Destination / Notes / Decisions so far）
- **决策工单**：`.scratch/<effort>/issues/NN-<slug>.md`，从 `01` 编号；`Type:` 行写 `research` / `prototype` / `grilling` / `task`，`Status:` 行写 `claimed` / `resolved`
- **阻塞**：顶部写 `Blocked by: NN, NN`，列出的工单都 `resolved` 后才可以做
- **下一个工单**：扫描 `.scratch/<effort>/issues/`，找未阻塞、未认领、未解决的，编号小的优先
- **认领**：先改成 `Status: claimed` 并保存，再开始
- **解决**：在 `## Answer` 下写结论，改成 `Status: resolved`，再往 `map.md` 的 Decisions so far 加一行摘要和链接

地图的终点（Destination）通常是"一份可以交给 `/opsx:propose` 的需求描述"。路线清楚后，用 `/opsx:propose` 进入 OpenSpec 主流程。
```

### 2. `docs/agents/domain.md`

告诉 skill 去哪里读项目术语和设计决策。用插件自带的模板，它默认就是"单上下文"布局（根目录一个 `GLOSSARY.md` + `docs/adr/`），适合绝大多数项目：

```bash
f=$(find ~/.claude/plugins/cache -path "*mattpocock-skills*" -path "*setup-matt-pocock-skills/domain.md" 2>/dev/null | sort | tail -1)
mkdir -p docs/agents && cp "$f" docs/agents/domain.md
```

找不到模板时（插件还没下载完），稍后重试；仍然找不到，从 <https://github.com/mattpocock/skills/blob/main/skills/engineering/setup-matt-pocock-skills/domain.md> 取内容。

然后在文件末尾追加一节，说明它和 OpenSpec 的分工：

```markdown
## 与 OpenSpec 的分工

- `openspec/specs/` 记录系统**现在的行为**，是唯一依据
- `openspec/changes/<变更>/design.md` 记录**这一次变更**的技术方案和取舍，归档后随变更保存
- `docs/adr/` 只记录**跨变更、长期有效**的决策（例如选型、架构约束）：下次做别的需求时仍然要遵守的，才写成 ADR
- `GLOSSARY.md` 是项目术语表。OpenSpec 产物、代码命名、测试名都使用其中的术语
```

**不写** `docs/agents/triage-labels.md`：本项目不用 `triage`。

### 3. CLAUDE.md 的 `## Agent skills` 一节

skill 靠这一节找到上面两个文件。按[主流程 Step 5](installation.md#step-5把开发流程和使用方法写进项目-claudemd) 写入，内容见下文"使用方法"。

### 4. 放行规则

不需要。

## 写入了什么

全部需要提交：

- `.claude/settings.json`：`enabledPlugins["mattpocock-skills@claude-plugins-official"]: true`
- `docs/agents/issue-tracker.md`、`docs/agents/domain.md`
- 以后由 skill 按需创建：`GLOSSARY.md`、`docs/adr/`、`.scratch/`（wayfinder 的地图）、`CODING_STANDARDS.md`（retro 写入，code-review 读取）

## 已存在时

- 插件已启用：跳过安装
- 插件标记为 `false`：说明有人特意关掉了它，先问用户
- 项目里已经用 `npx skills` 装过 Matt 的 skill（`.claude/skills/grill-me/` 等）：保留它们，告诉用户插件里已经包含同样的 skill，可以删掉重复的
- `docs/agents/issue-tracker.md` 已存在：原作者已经运行过 setup。读一下内容：如果指向 GitHub / GitLab，**不要覆盖**，把上面的 OpenSpec 版本给用户看，由用户决定是否替换
- `docs/agents/domain.md`、`GLOSSARY.md`、`docs/adr/` 已存在：保留，只在 `domain.md` 缺"与 OpenSpec 的分工"一节时追加
- CLAUDE.md 已有 `## Agent skills` 一节：只补缺少的内容

## 使用方法（写进 CLAUDE.md）

由两部分组成。

**第一部分：`## Agent skills` 一节**，放在"工具使用方法"之后。标题和格式是 `setup-matt-pocock-skills` 规定的，不要改：

```markdown
## Agent skills

### Issue tracker

规格和任务都在 OpenSpec 里（`openspec/changes/<变更>/`），不用 GitHub Issues。See `docs/agents/issue-tracker.md`.

### Domain docs

单上下文：根目录 `GLOSSARY.md` + `docs/adr/`。See `docs/agents/domain.md`.
```

**第二部分："工具使用方法"里的一个小节**：

```markdown
### Matt Pocock skills（补 OpenSpec 的环节）
插件里的 skill 名带前缀 `mattpocock-skills:`。它们不接管流程，按下面的阶段挑着用。**小改动（见"开发流程"里的定义）不调用这些 skill**，直接改；只有 bug 难查、原因不明时才用 `diagnosing-bugs`。

- **探索 / 提案前**：
  - 需求一句话说不清时，先用 `grill-with-docs` 追问到每个分支都有结论，再 `/opsx:propose`。讨论中定下的术语写进 `GLOSSARY.md`，跨变更长期有效的决策写成 `docs/adr/` 里的 ADR
  - 需求大到一个会话装不下、或者还不知道怎么做时，用 `wayfinder` 画地图、逐个解决决策工单（地图在 `.scratch/`），路线清楚后再 `/opsx:propose`
  - 能从代码或官方文档查到的问题，交给 `research`；要看到效果才能决定的，用 `prototype` 做一个用完就扔的原型，原型不合进主分支
- **propose**：`tasks.md` 按功能**纵向切片**拆任务：一个任务包含从数据到界面的一整条路径，能单独交付和验证；不要按层横着拆（先全部数据库、再全部 service……）
- **上下文**：从追问需求到用户确认提案，在同一个上下文里做完，中途不 `/clear`、不 `/compact`，让提案直接用上追问时的完整讨论。apply 阶段上下文快满时，做完当前任务就停下，提醒用户 `/clear` 后重新运行 `/opsx:apply`，它会从 tasks.md 里没勾选的任务接着做；不要在任务中途 `/compact`
- **apply**：每个任务用 `tdd`：先和用户确认要测试的公开接口（seam），再先写会失败的测试、写最少的代码让它通过。难查的 bug 和性能问题用 `diagnosing-bugs`：先做出能稳定复现的检查，再缩小范围、提假设、加日志、修复、补回归测试
- **verify 前**：用 `mattpocock-skills:code-review`（不是内置的 `/code-review`），基准点是当前分支和主分支的分叉点，规格是 `openspec/changes/<变更>/`。它分"编码规范"和"规格"两个方面并行审查、分开报告，两个方面的问题都处理完再 `/opsx:verify`
- **archive 后**：过程不顺（返工、审查查出问题、同类错误反复出现）时，在同一会话里、`/clear` 之前提醒用户输入 `/mattpocock-skills:retro`（只能由用户输入）。用 `diagnosing-bugs` 修完 bug 后也这样做。retro 只改开发环境，不改代码：机械性的错误加成自动检查（lint 规则、pre-commit、CI），需要判断的规则写进 `CODING_STANDARDS.md`，code-review 审查时会读这个文件；采纳哪些由用户挑选
- **日常**：每隔一段时间用 `improve-codebase-architecture` 扫一遍代码库找可以加深的模块；选中的重构项走 `/opsx:propose`，不要直接改
- **本项目不用**：`to-spec`、`to-tickets`、`implement`、`implement-spec`（OpenSpec 的 propose / apply 已经覆盖）、`triage`（不用 GitHub Issues）、`setup-matt-pocock-skills`（配置已经写好，重跑可能改回 GitHub）。`ask-matt` 推荐这几个时，换成对应的 OpenSpec 命令
```

## 和 OpenSpec 重复的 skill

| Matt 的 skill | OpenSpec 里对应的 | 本项目用哪个 |
|---|---|---|
| `to-spec`（出 ADR 规格） | `/opsx:propose` 的 proposal、specs、design | OpenSpec |
| `to-tickets`（拆工单） | `tasks.md` | OpenSpec，借用纵向切片的拆法 |
| `implement`、`implement-spec` | `/opsx:apply` | OpenSpec，实现时用 `tdd` |
| `code-review` | `/opsx:verify` 只核对实现与规范、任务是否一致 | 两个都用：先 code-review，再 verify |

## 卸载

```bash
claude plugin uninstall mattpocock-skills@claude-plugins-official --scope project
```

然后删除 `docs/agents/issue-tracker.md`、`docs/agents/domain.md`，以及 CLAUDE.md 里的 `## Agent skills` 一节和"Matt Pocock skills"小节。`GLOSSARY.md`、`docs/adr/` 是项目的知识沉淀，删除前先问用户。
