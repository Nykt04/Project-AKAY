# Project AKAY — Accessibility-Aware Indoor Facility Finder System Using Dijkstra’s Algorithm

A mobile-first React + TypeScript + Vite indoor navigation system (*akay* in Tagalog means to guide or assist; **AKAY** is not an abbreviation). Project AKAY compares the **shortest traversable path** against a **BP 344-aligned step-free path** using Dijkstra’s algorithm (plus an optional admissible A\* mode for research comparison) across three built-in sample establishments (**Civic Center**, **Regional Shopping Mall**, **Multi-Building Campus**) and custom calibrated floor plans.

Designed in an **Accessible Neumorphism** visual system passing **WCAG 2.1 AA** across **Light**, **Dark**, and **High-Contrast** themes (`69/69` verified token contrast pairs, `>= 44×44 px` touch targets, `3 px` focus rings, flat non-neumorphic map routes, full keyboard navigation, and turn-by-turn text directions).

---

## 1. Layered Architecture

Project AKAY is organized into four strict layers with one-way dependencies (routing and data modules contain zero React or DOM imports):

```mermaid
flowchart TB
  subgraph Data["1. Data Layer (src/data/)"]
    BP["bp344Config.ts<br/>Official BP 344 thresholds &amp; derived compliance"]
    Types["types.ts<br/>Node, EdgeInput -> resolved Edge, FacilityGraph"]
    Samples["samples/registry.ts<br/>Lazy Civic, Mall, Campus loaders + IndexedDB custom plans"]
    EdStore["editorStorage.ts<br/>2-point scale calibration, JSON v2 import/export, IDB save"]
  end

  subgraph Routing["2. Routing Core (src/routing/ — Pure TS)"]
    Profiles["profiles.ts<br/>shortest, step-free, least-turns"]
    Finder["routeFinder.ts<br/>Binary-heap Dijkstra + optional admissible A*"]
    Steps["steps.ts<br/>Geometric turn-by-turn text &amp; avoided-barrier summary"]
    Valid["validator.ts<br/>Disconnected nodes, dangling edges, one-way traps"]
  end

  subgraph State["3. URL-Synced State (src/state/)"]
    URL["urlSync.ts<br/>?from, ?to, ?mode, ?floor, ?plan, ?theme, ?view + popstate"]
  end

  subgraph UI["4. Accessible Neumorphism UI (src/ui/)"]
    Themes["themes/<br/>palette.ts, tokens.css, components.css (Light/Dark/HC)"]
    Comps["components/<br/>12 WCAG AA primitives (BottomSheet, SearchInput, RouteCard...)"]
    App["guest/AkayApp.tsx + map/WayfindingMap.tsx<br/>Mobile 3-detent sheet / desktop side panel + flat SVG map"]
    Editor["editor/FloorPlanEditor.tsx<br/>Standalone tablet+ editor (?view=editor)"]
    Style["styleguide/StyleguidePage.tsx<br/>Living component &amp; contrast table (?view=styleguide)"]
  end

  Data --> Routing
  Data --> State
  Routing --> UI
  State --> UI
```

### Deep Links & Views

Every route state is encoded directly in the URL so any route can be bookmarked or shared:

- **Default wayfinder:** `/?from=main-entrance&to=library&mode=stepfree&floor=0&plan=civic`
- **Built-in plans (`?plan=` or legacy `?est=`):** `civic` (`linden-sample`), `mall` (`grand-mall`), `campus` (`multi-building-campus-bp344`), or any saved custom plan ID
- **Modes (`?mode=`):** `stepfree` (also accepts legacy `accessible`) or `shortest`
- **Themes (`?theme=`):** `light`, `dark`, `high-contrast`
- **Views (`?view=`):** `guest` (default), `editor` (or legacy `studio`), `styleguide`, `research` (legacy Dijkstra playback view)

See [docs/phase-1-audit-and-architecture.md](docs/phase-1-audit-and-architecture.md) for the full audit and Decision Records (DR-1 through DR-5).

---

## 2. How BP 344 Accessibility Rules Are Encoded

Every Batas Pambansa Blg. 344 (BP 344) rule lives in a single configuration module: **[`src/data/bp344Config.ts`](src/data/bp344Config.ts)**.

