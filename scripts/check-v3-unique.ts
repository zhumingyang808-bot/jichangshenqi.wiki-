import fs from 'node:fs';
import path from 'node:path';

const dir = '.backup-v3/src/content/articles';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const paraCount = new Map<string, number>();
const fileParas = new Map<string, string[]>();

for (const f of files) {
  const raw = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^---[\s\S]*?---\s*/, '');
  const paras = raw.split(/\n{2,}/).map((p) => p.trim()).filter((p) => p.length > 20);
  fileParas.set(f, paras);
  const seen = new Set<string>();
  for (const p of paras) {
    if (!seen.has(p)) {
      seen.add(p);
      paraCount.set(p, (paraCount.get(p) || 0) + 1);
    }
  }
}

let totalUniqueHanzi = 0;
let filesWithUnique = 0;
const samples: string[] = [];
for (const [f, paras] of fileParas) {
  const uniq = paras.filter((p) => (paraCount.get(p) || 0) === 1);
  const h = (uniq.join('\n').match(/[\u4e00-\u9fff]/g) || []).length;
  totalUniqueHanzi += h;
  if (h > 500) filesWithUnique++;
  if (samples.length < 5) samples.push(`${f}: ${h} hanzi`);
}

console.log({ files: files.length, filesWithUnique, totalUniqueHanzi, avgUnique: Math.round(totalUniqueHanzi / files.length), samples });
