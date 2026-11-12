# 知识库规则（SCHEMA）

本目录是由 LLM 维护的**项目知识库**，采用 Karpathy 的 [LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) 模式：

- 开发过程中会产出大量文档：OpenSpec 规范与变更、superpowers 设计与计划、ADR、会议记录……它们散落各处，彼此没有关联。
- 这个知识库把它们**编译一次、持续维护**：每摄入一份新文档，就更新相关的能力页、决策页、概念页，标出矛盾，补上交叉引用。知识会不断累积，而不是每次提问都从头翻文档。
- **人**负责提供来源、提问、做判断；**LLM** 负责总结、交叉引用、归档和维护。人很少直接改 wiki 页面。

本文件就是规则本身。遇到新情况、形成新约定时，和用户商量后更新本文件的"本项目的补充约定"一节。

---

## 三层结构

### 1. 原始来源（只读）

**开发过程中产出的文档统一放在 `wiki/raw/` 下**，唯一的例外是 OpenSpec：它的 CLI 只认 `openspec/` 目录，而且 `openspec/specs` 是项目的现行规范，所以保持原位，照常摄入。wiki 对所有来源只读不改。

| kind | 位置 | 内容 |
|---|---|---|
| `superpowers-spec` | `wiki/raw/superpowers/specs/<日期>-<主题>-design.md` | brainstorming 产出的设计 |
| `superpowers-plan` | `wiki/raw/superpowers/plans/<日期>-<名称>.md` | 实现计划 |
| `adr` | `wiki/raw/adr/<编号>-<名称>.md` | 架构决策记录 |
| `raw` | `wiki/raw/<类别>/<日期>-<主题>.md` | 其他过程文档：会议纪要（`meetings/`）、调研（`research/`）、问题排查（`investigations/`）、聊天记录、外部文章…… |
| `openspec-spec` | `openspec/specs/<能力>/spec.md` | 系统**当前**行为的规范 |
| `openspec-archive` | `openspec/changes/archive/<日期>-<名称>/` | 已完成的变更：为什么改、怎么设计、做了哪些任务 |
| `openspec-change` | `openspec/changes/<名称>/` | 进行中的变更，**尚未成为事实** |
| 兼容旧位置 | `docs/superpowers/`、`docs/plans/`、`docs/adr/`、`docs/decisions/`、`CHANGELOG.md`、`README.md`、`docs/**` | 迁移前的文档，照常摄入 |

来源范围在 `wiki.config.json` 中配置，先匹配到的规则生效。OpenSpec 的一个变更（proposal、design、tasks、specs 增量）作为**一个来源单元**整体处理；其他来源按文件处理。

### 2. wiki（LLM 全权维护）

```
wiki/
├── SCHEMA.md          本文件
├── index.md           内容目录：每页一行，按类别组织
├── log.md             时间线：只追加
├── overview.md        项目全貌：做什么、能力地图、架构要点、进行中的事
├── sources/           每个来源单元一页摘要
├── capabilities/      每个功能 / 能力一页：综合规范、变更历史、设计、计划
├── decisions/         每个重要决策一页
├── concepts/          领域概念、术语
├── analyses/          值得保留的问答结果
├── raw/               原始来源（只读）：superpowers/、adr/、meetings/、research/ ……
├── wiki.config.json   来源范围配置；autoIngest 开关
├── .manifest.json     已摄入的来源及其指纹（由脚本维护，不要手改）
└── .hook-state.json   自动摄入的提示状态（本机文件，不提交）
```

项目里还有三个配套文件，由 `/rsh-wiki init` 安装：

- `.claude/hooks/rsh-wiki.mjs`：辅助脚本（scan / mark / lint / hook）
- `.claude/agents/wiki-ingester.md`：负责摄入的子代理
- `.claude/settings.json` 中的 Stop hook：触发自动摄入

### 3. 规则

就是本文件。

---

## 页面约定

- **语言**：中文书写；文件名用英文 kebab-case，如 `capabilities/user-auth.md`
- **frontmatter**：每个页面（`index.md`、`log.md`、`SCHEMA.md` 除外）都要有：

  ```yaml
  ---
  type: capability        # source | capability | decision | concept | analysis | overview
  status: active          # capability：proposed | active | deprecated
                          # decision：proposed | accepted | superseded
                          # source：active | archived | deleted
  sources:                # 本页依据的原始来源，路径相对项目根
    - openspec/specs/user-auth/spec.md
  updated: 2026-01-01
  tags: [auth]
  ---
  ```

  source 页还要写 `source: <来源单元 ID>`、`kind: <kind>`、`date: <文档日期>`。