- **Derived, never hand-typed:** `EdgeInput` does not accept an arbitrary `accessible: boolean` shortcut for measured edges. `resolveEdge()` in [`src/data/types.ts`](src/data/types.ts) calls `evaluateEdgeCompliance(edge, BP344_CONFIG)` to compute `edge.accessible`, `edge.violations[]`, and `edge.advisories[]` purely from physical measurements.
- **Two-tier regulatory baseline:**
  - **Enforced pass/fail (`enforced`):** Anchored on **BP 344 Amended IRR (1994/2009) Appendix A** and **DPWH NBCDO Memorandum Circular No. 03, s. 2025** (mandatory interim baseline):
    - `rampMaxSlope`: `1/12` (8.33%) · `rampMinWidthM`: `1.20 m` · `rampMaxRunM`: `6.00 m`
    - `walkwayMaxSlope`: `1/20` (5.0%) · `corridorMinClearWidthM`: `1.20 m`
    - `doorMinClearWidthM`: `0.80 m` · `thresholdMaxMm`: `25 mm`
    - `elevatorMinCarWidthM × DepthM`: `1.10 m × 1.40 m` · `elevatorMinDoorWidthM`: `0.80 m`
    - `turningCircleMinM`: `1.50 m` · `pwdParkingMinWidthM × LengthM`: `3.70 m × 5.00 m`
    - `disallowedDoorTypes`: `['knob', 'revolving', 'turnstile']`
    - `disallowedSurfaces`: `['gravel', 'cobblestone', 'uneven', 'carpet-thick', 'wet-slippery']`
  - **2024 Revised IRR advisories (`preferred2024`):** Stricter targets (`1:20` ramp slope, `0.90 m` door width, `1.50 m` corridor width, `1.80 m` turning space, etc.) emit non-blocking advisory notices rather than hard exclusions. Any 2024 value not yet verified against the official Official Gazette PDF is explicitly marked `status: 'TODO'` with a `todoNote`.
- **Unmeasured custom edges:** If a custom/imported edge has no physical measurements, reviewed `manualAccessible: true` passes with an `UNMEASURED_CUSTOM_EDGE` advisory; omitting it or setting `false` fails closed. Measured BP 344 violations always override `manualAccessible`.

### Where to Change a BP 344 Threshold

1. Open [`src/data/bp344Config.ts`](src/data/bp344Config.ts) and edit the relevant entry in `BP344_CONFIG` (for example, change `rampMaxSlope.enforced` from `1 / 12` to `1 / 20`, update `source` and `status: 'verified'`).
2. Re-run `npm run test:unit` to verify compliance derivation and routing behavior across all test fixtures and built-in venues.
3. Cross-reference full architectural criteria in [`docs/research/bp344-compliance-matrix.md`](docs/research/bp344-compliance-matrix.md).

---

## 3. How to Add a Floor Plan

### Option A: Interactive Floor Plan Editor (No Code Required, Tablet+)

1. Open **`/?view=editor`** (or open the menu → **Floor Plan Editor (Studio)**).
2. Click **Upload floor image** (PNG, JPG, WebP, or SVG) or **Load Civic Center copy** to start from a calibrated template. Add extra floors with **Add Floor**.
3. Select the **Calibrate** tool, click two known reference points on the blueprint, enter the real-world distance in meters, and click **Apply scale** (automatically updates `metersPerPixel` and recalculates horizontal edge lengths while preserving vertical cross-floor distances).
4. Use **Add Node** to place rooms, entrances, restrooms, ramps, stairs, or elevators, and **Connect** to link nodes.
5. Select any edge in the **Inspect** panel to enter physical BP 344 attributes (`slope`, `clearWidth`, `doorType`, `surface`, `thresholdMm`, `hasStairs`, `elevator`). The **BP 344 Step-Free** banner updates live.
6. Switch to **Validate** to resolve any blocking errors or clickable warnings, and **Preview** to compare Shortest vs. Step-free routes visually and step-by-step.
7. Click **Save** (stores locally in browser IndexedDB `indoor-wayfinding`) and **Test Live**, or **Export JSON** / **Import JSON** (`schemaVersion: 2`, which strips untrusted URLs and re-derives `accessible` from `BP344_CONFIG` on import).

> **Privacy & Storage:** Custom floor plans stay local in your browser’s IndexedDB on the current origin. Switching domains or clearing site data removes local drafts; use **Export JSON** for portable backups.

### Option B: Add a Bundled Built-In Sample (Code)

