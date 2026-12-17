const HISTORY_KEY = 'jcsq_history_v1';
const MAX_HISTORY_ITEMS = 40;

export interface HistoryItem {
  type: 'brand' | 'article' | 'tool';
  slug: string;
  title: string;
  href: string;
  visitedAt: string;
}

export function getHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordHistory(item: Omit<HistoryItem, 'visitedAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const list = getHistory().filter((entry) => entry.href !== item.href);
    const next: HistoryItem[] = [
      {
        ...item,
        visitedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      },
      ...list,
    ].slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function clearHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore storage errors
  }
}
