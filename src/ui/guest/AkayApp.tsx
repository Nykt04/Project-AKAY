import { useCallback, useEffect, useMemo, useState } from 'react';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '../themes/tokens.css';
import '../themes/components.css';
import './app.css';

import { ArrowsDownUp } from '@phosphor-icons/react/dist/csr/ArrowsDownUp';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { CircleHalf } from '@phosphor-icons/react/dist/csr/CircleHalf';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { Flask } from '@phosphor-icons/react/dist/csr/Flask';
import { List } from '@phosphor-icons/react/dist/csr/List';
import { MapTrifold } from '@phosphor-icons/react/dist/csr/MapTrifold';
import { Moon } from '@phosphor-icons/react/dist/csr/Moon';
import { ShareNetwork } from '@phosphor-icons/react/dist/csr/ShareNetwork';
import { SlidersHorizontal } from '@phosphor-icons/react/dist/csr/SlidersHorizontal';
import { Stairs } from '@phosphor-icons/react/dist/csr/Stairs';
import { Sun } from '@phosphor-icons/react/dist/csr/Sun';
import { Swatches } from '@phosphor-icons/react/dist/csr/Swatches';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { Wheelchair } from '@phosphor-icons/react/dist/csr/Wheelchair';

import {
  SAMPLE_REGISTRY,
  loadCustomPlans,
  loadSamplePlan,
  resolveSampleSlug,
  type LoadedPlan,
} from '../../data/samples/registry';
import {
  routeFinder,
  validateFacilityGraph,
  type RouteFinderResult,
  type RouteStep,
} from '../../routing/index';
import {
  buildShareableUrl,
  parseWayfindingUrl,
  subscribePopstate,
  syncWayfindingUrl,
  urlModeToProfile,
  type UrlRouteMode,
} from '../../state/urlSync';
import type { AkayTheme } from '../themes/palette';
import { applyAkayTheme, readInitialAkayTheme } from '../themes/themeController';
import {
  BottomSheet,
  Button,
  Card,
  Dialog,
  IconButton,
  Legend,
  RouteCard,
  SearchInput,
  SegmentedToggle,
  StepList,
  Toast,
  type SearchOption,
  type SheetDetent,
} from '../components/index';
import { WayfindingMap } from '../map/WayfindingMap';

const ONBOARD_KEY = 'project-akay-onboarded-v2';

function readOnboarded(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(ONBOARD_KEY) === '1';
  } catch {
    return true;
  }
}

function writeOnboarded(done: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (done) window.localStorage.setItem(ONBOARD_KEY, '1');
    else window.localStorage.removeItem(ONBOARD_KEY);
  } catch {
    /* ignore restricted storage */
  }
}

const THEME_CYCLE: readonly AkayTheme[] = ['light', 'dark', 'high-contrast'];
const THEME_LABEL: Record<AkayTheme, string> = {
  light: 'Light theme',
  dark: 'Dark theme',
  'high-contrast': 'High contrast theme',
};

/** Mounts the route planner once (side panel on >=900px, bottom sheet below) so form/skip IDs stay unique. */
function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 900px)').matches
      : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 900px)');
    const onChange = (e: MediaQueryListEvent) => setDesktop(e.matches);
    setDesktop(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return desktop;
}

export interface AkayAppProps {
  /** Optional pre-loaded plan for deterministic SSR/Vitest testing. */
  initialPlan?: LoadedPlan;
  initialSearch?: string;
}

