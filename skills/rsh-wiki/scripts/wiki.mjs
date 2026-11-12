#!/usr/bin/env node
// rsh-wiki 辅助脚本：只做机械的事（建骨架、扫描来源变化、记录已摄入、结构检查）。
// 总结、交叉引用、写页面由 Claude 按 wiki/SCHEMA.md 完成。
//
// 用法（在项目根执行）：
//   node wiki.mjs init                 建立 wiki 骨架（已存在的文件不覆盖）
//   node wiki.mjs scan [--json]        列出新增 / 变更 / 已归档 / 已删除的来源单元
//   node wiki.mjs mark <单元ID...>     记录这些单元已摄入（来源已不存在的会从清单中移除）
//   node wiki.mjs mark --all           把当前所有来源记为已摄入
//   node wiki.mjs lint [--json]        结构检查：坏链接、孤立页、未进目录、缺 frontmatter、来源失效
// 通用参数：--root <项目根，默认当前目录>  --wiki <wiki 目录，默认 wiki>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const cmd = argv[0];
const VALUED = new Set(['--root', '--wiki']);
const opt = (name, def) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
};
const flag = (name) => argv.includes('--' + name);
const positional = argv.slice(1).filter((a, i, arr) => !a.startsWith('--') && !VALUED.has(arr[i - 1]));

const ROOT = path.resolve(opt('root', process.cwd()));
const WIKI = opt('wiki', 'wiki').replace(/\\/g, '/').replace(/\/+$/, '');
const WIKI_ABS = path.join(ROOT, WIKI);
const CONFIG = path.join(WIKI_ABS, 'wiki.config.json');
const MANIFEST = path.join(WIKI_ABS, '.manifest.json');
const SKILL_DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const today = () => new Date().toISOString().slice(0, 10);

// 先匹配到的规则生效，所以更具体的规则要放在前面（例如 archive 在 changes 之前）
const defaultConfig = () => ({
  sources: [
    { kind: 'openspec-spec', glob: 'openspec/specs/*/spec.md' },
    { kind: 'openspec-archive', glob: 'openspec/changes/archive/*/**', group: 'openspec/changes/archive/*' },
    { kind: 'openspec-change', glob: 'openspec/changes/*/**', group: 'openspec/changes/*' },
    { kind: 'superpowers-spec', glob: 'docs/superpowers/specs/**/*.md' },
    { kind: 'superpowers-plan', glob: 'docs/superpowers/plans/**/*.md' },
    { kind: 'superpowers-plan', glob: 'docs/plans/**/*.md' },
    { kind: 'adr', glob: 'docs/adr/**/*.md' },
    { kind: 'adr', glob: 'docs/decisions/**/*.md' },
    { kind: 'changelog', glob: 'CHANGELOG.md' },
    { kind: 'readme', glob: 'README.md' },
    { kind: 'doc', glob: 'docs/**/*.md' },
    { kind: 'raw', glob: `${WIKI}/raw/**` },
  ],
});

const readJson = (f, def) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : def);
const writeJson = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');
const fail = (msg) => {
  console.error(msg);
  process.exit(2);
};
const requireInit = () => {
  if (!fs.existsSync(CONFIG)) fail(`未找到 ${WIKI}/wiki.config.json：请先运行 init`);
};

// ---- glob ----
function globSource(g) {
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') {
        if (g[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return re;
}

// 遍历项目文件；跳过隐藏目录和常见构建目录；wiki 目录只进入 raw/
const SKIP = new Set(['node_modules', 'dist', 'build', 'target', 'vendor', 'out', 'coverage']);
function walk(dir, rel, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) {
      if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
      if (r === WIKI) {
        const raw = path.join(dir, e.name, 'raw');
        if (fs.existsSync(raw)) walk(raw, `${r}/raw`, out);
        continue;
      }
      walk(path.join(dir, e.name), r, out);
    } else if (e.isFile() && e.name !== '.gitkeep') out.push(r);
  }
  return out;
}

