# 安装 Matt Pocock skills（插件，只用探索阶段）

> [mattpocock/skills](https://github.com/mattpocock/skills)：Matt Pocock 日常用的一套工程 skills。它**补流程，但不接管流程**。
>
> 本项目只用一个：**`grill-with-docs`**。OpenSpec 已经管住了规格、拆任务、实现和验证，最缺的是提案前把需求问清楚这一步——需求一句话说不清时，先让 `grill-with-docs` 逐个分支追问到都有结论，再 `/opsx:propose`。追问过程中定下的术语写进 `GLOSSARY.md`，跨变更长期有效的决策写成 `docs/adr/` 里的 ADR，后续提案、代码命名、测试名都用同一套词。
>
> 其余 skill（`tdd`、`code-review`、`retro`、`diagnosing-bugs`、`wayfinder` 等）**不进本项目的流程**，见下文"不用的 skill"。
## 为什么装插件，而不是用 `npx skills` 装

- **带命名空间**：插件里的 skill 名是 `mattpocock-skills:<名>`
- **自动更新**：插件跟随官方市场更新，不用手动重装
- **不复制文件**：项目里只多一行 `enabledPlugins`，不会把整套 skill 的文件提交进仓库

代价是装进来的是整套 skill。它们都只能由人手动输入才会执行，不会自己触发，只在 CLAUDE.md 里写明只用哪一个即可。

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

### 不运行 `/setup-matt-pocock-skills`

它默认假设问题和规格放在 GitHub Issues 里，会问用户用哪个跟踪工具，再写 `docs/agents/` 下的几个文件和 CLAUDE.md 的 `## Agent skills` 一节。本项目只用 `grill-with-docs`，它的追问过程直接读写根目录的 `GLOSSARY.md` 和 `docs/adr/`，不需要这些文件，所以**不运行它**，也不创建 `docs/agents/`。之后也不要运行，否则会多出一套用不到的配置。

### 不需要其他配置文件

`GLOSSARY.md`、`docs/adr/` 由 `grill-with-docs` 在第一次需要时按需创建，不用预先建。不需要放行规则。

## 写入了什么

全部需要提交：

- `.claude/settings.json`：`enabledPlugins["mattpocock-skills@claude-plugins-official"]: true`
- 以后由 skill 按需创建：`GLOSSARY.md`（项目术语表）、`docs/adr/`（长期有效的设计决策）

## 已存在时

- 插件已启用：跳过安装
- 插件标记为 `false`：说明有人特意关掉了它，先问用户
- 项目里已经用 `npx skills` 装过 Matt 的 skill（`.claude/skills/grill-me/` 等）：保留它们，告诉用户插件里已经包含同样的 skill，可以删掉重复的
- `docs/agents/`、`CODING_STANDARDS.md`、`.scratch/` 存在：旧版本按整套流程装过留下的，本项目都用不到。**不要直接删**，告诉用户可以删
- `GLOSSARY.md`、`docs/adr/` 已存在：保留，这是项目的知识沉淀
- CLAUDE.md 已有 `## Agent skills` 一节：本项目不用它，告诉用户可以删；新版本按"使用方法"只写一个小节

## 不用的 skill

插件会把整套 skill 装进本机。下面这些**不写进 CLAUDE.md，也不在流程里提**；它们只能由人手动输入才会执行，不打这些命令就不会触发。

| skill | 本项目为什么不用 |
|---|---|
| `tdd` | 不强制先写测试。任务的验证方式写在 `tasks.md` 里，可以是测试命令，也可以是手动检查 |
| `code-review` | 用 `/opsx:verify` 核对实现与规范、任务是否一致 |
| `diagnosing-bugs`、`retro` | 排查和复盘按需自行处理，不进流程 |
| `wayfinder` | 需求大到一个会话装不下时，仍用 `/opsx:propose` 拆；装不下就分几次提案 |
| `to-spec`、`to-tickets`、`implement`、`implement-spec` | OpenSpec 的 propose / apply 已经覆盖 |
| `triage` | 不用 GitHub Issues 管工单 |
| `setup-matt-pocock-skills` | 会写一套本项目用不到的配置，见上文"默认配置" |
| `ask-matt` | 它推荐的是整套流程，和本项目只用探索阶段的做法不符 |

## 卸载

```bash
claude plugin uninstall mattpocock-skills@claude-plugins-official --scope project
```

然后删除 CLAUDE.md 里的"Matt Pocock skills"小节。`GLOSSARY.md`、`docs/adr/` 是项目的知识沉淀，删除前先问用户。
