import { spawnSync } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const isProd = process.argv.includes('--prod');
const outDir = isProd ? 'dist-prod' : 'dist';

process.env.PUBLIC_INDEXABLE = isProd ? 'true' : 'false';
process.env.ASTRO_TELEMETRY_DISABLED = '1';

console.log(`[build] mode=${isProd ? 'production (indexable)' : 'preview (noindex)'}, outDir=${outDir}`);

const astroBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';

const buildRes = spawnSync(astroBin, ['astro', 'build'], {
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
});

if (buildRes.status !== 0) {
  process.exit(buildRes.status ?? 1);
}

// Generate robots.txt based on environment
if (!existsSync(outDir)) {
  mkdirSync(outDir, { recursive: true });
}

const robotsContent = isProd
  ? `User-agent: *\nAllow: /\n\nSitemap: https://jichangshenqi.wiki/sitemap-index.xml\n`
  : `User-agent: *\nDisallow: /\n`;

writeFileSync(join(outDir, 'robots.txt'), robotsContent, 'utf-8');
console.log(`[build] wrote ${outDir}/robots.txt`);

// Run Pagefind indexing
const pfRes = spawnSync(astroBin, ['pagefind', '--site', outDir], {
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
});

if (pfRes.status !== 0) {
  console.warn('[build] pagefind exited with non-zero status:', pfRes.status);
  process.exit(pfRes.status ?? 1);
}

console.log(`[build] completed successfully -> ${outDir}`);
