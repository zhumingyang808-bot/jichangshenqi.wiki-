import fs from 'node:fs';
import path from 'node:path';
import { BRANDS } from '../src/data/brands';

const distProd = 'dist-prod';
function walkHtml(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const htmlFiles = walkHtml(distProd);
const badMetaUrls: string[] = [];
const badSponsorLinks: string[] = [];

for (const f of htmlFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  const rel = '/' + path.relative(distProd, f).replace(/\\/g, '/').replace(/index\.html$/, '');

  // Check canonical, og:url, og:image, json-ld urls
  const canon = txt.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
  if (canon && !canon.startsWith('https://jichangshenqi.wiki/')) {
    badMetaUrls.push(`${rel} canonical=${canon}`);
  }
  const ogUrl = txt.match(/<meta\s+property=["']og:url["']\s+content=["']([^"']+)["']/i)?.[1];
  if (ogUrl && !ogUrl.startsWith('https://jichangshenqi.wiki/')) {
    badMetaUrls.push(`${rel} og:url=${ogUrl}`);
  }
  const ogImg = txt.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i)?.[1];
  if (ogImg && !ogImg.startsWith('https://jichangshenqi.wiki/')) {
    badMetaUrls.push(`${rel} og:image=${ogImg}`);
  }

  // Check any href/src pointing to localhost/127.0.0.1
  if (/(href|src)=["'][^"']*(localhost|127\.0\.0\.1)/i.test(txt)) {
    badMetaUrls.push(`${rel} has localhost/127.0.0.1 in href/src`);
  }

  // Check affiliate links have sponsored noopener noreferrer
  for (const b of BRANDS) {
    const escaped = b.registerUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const aRe = new RegExp(`<a\\b[^>]*href=["']${escaped}["'][^>]*>`, 'gi');
    const matches = txt.match(aRe) || [];
    for (const tag of matches) {
      if (!tag.includes('sponsored') || !tag.includes('noopener') || !tag.includes('noreferrer')) {
        badSponsorLinks.push(`${rel} brand=${b.id} missing rel attr: ${tag}`);
      }
    }
  }
}

// Check RSS & robots.txt
const rss = fs.readFileSync(path.join(distProd, 'rss.xml'), 'utf8');
const robots = fs.readFileSync(path.join(distProd, 'robots.txt'), 'utf8');

console.log(JSON.stringify({
  htmlChecked: htmlFiles.length,
  badMetaUrls,
  badSponsorLinks,
  rssHasProdDomain: rss.includes('https://jichangshenqi.wiki/'),
  rssHasLocalhost: /localhost|127\.0\.0\.1/i.test(rss),
  robotsHasSitemap: robots.includes('https://jichangshenqi.wiki/sitemap-index.xml'),
  uniqueRegisterUrls: new Set(BRANDS.map((b) => b.registerUrl)).size,
  totalBrands: BRANDS.length,
}, null, 2));
