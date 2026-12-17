import { resolveSampleSlug } from '../data/samples/registry';
import type { AkayTheme } from '../ui/themes/palette';
import { parseAkayTheme } from '../ui/themes/themeController';

export type UrlRouteMode = 'shortest' | 'stepfree';
export type AppView = 'guest' | 'styleguide' | 'editor' | 'studio' | 'research';

export interface UrlWayfindingState {
  from: string | null;
  to: string | null;
  mode: UrlRouteMode;
  floor: number | null;
  plan: string;
  theme: AkayTheme | null;
  view: AppView;
}

export interface ParsedUrlResult {
  state: UrlWayfindingState;
  /** Non-empty when a query parameter was malformed or unrecognized so UI can warn cleanly. */
  warnings: string[];
}

const VALID_VIEWS = new Set<AppView>(['guest', 'styleguide', 'editor', 'studio', 'research']);

/**
 * Parses wayfinding query params while remaining 100% backward compatible with
 * legacy deep links (`/?from=main-entrance&to=library`, `?est=mall`, `?mode=accessible`).
 */
export function parseWayfindingUrl(search: string): ParsedUrlResult {
  const params = new URLSearchParams(search);
  const warnings: string[] = [];

  const from = params.get('from')?.trim() || null;
  const to = params.get('to')?.trim() || null;

  const rawMode = params.get('mode')?.trim().toLowerCase() ?? null;
  let mode: UrlRouteMode = 'stepfree';
  if (rawMode === 'shortest') {
    mode = 'shortest';
  } else if (rawMode === 'stepfree' || rawMode === 'step-free' || rawMode === 'accessible') {
    mode = 'stepfree';
  } else if (rawMode !== null && rawMode !== '') {
    warnings.push(`Unrecognized mode “${rawMode}” — defaulted to Step-free (BP 344).`);
  }

  const rawFloor = params.get('floor')?.trim() ?? null;
  let floor: number | null = null;
  if (rawFloor !== null && rawFloor !== '') {
    const parsed = Number(rawFloor);
    if (Number.isInteger(parsed) && parsed >= 0) {
      floor = parsed;
    } else {
      warnings.push(`Invalid floor parameter “${rawFloor}” — showing starting floor.`);
    }
  }

  const rawPlan = (params.get('plan') ?? params.get('est'))?.trim() || null;
  const canonicalSample = resolveSampleSlug(rawPlan);
  const plan = canonicalSample ?? rawPlan ?? 'civic';

  const rawTheme = params.get('theme')?.trim() || null;
  const theme = parseAkayTheme(rawTheme);
  if (rawTheme && !theme) {
    warnings.push(`Unrecognized theme “${rawTheme}” — kept saved preference.`);
  }

  const rawView = params.get('view')?.trim().toLowerCase() as AppView | undefined;
  const view: AppView = rawView && VALID_VIEWS.has(rawView) ? rawView : 'guest';

  return {
    state: { from, to, mode, floor, plan, theme, view },
    warnings,
  };
}

/** Serializes state into a clean shareable query string preserving `from`, `to`, `mode`, `floor`, `plan`. */
export function buildWayfindingQuery(state: Partial<UrlWayfindingState>): string {
  const params = new URLSearchParams();
  if (state.plan) params.set('plan', state.plan);
  if (state.from) params.set('from', state.from);
  if (state.to) params.set('to', state.to);
  if (state.mode) params.set('mode', state.mode);
  if (state.floor !== null && state.floor !== undefined && Number.isInteger(state.floor)) {
    params.set('floor', String(state.floor));
  }
  if (state.theme) params.set('theme', state.theme);
  if (state.view && state.view !== 'guest') params.set('view', state.view);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function buildShareableUrl(state: Partial<UrlWayfindingState>): string {
  if (typeof window === 'undefined') return `/${buildWayfindingQuery(state)}`;
  return `${window.location.origin}${window.location.pathname}${buildWayfindingQuery(state)}`;
}

let lastSyncedSearch: string | null = null;

export function syncWayfindingUrl(state: Partial<UrlWayfindingState>, push = false): void {
  if (typeof window === 'undefined' || !window.history) return;
  const query = buildWayfindingQuery(state);
  const next = `${window.location.pathname}${query}`;
  const current = `${window.location.pathname}${window.location.search}`;
  lastSyncedSearch = query;
  if (next === current) return;
  if (push) {
    window.history.pushState(null, '', next);
  } else {
    window.history.replaceState(null, '', next);
  }
}

export function subscribePopstate(listener: (parsed: ParsedUrlResult) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  lastSyncedSearch = window.location.search;
  const onPop = () => {
    // Ignore hash-only fragment jumps (e.g. Skip links `#route-controls`) where query params did not change.
    if (window.location.search === lastSyncedSearch) return;
    lastSyncedSearch = window.location.search;
    listener(parseWayfindingUrl(window.location.search));
  };
  window.addEventListener('popstate', onPop);
  return () => window.removeEventListener('popstate', onPop);
}

/** Converts URL mode ('stepfree' | 'shortest') to Phase 2 routing profile id. */
export function urlModeToProfile(mode: UrlRouteMode): 'step-free' | 'shortest' {
  return mode === 'shortest' ? 'shortest' : 'step-free';
}
