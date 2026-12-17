import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BRANDS } from '../src/data/brands.ts';
import { PLANS } from '../src/data/plans.ts';
import { TOOLS } from '../src/data/tools.ts';
import { calculatePlanCost } from '../src/utils/pricing.ts';

function countHanzi(text: string): number {
  return text.match(/[\u4e00-\u9fff]/g)?.length ?? 0;
}

function walkHtml(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkHtml(full, acc);
    else if (name.endsWith('.html')) acc.push(full);
  }
  return acc;
}

// 1. keyword-url-map.csv
const kwRows = [
  'keyword,intent,url,page_type',
  '"机场神器,机场查询,套餐对比",工作台查询与对比,https://jichangshenqi.wiki/,首页',
  '"机场推荐,机场怎么选择",选购推荐与场景匹配,https://jichangshenqi.wiki/recommend/,推荐专题',
  '"机场排行榜,机场排名",完整30家榜单比较,https://jichangshenqi.wiki/ranking/,排行榜',
  '"机场品牌查询,机场信息",品牌档案检索,https://jichangshenqi.wiki/brands/,品牌库',
  '"机场价格,月付套餐,年付费用",全量套餐价格查询,https://jichangshenqi.wiki/plans/,价格库',
  '"机场对比,多品牌对比",2-4家横向对比,https://jichangshenqi.wiki/compare/,对比工具页',
  '"机场评测,深度比较",编辑比较专题,https://jichangshenqi.wiki/comparisons/,比较中心',
  '"便宜机场,预算选择",分预算筛查,https://jichangshenqi.wiki/budget/,预算专题',
  '"不限时流量,一次性流量",按量与月付对比,https://jichangshenqi.wiki/guides/onetime-vs-monthly-breakeven/,专题文章',
  '"机场稳定性,网络质量",稳定性监测方法,https://jichangshenqi.wiki/stability/,稳定性专题',
  '"客户端指南,Windows,iPhone",平台客户端兼容,https://jichangshenqi.wiki/clients/,客户端中心',
  '"机场百科,网络知识",基础网络科普,https://jichangshenqi.wiki/wiki/,百科中心',
  '"IEPL,IPLC,BGP,流量倍率",网络术语词典,https://jichangshenqi.wiki/dictionary/,术语词典',
  '"费用计算,流量估算,倍率换算",13款在线工具,https://jichangshenqi.wiki/tools/,工具中心',
  '"网络故障排查,订阅失败",故障定位步骤,https://jichangshenqi.wiki/troubleshooting/,排障中心',
];
writeFileSync('reports/keyword-url-map.csv', kwRows.join('\n'), 'utf-8');

// 2. brand-fact-check.md
const brandLines = [
  '# 品牌事实与价格计算核查报告 (V4.0)',
  '',
  `- 品牌总数：**${BRANDS.length}** 家`,
  `- 套餐总数：**${PLANS.length}** 款`,
  `- 前六推荐顺序：${BRANDS.slice(0, 6).map((b) => `TOP ${String(b.rank).padStart(2, '0')} ${b.name}`).join(' → ')}`,
  '',
  '| 序号 | 品牌 | 套餐数量 | 月付入门 | 流量额度 | 每GB成本 | 优惠码 | 邀请码 | 链接状态 |',
  '|---|---|---:|---:|---:|---:|---|---|---|',
];
for (const b of BRANDS) {
  const bPlans = PLANS.filter((p) => p.brandId === b.id);
  const entry = bPlans.find((p) => p.billingCycle === 'monthly' && p.isEntry) ?? bPlans[0];
  const cost = entry
    ? calculatePlanCost({
        price: entry.price,
        billingCycle: entry.billingCycle,
        monthlyQuotaGb: entry.monthlyQuotaGb,
        totalQuotaGb: entry.totalQuotaGb,
        resetsMonthly: entry.resetsMonthly,
        multiplier: entry.multiplier,
      })
    : null;
  const q = entry ? (entry.monthlyQuotaGb ?? entry.totalQuotaGb) : null;
  brandLines.push(
    `| ${b.rank} | ${b.name} | ${bPlans.length} | ¥${entry?.price ?? '—'} | ${q ? `${q} GB` : '暂未公布'} | ${cost?.costPerGb !== null && cost?.costPerGb !== undefined ? `¥${cost.costPerGb.toFixed(3)}/GB` : '—'} | ${b.couponCode ?? '暂无'} | ${b.inviteCode} | 完整保留 |`
  );
}
writeFileSync('reports/brand-fact-check.md', brandLines.join('\n'), 'utf-8');

// 3. article-wordcount-v4.md (120 articles + 60 dictionary terms)
const articleFiles = readdirSync('src/content/articles').filter((f) => f.endsWith('.md')).sort();
const dictFiles = readdirSync('src/content/dictionary').filter((f) => f.endsWith('.md')).sort();

const wcLines: string[] = [
  '# 120篇文章与60个词典词条有效汉字统计 (V4.0)',
  '',
  '## 一、120篇正式文章逐篇字数',
  '',
  '| 序号 | 文件名 | 标题 | 有效汉字 |',
  '|---|---|---|---:|',
];
let totalArtHanzi = 0;
articleFiles.forEach((f, idx) => {
  const raw = readFileSync(join('src/content/articles', f), 'utf-8');
  const t = raw.match(/^title:\s*"([^"]+)"/m)?.[1] ?? f;
  const body = raw.replace(/^---[\s\S]*?---\r?\n/, '').replace(/```[\s\S]*?```/g, '').replace(/\|[^\n]+\|/g, '');
  const h = countHanzi(body);
  totalArtHanzi += h;
  wcLines.push(`| ${idx + 1} | ${f} | ${t} | ${h} |`);
});
wcLines.push('', `**120 篇文章有效正文汉字总计：${totalArtHanzi}**`, '', '## 二、60个网络术语词典逐条字数', '', '| 序号 | 文件名 | 词条名 | 有效汉字 |', '|---|---|---|---:|');

