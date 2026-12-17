import fs from 'node:fs';
import path from 'node:path';

const HOST = 'jichangshenqi.wiki';
const KEY = '4f8a9c2e7b1d406a8e3f5c9b2d1a7e04';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const sitemapPath = path.resolve('dist-prod/sitemap-0.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error('dist-prod/sitemap-0.xml not found. Run `npm run build:prod` first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

console.log(`Loaded ${urlList.length} URLs from sitemap-0.xml`);
console.log(`Submitting to Bing IndexNow (${KEY_LOCATION})...`);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  }),
});

const text = await res.text();
console.log(`IndexNow response: HTTP ${res.status}`, text || '(empty body)');
if (!res.ok) process.exit(1);
