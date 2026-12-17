export interface NavItem {
  label: string;
  href: string;
  icon: string;
  badge?: string;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export const SIDEBAR_GROUPS: NavGroup[] = [
  {
    id: 'explore',
    title: '选购与查询',
    items: [
      { label: '首页工作台', href: '/', icon: 'home' },
      { label: '机场推荐', href: '/recommend/', icon: 'award' },
      { label: '机场排行榜', href: '/ranking/', icon: 'bar-chart' },
      { label: '品牌数据库', href: '/brands/', icon: 'database', badge: '30' },
      { label: '套餐价格查询', href: '/plans/', icon: 'layers' },
      { label: '多品牌对比', href: '/compare/', icon: 'columns' },
      { label: '优惠码查询', href: '/coupons/', icon: 'tag' },
      { label: '预算选择', href: '/budget/', icon: 'sliders' },
      { label: '套餐选择助手', href: '/selector/', icon: 'check-square' },
    ],
  },
  {
    id: 'knowledge',
    title: '软件与知识',
    items: [
      { label: '客户端指南', href: '/clients/', icon: 'monitor' },
      { label: '机场百科', href: '/wiki/', icon: 'book' },
      { label: '网络术语词典', href: '/dictionary/', icon: 'file-text', badge: '60' },
      { label: '网络稳定性', href: '/stability/', icon: 'activity' },
      { label: 'AI与影音', href: '/ai-streaming/', icon: 'cpu' },
      { label: '故障排查', href: '/troubleshooting/', icon: 'wrench' },
      { label: '长期使用风险', href: '/risk/', icon: 'shield' },
    ],
  },
  {
    id: 'tools',
    title: '实用工具',
    items: [
      { label: '全部工具', href: '/tools/', icon: 'grid', badge: '13' },
      { label: '套餐费用计算', href: '/tools/plan-cost/', icon: 'calculator' },
      { label: '流量需求估算', href: '/tools/traffic-estimator/', icon: 'pie-chart' },
      { label: '实际使用成本', href: '/tools/actual-cost/', icon: 'sliders' },
      { label: '倍率换算', href: '/tools/multiplier/', icon: 'layers' },
      { label: '下载耗时', href: '/tools/download-time/', icon: 'clock' },
      { label: '网络稳定性记录', href: '/tools/stability-log/', icon: 'line-chart' },
    ],
  },
  {
    id: 'industry',
    title: '行业与资料',
    items: [
      { label: '品牌资料更新', href: '/updates/', icon: 'refresh' },
      { label: '套餐价格变化', href: '/price-history/', icon: 'line-chart' },
      { label: '品牌横向比较', href: '/comparisons/', icon: 'columns' },
      { label: '编辑精选', href: '/articles/', icon: 'award' },
      { label: '常见问题', href: '/about/#faq', icon: 'info' },
    ],
  },
  {
    id: 'personal',
    title: '个人中心',
    items: [
      { label: '我的收藏', href: '/favorites/', icon: 'bookmark' },
      { label: '最近浏览', href: '/history/', icon: 'clock' },
      { label: '已选对比', href: '/compare/', icon: 'check-square' },
    ],
  },
];

export const SIDEBAR_FOOTER_LINKS: NavItem[] = [
  { label: '关于机场神器', href: '/about/', icon: 'info' },
  { label: '推荐与评测方法', href: '/methodology/', icon: 'file-text' },
  { label: '信息纠错', href: '/corrections/', icon: 'wrench' },
];

export const MOBILE_TAB_ITEMS: NavItem[] = [
  { label: '首页', href: '/', icon: 'home' },
  { label: '品牌', href: '/brands/', icon: 'database' },
  { label: '对比', href: '/compare/', icon: 'columns' },
  { label: '工具', href: '/tools/', icon: 'grid' },
  { label: '收藏', href: '/favorites/', icon: 'bookmark' },
];
