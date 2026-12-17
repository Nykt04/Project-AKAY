/**
 * Single source of truth for Project AKAY's 3 accessible Neumorphism palettes
 * (light, dark, high-contrast) and deterministic WCAG 2.1 contrast auditing.
 *
 * Starting light tokens follow the Phase 3 brief; any adjustment required to
 * pass WCAG 2.1 AA (4.5:1 text / 3.0:1 UI components) is verified by script.
 */

export type AkayTheme = 'light' | 'dark' | 'high-contrast';

export interface ThemePalette {
  bg: string;
  surface: string;
  surfaceInset: string;
  text: string;
  textMuted: string;
  accent: string;
  accentContrast: string;
  shadowLight: string;
  shadowDark: string;
  borderInteractive: string;
  borderSubtle: string;
  focusRing: string;
  danger: string;
  dangerContrast: string;
  dangerBg: string;
  warning: string;
  warningContrast: string;
  warningBg: string;
  disabledBg: string;
  disabledText: string;
  /** Flat, non-neumorphic map route overlays over architectural floor plans. */
  routeStepFree: string;
  routeShortest: string;
  routeHalo: string;
  routeFocus: string;
  routeClosed: string;
}

export const THEME_PALETTES: Readonly<Record<AkayTheme, ThemePalette>> = {
  light: {
    bg: '#E6EBF2',
    surface: '#E6EBF2',
    surfaceInset: '#DCE3EC',
    text: '#1F2933',
    textMuted: '#4A5568',
    accent: '#115E46',
    accentContrast: '#FFFFFF',
    shadowLight: '#FFFFFF',
    shadowDark: '#B8C0CC',
    // >= 3:1 against both #E6EBF2 and #DCE3EC so shadows never act alone as boundaries.
    borderInteractive: '#6E7B8F',
    borderSubtle: '#758296',
    focusRing: '#0B4F9E',
    danger: '#B42318',
    dangerContrast: '#FFFFFF',
    dangerBg: '#FCE8E6',
    warning: '#8A5A00',
    warningContrast: '#FFFFFF',
    warningBg: '#FEF3D6',
    disabledBg: '#D8DFE9',
    disabledText: '#4A5568',
    routeStepFree: '#0F5A43',
    routeShortest: '#4C1D95',
    routeHalo: '#FFFFFF',
    routeFocus: '#9A3412',
    routeClosed: '#B42318',
  },
  dark: {
    bg: '#1C222B',
    surface: '#1C222B',
    surfaceInset: '#151A22',
    text: '#F0F4F8',
    textMuted: '#A8B5C7',
    accent: '#34D399',
    accentContrast: '#071F17',
    shadowLight: '#28313E',
    shadowDark: '#0F1319',
    borderInteractive: '#7A899E',
    borderSubtle: '#6E7D91',
    focusRing: '#7CC4FA',
    danger: '#FF857D',
    dangerContrast: '#210705',
    dangerBg: '#3A1919',
    warning: '#F2B84B',
    warningContrast: '#1F1400',
    warningBg: '#36270B',
    disabledBg: '#232A35',
    disabledText: '#9AA8BC',
    // Light CAD floor plans stay white with dark casing; high-contrast flat strokes remain legible.
    routeStepFree: '#0F5A43',
    routeShortest: '#4C1D95',
    routeHalo: '#FFFFFF',
    routeFocus: '#9A3412',
    routeClosed: '#B42318',
  },
  'high-contrast': {
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceInset: '#F2F4F7',
    text: '#000000',
    textMuted: '#1F2933',
    accent: '#004D36',
    accentContrast: '#FFFFFF',
    shadowLight: 'none',
    shadowDark: 'none',
    borderInteractive: '#000000',
    borderSubtle: '#000000',
    focusRing: '#0000CC',
    danger: '#8A0000',
    dangerContrast: '#FFFFFF',
    dangerBg: '#FFF0F0',
    warning: '#6B4300',
    warningContrast: '#FFFFFF',
    warningBg: '#FFF8E1',
    disabledBg: '#E6E9EE',
    disabledText: '#1F2933',
    routeStepFree: '#004D36',
    routeShortest: '#311073',
    routeHalo: '#FFFFFF',
    routeFocus: '#8A2800',
    routeClosed: '#8A0000',
  },
};

export interface ContrastCheckSpec {
  id: string;
  label: string;
  fg: keyof ThemePalette;
  bg: keyof ThemePalette;
  category: 'text' | 'ui' | 'map';
  minRatio: number;
  highContrastMinRatio?: number;
}