1. Create a module under `src/environments/` exporting calibrated floor metadata (`width`, `height`, `metersPerPixel`, SVG/image URL) and a `FacilityGraph` built with `createGraph()` from [`src/data/types.ts`](src/data/types.ts) (never hardcode `accessible` on edges).
2. Register a lazy entry in `SAMPLE_REGISTRY` and `loadSamplePlan()` inside [`src/data/samples/registry.ts`](src/data/samples/registry.ts).
3. Add routing and geometry parity tests under `tests/`.

---

## 4. Development, Testing & Verification Commands

```powershell
npm install
npm run dev                  # Local dev server at http://localhost:5173/
```

| Command | What It Checks |
|---|---|
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) across `src/`, `tests/`, `scripts/` |
| `npm run check:contrast` | Computes exact WCAG 2.1 contrast ratios for all 69 Light, Dark, and High-Contrast token pairs from `src/ui/themes/palette.ts` |
| `npm run test:unit` | Vitest suite (`tests/*.vitest.ts`): Phase 2 BP 344 compliance, Dijkstra/A\* parity, validator, Phase 3 palette sync, Phase 4 URL/UX & presets, Phase 5 calibration/JSON/editor storage |
| `npm test` | Legacy regression suite (`115` tests): Floyd–Warshall oracle, wall-crossing & no-double-back geometry checks, Mall & Campus audits, AI scan safeguards |
| `npm run test:e2e` | Playwright + `@axe-core/playwright` suite (`tests/phase6-a11y-and-keyboard.spec.ts`): WCAG 2.1 AA audits across Light/Dark/High-Contrast on mobile (`375 px`), tablet (`820 px`), desktop (`1280 px`), touch targets (`>= 44×44 px`), flat SVG routes, `prefers-reduced-motion`, and 0-mouse keyboard walkthroughs |
| `npm run benchmark:v2` | Benchmarks Shortest vs. Step-free detours and Dijkstra vs. A\* visited nodes & latency (`5` warm-ups + `30` runs) across Civic Center, Regional Mall, and Campus |
| `npm run benchmark` | Legacy 500-node routing + 144×120 local scan benchmark |
| `npm run build:vercel` | Typecheck + Vite production build into `dist/client` (Vercel target) |
| `npm run build` | Production build + Sites packaging (`dist/client`, `dist/server`, `dist/.openai/hosting.json`) |
| `npm run test:sites` | Verifies Sites worker wrapper (`tests/sites-worker.test.mjs`) |

### Latest Automated Audit Summary (v2 Rebuild)

- **WCAG 2.1 AA (`@axe-core/playwright`):** `0` violations across Wayfinder (mobile `375 px` & desktop `1280 px`, Light/Dark/High-Contrast), Campus, Mall, Living Styleguide (`?view=styleguide`), Floor Plan Editor (`?view=editor` tablet & desktop), and Invalid Deep Link recovery.
- **Lighthouse (production `vite preview` of `dist/client`):**
  - Desktop: **Performance 100**, **Accessibility 100**, **Best Practices 100** (`FCP 0.5 s`, `LCP 0.5 s`, `TBT 0 ms`, `CLS 0.009`)
  - Mobile: **Performance 92**, **Accessibility 100**, **Best Practices 100** (`FCP 2.0 s`, `LCP 2.5 s`, `TBT 200 ms`, `CLS 0`)
  - *(Offline PWA service worker was intentionally deferred by stakeholder decision.)*
- **Manual Checklist & Paper Evaluation Plan:** See **[`docs/evaluation-plan.md`](docs/evaluation-plan.md)** for the 5-participant usability script, SUS scoring protocol, Dijkstra vs. A\* table, and manual NVDA/VoiceOver, 200% zoom, High-Contrast, and reduced-motion verification checklist.

---

## 5. Deployment (Vercel & Sites)

- **Vercel:** Configured in `vercel.json` (`framework: vite`, build command `npm run build:vercel`, output `dist/client`). Guest wayfinding and the Floor Plan Editor require no environment variables or backend database.
- **Sites:** Run `npm run build` and `npm run test:sites`; leaves `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json` intact.
- **Optional AI Floor-Plan Scanning (Legacy Studio `/api/scan-floor-plan`):** Server-side only; configure `GEMINI_API_KEY`, `AI_SCAN_ACCESS_CODE` (min 16 chars), and optional `GEMINI_MODEL` in Vercel Environment Variables or `.env.local` (never prefix with `VITE_`). Free-tier quotas are provider-dependent; AI drafts always remain unreviewed until staff calibrate and verify them.
