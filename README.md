# rsh-kickstart

一个注释详尽、按需取用的 [Claude Code](https://code.claude.com/docs) **项目级**配置起点：新建或接手项目时，一条指令把你日常用的 MCP 和 skills 引入项目，并随仓库共享给团队。

> 灵感来源： [kickstart.nvim](https://github.com/nvim-lua/kickstart.nvim) 启发。

---

## 目录

- [设计理念](#设计理念)
- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [模块](#模块)
- [接手已有项目](#接手已有项目)
- [队友 clone 后要做什么](#队友-clone-后要做什么)
- [如何让它为你所用](#如何让它为你所用)
- [rsh-wiki：开发文档知识库](#rsh-wiki开发文档知识库)

---

## 设计理念

装在 `~/.claude/` 下的东西只存在于你这台电脑。换台机器、队友 clone 仓库，全都没有。

**以 OpenSpec 为开发主流程**：每个项目都会装上 [OpenSpec](https://github.com/Fission-AI/OpenSpec)，按"探索 → 提案 → 确认 → 实现 → 验证 → 归档"推进开发。其他工具都挂在这条流程的各个阶段上：提案时用 CodeGraph 查影响范围，设计时用 context7 核对 API，验证时用 agent-browser 在浏览器里检查。

**rsh-kickstart 只做项目级安装**：

- 所有东西写进项目目录（`.mcp.json`、`.claude/`、`openspec/`、`CLAUDE.md`），提交到 git 后，团队共享同一套环境
- 不只是装上：顺带写好**默认配置**，并把**使用方法**写进 `CLAUDE.md`，Claude 装完就知道怎么用
- 每个模块一份短小的安装文档，写清楚**装了什么、写到哪、为什么这样装**
- 安装文档写给 Claude 读：让 Claude 照文档执行，而不是你手敲命令
- 接手已有项目时**只补不覆盖**：已存在的配置会先盘点、合并，冲突交给你决定
- 所有命令都在 Windows + Git Bash 下实测过，踩过的坑写在了各模块文档里

---

## 快速开始

**方式一：斜杠命令**（推荐）

先把 skill 装到全局，让任何项目里都能用 `/rsh-kickstart`（同时会装上 [`/rsh-wiki`](#rsh-wiki开发文档知识库)）：

```bash
npx skills add ruehuangs/rsh-kickstart -g -a claude-code -y
```

以后更新也是同一条命令。之后在任意项目里：

```
/rsh-kickstart                    # 完整流程：盘点现状 → 选择模块 → 安装和默认配置 → 把使用方法写进 CLAUDE.md
/rsh-kickstart exa codegraph      # 装指定模块（OpenSpec 始终会装）
```

也可以直接说"给这个项目装上我常用的工具"，Claude 会自动触发。

**方式二：粘贴指令**（无需任何准备）

在项目目录下启动 Claude Code，粘贴：

```
阅读安装指南并照做：https://raw.githubusercontent.com/ruehuangs/rsh-kickstart/main/skills/rsh-kickstart/references/installation.md
```

---

## 项目结构

```
rsh-kickstart/
├── README.md
├── skills/rsh-kickstart/                  ← npx skills add 安装的就是 skills/ 下的各个目录
│   ├── SKILL.md                           ← /rsh-kickstart 入口，本身不会被装进项目
│   └── references/
│       ├── installation.md                ← 主流程：盘点 → 选模块 → 安装 → CLAUDE.md → 汇报
│       ├── installation-mcp.md            ← exa / context7 / searchcode
│       ├── installation-caveman.md        ← 压缩回复，省 token
│       ├── installation-openspec.md       ← 核心：OpenSpec 开发主流程
│       ├── installation-codegraph.md      ← 代码知识图谱
│       ├── installation-agent-browser.md  ← 浏览器自动化
│       └── installation-wiki.md           ← 项目知识库（调用 rsh-wiki 初始化）
└── skills/rsh-wiki/                       ← 开发文档知识库
    ├── SKILL.md                           ← /rsh-wiki 入口
    ├── references/schema.md               ← 知识库规则模板，初始化时复制到项目的 wiki/SCHEMA.md
    ├── references/wiki-ingester.md        ← 摄入子代理模板，初始化时复制到项目的 .claude/agents/
    └── scripts/wiki.mjs                   ← 辅助脚本：init / scan / mark / lint / hook
```

---

## 模块

| 模块 | 作用 | 写进项目的文件 | 本机需要的 CLI |
|---|---|---|---|
| [exa](skills/rsh-kickstart/references/installation-mcp.md) | 联网搜索 | `.mcp.json` | — |
| [context7](skills/rsh-kickstart/references/installation-mcp.md) | 库和框架的最新文档 | `.mcp.json` | — |
| [searchcode](skills/rsh-kickstart/references/installation-mcp.md) | 公开仓库代码搜索 | `.mcp.json` | — |
| [caveman](skills/rsh-kickstart/references/installation-caveman.md) | 压缩回复约 65–75%，省 token | `.claude/settings.json`（插件）、`.caveman.json` | — |
| **[OpenSpec](skills/rsh-kickstart/references/installation-openspec.md)（核心，始终安装）** | 开发主流程：先写提案和规范，确认后实现，验证后归档 | `openspec/`、`.claude/skills/openspec-*`、`.claude/commands/opsx/` | `openspec` ≥ 1.15 |
| [CodeGraph](skills/rsh-kickstart/references/installation-codegraph.md) | 预索引的代码知识图谱 | `.mcp.json`、`.claude/settings.json`、`.claude/CLAUDE.md` | `codegraph` |
| [agent-browser](skills/rsh-kickstart/references/installation-agent-browser.md) | 通过 CDP 控制浏览器 | `.claude/skills/agent-browser`、`skills-lock.json`、`agent-browser.json` | `agent-browser` |
| [wiki](skills/rsh-kickstart/references/installation-wiki.md) | 项目知识库：过程文档统一进 `wiki/raw/`，子代理自动摄入（即 [rsh-wiki](#rsh-wiki开发文档知识库)） | `wiki/`、`.claude/agents/wiki-ingester.md`、`.claude/hooks/rsh-wiki.mjs`、`.claude/settings.json` | Node.js |

### 默认配置

安装时会顺带应用这些默认配置。想换成别的值，改对应模块文档里的"默认配置"一节：

| 模块 | 默认配置 | 配置写在 |
|---|---|---|
| caveman | 每个会话自动开启标准压缩（`defaultMode: caveman`） | `.caveman.json` |
| OpenSpec | 开启全部 12 个工作流（含 `verify`）；产物用中文书写；在规则里把其他工具挂到各个阶段（提案要列影响范围、任务要写验证方式、归档前要先 verify 等） | `openspec/config.yaml`、本机 OpenSpec 全局配置 |
| agent-browser | 无头运行；截图存到 `.agent-browser/screenshots/`（已加入 `.gitignore`） | `agent-browser.json` |
| wiki | 自动摄入开启；Stop hook 发现新文档时交给后台子代理；plan 模式的计划写到 `wiki/raw/claude-plans/`；放行子代理需要的 `Edit(/wiki/**)` 等规则 | `wiki/wiki.config.json`、`.claude/settings.json` |
| 全部 | 预先放行：`mcp__exa__*`、`mcp__context7__*`、`mcp__searchcode__*`、`mcp__codegraph__*`、`Bash(openspec *)`、`Bash(codegraph *)`、`Bash(agent-browser *)` | `.claude/settings.json` |

### 使用方法

项目根目录的 `CLAUDE.md` 会写入以下几段：

1. **`## 开发流程：以 OpenSpec 为主`**，放在最前面：规定哪些改动必须走 OpenSpec、哪些可以直接改，以及完整的流程：

   ```
   /opsx:explore  →  /opsx:propose  →  用户确认  →  /opsx:apply  →  /opsx:verify  →  /opsx:archive
   （需求不清时）     （生成全部产物）   （确认前不写代码） （按 tasks 实现）  （核对规范）     （合并进规范）
   ```

2. **`## 工具使用方法`**：开头是一张"场景 → 首选工具"对照表，规定按场景**优先使用** context7（库和框架文档）、searchcode（公开仓库代码搜索）、exa（网页搜索）、CodeGraph（本项目代码）、wiki（项目历史和决策），而不是凭记忆作答或使用内置的 WebSearch / WebFetch / Grep；后面是每个工具的详细用法（具体的工具名、命令）和它在 OpenSpec 哪个阶段使用
3. **`## 项目知识库与文档存放`**（装了 wiki 时）：开发中产出的文档按类别放进 `wiki/raw/<类别>/` 的完整对照表

具体内容见各模块文档里的"开发流程""使用方法"两节，可以按你的习惯修改。

---

## 接手已有项目

`/rsh-kickstart` 会先盘点再动手：

1. 项目已有 `skills-lock.json` → 只补装缺失的 skills，已存在的不动
2. 列出已有的 MCP、skills、`openspec/`、`.codegraph/`
3. 只补缺失的模块。例如已有 `openspec/` 时执行 `openspec update` 而不是重新 init；配置齐全但缺少 `.codegraph/` 时，只建索引
4. `.mcp.json`、`settings.json`、`CLAUDE.md` 一律合并或追加，不整份替换

---

## 队友 clone 后要做什么

MCP 和 skill 文件都随仓库走，但 CLI 要每个人在自己的电脑上装：

```bash
npm install -g @colbymchenry/codegraph      # 用了 CodeGraph 时必装，否则每次发消息 hook 都会报错
codegraph init                              # 建本机索引
npm install -g @fission-ai/openspec@latest  # 必装，版本 ≥ 1.15
openspec config set profile custom          # 开启全部 12 个工作流，否则执行 openspec update 时会删掉一半
openspec config set workflows '["propose","explore","new","continue","ff","apply","verify","update","sync","archive","bulk-archive","onboard"]'
npm install -g agent-browser && agent-browser install   # 用了 agent-browser 时
```

用了 wiki 时，自动摄入只需要 Node.js：脚本副本、子代理和 hook 都在项目的 `.claude/` 里，不需要另外安装 rsh-wiki。

首次启动 Claude Code 时，会询问是否信任 `.mcp.json` 里的服务器，选择信任即可。

---

## 如何让它为你所用

1. **添加新模块**：复制一份现有的 `skills/rsh-kickstart/references/installation-*.md` 改写，再在 [`installation.md`](skills/rsh-kickstart/references/installation.md) Step 3 的表格和本 README 的模块表里登记。查找可用的 skill：`npx skills find <关键词>`，或浏览 [skills.sh](https://skills.sh)
2. **删掉用不到的模块**：删除对应文档，同时删掉两张表里的那一行

它是起点，不是框架。

---

## rsh-wiki：开发文档知识库

开发过程中会产出大量文档：OpenSpec 的规范和变更、superpowers 的设计和计划、ADR、会议纪要、调研资料……它们散落在各处，彼此没有关联。时间一长，"这个功能为什么这样设计""经历过哪几次修改"就很难说清了。

`rsh-wiki` 按 Karpathy 的 [LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) 模式，把这些文档统一管理起来：

| 层 | 位置 | 谁来维护 |
|---|---|---|
| 原始来源 | **过程文档按类别放在 `wiki/raw/<类别>/`**（见下表）；OpenSpec 留在 `openspec/`（CLI 依赖这个目录） | 人和各个工具；写好后不再修改 |
| 知识库 | `wiki/`：能力页、决策页、概念页、来源摘要、`index.md` 目录、`log.md` 日志 | `wiki-ingester` 子代理 |
| 规则 | `wiki/SCHEMA.md` | 人和 LLM 一起演进 |

**`wiki/raw/` 的类别**（目录决定摄入时按哪一类处理）：

| 目录 | 放什么 |
|---|---|
| `superpowers/specs/`、`superpowers/plans/` | superpowers 的设计和计划 |
| `claude-plans/` | Claude Code plan 模式的计划（init 会设置 `plansDirectory` 自动写到这里） |
| `adr/` | 架构决策记录 |
| `requirements/` | 需求、PRD、用户故事 |
| `design/`、`api/` | 技术方案、架构说明；接口文档、协议 |
| `meetings/` | 会议纪要、讨论记录 |
| `research/` | 调研、技术选型、exa / searchcode / context7 查到的结论 |
| `investigations/` | 问题排查、事故复盘、性能分析 |
| `reviews/` | 代码审查、验收、测试报告、agent-browser 验证记录 |
| `releases/` | 发布说明、上线记录 |
| `references/` | 外部文章、第三方资料 |
| `notes/` | 放不进以上类别的 |

每一类摄入时提炼的重点不同：比如会议纪要里的决定会写进决策页，问题排查会写进对应能力页的"已知问题"，发布说明会给变更历史标上版本号。

**自动摄入**：每轮回答结束时，Stop hook 检查有没有新的或改过的文档；有的话，提示 Claude 在后台启动 `wiki-ingester` 子代理去整理，不打断当前工作。同一批文档只提示一次。

```
/rsh-wiki init          # 建立 wiki/、子代理、hook，并把"文档放哪里"写进 CLAUDE.md
/rsh-wiki ingest        # 手动触发摄入（平时不需要，hook 会自动触发）
/rsh-wiki query 登录功能经历了哪些变更？
/rsh-wiki lint          # 体检：坏链接、孤立页、矛盾、过时内容
```

- **文档位置靠 CLAUDE.md 约定**：superpowers 允许用户偏好覆盖它的默认目录，所以设计和计划会直接写进 `wiki/raw/superpowers/`
- **增量摄入**：脚本给每个来源记录指纹，只处理新增和变更的文档；OpenSpec 变更归档时会被识别为"归档"，而不是"删一个、新增一个"
- **以规范为准**：来源之间说法不一致时，按 `openspec/specs` > 已归档变更 > ADR > superpowers 设计和计划 > 进行中的变更 > 其他 判断，并在页面上标出矛盾
- **随仓库共享**：脚本副本、子代理、hook 都写在项目的 `.claude/` 里，队友不装这个 skill 也能自动摄入（需要 Node.js）
- 页面使用标准相对链接，在 GitHub 上能直接浏览，也可以把 `wiki/` 当作 Obsidian vault 打开看图谱