// 来源单元：OpenSpec 变更按目录成组，其余按文件
function collectUnits() {
  const rules = readJson(CONFIG).sources.map((s) => ({
    ...s,
    re: new RegExp(`^${globSource(s.glob)}$`),
    groupRe: s.group ? new RegExp(`^${globSource(s.group)}(?=/|$)`) : null,
  }));
  const units = new Map();
  for (const f of walk(ROOT, '', [])) {
    const rule = rules.find((r) => r.re.test(f));
    if (!rule) continue;
    const id = rule.groupRe ? (f.match(rule.groupRe) || [f])[0] : f;
    if (!units.has(id)) units.set(id, { id, kind: rule.kind, files: [] });
    units.get(id).files.push(f);
  }
  for (const u of units.values()) {
    u.files.sort();
    const h = crypto.createHash('sha256');
    for (const f of u.files) {
      // 统一换行符，避免 Windows 上 git autocrlf 造成的误报
      const text = fs.readFileSync(path.join(ROOT, f)).toString('latin1').replace(/\r\n/g, '\n');
      h.update(`${f}\0${text}\0`, 'latin1');
    }
    u.hash = h.digest('hex').slice(0, 16);
  }
  return units;
}

function computeScan() {
  const units = collectUnits();
  const manifest = readJson(MANIFEST, { version: 1, units: {} });
  const s = { new: [], changed: [], archived: [], deleted: [], unchanged: [] };
  for (const u of units.values()) {
    const m = manifest.units[u.id];
    (!m ? s.new : m.hash !== u.hash ? s.changed : s.unchanged).push(u);
  }
  for (const [id, m] of Object.entries(manifest.units)) if (!units.has(id)) s.deleted.push({ id, kind: m.kind });
  // 归档识别：openspec/changes/<名称> 消失，同时出现 openspec/changes/archive/<日期>-<名称>
  for (const d of [...s.deleted]) {
    if (d.kind !== 'openspec-change') continue;
    const name = d.id.split('/').pop();
    const hit = s.new.find((n) => n.kind === 'openspec-archive' && n.id.split('/').pop().replace(/^\d{4}-\d{2}-\d{2}-/, '') === name);
    if (!hit) continue;
    s.archived.push({ from: d.id, to: hit.id, kind: hit.kind, files: hit.files });
    s.deleted.splice(s.deleted.indexOf(d), 1);
    s.new.splice(s.new.indexOf(hit), 1);
  }
  return { units, manifest, s };
}

// ---- 命令 ----
function init() {
  const created = [];
  const skipped = [];
  const ensureFile = (rel, content) => {
    const f = path.join(WIKI_ABS, rel);
    if (fs.existsSync(f)) return skipped.push(`${WIKI}/${rel}`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, content);
    created.push(`${WIKI}/${rel}`);
  };
  for (const d of ['sources', 'capabilities', 'decisions', 'concepts', 'analyses', 'raw']) {
    fs.mkdirSync(path.join(WIKI_ABS, d), { recursive: true });
    if (fs.readdirSync(path.join(WIKI_ABS, d)).length === 0) ensureFile(`${d}/.gitkeep`, '');
  }
  ensureFile('wiki.config.json', JSON.stringify(defaultConfig(), null, 2) + '\n');
  ensureFile('.manifest.json', JSON.stringify({ version: 1, units: {} }, null, 2) + '\n');
  ensureFile('SCHEMA.md', fs.readFileSync(path.join(SKILL_DIR, 'references', 'schema.md'), 'utf8'));
  ensureFile('index.md', '# 知识库目录\n\n> 由 LLM 维护。每次摄入后更新。格式见 [SCHEMA.md](SCHEMA.md)。\n\n## 概览\n\n- [项目概览](overview.md) — 项目做什么、能力地图、当前进行中的事\n\n## 能力\n\n## 决策\n\n## 概念\n\n## 分析\n\n## 来源\n');
  ensureFile('log.md', `# 知识库日志\n\n> 只追加。查看最近 5 条：\`grep "^## \\[" ${WIKI}/log.md | tail -5\`\n\n## [${today()}] init | 初始化知识库\n\n建立目录骨架和规则文件。\n`);
  ensureFile('overview.md', `---\ntype: overview\nsources: []\nupdated: ${today()}\n---\n\n# 项目概览\n\n> 尚未摄入任何来源。摄入后在这里综合：项目做什么、能力地图、架构要点、当前进行中的变更。\n`);
  console.log(`已创建 (${created.length})`);
  created.forEach((x) => console.log(`  + ${x}`));
  if (skipped.length) {
    console.log(`已存在，未改动 (${skipped.length})`);
    skipped.forEach((x) => console.log(`  = ${x}`));
  }
}

