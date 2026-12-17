const COMPARE_STORAGE_KEY = 'jcsq_compare_ids_v1';
export const MAX_COMPARE_BRANDS = 4;
export const DEFAULT_SAMPLE_COMPARE_IDS = ['kuaili', 'jilianyun', 'guangnianti'];

export function getSavedCompareIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string').slice(0, MAX_COMPARE_BRANDS);
  } catch {
    return [];
  }
}

export function saveCompareIds(ids: string[]): string[] {
  const unique = Array.from(new Set(ids)).slice(0, MAX_COMPARE_BRANDS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(unique));
      window.dispatchEvent(new CustomEvent('jcsq:compare-changed', { detail: unique }));
    } catch {
      // Ignore storage quota errors
    }
  }
  return unique;
}

export function toggleCompareId(id: string): { ids: string[]; added: boolean; limitReached: boolean } {
  const current = getSavedCompareIds();
  if (current.includes(id)) {
    const next = saveCompareIds(current.filter((item) => item !== id));
    return { ids: next, added: false, limitReached: false };
  }
  if (current.length >= MAX_COMPARE_BRANDS) {
    return { ids: current, added: false, limitReached: true };
  }
  const next = saveCompareIds([...current, id]);
  return { ids: next, added: true, limitReached: false };
}

export function swapCompareOrder(indexA: number, indexB: number): string[] {
  const current = [...getSavedCompareIds()];
  if (
    indexA < 0 ||
    indexB < 0 ||
    indexA >= current.length ||
    indexB >= current.length ||
    indexA === indexB
  ) {
    return current;
  }
  const tmp = current[indexA];
  current[indexA] = current[indexB];
  current[indexB] = tmp;
  return saveCompareIds(current);
}

export function clearCompareIds(): string[] {
  return saveCompareIds([]);
}
