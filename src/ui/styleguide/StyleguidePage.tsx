import { useEffect, useMemo, useState, type ReactNode } from 'react';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '../themes/tokens.css';
import '../themes/components.css';
import './styleguide.css';

import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft';
import { ArrowsDownUp } from '@phosphor-icons/react/dist/csr/ArrowsDownUp';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { CircleHalf } from '@phosphor-icons/react/dist/csr/CircleHalf';
import { Moon } from '@phosphor-icons/react/dist/csr/Moon';
import { NavigationArrow } from '@phosphor-icons/react/dist/csr/NavigationArrow';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { ShareNetwork } from '@phosphor-icons/react/dist/csr/ShareNetwork';
import { Stairs } from '@phosphor-icons/react/dist/csr/Stairs';
import { Sun } from '@phosphor-icons/react/dist/csr/Sun';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import { Wheelchair } from '@phosphor-icons/react/dist/csr/Wheelchair';

import { adaptLegacyGraph } from '../../data/index';
import { routeFinder } from '../../routing/index';
import { floors as civicFloors, hotel } from '../../environments/hotel';
import { METERS_PER_PIXEL } from '../../environments/civicPlan';

import {
  THEME_PALETTES,
  computeContrastAudit,
  type AkayTheme,
} from '../themes/palette';
import { applyAkayTheme, readInitialAkayTheme } from '../themes/themeController';
import {
  BottomSheet,
  Button,
  Card,
  Dialog,
  FloorSwitcher,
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

const THEME_OPTIONS: readonly { value: AkayTheme; label: string; icon: ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <Sun size={18} weight="bold" /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={18} weight="bold" /> },
  { value: 'high-contrast', label: 'High Contrast', icon: <CircleHalf size={18} weight="bold" /> },
];

