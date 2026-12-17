import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

const isProd = process.env.PUBLIC_INDEXABLE === 'true';
const outDir = isProd ? './dist-prod' : './dist';

const noindexPrefixes = [
  '/search',
  '/favorites',
  '/history',
  '/404',
  '/brands/wuyoulianjie',
  '/brands/weituyun',
];

export default defineConfig({
  site: 'https://jichangshenqi.wiki',
  output: 'static',
  outDir,
  trailingSlash: 'always',
  integrations: [
    mdx(),
    ...(isProd
      ? [
          sitemap({
            filter: (page) => {
              const pathname = new URL(page).pathname;
              return !noindexPrefixes.some((prefix) => pathname.startsWith(prefix));
            },
          }),
        ]
      : []),
  ],
  build: {
    format: 'directory',
  },
});
