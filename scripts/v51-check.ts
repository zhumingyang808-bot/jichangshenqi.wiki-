import fs from 'node:fs';
import path from 'node:path';

// 1. Check dist-prod HTML for forbidden domain leftovers
const distProd = 'dist-prod';
const badPatterns = [
  /localhost/gi,
  /127\.0\.0\.1/g,
  /jichanglun\.click/gi,
  /example\.com/gi,
  /15元月狸|月狸套餐/g,
];

function walkHtml(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html') || entry.name.endsWith('.xml') || entry.name.endsWith('.txt')) {
      out.push(full);
    }
  }
  return out;
}

const files = walkHtml(distProd);
const domainHits: string[] = [];
const noindexPages: { url: string; robots: string }[] = [];
const indexablePages: string[] = [];

for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  const rel = '/' + path.relative(distProd, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  for (const re of badPatterns) {
    const m = txt.match(re);
    if (m) {
      domainHits.push(`${rel} matched ${re.source} (${m.length}x)`);
    }
  }
  if (f.endsWith('.html')) {
    const meta = txt.match(/<meta\s+name=["']robots["']\s+content=["']([^"']+)["']/i);
    const robots = meta ? meta[1] : 'missing';
    if (robots.includes('noindex')) {
      noindexPages.push({ url: rel, robots });
    } else {
      indexablePages.push(rel);
    }
  }
}

// Check preview dist/ has noindex
const distPreview = 'dist';
let previewIndexable = 0;
if (fs.existsSync(distPreview)) {
  for (const f of walkHtml(distPreview)) {
    if (!f.endsWith('.html')) continue;
    const txt = fs.readFileSync(f, 'utf8');
    const meta = txt.match(/<meta\s+name=["']robots["']\s+content=["']([^"']+)["']/i);
    if (!meta || !meta[1].includes('noindex')) previewIndexable++;
  }
}

// Check Cloudflare Pages files
const cfFiles = {
  'package.json': fs.existsSync('package.json'),
  'package-lock.json': fs.existsSync('package-lock.json'),
  '.node-version': fs.existsSync('.node-version'),
  '.gitignore': fs.existsSync('.gitignore'),
  'public/_headers': fs.existsSync('public/_headers'),
  'public/_redirects': fs.existsSync('public/_redirects'),
  'dist-prod/_headers': fs.existsSync('dist-prod/_headers'),
  'dist-prod/_redirects': fs.existsSync('dist-prod/_redirects'),
  'dist-prod/404.html': fs.existsSync('dist-prod/404.html'),
  'dist-prod/robots.txt': fs.existsSync('dist-prod/robots.txt'),
  'dist-prod/sitemap-index.xml': fs.existsSync('dist-prod/sitemap-index.xml'),
};

// Check sitemap URLs
const sitemapFiles = files.filter((f) => path.basename(f).startsWith('sitemap') && f.endsWith('.xml'));
let sitemapUrls = 0;
let nonProdSitemapUrls: string[] = [];
for (const sf of sitemapFiles) {
  const xml = fs.readFileSync(sf, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (path.basename(sf) !== 'sitemap-index.xml') {
    sitemapUrls += locs.length;
    for (const u of locs) {
      if (!u.startsWith('https://jichangshenqi.wiki/')) nonProdSitemapUrls.push(u);
    }
  }
}

// Pick 12 random articles excluding the 5 already sampled
const exclude = new Set([
  '2026-2027-airport-recommendation-guide.md',
  'kuaili-review.md',
  'muguangjiasu-review.md',
  'comparing-89-109-120-annual-plans.md',
  'video-caching-preload-and-background-playback.md',
]);
const allArts = fs.readdirSync('src/content/articles').filter((f) => f.endsWith('.md') && !exclude.has(f)).sort();
const step = Math.floor(allArts.length / 12);
const sample12 = Array.from({ length: 12 }, (_, i) => allArts[i * step]);

console.log(JSON.stringify({
  totalHtmlInDistProd: files.filter((f) => f.endsWith('.html')).length,
  domainHits,
  noindexPages,
  indexableCount: indexablePages.length,
  previewIndexable,
  sitemapUrls,
  nonProdSitemapUrls,
  cfFiles,
  sample12,
}, null, 2));