export function StyleguidePage() {
  const [theme, setTheme] = useState<AkayTheme>(readInitialAkayTheme);
  const [pressedDemo, setPressedDemo] = useState(true);
  const [routeMode, setRouteMode] = useState<'step-free' | 'shortest'>('step-free');
  const [floorId, setFloorId] = useState(0);
  const [detent, setDetent] = useState<SheetDetent>('half');
  const [activeStep, setActiveStep] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showAllThemesAudit, setShowAllThemesAudit] = useState(false);
  const [toastDismissed, setToastDismissed] = useState(false);

  const civicGraph = useMemo(
    () =>
      adaptLegacyGraph(hotel, {
        id: 'linden-sample',
        name: 'Civic Center',
        floors: civicFloors.map(f => ({ ...f, metersPerPixel: METERS_PER_PIXEL })),
        sample: true,
      }),
    [],
  );

  const searchOptions = useMemo<SearchOption[]>(
    () =>
      civicGraph.nodes
        .filter(n => n.facility)
        .map(n => ({
          id: n.id,
          label: n.label,
          meta: `Floor ${n.floor + 1} · ${n.type}`,
        })),
    [civicGraph],
  );

  const [query, setQuery] = useState('Public library');
  const [selectedLoc, setSelectedLoc] = useState<string | null>('library');

  const stepFreeRoute = useMemo(
    () => routeFinder(civicGraph, 'main-entrance', 'library', 'step-free'),
    [civicGraph],
  );
  const shortestRoute = useMemo(
    () => routeFinder(civicGraph, 'main-entrance', 'library', 'shortest'),
    [civicGraph],
  );
  const unavailableRoute = useMemo(
    () =>
      routeFinder(civicGraph, 'main-entrance', 'library', 'step-free', {
        closedEdgeIds: new Set(['lift-0--lift-1']),
      }),
    [civicGraph],
  );

  const activeRoute = routeMode === 'step-free' ? stepFreeRoute : shortestRoute;

  const auditRows = useMemo(
    () => computeContrastAudit(showAllThemesAudit ? ['light', 'dark', 'high-contrast'] : [theme]),
    [showAllThemesAudit, theme],
  );

  useEffect(() => {
    applyAkayTheme(theme, true);
    document.title = 'Design System · Project AKAY';
  }, [theme]);

  const palette = THEME_PALETTES[theme];
  const swatches: { name: string; token: string; hex: string }[] = [
    { name: 'Base Surface', token: '--bg', hex: palette.bg },
    { name: 'Inset Well', token: '--surface-inset', hex: palette.surfaceInset },
    { name: 'Primary Text', token: '--text', hex: palette.text },
    { name: 'Muted Text', token: '--text-muted', hex: palette.textMuted },
    { name: 'Accent', token: '--accent', hex: palette.accent },
    { name: 'Interactive Border', token: '--border-interactive', hex: palette.borderInteractive },
    { name: 'Focus Ring', token: '--focus-ring', hex: palette.focusRing },
    { name: 'Danger', token: '--danger', hex: palette.danger },
    { name: 'Warning', token: '--warning', hex: palette.warning },
    { name: 'Step-Free Route', token: '--route-stepfree', hex: palette.routeStepFree },
    { name: 'Shortest Route', token: '--route-shortest', hex: palette.routeShortest },
    { name: 'Active Step', token: '--route-focus', hex: palette.routeFocus },
  ];

  return (
    <div className="akay-ds akay-sg" data-akay-theme={theme}>
      <div className="akay-sg__wrap">
        <header className="akay-sg__topbar">
          <div className="akay-sg__top-row">
            <div>
              <h1 className="akay-sg__title">Project AKAY Design System</h1>
              <p className="akay-sg__lead">
                Accessible Neumorphism built for WCAG 2.1 AA across Light, Dark, and High-Contrast themes.
                Shadows never act alone: every control pairs tactile depth with a 3:1+ boundary, icon, or label.
              </p>
            </div>
            <Button
              icon={<ArrowLeft size={18} weight="bold" />}
              onClick={() => {
                window.location.href = '/';
              }}
            >
              Back to app
            </Button>
          </div>

          <SegmentedToggle
            label="Theme mode"
            options={THEME_OPTIONS}
            value={theme}
            onChange={setTheme}
            fullWidth
          />
        </header>

        <main className="akay-sg__wrap">
          {/* Tokens */}
          <section className="akay-sg__section" aria-labelledby="sg-tokens">
            <h2 id="sg-tokens" className="akay-sg__heading">
              Color, Shadow, Radius &amp; Type Tokens
            </h2>
            <p className="akay-sg__desc">
              Typography uses self-hosted Atkinson Hyperlegible with a 16px body floor, 4px spacing grid,
              12 / 16 / 24px radii, and 44×44px minimum touch targets spaced at least 8px apart.
            </p>

            <div className="akay-sg__token-grid">
              {swatches.map(s => (
                <div key={s.token} className="akay-sg__swatch">
                  <div className="akay-sg__swatch-chip" style={{ background: s.hex }} />
                  <div className="akay-sg__swatch-name">{s.name}</div>
                  <div className="akay-sg__swatch-val">
                    {s.token} · {s.hex}
                  </div>
                </div>
              ))}
            </div>

            <div className="akay-sg__grid akay-sg__grid--3">
              <div className="akay-sg__shadow-box" style={{ boxShadow: 'var(--shadow-raised-sm)' }}>
                <strong>Raised SM</strong>
                <span className="akay-sg__swatch-val">--shadow-raised-sm · 12px radius</span>
              </div>
              <div className="akay-sg__shadow-box" style={{ boxShadow: 'var(--shadow-raised-md)' }}>
                <strong>Raised MD</strong>
                <span className="akay-sg__swatch-val">--shadow-raised-md · 16px radius</span>
              </div>
              <div className="akay-sg__shadow-box" style={{ boxShadow: 'var(--shadow-raised-lg)', borderRadius: 'var(--radius-lg)' }}>
                <strong>Raised LG</strong>
                <span className="akay-sg__swatch-val">--shadow-raised-lg · 24px radius</span>
              </div>
              <div className="akay-sg__shadow-box akay-sg__shadow-box--inset" style={{ boxShadow: 'var(--shadow-inset-sm)' }}>
                <strong>Inset SM</strong>
                <span className="akay-sg__swatch-val">--shadow-inset-sm · Pressed</span>
              </div>
              <div className="akay-sg__shadow-box akay-sg__shadow-box--inset" style={{ boxShadow: 'var(--shadow-inset-md)' }}>
                <strong>Inset MD</strong>
                <span className="akay-sg__swatch-val">--shadow-inset-md · Inputs / Wells</span>
              </div>
              <div className="akay-sg__shadow-box akay-sg__shadow-box--inset" style={{ boxShadow: 'var(--shadow-inset-lg)', borderRadius: 'var(--radius-lg)' }}>
                <strong>Inset LG</strong>
                <span className="akay-sg__swatch-val">--shadow-inset-lg · Deep Container</span>
              </div>
            </div>
          </section>

          {/* Buttons & IconButtons */}
          <section className="akay-sg__section" aria-labelledby="sg-buttons">
            <h2 id="sg-buttons" className="akay-sg__heading">
              Button &amp; IconButton
            </h2>
            <p className="akay-sg__desc">
              Tab through controls to verify the 3px focus ring on both raised and inset surfaces.
              Pressed toggles switch to an inset surface with a checkmark icon and high-contrast border.
            </p>
            <div className="akay-sg__row">
              <Button icon={<NavigationArrow size={18} weight="bold" />}>Default raised</Button>
              <Button variant="primary" icon={<ShareNetwork size={18} weight="bold" />}>
                Primary action
              </Button>
              <Button variant="danger" icon={<Trash size={18} weight="bold" />}>
                Danger action
              </Button>
              <Button variant="ghost">Ghost</Button>
              <Button pressed={pressedDemo} onClick={() => setPressedDemo(p => !p)}>
                Toggle pressed
              </Button>
              <Button loading>Calculating</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="akay-sg__row">
              <IconButton label="Swap origin and destination" icon={<ArrowsDownUp size={20} weight="bold" />} />
              <IconButton variant="primary" label="Zoom in" icon={<Plus size={20} weight="bold" />} />
              <IconButton pressed label="Step-free filter active" icon={<Wheelchair size={20} weight="bold" />} />
              <IconButton round label="Share link" icon={<ShareNetwork size={20} weight="bold" />} />
              <IconButton disabled label="Unavailable action" icon={<Trash size={20} weight="bold" />} />
            </div>
          </section>

          {/* SearchInput & SegmentedToggle */}
          <section className="akay-sg__section" aria-labelledby="sg-inputs">
            <h2 id="sg-inputs" className="akay-sg__heading">
              SearchInput &amp; SegmentedToggle
            </h2>
            <div className="akay-sg__grid akay-sg__grid--2">
              <Card title="Interactive Autocomplete" subtitle="Type or press Arrow Down to browse Civic Center rooms.">
                <div className="akay-sg__demo-stack">
                  <SearchInput
                    label="Destination"
                    options={searchOptions}
                    value={query}
                    selectedId={selectedLoc}
                    onChange={val => {
                      setQuery(val);
                      setSelectedLoc(null);
                    }}
                    onSelect={opt => {
                      setQuery(opt.label);
                      setSelectedLoc(opt.id);
                    }}
                    onClear={() => setSelectedLoc(null)}
                    hint="Matches rooms, restrooms, entrances, and elevators."
                  />
                  <SearchInput
                    label="Error state example"
                    options={searchOptions}
                    value="Room 404"
                    onChange={() => {}}
                    onSelect={() => {}}
                    error="No mapped room matches “Room 404”. Pick a listed location."
                  />
                  <SearchInput
                    label="Disabled state example"
                    options={searchOptions}
                    value="Main entrance"
                    onChange={() => {}}
                    onSelect={() => {}}
                    disabled
                  />
                </div>
              </Card>

              <Card title="SegmentedToggle & FloorSwitcher" subtitle="Selected items pair accent fill, border, and checkmark.">
                <div className="akay-sg__demo-stack">
                  <SegmentedToggle
                    label="Routing mode"
                    options={[
                      { value: 'step-free', label: 'Step-free (BP 344)', icon: <Wheelchair size={18} weight="bold" /> },
                      { value: 'shortest', label: 'Shortest', icon: <Stairs size={18} weight="bold" /> },
                    ]}
                    value={routeMode}
                    onChange={setRouteMode}
                    fullWidth
                  />

                  <SegmentedToggle
                    label="With disabled option"
                    options={[
                      { value: 'step-free', label: 'Step-free' },
                      { value: 'shortest', label: 'Shortest' },
                      { value: 'locked', label: 'Outdoor (Offline)', disabled: true },
                    ]}
                    value="step-free"
                    onChange={() => {}}
                  />

                  <FloorSwitcher
                    floors={[
                      { id: 0, short: '1F', name: '1st floor', hasRoute: true },
                      { id: 1, short: '2F', name: '2nd floor', hasRoute: true },
                      { id: 2, short: '3F', name: '3rd floor' },
                      { id: 3, short: '4F', name: '4th floor (closed)', disabled: true },
                    ]}
                    activeFloorId={floorId}
                    onChange={setFloorId}
                  />
                </div>
              </Card>
            </div>
          </section>

          {/* RouteCard, Legend & Flat Map Routes */}
          <section className="akay-sg__section" aria-labelledby="sg-routes">
            <h2 id="sg-routes" className="akay-sg__heading">
              RouteCard, Legend &amp; Flat High-Contrast Map Routes
            </h2>
            <p className="akay-sg__desc">
              Live data computed by Phase 2&apos;s <code>routeFinder</code> (Civic Center: Main entrance to Public library).
              Map lines remain strictly flat and non-neumorphic: solid for step-free, dashed for shortest.
            </p>

            <div className="akay-sg__grid akay-sg__grid--3">
              <RouteCard
                mode="step-free"
                result={stepFreeRoute}
                selected={routeMode === 'step-free'}
                onSelect={() => setRouteMode('step-free')}
              />
              <RouteCard
                mode="shortest"
                result={shortestRoute}
                selected={routeMode === 'shortest'}
                onSelect={() => setRouteMode('shortest')}
              />
              <RouteCard
                mode="step-free"
                title="Elevator Closed (Error State)"
                result={unavailableRoute}
                selected={false}
                onSelect={() => {}}
              />
            </div>

            <Legend />

            <div className="akay-sg__map-preview" role="img" aria-label="Sample flat high-contrast route overlay showing solid step-free route via elevator and dashed shortest route via stairs">
              <svg viewBox="0 0 640 160" xmlns="http://www.w3.org/2000/svg">
                <rect x="0" y="0" width="640" height="160" fill="#FFFFFF" />
                <g stroke="#CBD5E1" strokeWidth="1">
                  <line x1="0" y1="40" x2="640" y2="40" />
                  <line x1="0" y1="80" x2="640" y2="80" />
                  <line x1="0" y1="120" x2="640" y2="120" />
                </g>
                {/* Dashed shortest path with white casing */}
                <polyline points="50,120 260,120 260,40 580,40" fill="none" stroke="var(--route-halo)" strokeWidth="11" strokeLinejoin="round" />
                <polyline points="50,120 260,120 260,40 580,40" fill="none" stroke="var(--route-shortest)" strokeWidth="5" strokeDasharray="10 7" strokeLinecap="round" strokeLinejoin="round" />
                {/* Solid step-free path with white casing */}
                <polyline points="50,120 430,120 430,40 580,40" fill="none" stroke="var(--route-halo)" strokeWidth="11" strokeLinejoin="round" />
                <polyline points="50,120 430,120 430,40 580,40" fill="none" stroke="var(--route-stepfree)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
                {/* Active step highlight */}
                <line x1="430" y1="120" x2="430" y2="40" stroke="var(--route-focus)" strokeWidth="6.5" strokeLinecap="round" />
                <circle cx="50" cy="120" r="9" fill="var(--route-stepfree)" stroke="#FFFFFF" strokeWidth="3" />
                <circle cx="580" cy="40" r="9" fill="var(--route-focus)" stroke="#FFFFFF" strokeWidth="3" />
                <text x="155" y="106" fontSize="13" fontWeight="700" fill="var(--route-shortest)">Shortest (dashed · stairs)</text>
                <text x="444" y="88" fontSize="13" fontWeight="700" fill="var(--route-stepfree)">Step-free (solid · ramp/lift)</text>
              </svg>
            </div>
          </section>

          {/* StepList & BottomSheet */}
          <section className="akay-sg__section" aria-labelledby="sg-sheet">
            <h2 id="sg-sheet" className="akay-sg__heading">
              StepList &amp; BottomSheet
            </h2>
            <div className="akay-sg__grid akay-sg__grid--2">
              <Card title="Turn-by-Turn StepList" subtitle="Click any instruction to mark it active.">
                <StepList
                  steps={activeRoute.steps}
                  activeIndex={activeStep}
                  onSelectStep={idx => setActiveStep(idx)}
                />
              </Card>

              <div className="akay-sg__demo-stack">
                <div className="akay-sg__sheet-stage">
                  <BottomSheet
                    title={`Route Planner (${detent})`}
                    detent={detent}
                    onDetentChange={setDetent}
                  >
                    <p className="akay-card__subtitle">
                      Drag the top handle or press Min / Half / Full to resize the sheet without gestures.
                    </p>
                    <div className="akay-sg__demo-stack" style={{ marginTop: 12 }}>
                      <div className="akay-skeleton" style={{ width: '75%' }} role="status" aria-label="Loading placeholder example" />
                      <StepList steps={activeRoute.steps.slice(0, 3)} activeIndex={0} />
                    </div>
                  </BottomSheet>
                </div>

                <Card surface="inset" title="Empty StepList State">
                  <StepList steps={[]} />
                </Card>
              </div>
            </div>
          </section>

          {/* Toast & Dialog */}
          <section className="akay-sg__section" aria-labelledby="sg-feedback">
            <h2 id="sg-feedback" className="akay-sg__heading">
              Toast &amp; Dialog
            </h2>
            <div className="akay-sg__grid akay-sg__grid--2">
              <div className="akay-sg__demo-stack">
                <Toast tone="info" message="Route link copied to clipboard." />
                <Toast
                  tone="success"
                  message={toastDismissed ? 'Toast restored.' : 'Step-free route verified against BP 344 Appendix A.'}
                  onDismiss={() => setToastDismissed(true)}
                />
                <Toast tone="warning" message="1:12 ramp meets interim baseline; steeper than 2024 1:20 advisory." />
                <Toast tone="danger" message="Elevator 1F–2F is closed. No step-free route reaches 2nd floor." />
              </div>

              <Card title="Accessible Modal Dialog" subtitle="Uses native <dialog> with Escape dismissal and automatic focus return.">
                <div className="akay-sg__row">
                  <Button variant="primary" onClick={() => setDialogOpen(true)}>
                    Open accessibility dialog
                  </Button>
                </div>
                <Dialog
                  open={dialogOpen}
                  title="Share Route & Accessibility Notes"
                  onClose={() => setDialogOpen(false)}
                  actions={
                    <>
                      <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                      <Button variant="primary" icon={<Check size={18} weight="bold" />} onClick={() => setDialogOpen(false)}>
                        Confirm
                      </Button>
                    </>
                  }
                >
                  <p style={{ margin: 0 }}>
                    Closing this dialog with Escape or either button returns keyboard focus directly to the
                    trigger button that opened it.
                  </p>
                </Dialog>
              </Card>
            </div>
          </section>

          {/* Script-Computed Contrast Table */}
          <section className="akay-sg__section" aria-labelledby="sg-contrast">
            <div className="akay-sg__top-row">
              <div>
                <h2 id="sg-contrast" className="akay-sg__heading">
                  Computed WCAG 2.1 Contrast Table
                </h2>
                <p className="akay-sg__desc">
                  Calculated live from <code>src/ui/themes/palette.ts</code> (identical formula to{' '}
                  <code>npm run check:contrast</code>) — never hand-estimated.
                </p>
              </div>
              <Button
                pressed={showAllThemesAudit}
                onClick={() => setShowAllThemesAudit(v => !v)}
              >
                {showAllThemesAudit ? 'Showing all 3 themes (69 pairs)' : `Show all 3 themes (${auditRows.length} shown)`}
              </Button>
            </div>

            <div className="akay-sg__table-wrap" tabIndex={0} role="region" aria-label="Computed WCAG 2.1 contrast table">
              <table className="akay-sg__table akay-tabular">
                <thead>
                  <tr>
                    <th scope="col">Theme</th>
                    <th scope="col">Token Pair</th>
                    <th scope="col">Foreground</th>
                    <th scope="col">Background</th>
                    <th scope="col">Ratio</th>
                    <th scope="col">Min</th>
                    <th scope="col">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {auditRows.map(row => (
                    <tr key={`${row.theme}-${row.id}`}>
                      <td><code>{row.theme}</code></td>
                      <td>{row.label}</td>
                      <td>
                        <span className="akay-sg__color-dot" style={{ background: row.fgHex }} aria-hidden="true" />
                        <code>{row.fgHex}</code>
                      </td>
                      <td>
                        <span className="akay-sg__color-dot" style={{ background: row.bgHex }} aria-hidden="true" />
                        <code>{row.bgHex}</code>
                      </td>
                      <td><strong>{row.ratio.toFixed(2)}:1</strong></td>
                      <td>{row.required.toFixed(1)}:1</td>
                      <td>
                        <span className={row.pass ? 'akay-sg__pass' : 'akay-sg__fail'}>
                          {row.pass ? `PASS · ${row.grade}` : 'FAIL'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default StyleguidePage;
