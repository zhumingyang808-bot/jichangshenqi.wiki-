export interface UpdateLogItem {
  id: string;
  date: string;
  type: '建库核查' | '套餐变更' | '优惠核对' | '内容上线';
  title: string;
  summary: string;
  relatedHref?: string;
}

export const UPDATE_LOGS: UpdateLogItem[] = [
  {
    id: 'init-2026-12-16-kuaili',
    date: '2026-12-16',
    type: '套餐变更',
    title: '快狸月付入门更新为小狸基础版 22元/月（150GB）',
    summary: '原 15 元月狸套餐已下架移除；同步收录森狸年付 120 元（66GB/月）、狸王一次性 100G/300G 及美国静态家宽定制方案，并标注优惠码 kl888 适用条件。',
    relatedHref: '/brands/kuaili/',
  },
  {
    id: 'init-2026-12-16-db',
    date: '2026-12-16',
    type: '建库核查',
    title: '完成 30 家独立品牌数据库与统一价格模型初始化',
    summary: '完成品牌去重与全部套餐录入，固定前六推荐顺序，统一每GB成本与月均折算逻辑，未知流量项统一标为暂未公布。',
    relatedHref: '/brands/',
  },
  {
    id: 'init-2026-12-16-tools',
    date: '2026-12-16',
    type: '内容上线',
    title: '上线 12 款在线计算与网络记录工具',
    summary: '涵盖套餐费用、每GB成本、流量倍率、月流量估算、带宽换算、下载耗时、多品牌对比及本地网络稳定性记录。',
    relatedHref: '/tools/',
  },
  {
    id: 'init-2026-12-16-articles',
    date: '2026-12-16',
    type: '内容上线',
    title: '首批 72 篇原创指南、评测与网络百科词条上线',
    summary: '覆盖 6 篇万字核心专题、6 篇重点品牌深度解析、预算比较、客户端指南、网络百科、故障排查与长期风险控制。',
    relatedHref: '/articles/',
  },
];
