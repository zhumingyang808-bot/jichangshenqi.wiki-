import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BRANDS } from '../src/data/brands.ts';
import { PLANS } from '../src/data/plans.ts';
import { TOOLS } from '../src/data/tools.ts';

const FORBIDDEN_INTERNAL = [
  '原始资料', '原始数据', '统一数据源', '原件顺序', '固定展示', '当前项目',
  '站长提供', '站长确认', '内部规则', '按照要求', '根据用户提供', '编辑核查角度',
  '同组额度可视化参考', '为了保证数据客观', '综合参考说明', '本轮优化', '工作记录',
  '占位内容', '开发说明', 'TODO',
  '未核实', '未测试', '商业指定顺序', '非实测排名', '本站尚未独立实测', '尚未实测', '规则待核实',
];

const AI_CLICHES = [
  '在当今数字化时代', '随着互联网不断发展', '众所周知', '毋庸置疑',
  '值得一提的是', '综上所述', '本文将为您详细介绍', '希望本文能够帮助到你', '无论你是新手还是资深用户',
];

const ABSOLUTE_CLAIMS = [
  '永久稳定', '百分百可用', '永不跑路', '绝对安全', '全网最低', '所有平台永久解锁',
];

function walkFiles(dir: string, ext: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkFiles(full, ext, acc);
    else if (name.endsWith(ext)) acc.push(full);
  }
  return acc;
}

function countHanzi(text: string): number {
  const m = text.match(/[\u4e00-\u9fff]/g);
  return m ? m.length : 0;
}

console.log('=== 机场神器 jichangshenqi.wiki V3.0 集中验收审计 ===');
console.log(`01 品牌数量: ${BRANDS.length} (期望 30), 套餐数量: ${PLANS.length}, 工具数量: ${TOOLS.length} (期望 13)`);

// Dictionary audit (60 Markdown files)
const dictFiles = readdirSync('src/content/dictionary').filter((f) => f.endsWith('.md'));
const dictCounts: number[] = [];
const dictForbiddenHits: string[] = [];

for (const file of dictFiles) {
  const raw = readFileSync(join('src/content/dictionary', file), 'utf-8');
  const body = raw.replace(/^---[\s\S]*?---\r?\n/, '').replace(/```[\s\S]*?```/g, '').replace(/\|[^\n]+\|/g, '');
  dictCounts.push(countHanzi(body));
  for (const w of [...FORBIDDEN_INTERNAL, ...AI_CLICHES, ...ABSOLUTE_CLAIMS]) {
    if (raw.includes(w)) dictForbiddenHits.push(`${file}: ${w}`);
  }
}

const dictTotal = dictCounts.reduce((a, b) => a + b, 0);
const dictMin = dictCounts.length ? Math.min(...dictCounts) : 0;
const dictMax = dictCounts.length ? Math.max(...dictCounts) : 0;
const dictAvg = dictCounts.length ? Math.round(dictTotal / dictCounts.length) : 0;
console.log(`02 词典词条数量: ${dictFiles.length} (期望 60), 总汉字: ${dictTotal}, 最短/平均/最长: ${dictMin}/${dictAvg}/${dictMax}, 禁用词命中: ${dictForbiddenHits.length}`);

// Articles audit (120 Markdown files, 7140 pairs)
const articleFiles = readdirSync('src/content/articles').filter((f) => f.endsWith('.md'));
let totalArticleHanzi = 0;
let belowTarget = 0;
let count10kPassed = 0;

interface ArticleEntry {
  file: string;
  hanzi: number;
  grams: Set<string>;
  paragraphs: string[];
  opening: string;
  ending: string;
  faqs: string[];
}

const entries: ArticleEntry[] = [];
const articleForbiddenHits: string[] = [];

