import fs from 'node:fs';
import path from 'node:path';

const FORBIDDEN = [
  '在当今数字化时代', '随着互联网的不断发展', '在众多产品中脱颖而出', '本文将带你深入了解',
  '无论你是新手还是老手', '综合来看', '综上所述', '值得一提的是', '不难发现', '总的来说',
  '最重要的是选择适合自己的', '希望本文能够帮助到你',
  '根据提供的资料', '原始文件显示', '用户要求', '本文关键词', 'SEO优化', '文章扩写',
  '内容矩阵', '占位内容', '待补充', 'AI生成', '字数要求',
  '未核实', '未测试', '商业指定顺序', '非实测排名', '本站尚未独立实测', '尚未实测', '规则待核实',
  '15元月狸', '月狸套餐',
];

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

const batchArg = process.argv[2];
if (!batchArg) {
  console.error('Usage: tsx scripts/audit-batch-v5.ts <batchNumber>');
  process.exit(1);
}

const plan = JSON.parse(fs.readFileSync('reports/v5-batches-plan.json', 'utf8'));
const batch = plan.batches.find((b: any) => String(b.batch) === String(batchArg));
if (!batch) {
  console.error(`Batch ${batchArg} not found`);
  process.exit(1);
}

const artDir = 'src/content/articles';
const items: { file: string; title: string; hanzi: number; target: string; grams: Set<string>; intraDup: number; forbiddenHits: string[] }[] = [];

for (const entry of batch.articles) {
  const full = path.join(artDir, entry.file);
  const raw = fs.readFileSync(full, 'utf8');
  const body = stripFm(raw);
  const h = hanziOnly(body);
  const paras = body.split(/\n{2,}/).map((p) => p.trim()).filter((p) => hanziOnly(p).length >= 25);
  const seenPara = new Set<string>();
  let intraDup = 0;
  for (const p of paras) {
    if (seenPara.has(p)) intraDup++;
    else seenPara.add(p);
  }
  const forbiddenHits = FORBIDDEN.filter((w) => body.includes(w));
  items.push({
    file: entry.file,
    title: entry.title,
    hanzi: h.length,
    target: entry.target,
    grams: ngrams(h, 10),
    intraDup,
    forbiddenHits,
  });
}

let maxSim = 0;
const highPairs: string[] = [];
for (let i = 0; i < items.length; i++) {
  for (let j = i + 1; j < items.length; j++) {
    const sim = jaccard(items[i].grams, items[j].grams) * 100;
    if (sim > maxSim) maxSim = sim;
    if (sim > 8) {
      highPairs.push(`- ${items[i].file} <-> ${items[j].file}: ${sim.toFixed(2)}%`);
    }
  }
}

const totalHanzi = items.reduce((s, x) => s + x.hanzi, 0);
fs.mkdirSync('reports/content-batches', { recursive: true });
const lines = [
  `# V5.0 Batch ${batch.batch} 质量检查报告`,
  '',
  `- 篇数：${items.length}`,
  `- 本批有效汉字总计：${totalHanzi}`,
  `- 批内最高 10-gram 相似度：${maxSim.toFixed(2)}%`,
  `- 批内 >8% 组合数：${highPairs.length}`,
  '',
  '| 文件名 | 标题 | 有效汉字 | 目标 | 自重复 | 禁用词 |',
  '|---|---|---:|---|---:|---|',
  ...items.map((x) => `| ${x.file} | ${x.title} | ${x.hanzi} | ${x.target} | ${x.intraDup} | ${x.forbiddenHits.length ? x.forbiddenHits.join(',') : '0'} |`),
  '',
  ...(highPairs.length ? ['## 批内 >8% 相似组合', ...highPairs] : ['## 批内 >8% 相似组合', '- 无']),
];

fs.writeFileSync(`reports/content-batches/batch-${batch.batch}.md`, lines.join('\n'));
console.log(`Batch ${batch.batch}: ${items.length} articles, totalHanzi=${totalHanzi}, maxSim=${maxSim.toFixed(2)}%, >8%=${highPairs.length}`);
