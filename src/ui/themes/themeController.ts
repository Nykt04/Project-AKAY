import type { AkayTheme } from './palette';

export const AKAY_THEME_STORAGE_KEY = 'project-akay-theme';

export const AKAY_THEME_META_COLORS: Readonly<Record<AkayTheme, string>> = {
  light: '#E6EBF2',
  dark: '#1C222B',
  'high-contrast': '#FFFFFF',
};

export function parseAkayTheme(value: unknown): AkayTheme | null {
  return value === 'light' || value === 'dark' || value === 'high-contrast' ? value : null;
}

export function resolveAkayTheme(
  stored: unknown,
  prefersDark: boolean,
  prefersMoreContrast = false,
): AkayTheme {
  const parsed = parseAkayTheme(stored);
  if (parsed) return parsed;
  if (prefersMoreContrast) return 'high-contrast';
  return prefersDark ? 'dark' : 'light';
}

export function readInitialAkayTheme(): AkayTheme {
  if (typeof window === 'undefined') return 'light';
  const urlTheme = parseAkayTheme(new URLSearchParams(window.location.search).get('theme'));
  if (urlTheme) return urlTheme;

  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(AKAY_THEME_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const prefersMoreContrast = window.matchMedia?.('(prefers-contrast: more)').matches ?? false;
  return resolveAkayTheme(stored, prefersDark, prefersMoreContrast);
}

export function applyAkayTheme(theme: AkayTheme, persist = false): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.akayTheme = theme;
    // Keep legacy data-theme aligned for compatibility while v1 & v2 coexist.
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', AKAY_THEME_META_COLORS[theme]);
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AKAY_THEME_STORAGE_KEY, theme);
    } catch {
      /* ignore restricted storage */
    }
  }
}