- **链接**：一律用标准相对链接，例如 `[用户认证](../capabilities/user-auth.md)`。GitHub 和 Obsidian 都能正常显示。**不用 `[[双链]]`**。引用原始来源同样用相对链接，例如 `[spec](../../openspec/specs/user-auth/spec.md)`
- **可追溯**：关键事实后面附上来源链接。没有来源支撑的推断要写明"推断"
- **提炼，不搬运**：不复制大段原文，写结论并指向原文
- **图**：需要时用 Mermaid

### source 页命名

| kind | 文件名 |
|---|---|
| openspec-spec | `sources/spec-<能力>.md` |
| openspec-change / openspec-archive | `sources/change-<变更名>.md`（**不带日期**，归档前后是同一页） |
| superpowers-spec | `sources/sp-design-<日期>-<主题>.md` |
| superpowers-plan | `sources/sp-plan-<日期>-<名称>.md` |
| adr | `sources/adr-<编号或名称>.md` |
| 其他 | `sources/doc-<名称>.md`、`sources/raw-<名称>.md` |

### 页面模板

**source 页**：

```markdown
# <标题>

- 来源：[<单元 ID>](<相对链接>)　类型：<kind>　日期：<日期>
- 影响的能力：[...](../capabilities/...)

## 摘要
一段话：这是什么、为什么有它、结论是什么。

## 要点
- ...

## 相关决策
- [...](../decisions/...)
```

**capability 页**：

```markdown
# <能力名>

一句话说明。

## 当前行为
以 openspec/specs 为准，提炼关键需求和场景，附 spec 链接。

## 进行中
尚未归档的 OpenSpec 变更、尚未实现的 superpowers 设计 / 计划。

## 变更历史
| 日期 | 变更 | 摘要 |
|---|---|---|
| 2026-01-01 | [change-xxx](../sources/change-xxx.md) | ... |

## 相关决策 / 相关概念
```

**decision 页**：背景 → 可选方案 → 选择 → 理由 → 后果 → 状态（被取代时链接到新决策）。

---

## 权威顺序与矛盾

不同来源说法不一致时，按以下顺序判断哪一个是"当前事实"：

1. `openspec/specs`：当前行为的唯一依据
2. 已归档的 OpenSpec 变更
3. ADR
4. superpowers 设计 / 计划（实现后可能已经过时）
5. 进行中的 OpenSpec 变更（只是提议）
6. 其他文档、raw 资料

处理方式：

- 在相关页面用 callout 标出矛盾，**不要悄悄抹平**：

  ```markdown
  > [!WARNING] 矛盾
  > superpowers 计划写的是 X（[来源](...)），但当前规范是 Y（[来源](...)）。以规范为准。
  ```

- 如果看起来是规范本身写错了，告诉用户，不要自己改规范
- 被取代的旧说法**不删除**：标注"已被 [...] 取代"。来龙去脉本身就是知识

---

## 操作

辅助脚本：`node .claude/hooks/rsh-wiki.mjs <命令>`，在项目根执行。下文简写为 `wiki.mjs`。

### 自动摄入

每轮回答结束时，Stop hook 会运行 `wiki.mjs hook` 检查来源：

- 有新的待摄入来源时，hook 提示主会话**在后台启动 `wiki-ingester` 子代理**，主会话不自己摄入，也不等它完成
- 同一批待摄入来源只提示一次；来源再有变化才会再次提示
- 子代理按下面的 ingest 规则以**批量模式**处理：不提问，需要人判断的地方用 callout 标出、记进 log，最后返回一份报告
- 关闭：把 `wiki.config.json` 中的 `autoIngest` 设为 `false`。之后用 `/rsh-wiki ingest` 手动摄入

### ingest（摄入）

