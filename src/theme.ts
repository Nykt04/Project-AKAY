export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'project-akay-theme';

export const THEME_META_COLORS: Record<Theme, string> = {
  light: '#115e46',
  dark: '#09090b',
};

/** Validates a persisted or external theme string. */
export function parseTheme(value: unknown): Theme | null {
  return value === 'light' || value === 'dark' ? value : null;
}

/** Resolves the active theme from stored preference or OS dark-mode preference. */
export function resolveTheme(stored: unknown, prefersDark: boolean): Theme {
  return parseTheme(stored) ?? (prefersDark ? 'dark' : 'light');
}

/** Reads an explicitly stored theme preference from browser storage, if available. */
export function readStoredTheme(): Theme | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Determines the initial theme safely across SSR and browser environments. */
export function readInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  return resolveTheme(readStoredTheme(), prefersDark);
}

/** Applies the theme attribute and meta theme-color to the document, optionally persisting it. */
export function applyTheme(theme: Theme, persist = false): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_META_COLORS[theme]);
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore restricted storage */
    }
  }
}
