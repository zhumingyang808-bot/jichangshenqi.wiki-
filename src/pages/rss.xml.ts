import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { SITE } from '../data/site';

export async function GET(context: { site: URL }) {
  const articles = await getCollection('articles');
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site,
    items: articles.map((post) => {
      const prefix =
        post.data.routeType === 'review'
          ? '/reviews/'
          : post.data.routeType === 'wiki'
            ? '/wiki/'
            : '/guides/';
      return {
        title: post.data.title,
        pubDate: new Date(post.data.publishedAt),
        description: post.data.description,
        link: `${prefix}${post.slug}/`,
      };
    }),
  });
}