1. `wiki.mjs scan`：查看新增、变更、已归档、已删除的来源单元
2. **手动摄入时默认一次处理一个单元**，和用户简短讨论要点后再写。用户说"批量"时可以连续处理，最后统一汇报。子代理自动摄入时一律批量
3. 对每个单元：
   1. 读完该单元的全部文件
   2. 写或更新 source 页
   3. 更新受影响的 capability 页，没有就新建。规范内容写进"当前行为"，进行中的变更写进"进行中"，并在"变更历史"里加一行
   4. 把重要决策提炼到 `decisions/`：design.md、superpowers 设计中的取舍、ADR
   5. 新出现的领域术语写进 `concepts/`
   6. 检查与已有页面是否矛盾，按上一节处理
   7. 必要时更新 `overview.md`
   8. 更新 `index.md`
   9. 追加 `log.md`：`## [YYYY-MM-DD] ingest | <标题>`，下面写一两句说明和本次触及的页面
   10. `wiki.mjs mark <单元 ID>`
4. 特殊情况：
   - **已归档**（scan 中显示 `旧 → 新`）：**不新建** source 页。更新原来的 `change-<名称>.md`：`source` 改为归档路径，`status` 改为 `archived`，补上最终的设计和任务结果；capability 页把它从"进行中"移到"变更历史"。最后 `mark` 新旧两个 ID
   - **变更**：只改受影响的部分，在 log 里写清改了什么
   - **已删除**：source 页 `status` 改为 `deleted` 并注明，**不删页**；然后 `mark` 该 ID
   - **superpowers 计划**：重点写它实现了哪个能力、关键步骤、遇到的问题和偏差，不要照抄任务清单
   - **README / CHANGELOG**：主要用于更新 `overview.md` 和 capability 页的变更历史
5. 一次摄入通常会触及多个页面，这是正常的

**首次摄入大量存量文档**时，按这个顺序：openspec-spec（先立起能力页）→ 已归档变更（按日期）→ ADR → superpowers 设计和计划（按日期）→ 进行中的变更 → 其他文档。每摄入一类先汇报一次。

### query（提问）

1. 先读 `index.md`，再进入相关页面；必要时回到原始来源核对
2. 回答时附上引用（wiki 页面和原始来源的链接）
3. 有长期价值的回答（对比、梳理、分析）问用户是否保存到 `analyses/`；保存后更新 `index.md`，并在 `log.md` 追加 `## [日期] query | <问题>`
4. wiki 回答不了时，说明缺什么，建议摄入哪些来源

### lint（体检）

1. `wiki.mjs lint`：机械检查，包括坏链接、`[[双链]]`、缺 frontmatter、来源已不存在、未列入目录、孤立页，以及尚未摄入的来源
2. 语义检查（由 LLM 完成）：
   - 页面之间的矛盾
   - 已被新来源取代、却没有标注的旧说法
   - capability 页"当前行为"与 `openspec/specs` 不一致
   - 被多次提到却没有独立页面的概念
   - 缺失的交叉引用
   - `overview.md` 过时
3. 先把报告给用户，确认后再修；修完在 `log.md` 追加 `## [日期] lint | <摘要>`

---

## index.md 格式

按类别分节：概览、能力、决策、概念、分析、来源。每条一行：

```markdown
- [用户认证](capabilities/user-auth.md) — 登录、注册、会话管理（3 次变更）
```

"来源"一节再按 kind 分小节，每个小节按日期倒序。

## log.md 格式

只追加，每条以 `## [YYYY-MM-DD] <init|ingest|query|lint> | <标题>` 开头，方便用命令过滤：

```bash
grep "^## \[" wiki/log.md | tail -5
```

---

## 与开发流程配合

**文档放哪里**（写进项目 CLAUDE.md，所有会话都遵守）：

| 文档 | 位置 |
|---|---|
| superpowers 设计 | `wiki/raw/superpowers/specs/YYYY-MM-DD-<主题>-design.md` |
| superpowers 计划 | `wiki/raw/superpowers/plans/YYYY-MM-DD-<名称>.md` |
| ADR | `wiki/raw/adr/<编号>-<名称>.md` |
| 会议纪要、调研、问题排查等 | `wiki/raw/<类别>/YYYY-MM-DD-<主题>.md` |
| OpenSpec | 保持在 `openspec/`，不要移动 |

文档写好后不需要做别的：Stop hook 会在这一轮结束时发现它，交给子代理摄入。OpenSpec `/opsx:archive` 之后同样会被自动发现。

回答"为什么这样设计""这个功能经历了什么""之前讨论过什么"时，先查 wiki。

## 可选：Obsidian

把 `wiki/` 当作 vault 打开：图谱视图能看出哪些页面是枢纽、哪些是孤立的；Dataview 插件可以按 frontmatter 生成表格。

---

## 本项目的补充约定

（在这里追加与用户商定的新约定，并注明日期。）