export const CONTRAST_SPECS: readonly ContrastCheckSpec[] = [
  { id: 'text-on-bg', label: 'Body text on base surface', fg: 'text', bg: 'bg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'text-on-inset', label: 'Body text on inset surface', fg: 'text', bg: 'surfaceInset', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'muted-on-bg', label: 'Muted text on base surface', fg: 'textMuted', bg: 'bg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'muted-on-inset', label: 'Muted text on inset surface', fg: 'textMuted', bg: 'surfaceInset', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'accent-on-bg', label: 'Accent text/icon on base surface', fg: 'accent', bg: 'bg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'accent-on-inset', label: 'Accent text/icon on inset surface', fg: 'accent', bg: 'surfaceInset', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'accent-contrast-on-accent', label: 'Text on accent fill (Button / Badge)', fg: 'accentContrast', bg: 'accent', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'danger-on-bg', label: 'Danger text on base surface', fg: 'danger', bg: 'bg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'danger-on-inset', label: 'Danger text on inset surface', fg: 'danger', bg: 'surfaceInset', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'danger-on-danger-bg', label: 'Danger text on danger banner', fg: 'danger', bg: 'dangerBg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'danger-contrast-on-danger', label: 'Text on solid danger fill', fg: 'dangerContrast', bg: 'danger', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'warning-on-bg', label: 'Warning text on base surface', fg: 'warning', bg: 'bg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'warning-on-inset', label: 'Warning text on inset surface', fg: 'warning', bg: 'surfaceInset', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'warning-on-warning-bg', label: 'Warning text on warning banner', fg: 'warning', bg: 'warningBg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'disabled-text-on-disabled-bg', label: 'Disabled control text (readable)', fg: 'disabledText', bg: 'disabledBg', category: 'text', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'border-on-bg', label: 'Interactive control border on raised bg', fg: 'borderInteractive', bg: 'bg', category: 'ui', minRatio: 3.0, highContrastMinRatio: 7.0 },
  { id: 'border-on-inset', label: 'Interactive control border on inset bg', fg: 'borderInteractive', bg: 'surfaceInset', category: 'ui', minRatio: 3.0, highContrastMinRatio: 7.0 },
  { id: 'focus-on-bg', label: '3px focus ring on raised surface', fg: 'focusRing', bg: 'bg', category: 'ui', minRatio: 3.0, highContrastMinRatio: 7.0 },
  { id: 'focus-on-inset', label: '3px focus ring on inset surface', fg: 'focusRing', bg: 'surfaceInset', category: 'ui', minRatio: 3.0, highContrastMinRatio: 7.0 },
  { id: 'route-stepfree-on-halo', label: 'Flat step-free route (solid) on halo', fg: 'routeStepFree', bg: 'routeHalo', category: 'map', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'route-shortest-on-halo', label: 'Flat shortest route (dashed) on halo', fg: 'routeShortest', bg: 'routeHalo', category: 'map', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'route-focus-on-halo', label: 'Active step highlight on halo', fg: 'routeFocus', bg: 'routeHalo', category: 'map', minRatio: 4.5, highContrastMinRatio: 7.0 },
  { id: 'route-closed-on-halo', label: 'Closed passage stroke on halo', fg: 'routeClosed', bg: 'routeHalo', category: 'map', minRatio: 4.5, highContrastMinRatio: 7.0 },
];

function parseHex(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Expected 6-digit hex color, got "${hex}"`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/** WCAG 2.1 relative luminance per sRGB definition. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map(channel => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.1 contrast ratio (1..21), rounded to 2 decimal places when formatted. */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ContrastAuditRow {
  theme: AkayTheme;
  id: string;
  label: string;
  category: 'text' | 'ui' | 'map';
  fgToken: keyof ThemePalette;
  bgToken: keyof ThemePalette;
  fgHex: string;
  bgHex: string;
  ratio: number;
  required: number;
  pass: boolean;
  grade: 'AAA' | 'AA' | 'AA Large/UI' | 'FAIL';
}

export function computeContrastAudit(themes: readonly AkayTheme[] = ['light', 'dark', 'high-contrast']): ContrastAuditRow[] {
  const rows: ContrastAuditRow[] = [];
  for (const theme of themes) {
    const palette = THEME_PALETTES[theme];
    for (const spec of CONTRAST_SPECS) {
      const fgHex = palette[spec.fg];
      const bgHex = palette[spec.bg];
      const ratio = contrastRatio(fgHex, bgHex);
      const required = theme === 'high-contrast' && spec.highContrastMinRatio ? spec.highContrastMinRatio : spec.minRatio;
      const pass = ratio >= required;
      const grade: ContrastAuditRow['grade'] =
        ratio >= 7.0 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3.0 ? 'AA Large/UI' : 'FAIL';
      rows.push({
        theme,
        id: spec.id,
        label: spec.label,
        category: spec.category,
        fgToken: spec.fg,
        bgToken: spec.bg,
        fgHex,
        bgHex,
        ratio,
        required,
        pass,
        grade,
      });
    }
  }
  return rows;
}