function scan() {
  requireInit();
  const { units, s } = computeScan();
  if (flag('json')) {
    const slim = (u) => ({ id: u.id, kind: u.kind, files: u.files });
    console.log(JSON.stringify({ new: s.new.map(slim), changed: s.changed.map(slim), archived: s.archived, deleted: s.deleted, unchanged: s.unchanged.length }, null, 2));
    return;
  }
  console.log(`扫描 ${ROOT}：共 ${units.size} 个来源单元`);
  const files = (u) => (u.files && u.files.length > 1 ? `（${u.files.length} 个文件）` : '');
  const section = (title, list, line) => {
    if (!list.length) return;
    console.log(`\n${title} (${list.length})`);
    list.forEach((x) => console.log(line(x)));
  };
  section('新增', s.new, (u) => `  + [${u.kind}] ${u.id}${files(u)}`);
  section('变更', s.changed, (u) => `  ~ [${u.kind}] ${u.id}${files(u)}`);
  section('已归档', s.archived, (a) => `  > ${a.from} → ${a.to}`);
  section('已删除', s.deleted, (d) => `  - [${d.kind}] ${d.id}`);
  console.log(`\n未变化 ${s.unchanged.length}`);
  const pending = s.new.length + s.changed.length + s.archived.length + s.deleted.length;
  console.log(pending ? `待摄入 ${pending} 项。处理完一项后运行：mark <单元ID>` : '没有待摄入的来源。');
}

function mark() {
  requireInit();
  const { units, manifest } = computeScan();
  const ids = flag('all') ? [...units.keys()] : positional.map((x) => x.replace(/\\/g, '/').replace(/\/+$/, ''));
  if (!ids.length) fail('用法：mark <单元ID...> 或 mark --all');
  for (const id of ids) {
    const u = units.get(id);
    if (u) {
      manifest.units[id] = { kind: u.kind, hash: u.hash, ingestedAt: today() };
      console.log(`  ✓ ${id}`);
    } else if (manifest.units[id]) {
      delete manifest.units[id];
      console.log(`  - ${id}（来源已不存在，已从清单移除）`);
    } else console.log(`  ? ${id}（不是来源单元，忽略。用 scan 查看正确的 ID）`);
  }
  writeJson(MANIFEST, manifest);
}

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const fm = {};
  let listKey = null;
  for (const line of m[1].split(/\r?\n/)) {
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && listKey) { fm[listKey].push(item[1].trim()); continue; }
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) continue;
    listKey = null;
    const v = kv[2].trim();
    if (v === '') { fm[kv[1]] = []; listKey = kv[1]; }
    else if (v.startsWith('[')) fm[kv[1]] = v.slice(1, -1).split(',').map((x) => x.trim()).filter(Boolean);
    else fm[kv[1]] = v.replace(/\s+#.*$/, '');
  }
  return fm;
}

