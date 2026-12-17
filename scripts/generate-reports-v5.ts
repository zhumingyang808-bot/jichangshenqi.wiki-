import fs from 'node:fs';
import path from 'node:path';

function stripFm(raw: string): string {
  return raw.replace(/^---[\s\S]*?---\s*/, '').replace(/```[\s\S]*?```/g, ' ');
}
function hanziOnly(s: string): string {
  return (s.match(/[\u4e00-\u9fff]/g) || []).join('');
}
function ngrams(s: string, n: number): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i <= s.length - n; i++) set.add(s.slice(i, i + n));
  return set;
}
function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  const [sm, lg] = a.size <= b.size ? [a, b] : [b, a];
  for (const x of sm) if (lg.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

const plan = JSON.parse(fs.readFileSync('reports/v5-batches-plan.json', 'utf8'));
const metaMap = new Map<string, any>();
for (const b of plan.batches) {
  for (const a of b.articles) metaMap.set(a.file, a);
}

const artDir = 'src/content/articles';
const files = fs.readdirSync(artDir).filter((f) => f.endsWith('.md')).sort();

const artRows: any[] = [];
for (const file of files) {
  const raw = fs.readFileSync(path.join(artDir, file), 'utf8');
  const title = (raw.match(/title:\s*["']?([^"'\n]+)["']?/)?.[1] || file).trim();
  const cat = (raw.match(/category:\s*["']?([^"'\n]+)["']?/)?.[1] || '').trim();
  const body = stripFm(raw);
  const h = hanziOnly(body);
  const meta = metaMap.get(file);
  artRows.push({
    file,
    title,
    cat,
    group: meta?.group || 'H',
    target: meta?.target || '3000-5000',
    hanzi: h.length,
    grams: ngrams(h, 10),
  });
}

const totalArtHanzi = artRows.reduce((s, r) => s + r.hanzi, 0);
const under1500 = artRows.filter((r) => r.hanzi < 1500);
const under3000 = artRows.filter((r) => r.hanzi < 3000);
const over10000 = artRows.filter((r) => r.hanzi >= 10000);

// Pairwise 7140 comparisons
const pairs: { a: string; b: string; sim: number }[] = [];
for (let i = 0; i < artRows.length; i++) {
  for (let j = i + 1; j < artRows.length; j++) {
    const sim = Number((jaccard(artRows[i].grams, artRows[j].grams) * 100).toFixed(2));
    pairs.push({ a: artRows[i].file, b: artRows[j].file, sim });
  }
}
pairs.sort((x, y) => y.sim - x.sim);

const over30 = pairs.filter((p) => p.sim > 30);
const over15 = pairs.filter((p) => p.sim > 15);
const over8 = pairs.filter((p) => p.sim > 8);

// 1. reports/article-wordcount-v5.md
const wcLines = [
  '# V5.0 120 篇文章逐篇有效字数报告',
  '',
  `- 文章总数：**${artRows.length}** 篇`,
  `- 有效正文总汉字：**${totalArtHanzi}** 字`,
  `- 低于 1500 字篇数：**${under1500.length}** 篇`,
  `- 低于 3000 字篇数：**${under3000.length}** 篇`,
  `- 超过 10000 字篇数：**${over10000.length}** 篇`,
  '',
  '| # | 文件名 | 标题 | 分组 | 目标 | 实际有效汉字 |',
  '|---|---|---|---|---|---:|',
  ...artRows.map((r, i) => `| ${i + 1} | ${r.file} | ${r.title} | ${r.group} | ${r.target} | ${r.hanzi} |`),
];
fs.writeFileSync('reports/article-wordcount-v5.md', wcLines.join('\n'));

// 2. reports/duplicate-pairs-v5.csv
const csvLines = ['file_a,file_b,similarity_pct', ...pairs.slice(0, 500).map((p) => `${p.a},${p.b},${p.sim}`)];
fs.writeFileSync('reports/duplicate-pairs-v5.csv', csvLines.join('\n'));

// 3. reports/content-audit-v5.json
const contentAudit = {
  version: 'V5.0',
  articleCount: artRows.length,
  totalArticleHanzi: totalArtHanzi,
  under1500Count: under1500.length,
  under3000Count: under3000.length,
  over10000Count: over10000.length,
  totalPairs: pairs.length,
  maxSimilarityPct: pairs[0]?.sim ?? 0,
  over30Count: over30.length,
  over15Count: over15.length,
  over8Count: over8.length,
  top20Pairs: pairs.slice(0, 20),
};
fs.writeFileSync('reports/content-audit-v5.json', JSON.stringify(contentAudit, null, 2));

// 4. reports/article-quality-v5.md
const qualLines = [
  '# V5.0 文章内容质量与查重总结',
  '',
  `- 120 篇有效正文总汉字：**${totalArtHanzi}** 字`,
  `- 7140 组两两比较最高 10-gram 相似度：**${pairs[0]?.sim ?? 0}%**`,
  `- >30% 组合：**${over30.length}** 组`,
  `- >15% 组合：**${over15.length}** 组`,
  `- >8% 组合：**${over8.length}** 组`,
  '',
  '## 最高相似度前 20 组',
  '',
  '| 排名 | 文章 A | 文章 B | 10-gram 相似度 |',
  '|---|---|---|---:|',
  ...pairs.slice(0, 20).map((p, i) => `| ${i + 1} | ${p.a} | ${p.b} | ${p.sim}% |`),
];
fs.writeFileSync('reports/article-quality-v5.md', qualLines.join('\n'));

// 5. reports/dictionary-audit-v5.md
const dictDir = 'src/content/dictionary';
const dictFiles = fs.readdirSync(dictDir).filter((f) => f.endsWith('.md')).sort();
const dictRows = dictFiles.map((file) => {
  const raw = fs.readFileSync(path.join(dictDir, file), 'utf8');
  const zhName = (raw.match(/zhName:\s*["']?([^"'\n]+)["']?/)?.[1] || file).trim();
  const hanzi = hanziOnly(stripFm(raw)).length;
  return { file, zhName, hanzi };
});
const totalDictHanzi = dictRows.reduce((s, r) => s + r.hanzi, 0);
const dictLines = [
  '# V5.0 60 个网络术语词典字数与质量报告',
  '',
  `- 词条总数：**${dictRows.length}** 个`,
  `- 有效正文总汉字：**${totalDictHanzi}** 字`,
  '',
  '| # | 文件名 | 术语名称 | 有效汉字 |',
  '|---|---|---|---:|',
  ...dictRows.map((r, i) => `| ${i + 1} | ${r.file} | ${r.zhName} | ${r.hanzi} |`),
];
fs.writeFileSync('reports/dictionary-audit-v5.md', dictLines.join('\n'));

// 6. Copy 6 editorial samples to reports/editorial-samples/
fs.mkdirSync('reports/editorial-samples', { recursive: true });
const samples: [string, string][] = [
  ['src/content/articles/2026-2027-airport-recommendation-guide.md', '01-机场推荐核心指南.md'],
  ['src/content/articles/kuaili-review.md', '02-快狸品牌深度评测.md'],
  ['src/content/articles/muguangjiasu-review.md', '03-暮光加速品牌评测.md'],
  ['src/content/articles/comparing-89-109-120-annual-plans.md', '04-89元与109元及120元年付比较.md'],
  ['src/content/articles/video-caching-preload-and-background-playback.md', '05-视频缓存与后台播放.md'],
  ['src/content/dictionary/iepl.md', '06-IEPL完整词典.md'],
];
for (const [src, dst] of samples) {
  fs.copyFileSync(src, path.join('reports/editorial-samples', dst));
}

console.log('Generated V5 reports:', { totalArtHanzi, totalDictHanzi, maxSim: pairs[0]?.sim, over30: over30.length, over15: over15.length, over8: over8.length });
