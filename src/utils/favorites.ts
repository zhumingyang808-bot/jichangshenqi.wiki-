const FAVORITES_KEY = 'jcsq_favorites_v1';

export interface FavoritesState {
  brands: string[];
  articles: string[];
  calculations: {
    id: string;
    toolName: string;
    summary: string;
    savedAt: string;
  }[];
}

const EMPTY_STATE: FavoritesState = {
  brands: [],
  articles: [],
  calculations: [],
};

export function getFavorites(): FavoritesState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    return {
      brands: Array.isArray(parsed?.brands) ? parsed.brands : [],
      articles: Array.isArray(parsed?.articles) ? parsed.articles : [],
      calculations: Array.isArray(parsed?.calculations) ? parsed.calculations : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveFavorites(state: FavoritesState): FavoritesState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent('jcsq:favorites-changed', { detail: state }));
    } catch {
      // Ignore storage errors
    }
  }
  return state;
}

export function toggleFavoriteBrand(slug: string): boolean {
  const state = getFavorites();
  const exists = state.brands.includes(slug);
  state.brands = exists
    ? state.brands.filter((item) => item !== slug)
    : [...state.brands, slug];
  saveFavorites(state);
  return !exists;
}

export function toggleFavoriteArticle(slug: string): boolean {
  const state = getFavorites();
  const exists = state.articles.includes(slug);
  state.articles = exists
    ? state.articles.filter((item) => item !== slug)
    : [...state.articles, slug];
  saveFavorites(state);
  return !exists;
}

export function saveCalculationResult(toolName: string, summary: string): void {
  const state = getFavorites();
  state.calculations = [
    {
      id: `${Date.now()}`,
      toolName,
      summary,
      savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    },
    ...state.calculations,
  ].slice(0, 20);
  saveFavorites(state);
}

export function clearAllFavorites(): void {
  saveFavorites({ brands: [], articles: [], calculations: [] });
}
