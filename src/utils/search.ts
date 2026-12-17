export type SearchItemGroup = '品牌' | '套餐' | '文章' | '百科词条' | '实用工具';

export interface SearchIndexItem {
  group: SearchItemGroup;
  title: string;
  subtitle: string;
  href: string;
  keywords: string;
}

export function searchItems(items: SearchIndexItem[], query: string, limit = 16): SearchIndexItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);

  const scored: { item: SearchIndexItem; score: number }[] = [];
  for (const item of items) {
    const titleLower = item.title.toLowerCase();
    const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
    if (!terms.every((t) => hay.includes(t))) continue;

    let score = 1;
    if (titleLower === q) score += 10;
    else if (titleLower.startsWith(q)) score += 6;
    else if (titleLower.includes(q)) score += 4;
    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
