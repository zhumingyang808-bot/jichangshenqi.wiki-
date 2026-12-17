import { defineCollection, z } from 'astro:content';

const articlesCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum([
      'pillar',
      'review',
      'budget',
      'comparison',
      'client',
      'wiki',
      'troubleshooting',
      'ai-streaming',
      'risk',
      'tool-guide',
    ]),
    routeType: z.enum(['guide', 'review', 'wiki']),
    publishedAt: z.string(),
    updatedAt: z.string(),
    brandId: z.string().optional(),
    relatedTools: z.array(z.string()).default([]),
    relatedArticles: z.array(z.string()).default([]),
    wordTarget: z.number().default(3500),
    summary: z.string(),
    faqs: z
      .array(
        z.object({
          q: z.string(),
          a: z.string(),
        })
      )
      .default([]),
  }),
});

const dictionaryCollection = defineCollection({
  type: 'content',
  schema: z.object({
    order: z.number(),
    zhName: z.string(),
    enName: z.string(),
    group: z.enum([
      '线路与网络架构',
      '协议与客户端',
      'IP与网络基础',
      '性能与计费',
      '传输层与安全协议',
      '网络质量与带宽指标',
    ]),
    oneLiner: z.string(),
    autoLinkKeywords: z.array(z.string()).default([]),
    relatedTerms: z.array(z.string()).default([]),
    relatedTools: z.array(z.string()).default([]),
    relatedArticles: z.array(z.string()).default([]),
    sources: z.array(z.string()).default([]),
  }),
});

export const collections = {
  articles: articlesCollection,
  dictionary: dictionaryCollection,
};
