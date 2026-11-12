# 安装 wiki（项目知识库）

> [rsh-wiki](../../rsh-wiki/SKILL.md)：按 Karpathy 的 [LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) 模式，把开发过程中产出的文档统一放进 `wiki/raw/<类别>/`，由后台子代理自动摄入，整理成互相链接的项目知识库：能力页、决策页、概念页、来源摘要。
>
> 在 OpenSpec 主流程里，它负责**沉淀**：规范说明系统现在是什么样，wiki 记录它是怎么一步步变成这样的、为什么这样设计。

## 前置条件

1. **Node.js**：辅助脚本和 Stop hook 都用 node 运行
2. **rsh-wiki skill**：初始化要用它目录里的脚本和模板。按以下顺序查找，用第一个存在的：

   ```bash
   ls "<本 skill 目录>/../rsh-wiki/scripts/wiki.mjs"      # 和 rsh-kickstart 一起安装时，就在旁边
   ls ~/.claude/skills/rsh-wiki/scripts/wiki.mjs            # 全局安装
   ls .claude/skills/rsh-wiki/scripts/wiki.mjs              # 项目级安装
   ```

   都找不到时，从同一个仓库全局安装它，然后重新查找：

   ```bash
   npx -y skills@latest add ruehuangs/rsh-kickstart --skill rsh-wiki -g -a claude-code -y
   ```

下文把找到的 rsh-wiki 目录记作 `<rsh-wiki 目录>`。

## 安装

**完整读一遍 `<rsh-wiki 目录>/SKILL.md`，执行其中"初始化"一节的第 2–6 步**：

| 步骤 | 内容 | 与 rsh-kickstart 的配合 |
|---|---|---|
| 2 | 执行 `node "<rsh-wiki 目录>/scripts/wiki.mjs" init` | 照做 |
| 3 | 往 CLAUDE.md 写"项目知识库与文档存放"一节 | **推迟到主流程 Step 5**，和其他段落一起写，见下文 |
| 4 | 询问是否迁移 `docs/superpowers/`、`docs/adr/` 等旧文档 | 照做；项目里没有这些目录就跳过 |
| 5 | 文档在非默认位置时调整 `wiki.config.json` | 照做 |
| 6 | 扫描存量文档，询问如何摄入 | 照做。**新项目**通常没有存量文档，直接跳过；**接手的项目**推荐选"交给子代理在后台批量摄入"，它不会占用当前会话 |

rsh-wiki 初始化第 7 步的汇报内容，并入主流程 Step 7 一起汇报。

## 默认配置

`init` 已经完成全部配置，不需要再加：

- `.claude/settings.json`：Stop hook（自动摄入）；放行 `Edit(/wiki/**)`、`Bash(node .claude/hooks/rsh-wiki.mjs *)`、`Agent(wiki-ingester)`；`plansDirectory` 设为 `wiki/raw/claude-plans`
- `.claude/agents/wiki-ingester.md`：负责摄入的子代理
- `.claude/hooks/rsh-wiki.mjs`：脚本副本，队友不装 rsh-wiki 也能用
- `.gitignore`：`wiki/.hook-state.json`
- `wiki/wiki.config.json`：`autoIngest: true`

和其他模块的衔接写在各自的文档里：OpenSpec 的 `config.yaml` 规则会要求提案前先查 wiki；caveman 不压缩 wiki 页面和 `wiki/raw/` 里的文档。

## 写入了什么

需要提交：`wiki/`（包括 `.manifest.json`）、`.claude/hooks/rsh-wiki.mjs`、`.claude/agents/wiki-ingester.md`、`.claude/settings.json`、`.gitignore`。

不提交：`wiki/.hook-state.json`（本机的提示状态，已加入 `.gitignore`）。

## 已存在时

- 已有 `wiki/SCHEMA.md`：**不要重新建库**。仍然运行一次 `init`，它只补缺失的部分（脚本副本更新到当前版本、子代理、hook、放行规则），已有内容一律不动
- `init` 提示 `wiki.config.json` 缺少新版的默认来源规则：列给用户看，同意后再加
- `init` 提示 `plansDirectory` 已指向别的目录：保持不变，转告用户"plan 模式的计划不会进入 wiki"

## 使用方法（写进 CLAUDE.md）

由两部分组成：

1. **"项目知识库与文档存放"一节**：原样使用 `<rsh-wiki 目录>/SKILL.md` 初始化第 3 步里的那段内容（包括"文档放哪里"的完整分类表）。按主流程 Step 5，把它放在"工具使用方法"之后
2. **"工具使用方法"里的一个小节**：

```markdown
### wiki（项目知识库）—— 了解项目历史和决策时首选
- **OpenSpec 阶段**：
  - explore、propose：先读 `wiki/index.md`，找到相关的能力页和决策页，了解这个功能的历史、做过的决定和踩过的坑，避免重复讨论已经否决过的方案
  - verify、archive 之后：不用做什么，Stop hook 会自动发现新归档的变更，交给 `wiki-ingester` 子代理摄入
- **产出文档时**：调研、问题排查、验收、会议纪要等，按"文档存放"表写进 `wiki/raw/<类别>/`。exa / searchcode / context7 查到的、有结论的调研写进 `wiki/raw/research/`；agent-browser 的验证结果写进 `wiki/raw/reviews/`
- **提问**：用户问"为什么这样设计""这个功能经历过什么""之前讨论过什么"时，先查 wiki，回答时附上 wiki 页面和原始来源的链接
- 想手动摄入或体检时，用 `/rsh-wiki ingest`、`/rsh-wiki lint`
```

## 卸载

把 `wiki/wiki.config.json` 中的 `autoIngest` 设为 `false` 即可停止自动摄入。彻底移除：删除 `.claude/settings.json` 中的 Stop hook、放行规则和 `plansDirectory`，删除 `.claude/agents/wiki-ingester.md`、`.claude/hooks/rsh-wiki.mjs`，以及 CLAUDE.md 中对应的两节。`wiki/` 里是项目的知识沉淀，删除前先问用户。
