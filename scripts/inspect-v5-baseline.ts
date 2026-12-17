import fs from 'node:fs';
import path from 'node:path';

// 1. Inspect Lighthouse bottlenecks
console.log('=== LIGHTHOUSE BOTTLENECKS ===');
for (const f of [
  'tool-actual-cost-mobile.json',
  'recommend-desktop.json',
  'ranking-desktop.json',
  'brand-kuaili-desktop.json',
  'guide-core-desktop.json',
  'home-desktop.json',
]) {
  const p = path.join('reports/lighthouse-v4', f);
  if (!fs.existsSync(p)) continue;
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  console.log(`\n--- ${f} ---`);
  for (const [k, v] of Object.entries<any>(d.audits || {})) {
    if (v.score !== null && v.score < 0.9) {
      console.log(`  [${k}] score=${v.score} ${v.displayValue || ''} :: ${v.title}`);
      if (v.details?.items?.length) {
        for (const item of v.details.items.slice(0, 3)) {
          console.log(`    -> ${JSON.stringify(item).slice(0, 220)}`);
        }
      }
    }
  }
}

// 2. Inspect 15.35% overlap between comparing-89-109-120-annual-plans.md and video-caching-preload-and-background-playback.md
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

const f1 = stripFm(fs.readFileSync('src/content/articles/comparing-89-109-120-annual-plans.md', 'utf8'));
const f2 = stripFm(fs.readFileSync('src/content/articles/video-caching-preload-and-background-playback.md', 'utf8'));
const g1 = ngrams(hanziOnly(f1), 10);
const g2 = ngrams(hanziOnly(f2), 10);
const shared: string[] = [];
for (const g of g1) if (g2.has(g)) shared.push(g);
console.log(`\n=== 15.35% OVERLAP INSPECTION ===`);
console.log(`g1=${g1.size}, g2=${g2.size}, shared10=${shared.length}`);
console.log('Sample shared 10-grams:', shared.slice(0, 25));

// 3. Inventory all 120 articles + V3 backup comparison
const artDir = 'src/content/articles';
const v3Dir = '.backup-v3/src/content/articles';
const files = fs.readdirSync(artDir).filter((f) => f.endsWith('.md')).sort();

const rows: string[] = [
  '# V5.0 120 篇文章全面盘点与分组规划',
  '',
  '| # | 文件名 | 标题 | 栏目 | V4汉字 | V3汉字 | 分组 | 建议目标 |',
  '|---|---|---|---|---:|---:|---|---|',
];

function classifyGroup(slug: string, cat: string, title: string): { grp: string; target: string } {
  const pillars = new Set([
    '2026-2027-airport-recommendation-guide',
    'how-to-read-airport-rankings',
    'stable-airport-selection-guide',
    'high-value-airport-guide',
    'beginner-airport-encyclopedia',
    'airport-vs-vpn-vs-proxy-clients',
  ]);
  const reviews = new Set([
    'kuaili-review',
    'jilianyun-review',
    'guangnianti-review',
    'dalaoyun-review',
    'guangsuyun-review',
    'muguangjiasu-review',
  ]);
  const comps = new Set([
    'kuaili-vs-jilianyun',
    'kuaili-vs-guangnianti',
    'jilianyun-vs-guangsuyun',
    'muguangjiasu-vs-kuaili',
    'guangnianti-vs-muguangjiasu-annual',
    'six-popular-airports-entry-comparison',
  ]);
  if (pillars.has(slug)) return { grp: 'A组(核心支柱)', target: '10000-15000' };
  if (reviews.has(slug)) return { grp: 'B组(品牌评测)', target: '9000-12000' };
  if (comps.has(slug)) return { grp: 'C组(横向比较)', target: '7000-10000' };
  if (cat === 'budget' || cat === 'plans' || slug.includes('budget') || slug.includes('cost') || slug.includes('annual') || slug.includes('onetime') || slug.includes('yuan')) {
    return { grp: 'D组(预算套餐)', target: '5000-7000' };
  }
  if (cat === 'clients' || slug.includes('client') || slug.includes('windows') || slug.includes('macos') || slug.includes('iphone') || slug.includes('android') || slug.includes('ipad')) {
    return { grp: 'E组(客户端指南)', target: '4000-6000' };
  }
  if (cat === 'wiki' || slug.includes('iepl') || slug.includes('iplc') || slug.includes('transit') || slug.includes('ip') || slug.includes('multiplier') || slug.includes('mbps')) {
    return { grp: 'F组(技术百科)', target: '3500-5500' };
  }
  if (cat === 'troubleshooting' || cat === 'stability' || slug.includes('latency') || slug.includes('jitter') || slug.includes('packet-loss') || slug.includes('speed') || slug.includes('congestion') || slug.includes('issue') || slug.includes('fail')) {
    return { grp: 'G组(稳定排查)', target: '3500-5500' };
  }
  return { grp: 'H组(场景长尾)', target: '3000-5000' };
}

const groupCounts: Record<string, number> = {};
files.forEach((file, idx) => {
  const raw = fs.readFileSync(path.join(artDir, file), 'utf8');
  const titleMatch = raw.match(/title:\s*["']?([^"'\n]+)["']?/);
  const catMatch = raw.match(/category:\s*["']?([^"'\n]+)["']?/);
  const title = titleMatch ? titleMatch[1].trim() : file;
  const cat = catMatch ? catMatch[1].trim() : 'guides';
  const v4Len = hanziOnly(stripFm(raw)).length;
  const v3Path = path.join(v3Dir, file);
  const v3Len = fs.existsSync(v3Path) ? hanziOnly(stripFm(fs.readFileSync(v3Path, 'utf8'))).length : 0;
  const slug = file.replace(/\.md$/, '');
  const { grp, target } = classifyGroup(slug, cat, title);
  groupCounts[grp] = (groupCounts[grp] || 0) + 1;
  rows.push(`| ${idx + 1} | ${file} | ${title} | ${cat} | ${v4Len} | ${v3Len} | ${grp} | ${target} |`);
});

rows.push('', '## 分组统计', '');
for (const [k, v] of Object.entries(groupCounts)) {
  rows.push(`- ${k}: ${v} 篇`);
}

fs.writeFileSync('reports/v5-article-inventory.md', rows.join('\n'));
console.log('\nGroup counts:', groupCounts);
console.log('Saved reports/v5-article-inventory.md');
