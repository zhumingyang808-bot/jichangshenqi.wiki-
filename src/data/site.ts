export interface SiteConfig {
  name: string;
  domain: string;
  url: string;
  slogan: string;
  title: string;
  description: string;
  h1: string;
  language: string;
  lastUpdated: string;
  copyright: string;
  contactEmail: string;
}

export const SITE: SiteConfig = {
  name: '机场神器',
  domain: 'jichangshenqi.wiki',
  url: 'https://jichangshenqi.wiki',
  slogan: '查机场、比套餐、选客户端。',
  title: '机场神器 - 机场推荐排行榜、套餐查询与网络百科',
  description:
    '机场神器提供机场推荐、品牌评测、套餐比较、流量费用计算、客户端指南与网络知识查询，帮助用户了解不同机场的费用和实际使用条件。',
  h1: '机场神器 · 机场查询与套餐对比',
  language: 'zh-CN',
  lastUpdated: '2026-12-16',
  copyright: '© 2026 机场神器 jichangshenqi.wiki',
  contactEmail: 'contact@jichangshenqi.wiki',
};

export const IS_INDEXABLE =
  typeof process !== 'undefined' && process.env?.PUBLIC_INDEXABLE === 'true';