for (const file of articleFiles) {
  const raw = readFileSync(join('src/content/articles', file), 'utf-8');
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const fm = fmMatch?.[1] ?? '';
  const body = fmMatch?.[2] ?? raw;
  const targetMatch = fm.match(/wordTarget:\s*(\d+)/);
  const target = targetMatch ? Number(targetMatch[1]) : 3500;
  const cleanBody = body.replace(/```[\s\S]*?```/g, '').replace(/\|[^\n]+\|/g, '');
  const hanzi = countHanzi(cleanBody);
  totalArticleHanzi += hanzi;
  if (hanzi < target) belowTarget++;
  if (target >= 10000 && hanzi >= 10000) count10kPassed++;

  for (const w of [...FORBIDDEN_INTERNAL, ...AI_CLICHES, ...ABSOLUTE_CLAIMS]) {
    if (raw.includes(w)) articleForbiddenHits.push(`${file}: ${w}`);
  }

  const chars = cleanBody.replace(/[^\u4e00-\u9fff]/g, '');
  const grams = new Set<string>();
  for (let i = 0; i <= chars.length - 10; i++) {
    grams.add(chars.slice(i, i + 10));
  }

  const paras = cleanBody
    .split(/\r?\n\r?\n+/)
    .map((p) => p.replace(/^#+\s*/, '').trim())
    .filter((p) => countHanzi(p) >= 35);

  const faqMatches = Array.from(fm.matchAll(/^\s*-\s*q:\s*"([^"]+)"/gm)).map((m) => m[1]);

  entries.push({
    file,
    hanzi,
    grams,
    paragraphs: paras,
    opening: paras[0] ?? '',
    ending: paras[paras.length - 1] ?? '',
    faqs: faqMatches,
  });
}

const pairSims: { a: string; b: string; sim: number }[] = [];
let over8 = 0;
let over15 = 0;
let over30 = 0;

for (let i = 0; i < entries.length; i++) {
  for (let j = i + 1; j < entries.length; j++) {
    const a = entries[i].grams;
    const b = entries[j].grams;
    let inter = 0;
    for (const g of a) if (b.has(g)) inter++;
    const union = a.size + b.size - inter;
    const sim = union > 0 ? (inter / union) * 100 : 0;
    if (sim > 8) over8++;
    if (sim > 15) over15++;
    if (sim > 30) over30++;
    pairSims.push({ a: entries[i].file, b: entries[j].file, sim });
  }
}

pairSims.sort((x, y) => y.sim - x.sim);
const maxSim = pairSims[0]?.sim ?? 0;

const paraMap = new Map<string, number>();
const openMap = new Map<string, number>();
const endMap = new Map<string, number>();
const faqMap = new Map<string, number>();

for (const e of entries) {
  for (const p of e.paragraphs) paraMap.set(p, (paraMap.get(p) ?? 0) + 1);
  if (e.opening) openMap.set(e.opening, (openMap.get(e.opening) ?? 0) + 1);
  if (e.ending) endMap.set(e.ending, (endMap.get(e.ending) ?? 0) + 1);
  for (const f of e.faqs) faqMap.set(f, (faqMap.get(f) ?? 0) + 1);
}

const dupParas = Array.from(paraMap.values()).filter((c) => c > 1).length;
const dupOpenings = Array.from(openMap.values()).filter((c) => c > 1).length;
const dupEndings = Array.from(endMap.values()).filter((c) => c > 1).length;
const dupFaqs = Array.from(faqMap.values()).filter((c) => c > 1).length;

console.log(`03 文章总数: ${articleFiles.length} (期望 120), 达标: ${articleFiles.length - belowTarget}/${articleFiles.length}, 万字达标: ${count10kPassed}/24, 有效汉字总量: ${totalArticleHanzi}`);
console.log(`04 10-gram 相似度 (共 ${pairSims.length} 组): 最高 ${maxSim.toFixed(2)}%, >8%: ${over8}, >15%: ${over15}, >30%: ${over30}`);
console.log(`05 重复检测: 段落=${dupParas}, 开头=${dupOpenings}, 结尾=${dupEndings}, FAQ=${dupFaqs}`);
console.log('   最高相似度前 20 组:');
pairSims.slice(0, 20).forEach((p, idx) => console.log(`     ${String(idx + 1).padStart(2, '0')}. ${p.a} <-> ${p.b}: ${p.sim.toFixed(2)}%`));
console.log(`06 文章禁用词/AI套话/绝对化命中: ${articleForbiddenHits.length}`);

// Built dist-prod & dist checks
const prodDir = 'dist-prod';
const previewDir = 'dist';
if (!existsSync(prodDir) || !existsSync(previewDir)) {
  console.error('Missing dist or dist-prod.');
  process.exit(1);
}

const prodHtmlFiles = walkFiles(prodDir, '.html');
const routeSet = new Set<string>();
const inboundCounts = new Map<string, number>();
const titles = new Map<string, string[]>();
const descs = new Map<string, string[]>();
const missingH1: string[] = [];
const missingCanonical: string[] = [];
const invalidJsonLd: string[] = [];
const brokenLinks: string[] = [];
const indexableRoutes = new Set<string>();
const prodForbiddenHits: string[] = [];

for (const file of prodHtmlFiles) {
  const rel = file.slice(prodDir.length).replace(/\\/g, '/');
  const route = rel === '/index.html' ? '/' : rel.replace(/\/index\.html$/, '/');
  routeSet.add(route);
  routeSet.add(rel);
  inboundCounts.set(route, 0);
}

for (const file of prodHtmlFiles) {
  const rel = file.slice(prodDir.length).replace(/\\/g, '/');
  const route = rel === '/index.html' ? '/' : rel.replace(/\/index\.html$/, '/');
  const html = readFileSync(file, 'utf-8');

  const visibleHtml = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  for (const w of [...FORBIDDEN_INTERNAL, ...AI_CLICHES, ...ABSOLUTE_CLAIMS]) {
    if (visibleHtml.includes(w)) prodForbiddenHits.push(`${route}: ${w}`);
  }

  const tMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = tMatch?.[1]?.trim() ?? '';
  if (title) {
    const arr = titles.get(title) ?? [];
    arr.push(route);
    titles.set(title, arr);
  }

  const dMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
  const desc = dMatch?.[1]?.trim() ?? '';
  if (desc) {
    const arr = descs.get(desc) ?? [];
    arr.push(route);
    descs.set(desc, arr);
  }

  if (!/<h1[\s>]/i.test(html)) missingH1.push(route);
  if (!/<link\s+rel="canonical"/i.test(html)) missingCanonical.push(route);

  const robotsMatch = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i);
  if (robotsMatch?.[1] === 'index,follow') {
    indexableRoutes.add(route);
  }

  const ldMatches = html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi);
  for (const m of ldMatches) {
    try {
      JSON.parse(m[1]);
    } catch {
      invalidJsonLd.push(route);
    }
  }

  const hrefMatches = html.matchAll(/href="(\/[^"#?]*)(?:[#?][^"]*)?"/gi);
  for (const m of hrefMatches) {
    const target = m[1];
    if (
      target.startsWith('/icons/') ||
      target.startsWith('/images/') ||
      target.startsWith('/_astro/') ||
      target.startsWith('/pagefind/') ||
      target === '/favicon.ico' ||
      target === '/favicon.svg' ||
      target === '/apple-touch-icon.png' ||
      target === '/rss.xml'
    ) {
      continue;
    }
    const normalized = target.endsWith('/') || target.endsWith('.html') ? target : `${target}/`;
    if (!routeSet.has(normalized) && !routeSet.has(target)) {
      brokenLinks.push(`${route} -> ${target}`);
    } else if (normalized !== route) {
      inboundCounts.set(normalized, (inboundCounts.get(normalized) ?? 0) + 1);
    }
  }
}

// Check orphan articles & orphan dictionary entries
const orphanArticles = Array.from(inboundCounts.entries())
  .filter(([r, c]) => (r.startsWith('/guides/') || r.startsWith('/reviews/') || r.startsWith('/wiki/')) && r !== '/wiki/' && c === 0)
  .map(([r]) => r);
const orphanDict = Array.from(inboundCounts.entries())
  .filter(([r, c]) => r.startsWith('/dictionary/') && r !== '/dictionary/' && c === 0)
  .map(([r]) => r);

// Check all 30 brand affiliate links appear in dist-prod/brands/index.html or /brands/[slug]/index.html
let affiliateMissing = 0;
for (const b of BRANDS) {
  const bHtml = readFileSync(join(prodDir, 'brands', b.slug, 'index.html'), 'utf-8');
  if (!bHtml.includes(b.registerUrl.replace(/&/g, '&amp;')) && !bHtml.includes(b.registerUrl)) {
    affiliateMissing++;
  }
}

const dupTitles = Array.from(titles.entries()).filter(([, r]) => r.length > 1);
const dupDescs = Array.from(descs.entries()).filter(([, r]) => r.length > 1);

const sitemapFiles = readdirSync(prodDir).filter((f) => f.startsWith('sitemap-') && f.endsWith('.xml') && f !== 'sitemap-index.xml');
const sitemapUrls = new Set<string>();
for (const sf of sitemapFiles) {
  const xml = readFileSync(join(prodDir, sf), 'utf-8');
  for (const m of xml.matchAll(/<loc>https:\/\/jichangshenqi\.wiki([^<]*)<\/loc>/g)) {
    sitemapUrls.add(m[1]);
  }
}
const inIndexNotSitemap = Array.from(indexableRoutes).filter((r) => !sitemapUrls.has(r));
const inSitemapNotIndex = Array.from(sitemapUrls).filter((r) => !indexableRoutes.has(r));

const previewHome = readFileSync(join(previewDir, 'index.html'), 'utf-8');
const previewHasNoindex = /<meta\s+name="robots"\s+content="noindex,nofollow"/i.test(previewHome);
const prodRobots = readFileSync(join(prodDir, 'robots.txt'), 'utf-8');
const prodHasSitemapInRobots = prodRobots.includes('Sitemap: https://jichangshenqi.wiki/sitemap-index.xml');
const pagefindExists = existsSync(join(prodDir, 'pagefind/pagefind.js'));

console.log(`07 生产 HTML 总数: ${prodHtmlFiles.length}, 禁用词命中: ${prodForbiddenHits.length}`);
if (prodForbiddenHits.length) console.log(prodForbiddenHits.slice(0, 10));
console.log(`08 30家品牌推广链接完整性缺失数: ${affiliateMissing}`);
console.log(`09 孤立文章数: ${orphanArticles.length}, 孤立词条数: ${orphanDict.length}`);
console.log(`10 站内断链数: ${brokenLinks.length}`);
if (brokenLinks.length) console.log(brokenLinks.slice(0, 10));
console.log(`11 重复 Title 数: ${dupTitles.length}, 重复 Description 数: ${dupDescs.length}`);
console.log(`12 缺失 H1 数: ${missingH1.length}, 缺失 Canonical 数: ${missingCanonical.length}, 无效 JSON-LD 数: ${invalidJsonLd.length}`);
console.log(`13 可索引页面数: ${indexableRoutes.size}, Sitemap URL 数: ${sitemapUrls.size}, 双向差集: +${inIndexNotSitemap.length} / -${inSitemapNotIndex.length}`);
if (inSitemapNotIndex.length) console.log('inSitemapNotIndex:', inSitemapNotIndex);
console.log(`14 Pagefind 索引: ${pagefindExists}, 生产 robots.txt: ${prodHasSitemapInRobots}, 预览 noindex: ${previewHasNoindex}, 404.html: ${existsSync(join(prodDir, '404.html'))}`);
