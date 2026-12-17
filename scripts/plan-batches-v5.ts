import fs from 'node:fs';
import path from 'node:path';

const artDir = 'src/content/articles';
const files = fs.readdirSync(artDir).filter((f) => f.endsWith('.md')).sort();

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

function getGroup(slug: string, cat: string) {
  if (pillars.has(slug)) return { group: 'A', target: '10000-15000', min: 10000 };
  if (reviews.has(slug)) return { group: 'B', target: '9000-12000', min: 9000 };
  if (comps.has(slug)) return { group: 'C', target: '7000-10000', min: 7000 };
  if (cat === 'budget' || cat === 'plans' || slug.includes('budget') || slug.includes('cost') || slug.includes('annual') || slug.includes('onetime') || slug.includes('yuan')) {
    return { group: 'D', target: '5000-7000', min: 5000 };
  }
  if (cat === 'clients' || slug.includes('client') || slug.includes('windows') || slug.includes('macos') || slug.includes('iphone') || slug.includes('android') || slug.includes('ipad')) {
    return { group: 'E', target: '4000-6000', min: 4000 };
  }
  if (cat === 'wiki' || slug.includes('iepl') || slug.includes('iplc') || slug.includes('transit') || slug.includes('ip') || slug.includes('multiplier') || slug.includes('mbps')) {
    return { group: 'F', target: '3500-5500', min: 3500 };
  }
  if (cat === 'troubleshooting' || cat === 'stability' || slug.includes('latency') || slug.includes('jitter') || slug.includes('packet-loss') || slug.includes('speed') || slug.includes('congestion') || slug.includes('issue') || slug.includes('fail')) {
    return { group: 'G', target: '3500-5500', min: 3500 };
  }
  return { group: 'H', target: '3000-5000', min: 3000 };
}

const all = files.map((file) => {
  const raw = fs.readFileSync(path.join(artDir, file), 'utf8');
  const title = (raw.match(/title:\s*["']?([^"'\n]+)["']?/)?.[1] || file).trim();
  const cat = (raw.match(/category:\s*["']?([^"'\n]+)["']?/)?.[1] || 'guides').trim();
  const slug = file.replace(/\.md$/, '');
  const g = getGroup(slug, cat);
  return { file, slug, title, cat, ...g };
});

// Sort by group A -> H so batch 1 has A+B+C, etc.
all.sort((a, b) => a.group.localeCompare(b.group) || a.file.localeCompare(b.file));

const batches: any[] = [];
for (let i = 0; i < 6; i++) {
  batches.push({
    batch: i + 1,
    articles: all.slice(i * 20, (i + 1) * 20),
  });
}

fs.writeFileSync('reports/v5-batches-plan.json', JSON.stringify({ total: all.length, batches }, null, 2));
console.log('Planned 6 batches:', batches.map((b) => `B${b.batch}:${b.articles.length}(${b.articles.map((x:any)=>x.group).join('')})`).join(' | '));