let totalDictHanzi = 0;
dictFiles.forEach((f, idx) => {
  const raw = readFileSync(join('src/content/dictionary', f), 'utf-8');
  const t = raw.match(/^zhName:\s*"([^"]+)"/m)?.[1] ?? f;
  const body = raw.replace(/^---[\s\S]*?---\r?\n/, '').replace(/```[\s\S]*?```/g, '').replace(/\|[^\n]+\|/g, '');
  const h = countHanzi(body);
  totalDictHanzi += h;
  wcLines.push(`| ${idx + 1} | ${f} | ${t} | ${h} |`);
});
wcLines.push('', `**60 个词典词条有效汉字总计：${totalDictHanzi}**`);
writeFileSync('reports/article-wordcount-v4.md', wcLines.join('\n'), 'utf-8');

// 4. seo-audit-v4.json & internal-links-v4.json from dist-prod
const prodDir = 'dist-prod';
const htmlFiles = walkHtml(prodDir);
const routes = new Set<string>();
const inbound = new Map<string, number>();
for (const f of htmlFiles) {
  const rel = f.slice(prodDir.length).replace(/\\/g, '/');
  const r = rel === '/index.html' ? '/' : rel.replace(/\/index\.html$/, '/');
  routes.add(r);
  inbound.set(r, 0);
}

const indexable: string[] = [];
const noindexPages: string[] = [];
const broken: string[] = [];

for (const f of htmlFiles) {
  const rel = f.slice(prodDir.length).replace(/\\/g, '/');
  const r = rel === '/index.html' ? '/' : rel.replace(/\/index\.html$/, '/');
  const html = readFileSync(f, 'utf-8');
  const rob = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i)?.[1] ?? '';
  if (rob === 'index,follow') indexable.push(r);
  else noindexPages.push(r);

  for (const m of html.matchAll(/href="(\/[^"#?]*)(?:[#?][^"]*)?"/gi)) {
    const t = m[1];
    if (t.startsWith('/icons/') || t.startsWith('/images/') || t.startsWith('/_astro/') || t.startsWith('/pagefind/') || t.startsWith('/favicon') || t === '/apple-touch-icon.png' || t === '/rss.xml') continue;
    const norm = t.endsWith('/') || t.endsWith('.html') ? t : `${t}/`;
    if (!routes.has(norm) && !routes.has(t)) broken.push(`${r} -> ${t}`);
    else if (norm !== r) inbound.set(norm, (inbound.get(norm) ?? 0) + 1);
  }
}

const orphanArticles = Array.from(inbound.entries()).filter(([r, c]) => (r.startsWith('/guides/') || r.startsWith('/reviews/') || r.startsWith('/wiki/')) && r !== '/wiki/' && c === 0).map(([r]) => r);
const orphanDict = Array.from(inbound.entries()).filter(([r, c]) => r.startsWith('/dictionary/') && r !== '/dictionary/' && c === 0).map(([r]) => r);

writeFileSync('reports/internal-links-v4.json', JSON.stringify({
  totalHtmlPages: htmlFiles.length,
  brokenLinksCount: broken.length,
  orphanArticlesCount: orphanArticles.length,
  orphanDictionaryCount: orphanDict.length,
  brokenLinks: broken,
}, null, 2), 'utf-8');

writeFileSync('reports/seo-audit-v4.json', JSON.stringify({
  totalHtmlPages: htmlFiles.length,
  indexableCount: indexable.length,
  noindexCount: noindexPages.length,
  noindexPages,
  toolsCount: TOOLS.length,
}, null, 2), 'utf-8');

// 5. content-audit-v4.md
const beforeAudit = JSON.parse(readFileSync('reports/duplicate-audit-before.json', 'utf-8'));
const afterAudit = JSON.parse(readFileSync('reports/duplicate-audit-after.json', 'utf-8'));
const contentAuditMd = `# 内容查重与整改前后对比报告 (V4.0)

| 指标 | 整改前 (V3.0) | 整改后 (V4.0) |
|---|---:|---:|
| 文章总数 | ${beforeAudit.totalArticles} | ${afterAudit.totalArticles} |
| 两两比较总组数 | ${beforeAudit.totalPairs} | ${afterAudit.totalPairs} |
| 最高 10-gram Jaccard 相似度 | ${beforeAudit.maxSim10}% | ${afterAudit.maxSim10}% |
| >30% 高相似组合数 | ${beforeAudit.over30Count} | ${afterAudit.over30Count} |
| >15% 组合数 | ${beforeAudit.over15Count} | ${afterAudit.over15Count} |
| >8% 复查组合数 | ${beforeAudit.over8Count} | ${afterAudit.over8Count} |
| 跨篇重复段落 | ${beforeAudit.duplicateParagraphCount} | ${afterAudit.duplicateParagraphCount} |
| 重复 FAQ | ${beforeAudit.duplicateFaqCount} | ${afterAudit.duplicateFaqCount} |
| 文章内部自重复文件数 | ${beforeAudit.intraArticleRepeatFiles} | ${afterAudit.intraArticleRepeatFiles} |
| 120 篇有效正文汉字 | — | ${totalArtHanzi} |
| 60 个词典词条汉字 | — | ${totalDictHanzi} |
`;
writeFileSync('reports/content-audit-v4.md', contentAuditMd, 'utf-8');
console.log('Generated all V4 reports in reports/.');
