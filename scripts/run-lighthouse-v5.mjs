import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';

const execAsync = promisify(exec);
const DIST_PROD = path.resolve('dist-prod');
const OUT_DIR = path.resolve('reports/lighthouse-v5');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = path.join(DIST_PROD, urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  } else if (!fs.existsSync(filePath)) {
    const withIndex = path.join(DIST_PROD, urlPath, 'index.html');
    if (fs.existsSync(withIndex)) filePath = withIndex;
    else filePath = path.join(DIST_PROD, '404.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

const PAGES = [
  { name: 'home', url: '/' },
  { name: 'ranking', url: '/ranking/' },
  { name: 'recommend', url: '/recommend/' },
  { name: 'brand-kuaili', url: '/brands/kuaili/' },
  { name: 'guide-core', url: '/guides/2026-2027-airport-recommendation-guide/' },
  { name: 'dict-iepl', url: '/dictionary/iepl/' },
  { name: 'tool-actual-cost', url: '/tools/actual-cost/' },
];

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

await new Promise((resolve) => server.listen(4335, '127.0.0.1', resolve));
console.log('Serving dist-prod on http://127.0.0.1:4335');

const summary = [];

try {
  for (const page of PAGES) {
    for (const formFactor of ['desktop', 'mobile']) {
      const pArr = [];
      const aArr = [];
      const bpArr = [];
      const seoArr = [];
      const presetFlag = formFactor === 'desktop' ? '--preset=desktop' : '';

      for (let run = 1; run <= 3; run++) {
        const outPath = path.join(OUT_DIR, `${page.name}-${formFactor}-r${run}.json`);
        const cmd = `npx.cmd lighthouse "http://127.0.0.1:4335${page.url}" ${presetFlag} --output=json --output-path="${outPath}" --chrome-flags="--headless --no-sandbox --disable-gpu" --quiet`;
        await execAsync(cmd, {
          timeout: 120000,
          env: {
            ...process.env,
            CHROME_PATH: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          },
        });
        const data = JSON.parse(fs.readFileSync(outPath, 'utf8'));
        const cats = data.categories || {};
        pArr.push(Math.round((cats.performance?.score ?? 0) * 100));
        aArr.push(Math.round((cats.accessibility?.score ?? 0) * 100));
        bpArr.push(Math.round((cats['best-practices']?.score ?? 0) * 100));
        seoArr.push(Math.round((cats.seo?.score ?? 0) * 100));
      }

      const row = {
        page: page.name,
        url: page.url,
        formFactor,
        runs: { P: pArr, A: aArr, BP: bpArr, SEO: seoArr },
        median: {
          performance: median(pArr),
          accessibility: median(aArr),
          bestPractices: median(bpArr),
          seo: median(seoArr),
        },
      };
      summary.push(row);
      console.log(`${row.page} [${row.formFactor}] median: P=${row.median.performance} A=${row.median.accessibility} BP=${row.median.bestPractices} SEO=${row.median.seo}`);
    }
  }
  fs.writeFileSync(path.join(OUT_DIR, 'summary.json'), JSON.stringify(summary, null, 2));
} finally {
  server.close();
}
