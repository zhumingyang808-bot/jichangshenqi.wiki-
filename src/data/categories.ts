export interface ArticleCategoryMeta {
  id: string;
  name: string;
  description: string;
  hubUrl: string;
  targetMinChars: number;
}

export const ARTICLE_CATEGORIES: Record<string, ArticleCategoryMeta> = {
  pillar: {
    id: 'pillar',
    name: '核心专题',
    description: '围绕机场选购、排行榜阅读、稳定性条件、性价比计算与新手入门的系统专题指南。',
    hubUrl: '/recommend/',
    targetMinChars: 10000,
  },
  review: {
    id: 'review',
    name: '品牌深度评测',
    description: '基于品牌公开套餐、价格周期、节点架构与使用条件的深度解析。',
    hubUrl: '/reviews/',
    targetMinChars: 6000,
  },
  budget: {
    id: 'budget',
    name: '预算与套餐比较',
    description: '按月付、年付、一次性流量包与多设备预算拆分真实使用成本。',
    hubUrl: '/budget/',
    targetMinChars: 4000,
  },
  comparison: {
    id: 'comparison',
    name: '品牌横向比较',
    description: '热门机场两两或多项在价格、流量、倍率和适用场景上的对比分析。',
    hubUrl: '/compare/',
    targetMinChars: 4000,
  },
  client: {
    id: 'client',
    name: '客户端与设备指南',
    description: 'Windows、macOS、iPhone、Android 与 iPad 客户端兼容性、配置与备份指引。',
    hubUrl: '/clients/',
    targetMinChars: 3500,
  },
  wiki: {
    id: 'wiki',
    name: '网络百科',
    description: '机场原理、节点线路、IEPL/IPLC、住宅IP、延迟丢包与流量倍率的词条解释。',
    hubUrl: '/wiki/',
    targetMinChars: 3500,
  },
  troubleshooting: {
    id: 'troubleshooting',
    name: '故障排查',
    description: '订阅更新失败、断网、晚高峰拥堵与本地网络环境的分步排查方法。',
    hubUrl: '/troubleshooting/',
    targetMinChars: 3500,
  },
  'ai-streaming': {
    id: 'ai-streaming',
    name: 'AI与影音',
    description: 'ChatGPT、Gemini、Claude、1080P/4K 流媒体与远程办公的流量及网络要求。',
    hubUrl: '/ai-streaming/',
    targetMinChars: 3500,
  },
  risk: {
    id: 'risk',
    name: '长期使用与风险',
    description: '长期订阅风险控制、仿冒站识别、退款限制与主备机场费用分配。',
    hubUrl: '/risk/',
    targetMinChars: 3500,
  },
  'tool-guide': {
    id: 'tool-guide',
    name: '工具与算例',
    description: '结合费用计算器、流量估算与七天记录工具的实战算例。',
    hubUrl: '/tools/',
    targetMinChars: 3500,
  },
};