export function AkayApp({ initialPlan, initialSearch }: AkayAppProps) {
  const initialParsed = useMemo(
    () => parseWayfindingUrl(initialSearch ?? (typeof window !== 'undefined' ? window.location.search : '')),
    [initialSearch],
  );

  const isDesktop = useIsDesktop();
  const [theme, setTheme] = useState<AkayTheme>(() => initialParsed.state.theme ?? readInitialAkayTheme());
  const [planSlug, setPlanSlug] = useState<string>(() => initialPlan?.slug ?? initialParsed.state.plan);
  const [plan, setPlan] = useState<LoadedPlan | null>(initialPlan ?? null);
  const [customPlans, setCustomPlans] = useState<LoadedPlan[]>([]);
  const [loadingPlan, setLoadingPlan] = useState<boolean>(!initialPlan);

  const [fromId, setFromId] = useState<string | null>(initialParsed.state.from);
  const [toId, setToId] = useState<string | null>(initialParsed.state.to);
  const [fromQuery, setFromQuery] = useState<string>('');
  const [toQuery, setToQuery] = useState<string>('');
  const [mode, setMode] = useState<UrlRouteMode>(initialParsed.state.mode);
  const [floorId, setFloorId] = useState<number>(initialParsed.state.floor ?? 0);
  const [detent, setDetent] = useState<SheetDetent>('half');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(-1);

  const [urlWarnings, setUrlWarnings] = useState<string[]>(initialParsed.warnings);
  const [online, setOnline] = useState<boolean>(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !readOnboarded());
  const [toastMsg, setToastMsg] = useState<{ tone: 'info' | 'success' | 'warning' | 'danger'; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Sync theme attribute + meta tag.
  useEffect(() => {
    applyAkayTheme(theme, true);
  }, [theme]);

  // Monitor online/offline state for non-blocking offline banner.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load saved custom plans from IndexedDB once on mount.
  useEffect(() => {
    let active = true;
    loadCustomPlans().then(list => {
      if (active) setCustomPlans(list);
    });
    return () => {
      active = false;
    };
  }, []);

  // Load selected built-in or custom floor plan on demand.
  useEffect(() => {
    if (initialPlan && planSlug === initialPlan.slug) {
      setPlan(initialPlan);
      setLoadingPlan(false);
      return;
    }

    let cancelled = false;
    setLoadingPlan(true);

    const resolveAndLoad = async () => {
      const sampleSlug = resolveSampleSlug(planSlug);
      if (sampleSlug) {
        const loaded = await loadSamplePlan(sampleSlug);
        if (!cancelled) {
          setPlan(loaded);
          setLoadingPlan(false);
        }
        return;
      }

      const locals = customPlans.length ? customPlans : await loadCustomPlans();
      const customMatch = locals.find(p => p.id === planSlug || p.slug === planSlug);
      if (customMatch) {
        if (!cancelled) {
          setPlan(customMatch);
          setLoadingPlan(false);
        }
        return;
      }

      // Unknown plan slug in deep link: recover gracefully to Civic Center with warning.
      const fallback = await loadSamplePlan('civic');
      if (!cancelled) {
        setUrlWarnings(prev => [
          ...prev.filter(w => !w.includes('Unknown floor plan')),
          `Unknown floor plan “${planSlug}” — opened Civic Center instead.`,
        ]);
        setPlanSlug('civic');
        setPlan(fallback);
        setLoadingPlan(false);
      }
    };

    resolveAndLoad().catch(() => {
      if (!cancelled) {
        setLoadingPlan(false);
        setToastMsg({ tone: 'danger', text: 'Could not load the selected floor plan.' });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [planSlug, customPlans, initialPlan]);

  // Reconcile from / to / floor against the loaded plan graph + flag invalid deep links.
  useEffect(() => {
    if (!plan) return;
    const nodeMap = new Map(plan.graph.nodes.map(n => [n.id, n]));
    const invalidNotes: string[] = [];

    let nextFrom = fromId;
    if (nextFrom && !nodeMap.has(nextFrom)) {
      invalidNotes.push(`Start location “${nextFrom}” was not found in ${plan.name}.`);
      nextFrom = plan.defaultFrom || null;
    } else if (!nextFrom && !toId) {
      nextFrom = plan.defaultFrom || null;
    }

    let nextTo = toId;
    if (nextTo && !nodeMap.has(nextTo)) {
      invalidNotes.push(`Destination “${nextTo}” was not found in ${plan.name}.`);
      nextTo = plan.defaultTo || null;
    } else if (!nextTo && !fromId) {
      nextTo = plan.defaultTo || null;
    }

    setFromId(nextFrom);
    setToId(nextTo);
    setFromQuery(nextFrom ? nodeMap.get(nextFrom)?.label ?? '' : '');
    setToQuery(nextTo ? nodeMap.get(nextTo)?.label ?? '' : '');
    setActiveStepIdx(-1);

    const floorExists = plan.floors.some(f => f.id === floorId);
    if (!floorExists) {
      const startFloor = nextFrom ? nodeMap.get(nextFrom)?.floor : plan.floors[0]?.id;
      setFloorId(startFloor ?? 0);
    }

    if (invalidNotes.length > 0) {
      setUrlWarnings(prev => [...new Set([...prev, ...invalidNotes])]);
    }
    if (typeof document !== 'undefined') {
      document.title = `${plan.name} · Project AKAY`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  // Keep browser URL synced whenever route/floor/mode/plan changes.
  useEffect(() => {
    if (!plan || initialPlan) return;
    syncWayfindingUrl({
      plan: plan.slug,
      from: fromId,
      to: toId,
      mode,
      floor: floorId,
    });
  }, [plan, fromId, toId, mode, floorId, initialPlan]);

  // Support browser Back/Forward history via popstate.
  useEffect(() => {
    if (initialPlan) return;
    return subscribePopstate(parsed => {
      setPlanSlug(parsed.state.plan);
      setFromId(parsed.state.from);
      setToId(parsed.state.to);
      setMode(parsed.state.mode);
      if (parsed.state.floor !== null) setFloorId(parsed.state.floor);
      if (parsed.state.theme) setTheme(parsed.state.theme);
      setUrlWarnings(parsed.warnings);
    });
  }, [initialPlan]);

  const validation = useMemo(
    () => (plan ? validateFacilityGraph(plan.graph) : null),
    [plan],
  );

  const unsupportedPlanReason = useMemo(() => {
    if (!plan) return null;
    if (plan.floors.length === 0) return 'This floor plan has no calibrated floor images yet.';
    if (plan.status === 'draft') return 'This custom floor plan is still a draft and needs calibration & review.';
    if (validation && !validation.valid) return validation.errors[0].message;
    return null;
  }, [plan, validation]);

  const searchOptions = useMemo<SearchOption[]>(() => {
    if (!plan) return [];
    const floorMap = new Map(plan.floors.map(f => [f.id, f.short]));
    return plan.graph.nodes
      .filter(n => n.facility)
      .map(n => ({
        id: n.id,
        label: n.label,
        meta: [n.building !== plan.name ? n.building : null, floorMap.get(n.floor) ?? `Floor ${n.floor + 1}`, n.type]
          .filter(Boolean)
          .join(' · '),
      }));
  }, [plan]);

  const stepFreeRoute = useMemo<RouteFinderResult | null>(() => {
    if (!plan || unsupportedPlanReason || !fromId || !toId) return null;
    return routeFinder(plan.graph, fromId, toId, 'step-free');
  }, [plan, unsupportedPlanReason, fromId, toId]);

  const shortestRoute = useMemo<RouteFinderResult | null>(() => {
    if (!plan || unsupportedPlanReason || !fromId || !toId) return null;
    return routeFinder(plan.graph, fromId, toId, 'shortest');
  }, [plan, unsupportedPlanReason, fromId, toId]);

  const activeProfile = urlModeToProfile(mode);
  const activeRoute = activeProfile === 'step-free' ? stepFreeRoute : shortestRoute;
  const activeStep: RouteStep | null =
    activeRoute && activeStepIdx >= 0 ? activeRoute.steps[activeStepIdx] ?? null : null;

  const routeFloorSpan = useMemo(() => {
    if (!plan || !activeRoute || activeRoute.status !== 'found') return [];
    const nodeMap = new Map(plan.graph.nodes.map(n => [n.id, n]));
    const ids = new Set<number>();
    for (const id of activeRoute.path) {
      const n = nodeMap.get(id);
      if (n) ids.add(n.floor);
    }
    return [...ids].sort((a, b) => a - b);
  }, [plan, activeRoute]);

  const shareUrl = useMemo(
    () =>
      buildShareableUrl({
        plan: plan?.slug ?? planSlug,
        from: fromId,
        to: toId,
        mode,
        floor: floorId,
      }),
    [plan, planSlug, fromId, toId, mode, floorId],
  );

  const handleSelectFrom = useCallback(
    (opt: SearchOption) => {
      setFromId(opt.id);
      setFromQuery(opt.label);
      setActiveStepIdx(-1);
      const n = plan?.graph.nodes.find(item => item.id === opt.id);
      if (n) setFloorId(n.floor);
    },
    [plan],
  );

  const handleSelectTo = useCallback((opt: SearchOption) => {
    setToId(opt.id);
    setToQuery(opt.label);
    setActiveStepIdx(-1);
  }, []);

  const handleSwap = useCallback(() => {
    setFromId(toId);
    setToId(fromId);
    setFromQuery(toQuery);
    setToQuery(fromQuery);
    setActiveStepIdx(-1);
  }, [fromId, toId, fromQuery, toQuery]);

  const handlePickFromMap = useCallback(
    (nodeId: string, role: 'start' | 'dest') => {
      const n = plan?.graph.nodes.find(item => item.id === nodeId);
      if (!n) return;
      if (role === 'start') {
        setFromId(n.id);
        setFromQuery(n.label);
      } else {
        setToId(n.id);
        setToQuery(n.label);
      }
      setActiveStepIdx(-1);
      setToastMsg({ tone: 'info', text: `${role === 'start' ? 'Start' : 'Destination'} set to ${n.label}.` });
    },
    [plan],
  );

  const handleStepSelect = useCallback((idx: number, step: RouteStep) => {
    setActiveStepIdx(idx);
    setFloorId(step.toFloor ?? step.floor);
  }, []);

  const handleShare = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setToastMsg({ tone: 'success', text: 'Shareable route link copied to clipboard.' });
        return;
      }
    } catch {
      /* fallback to dialog */
    }
    setShareOpen(true);
  }, [shareUrl]);

  const handlePlanChange = useCallback((nextSlug: string) => {
    setPlanSlug(nextSlug);
    setFromId(null);
    setToId(null);
    setFloorId(0);
    setActiveStepIdx(-1);
    setUrlWarnings([]);
  }, []);

  const cycleTheme = () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  };

  // Screen-reader comprehensive route summary announcement.
  const srRouteAnnouncement = useMemo(() => {
    if (!plan || !activeRoute) return '';
    if (activeRoute.status !== 'found') return activeRoute.reason ?? 'No route available.';
    const startLabel = plan.graph.nodes.find(n => n.id === fromId)?.label ?? 'Start';
    const endLabel = plan.graph.nodes.find(n => n.id === toId)?.label ?? 'Destination';
    const modeName = activeProfile === 'step-free' ? 'Step-free BP 344' : 'Shortest';
    const avoidText =
      activeRoute.avoidedFeatures.length > 0 ? ` Avoids ${activeRoute.avoidedFeatures.join(', ')}.` : '';
    return `${modeName} route from ${startLabel} to ${endLabel}: ${activeRoute.distance} meters, about ${Math.max(1, Math.round((activeRoute.estimatedTime ?? 60) / 60))} minute walk across ${routeFloorSpan.length || 1} floor${routeFloorSpan.length > 1 ? 's' : ''}.${avoidText}`;
  }, [plan, activeRoute, fromId, toId, activeProfile, routeFloorSpan]);

  const popularDestinations = useMemo(() => {
    if (!plan) return [];
    const nodeMap = new Map(plan.graph.nodes.map(n => [n.id, n]));
    return plan.popularIds.map(id => nodeMap.get(id)).filter((n): n is NonNullable<typeof n> => !!n);
  }, [plan]);

  const plannerContent = (
    <div id="route-controls" tabIndex={-1} className="akay-panel-body">
      {/* Offline edge state */}
      {!online && (
        <Toast
          tone="warning"
          message="You are offline. Built-in samples and saved floor plans still route locally."
        />
      )}

      {/* Invalid deep link warning edge state */}
      {urlWarnings.length > 0 && (
        <Toast
          tone="warning"
          message={urlWarnings[0]}
          onDismiss={() => setUrlWarnings([])}
        />
      )}

      {/* Short, skippable onboarding */}
      {showOnboarding && (
        <section className="akay-onboard" aria-label="Quick start guide">
          <h2 className="akay-onboard__title">Welcome to Project AKAY</h2>
          <ol className="akay-onboard__list">
            <li>Pick your Start and Destination below or tap any map pin.</li>
            <li>Compare Step-free (BP 344) against Shortest path side by side.</li>
            <li>Follow turn-by-turn text steps or share the exact route link.</li>
          </ol>
          <div className="akay-action-row">
            <Button
              variant="primary"
              icon={<Check size={18} weight="bold" />}
              onClick={() => {
                setShowOnboarding(false);
                writeOnboarded(true);
              }}
            >
              Got it
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setShowOnboarding(false);
                writeOnboarded(true);
              }}
            >
              Skip guide
            </Button>
          </div>
        </section>
      )}

      {/* Loading skeleton edge state */}
      {loadingPlan && (
        <Card title="Loading floor plan…" aria-busy="true">
          <div className="akay-panel-body">
            <div className="akay-skeleton" style={{ width: '90%' }} />
            <div className="akay-skeleton" style={{ width: '70%' }} />
            <div className="akay-skeleton" style={{ width: '100%', height: 72 }} />
          </div>
        </Card>
      )}

      {/* Unsupported / uncalibrated floor plan edge state */}
      {!loadingPlan && unsupportedPlanReason && (
        <Card title="Floor plan needs calibration" subtitle={unsupportedPlanReason}>
          <div className="akay-action-row">
            <Button
              variant="primary"
              icon={<SlidersHorizontal size={18} weight="bold" />}
              onClick={() => {
                window.location.href = `/?view=editor&plan=${encodeURIComponent(plan?.slug ?? '')}`;
              }}
            >
              Open Floor Plan Editor
            </Button>
            <Button onClick={() => handlePlanChange('civic')}>Switch to Civic Center</Button>
          </div>
        </Card>
      )}

      {/* Main Wayfinding Controls */}
      {!loadingPlan && plan && !unsupportedPlanReason && (
        <>
          <div className="akay-route-inputs">
            <div className="akay-route-inputs__row">
              <div className="akay-route-inputs__field">
                <SearchInput
                  id="akay-from-input"
                  label="From (Start)"
                  placeholder="Choose starting point…"
                  options={searchOptions}
                  value={fromQuery}
                  selectedId={fromId}
                  onChange={val => {
                    setFromQuery(val);
                    if (!val) setFromId(null);
                  }}
                  onSelect={handleSelectFrom}
                  onClear={() => setFromId(null)}
                />
              </div>
              <IconButton
                label="Swap start and destination"
                icon={<ArrowsDownUp size={20} weight="bold" />}
                onClick={handleSwap}
              />
            </div>

            <SearchInput
              id="akay-to-input"
              label="To (Destination)"
              placeholder="Choose destination…"
              options={searchOptions}
              value={toQuery}
              selectedId={toId}
              onChange={val => {
                setToQuery(val);
                if (!val) setToId(null);
              }}
              onSelect={handleSelectTo}
              onClear={() => setToId(null)}
            />
          </div>

          {/* Empty state (one or both endpoints missing) */}
          {(!fromId || !toId) && (
            <Card
              surface="inset"
              title="Choose a destination to start"
              subtitle="Pick from popular locations below or type in the search boxes above."
            >
              <div className="akay-quick-chips">
                {popularDestinations.map(dest => (
                  <Button
                    key={dest.id}
                    onClick={() => {
                      if (!fromId) {
                        handleSelectFrom({ id: plan.defaultFrom, label: plan.graph.nodes.find(n => n.id === plan.defaultFrom)?.label ?? '' });
                      }
                      handleSelectTo({ id: dest.id, label: dest.label });
                    }}
                  >
                    {dest.label}
                  </Button>
                ))}
              </div>
            </Card>
          )}

          {/* Shortest / Step-free (BP 344) SegmentedToggle */}
          <SegmentedToggle
            label="Route accessibility mode"
            options={[
              { value: 'stepfree', label: 'Step-free (BP 344)', icon: <Wheelchair size={18} weight="bold" /> },
              { value: 'shortest', label: 'Shortest', icon: <Stairs size={18} weight="bold" /> },
            ]}
            value={mode}
            onChange={next => {
              setMode(next);
              setActiveStepIdx(-1);
            }}
            fullWidth
          />

          {/* Side-by-side / stacked Route Comparison Cards */}
          {stepFreeRoute && shortestRoute && (
            <div className="akay-compare-stack" role="region" aria-label="Route comparison">
              <RouteCard
                mode="step-free"
                result={stepFreeRoute}
                selected={mode === 'stepfree'}
                onSelect={() => {
                  setMode('stepfree');
                  setActiveStepIdx(-1);
                }}
              />
              <RouteCard
                mode="shortest"
                result={shortestRoute}
                selected={mode === 'shortest'}
                onSelect={() => {
                  setMode('shortest');
                  setActiveStepIdx(-1);
                }}
              />

              {/* No accessible route recovery prompt */}
              {mode === 'stepfree' && stepFreeRoute.status === 'unreachable' && shortestRoute.status === 'found' && (
                <Toast
                  tone="danger"
                  message={stepFreeRoute.reason ?? 'No step-free route available.'}
                />
              )}

              <div className="akay-action-row">
                <Button
                  variant="primary"
                  icon={<ShareNetwork size={18} weight="bold" />}
                  onClick={handleShare}
                  fullWidth
                >
                  Share route link
                </Button>
                <Button
                  icon={<Copy size={18} weight="bold" />}
                  onClick={() => setShareOpen(true)}
                >
                  View URL
                </Button>
              </div>
            </div>
          )}

          {/* Multi-floor span indicator */}
          {routeFloorSpan.length > 1 && (
            <div className="akay-multi-floor-bar" role="note">
              <span>Route spans {routeFloorSpan.length} floors</span>
              <div className="akay-action-row">
                {routeFloorSpan.map(fId => {
                  const fMeta = plan.floors.find(f => f.id === fId);
                  return (
                    <Button
                      key={fId}
                      pressed={floorId === fId}
                      onClick={() => setFloorId(fId)}
                    >
                      {fMeta?.short ?? `F${fId + 1}`}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Turn-by-turn text directions (map is never the sole source of information) */}
          {activeRoute && activeRoute.status === 'found' && (
            <section id="route-directions" tabIndex={-1} aria-labelledby="akay-steps-heading" className="akay-panel-body">
              <h2 id="akay-steps-heading" className="akay-section-title">
                Turn-by-turn directions ({activeRoute.steps.length} steps)
              </h2>
              <StepList
                steps={activeRoute.steps}
                activeIndex={activeStepIdx}
                onSelectStep={handleStepSelect}
              />
            </section>
          )}

          {/* Mobile flat route legend */}
          <div className="akay-mobile-legend">
            <Legend showClosed={false} showActiveStep={activeStepIdx >= 0} />
          </div>
        </>
      )}
    </div>
  );

  const themeIcon =
    theme === 'light' ? (
      <Sun size={20} weight="bold" />
    ) : theme === 'dark' ? (
      <Moon size={20} weight="bold" />
    ) : (
      <CircleHalf size={20} weight="bold" />
    );

  return (
    <div className="akay-ds akay-app" data-akay-theme={theme}>
      <nav className="akay-skip-links" aria-label="Skip links">
        <a href="#route-controls">Skip to route controls</a>
        <a href="#route-directions">Skip to turn-by-turn directions</a>
      </nav>

      {/* Screen-reader live route status announcements */}
      <div className="akay-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {srRouteAnnouncement}
      </div>

      {/* Compact single-row mobile-first header */}
      <header className="akay-header">
        <div className="akay-header__brand">
          <span className="akay-header__logo" aria-hidden="true">
            <Wheelchair size={20} weight="bold" />
          </span>
          <h1 className="akay-header__title">Project AKAY</h1>
          <label htmlFor="akay-plan-select" className="akay-sr-only">
            Choose facility floor plan
          </label>
          <select
            id="akay-plan-select"
            className="akay-header__select"
            value={planSlug}
            onChange={e => handlePlanChange(e.target.value)}
          >
            <optgroup label="Built-in BP 344 Samples">
              {SAMPLE_REGISTRY.map(s => (
                <option key={s.slug} value={s.slug}>
                  {s.shortName}
                </option>
              ))}
            </optgroup>
            {customPlans.length > 0 && (
              <optgroup label="Saved Custom Maps">
                {customPlans.map(c => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        <div className="akay-header__actions">
          <IconButton
            label={`Switch theme (current: ${THEME_LABEL[theme]})`}
            icon={themeIcon}
            onClick={cycleTheme}
          />
          <IconButton
            label="Open menu and tools"
            icon={<List size={20} weight="bold" />}
            onClick={() => setMenuOpen(true)}
          />
        </div>
      </header>

      {/* Floating transient Toast rack */}
      {toastMsg && (
        <div className="akay-toast-rack">
          <Toast tone={toastMsg.tone} message={toastMsg.text} onDismiss={() => setToastMsg(null)} />
        </div>
      )}

      {/* Main layout: desktop side panel (>=900px) OR mobile 3-detent bottom sheet (<900px) */}
      <main className="akay-main">
        {isDesktop && (
          <aside className="akay-desktop-panel" aria-label="Wayfinding planner">
            {plannerContent}
          </aside>
        )}

        <div className="akay-canvas">
          {plan && !unsupportedPlanReason ? (
            <WayfindingMap
              graph={plan.graph}
              floors={plan.floors}
              activeFloorId={floorId}
              onFloorChange={setFloorId}
              fromId={fromId}
              toId={toId}
              activeMode={activeProfile}
              stepFreeRoute={
                stepFreeRoute ?? {
                  status: 'invalid',
                  profile: 'step-free',
                  algorithm: 'dijkstra',
                  path: [],
                  edgeIds: [],
                  distance: null,
                  estimatedTime: null,
                  steps: [],
                  avoidedFeatures: [],
                  advisories: [],
                  reason: null,
                  metrics: { computationMs: 0, visitedNodes: 0, turnCount: 0 },
                }
              }
              shortestRoute={
                shortestRoute ?? {
                  status: 'invalid',
                  profile: 'shortest',
                  algorithm: 'dijkstra',
                  path: [],
                  edgeIds: [],
                  distance: null,
                  estimatedTime: null,
                  steps: [],
                  avoidedFeatures: [],
                  advisories: [],
                  reason: null,
                  metrics: { computationMs: 0, visitedNodes: 0, turnCount: 0 },
                }
              }
              activeStep={activeStep}
              onPickStart={id => handlePickFromMap(id, 'start')}
              onPickDestination={id => handlePickFromMap(id, 'dest')}
            />
          ) : (
            <div className="akay-map" role="region" aria-label="Floor plan map">
              <div className="akay-map__viewport">
                {loadingPlan ? (
                  <p className="akay-card__subtitle">Loading architectural blueprint…</p>
                ) : (
                  <div style={{ padding: 24, maxWidth: 420, textAlign: 'center' }}>
                    <WarningCircle size={36} weight="bold" aria-hidden="true" />
                    <p>{unsupportedPlanReason ?? 'Select a calibrated floor plan to view the map.'}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Mobile 3-detent bottom sheet */}
        {!isDesktop && (
          <div className="akay-mobile-dock">
            <BottomSheet
              title={
                activeRoute?.status === 'found'
                  ? `${activeProfile === 'step-free' ? 'Step-free' : 'Shortest'} · ${activeRoute.distance} m`
                  : 'Route planner'
              }
              detent={detent}
              onDetentChange={setDetent}
            >
              {plannerContent}
            </BottomSheet>
          </div>
        )}
      </main>

      {/* Menu, Theme & Tools Dialog */}
      <Dialog
        open={menuOpen}
        title="Settings & Views"
        onClose={() => setMenuOpen(false)}
        actions={
          <Button variant="primary" onClick={() => setMenuOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="akay-panel-body">
          <SegmentedToggle
            label="Appearance theme"
            options={[
              { value: 'light', label: 'Light', icon: <Sun size={18} weight="bold" /> },
              { value: 'dark', label: 'Dark', icon: <Moon size={18} weight="bold" /> },
              { value: 'high-contrast', label: 'High Contrast', icon: <CircleHalf size={18} weight="bold" /> },
            ]}
            value={theme}
            onChange={setTheme}
            fullWidth
          />

          <div className="akay-panel-body">
            <Button
              icon={<MapTrifold size={18} weight="bold" />}
              fullWidth
              onClick={() => {
                window.location.href = `/?view=editor&plan=${encodeURIComponent(plan?.slug ?? '')}`;
              }}
            >
              Floor Plan Editor (Studio)
            </Button>
            <Button
              icon={<Flask size={18} weight="bold" />}
              fullWidth
              onClick={() => {
                window.location.href = `/?view=research&est=${encodeURIComponent(plan?.id ?? '')}`;
              }}
            >
              Research &amp; Dijkstra Playback
            </Button>
            <Button
              icon={<Swatches size={18} weight="bold" />}
              fullWidth
              onClick={() => {
                window.location.href = '/?view=styleguide';
              }}
            >
              Design System &amp; WCAG Contrast Table
            </Button>
            <Button
              variant="ghost"
              fullWidth
              onClick={() => {
                setShowOnboarding(true);
                writeOnboarded(false);
                setMenuOpen(false);
              }}
            >
              Show quick start guide again
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Share Route URL Dialog */}
      <Dialog
        open={shareOpen}
        title="Share Route Link"
        onClose={() => setShareOpen(false)}
        actions={
          <>
            <Button onClick={() => setShareOpen(false)}>Close</Button>
            <Button
              variant="primary"
              icon={<Copy size={18} weight="bold" />}
              onClick={async () => {
                try {
                  await navigator.clipboard?.writeText(shareUrl);
                  setToastMsg({ tone: 'success', text: 'Route link copied to clipboard.' });
                } catch {
                  setToastMsg({ tone: 'info', text: 'Select the URL box to copy manually.' });
                }
                setShareOpen(false);
              }}
            >
              Copy link
            </Button>
          </>
        }
      >
        <div className="akay-panel-body">
          <p className="akay-card__subtitle" style={{ margin: 0 }}>
            Anyone opening this link lands on the exact same facility, start, destination, floor, and accessibility mode.
          </p>
          <label htmlFor="akay-share-url-input" className="akay-sr-only">
            Shareable route URL
          </label>
          <input
            id="akay-share-url-input"
            type="text"
            className="akay-share-url"
            value={shareUrl}
            readOnly
            onFocus={e => e.currentTarget.select()}
          />
        </div>
      </Dialog>
    </div>
  );
}

export default AkayApp;
