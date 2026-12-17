import fs from 'node:fs';
import path from 'node:path';

const dir = '.backup-v3/src/content/articles';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();

function hanziOnly(s: string): string {
  return (s.match(/[\u4e00-\u9fff]/g) || []).join('');
}

// Build global 10-gram document frequency across V3
const df = new Map<string, number>();
for (const f of files) {
  const raw = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^---[\s\S]*?---\s*/, '');
  const h = hanziOnly(raw);
  const seen = new Set<string>();
  for (let i = 0; i <= h.length - 10; i++) {
    const g = h.slice(i, i + 10);
    if (!seen.has(g)) {
      seen.add(g);
      df.set(g, (df.get(g) || 0) + 1);
    }
  }
}

// Measure per-file "truly unique" hanzi (paragraphs where <15% of 10-grams have df >= 5)
let totalCleanHanzi = 0;
let totalCleanFiles = 0;
for (const f of files) {
  const raw = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^---[\s\S]*?---\s*/, '');
  const paras = raw.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const cleanParas: string[] = [];
  for (const p of paras) {
    const h = hanziOnly(p);
    if (h.length < 15) {
      cleanParas.push(p);
      continue;
    }
    let shared = 0;
    const total = Math.max(1, h.length - 9);
    for (let i = 0; i <= h.length - 10; i++) {
      if ((df.get(h.slice(i, i + 10)) || 0) >= 4) shared++;
    }
    if (shared / total < 0.25) cleanParas.push(p);
  }
  const ch = hanziOnly(cleanParas.join('\n')).length;
  totalCleanHanzi += ch;
  if (ch >= 1000) totalCleanFiles++;
}

console.log({ totalCleanHanzi, avgCleanHanzi: Math.round(totalCleanHanzi / files.length), totalCleanFiles });