function lint() {
  requireInit();
  const EXEMPT = new Set(['index.md', 'log.md', 'SCHEMA.md']);
  const pages = walk(WIKI_ABS, '', []).filter((p) => p.endsWith('.md') && !p.startsWith('raw/'));
  const inbound = new Map(pages.map((p) => [p, new Set()]));
  const issues = { brokenLinks: [], wikilinks: [], orphans: [], notInIndex: [], frontmatter: [], missingSources: [] };
  const linkRe = /\[[^\]]*\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g;

  for (const p of pages) {
    const text = fs.readFileSync(path.join(WIKI_ABS, p), 'utf8');
    const body = text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    for (const [, raw] of body.matchAll(linkRe)) {
      if (/^(https?:|mailto:|#)/.test(raw)) continue;
      let target;
      try { target = decodeURIComponent(raw.split('#')[0]); } catch { target = raw.split('#')[0]; }
      const abs = path.resolve(path.join(WIKI_ABS, path.dirname(p)), target);
      if (!fs.existsSync(abs)) { issues.brokenLinks.push({ page: p, link: raw }); continue; }
      const rel = path.relative(WIKI_ABS, abs).replace(/\\/g, '/');
      if (inbound.has(rel) && rel !== p) inbound.get(rel).add(p);
    }
    if (/\[\[[^\]]+\]\]/.test(body)) issues.wikilinks.push(p);
    if (EXEMPT.has(p)) continue;
    const fm = frontmatter(text);
    const missing = !fm ? ['frontmatter'] : ['type', 'updated'].filter((k) => !fm[k]);
    if (missing.length) issues.frontmatter.push({ page: p, missing });
    for (const src of fm ? [].concat(fm.source || [], fm.sources || []) : []) {
      if (!fs.existsSync(path.join(ROOT, src))) issues.missingSources.push({ page: p, source: src });
    }
  }
  for (const p of pages) {
    if (EXEMPT.has(p)) continue;
    const from = [...inbound.get(p)];
    if (!from.includes('index.md')) issues.notInIndex.push(p);
    if (p !== 'overview.md' && !from.some((x) => x !== 'index.md' && x !== 'log.md')) issues.orphans.push(p);
  }
  const { s } = computeScan();
  const pending = { new: s.new.length, changed: s.changed.length, archived: s.archived.length, deleted: s.deleted.length };

  if (flag('json')) {
    console.log(JSON.stringify({ pages: pages.length, issues, pending }, null, 2));
    return;
  }
  console.log(`检查 ${WIKI}/：共 ${pages.length} 个页面`);
  const section = (title, list, line) => {
    if (!list.length) return;
    console.log(`\n${title} (${list.length})`);
    list.forEach((x) => console.log(`  ${line(x)}`));
  };
  section('坏链接', issues.brokenLinks, (x) => `${x.page} → ${x.link}`);
  section('使用了 [[双链]]（应改为相对链接）', issues.wikilinks, (x) => x);
  section('frontmatter 缺字段', issues.frontmatter, (x) => `${x.page}：缺 ${x.missing.join('、')}`);
  section('来源已不存在', issues.missingSources, (x) => `${x.page} → ${x.source}`);
  section('未列入 index.md', issues.notInIndex, (x) => x);
  section('孤立页（除目录和日志外没有其他页面链接到它）', issues.orphans, (x) => x);
  const total = Object.values(issues).reduce((n, l) => n + l.length, 0);
  const pendingTotal = Object.values(pending).reduce((a, b) => a + b, 0);
  console.log(`\n结构问题 ${total} 个。` + (pendingTotal ? `另有 ${pendingTotal} 个来源未摄入（运行 scan 查看）。` : '所有来源都已摄入。'));
}

const COMMANDS = { init, scan, mark, lint };
if (!COMMANDS[cmd]) fail('用法：node wiki.mjs <init|scan|mark|lint> [--root 项目根] [--wiki wiki目录] [--json]');
COMMANDS[cmd]();
