import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

mkdirSync('reports', { recursive: true });

function extractCleanProse(raw: string): {
  title: string;
  fm: string;
  body: string;
  headings: string[];
  paragraphs: string[];
  sentences: string[];
  faqs: string[];
  hanziOnly: string;
  hanziCount: number;
} {
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const fm = fmMatch?.[1] ?? '';
  const body = fmMatch?.[2] ?? raw;
  const titleMatch = fm.match(/^title:\s*"([^"]+)"/m);
  const title = titleMatch?.[1] ?? '';
  const faqs = Array.from(fm.matchAll(/^\s*-\s*q:\s*"([^"]+)"/gm)).map((m) => m[1]);

  const noCode = body.replace(/```[\s\S]*?```/g, '').replace(/\|[^\n]+\|/g, '');
  const headings = Array.from(noCode.matchAll(/^#{1,4}\s+(.+)$/gm)).map((m) => m[1].trim());

  const paragraphs = noCode
    .split(/\r?\n\r?\n+/)
    .map((p) => p.replace(/^#{1,4}\s+.*$/gm, '').trim())
    .filter((p) => (p.match(/[\u4e00-\u9fff]/g)?.length ?? 0) >= 25);

  const sentences = noCode
    .replace(/^#{1,4}\s+.*$/gm, '')
    .split(/[。！？\n]+/)
    .map((s) => s.trim())
    .filter((s) => (s.match(/[\u4e00-\u9fff]/g)?.length ?? 0) >= 18);

  const hanziOnly = noCode.replace(/[^\u4e00-\u9fff]/g, '');
  return {
    title,
    fm,
    body: noCode,
    headings,
    paragraphs,
    sentences,
    faqs,
    hanziOnly,
    hanziCount: hanziOnly.length,
  };
}

function makeNgrams(text: string, n: number): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i <= text.length - n; i++) {
    set.add(text.slice(i, i + n));
  }
  return set;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let inter = 0;
  for (const g of a) if (b.has(g)) inter++;
  return (inter / Math.max(1, a.size + b.size - inter)) * 100;
}

// 1. Validate algorithm with synthetic samples
const sampleA = '机场套餐的每单位流量成本需要结合月付金额与月度流量配额共同核算，并留意流量倍率与重置周期规则。';
const sampleB = '机场套餐的每单位流量成本需要结合月付金额与月度流量配额共同核算，并留意流量倍率与重置周期规则。';
const sampleC = '家用路由器在开启双重网络地址转换后，可能导致端口映射失效与无线网络延迟抖动增大。';
assert.equal(Math.round(jaccard(makeNgrams(sampleA.replace(/[^\u4e00-\u9fff]/g, ''), 10), makeNgrams(sampleB.replace(/[^\u4e00-\u9fff]/g, ''), 10))), 100);
assert.equal(jaccard(makeNgrams(sampleA.replace(/[^\u4e00-\u9fff]/g, ''), 10), makeNgrams(sampleC.replace(/[^\u4e00-\u9fff]/g, ''), 10)), 0);

const mode = process.argv.includes('--after') ? 'after' : 'before';
const dir = 'src/content/articles';
const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();

const docs = files.map((file) => {
  const raw = readFileSync(join(dir, file), 'utf-8');
  const parsed = extractCleanProse(raw);
  return {
    file,
    path: `src/content/articles/${file}`,
    ...parsed,
    g10: makeNgrams(parsed.hanziOnly, 10),
    g5: makeNgrams(parsed.hanziOnly, 5),
  };
});

interface PairRecord {
  fileA: string;
  titleA: string;
  fileB: string;
  titleB: string;
  sim10: number;
  sim5: number;
  sharedParagraphs: number;
  sharedSample: string;
}

const pairs: PairRecord[] = [];
let over8 = 0;
let over15 = 0;
let over30 = 0;

for (let i = 0; i < docs.length; i++) {
  for (let j = i + 1; j < docs.length; j++) {
    const a = docs[i];
    const b = docs[j];
    const sim10 = jaccard(a.g10, b.g10);
    const sim5 = jaccard(a.g5, b.g5);
    if (sim10 > 8) over8++;
    if (sim10 > 15) over15++;
    if (sim10 > 30) over30++;

    const pSetA = new Set(a.paragraphs);
    const shared = b.paragraphs.filter((p) => pSetA.has(p));

    pairs.push({
      fileA: a.file,
      titleA: a.title,
      fileB: b.file,
      titleB: b.title,
      sim10: Number(sim10.toFixed(2)),
      sim5: Number(sim5.toFixed(2)),
      sharedParagraphs: shared.length,
      sharedSample: shared[0]?.slice(0, 90) ?? '',
    });
  }
}

pairs.sort((x, y) => y.sim10 - x.sim10);

// Repeated paragraphs, sentences, headings, FAQs, intra-article repeats
const paraOccurrences = new Map<string, string[]>();
const sentOccurrences = new Map<string, string[]>();
const headOccurrences = new Map<string, string[]>();
const faqOccurrences = new Map<string, string[]>();
const intraRepeats: { file: string; count: number }[] = [];

for (const d of docs) {
  const seenLocal = new Set<string>();
  let localDup = 0;
  for (const p of d.paragraphs) {
    if (seenLocal.has(p)) localDup++;
    seenLocal.add(p);
    const arr = paraOccurrences.get(p) ?? [];
    arr.push(d.file);
    paraOccurrences.set(p, arr);
  }
  if (localDup > 0) intraRepeats.push({ file: d.file, count: localDup });

  for (const s of d.sentences) {
    const arr = sentOccurrences.get(s) ?? [];
    arr.push(d.file);
    sentOccurrences.set(s, arr);
  }
  for (const h of d.headings) {
    const arr = headOccurrences.get(h) ?? [];
    arr.push(d.file);
    headOccurrences.set(h, arr);
  }
  for (const f of d.faqs) {
    const arr = faqOccurrences.get(f) ?? [];
    arr.push(d.file);
    faqOccurrences.set(f, arr);
  }
}

const dupParas = Array.from(paraOccurrences.entries()).filter(([, fs]) => new Set(fs).size > 1);
const dupSents = Array.from(sentOccurrences.entries()).filter(([, fs]) => new Set(fs).size > 1);
const dupHeads = Array.from(headOccurrences.entries()).filter(([, fs]) => new Set(fs).size > 1);
const dupFaqs = Array.from(faqOccurrences.entries()).filter(([, fs]) => new Set(fs).size > 1);

const summary = {
  mode,
  generatedAt: new Date().toISOString(),
  algorithm: 'Chinese-character 10-gram & 5-gram Jaccard similarity',
  totalArticles: docs.length,
  totalPairs: pairs.length,
  maxSim10: pairs[0]?.sim10 ?? 0,
  maxSim5: Math.max(...pairs.map((p) => p.sim5), 0),
  over8Count: over8,
  over15Count: over15,
  over30Count: over30,
  duplicateParagraphCount: dupParas.length,
  duplicateSentenceCount: dupSents.length,
  duplicateHeadingCount: dupHeads.length,
  duplicateFaqCount: dupFaqs.length,
  intraArticleRepeatFiles: intraRepeats.length,
  top50Pairs: pairs.slice(0, 50),
};

writeFileSync(`reports/duplicate-audit-${mode}.json`, JSON.stringify(summary, null, 2), 'utf-8');

const csvHeader = 'rank,fileA,fileB,sim10_pct,sim5_pct,sharedParagraphs,sharedSample\n';
const csvRows = pairs
  .slice(0, mode === 'before' ? 200 : 500)
  .map(
    (p, idx) =>
      `${idx + 1},"${p.fileA}","${p.fileB}",${p.sim10},${p.sim5},${p.sharedParagraphs},"${p.sharedSample.replace(/"/g, '""')}"`
  )
  .join('\n');
writeFileSync(`reports/duplicate-pairs-${mode}.csv`, csvHeader + csvRows, 'utf-8');

if (mode === 'before') {
  const mdLines: string[] = [
    '# 重复段落与高相似文章调查报告（整改前）',
    '',
    `- **文章总数**：${docs.length} 篇（两两组合 ${pairs.length} 组）`,
    `- **最高 10-gram 相似度**：${summary.maxSim10}%`,
    `- **>8% / >15% / >30% 组数**：${over8} / ${over15} / ${over30}`,
    `- **跨篇重复段落**：${dupParas.length} 处；**跨篇重复长句**：${dupSents.length} 句；**重复 FAQ**：${dupFaqs.length} 组；**文章内自重复文件数**：${intraRepeats.length}`,
    '',
    '## 真实根因诊断',
    '',
    '1. `scripts/generate-articles-v3.ts` 中所有 120 篇文章共用了同一套 `CONTEXT_BLOCKS`（仅 5 个句型模板）与 `OPENERS`/`endTemplates` 骨架。',
    '2. 万字文章循环调用该 5 个模板 20–30 次，导致大量 10-gram 句子框架（「考察…时，先看…」「进一步代入…算例模型」「按照十进制网络传输换算标准…」）在全部 7,140 组两两对比中反复命中，从而使 7,140 组全部 >15%、最高达 43.67%。',
    '3. 同时，`faqs` 中第二问使用了高度近似的模板句，导致产生重复 FAQ。',
    '',
    '## 相似度最高前 50 组明细',
    '',
    '| 排名 | 文章 A | 文章 B | 10-gram | 5-gram | 相同段落 | 原因 |',
    '|---|---|---|---:|---:|---:|---|',
    ...pairs.slice(0, 50).map((p, i) => `| ${i + 1} | ${p.fileA} | ${p.fileB} | ${p.sim10}% | ${p.sim5}% | ${p.sharedParagraphs} | 共用生成骨架与算例句式 |`),
  ];
  writeFileSync('reports/repeated-paragraphs.md', mdLines.join('\n'), 'utf-8');

  const planMd = `# 内容逐篇深度重构方案（V4.0）

## 整改目标

1. 彻底废除单一循环拼接骨架，改为按文章主题（选购研究、品牌评测、横向比较、预算算例、客户端系统、网络百科、故障排查、AI办公、影音流量、长期风险）独立组织章节、案例、表格与问答。
2. 消除全部跨篇重复段落、重复长句、重复 FAQ 与文章内部自重复。
3. 保留全部 120 篇正式 URL、真实品牌数据、计价公式与 60 个词典词条。
4. 在不注水、不降低可读性的前提下，将 10-gram 最高相似度压低至 15% 以下、重复段落清零、重复 FAQ 清零。
`;
  writeFileSync('reports/content-rewrite-plan.md', planMd, 'utf-8');
}

console.log(`[duplicate-audit:${mode}] max10=${summary.maxSim10}%, >8%=${over8}, >15%=${over15}, >30%=${over30}, dupParas=${dupParas.length}, dupSents=${dupSents.length}, dupFaqs=${dupFaqs.length}, intra=${intraRepeats.length}`);
