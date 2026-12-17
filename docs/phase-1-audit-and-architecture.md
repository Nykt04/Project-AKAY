# Project AKAY — Phase 1 Audit & Target Architecture

**Status:** Phase 1 deliverable only (zero app code changed; awaiting sign-off before Phase 2).
**Goal:** Plan a modular architecture and mobile-first (`360–430px` -> tablet -> desktop), WCAG 2.1 AA–compliant Neumorphism UI/UX rebuild preserving Dijkstra routing, BP 344 accuracy, built-in/custom floor plans, and deployment parity.

## Executive Baseline (`HEAD 35e7ff3`)

All read-only checks pass (`Node v20.20.0`, `npm 10.8.2`):
- `npm run typecheck` (`tsc --noEmit`): Passed (`0` errors).
- `npm test` (`tsx --test`, 8 suites): **115/115 passed** (`10.41 s`).
- `npm run test:sites`: **4/4 passed** (`189.81 ms`).
- `npm run build:vercel`: Built in `4.40 s` (`240` modules; warning: main JS `index-XeHuZh6z.js` **611.41 kB** / `182.09 kB` gzip; CSS `79.19 kB` / `15.11 kB` gzip; lazy `FloorPlanStudio` `48.51 kB`, `qrcode` `25.78 kB`, `scan.worker` `4.93 kB`; fonts `133.54 kB`).
- `npm run benchmark` (30 runs, 5 warmups): 500-node / 1,469-edge routing **1.469 ms** median (`2.375 ms` p95); 144×120 scan **9.07 ms** median (`26.76 ms` p95).

---

## 1. Current Application Audit

### 1.1 Codebase Structure & Coupling
`src/` has **37 files** (**11,364** physical / **10,273** non-empty lines), led by `concierge.css` (`3,887`), `environments/mallPlan.ts` (`1,138`), `HotelMap.tsx` (`697`), `App.tsx` (`653`), `environments/campusPlan.ts` (`587`), `environments/civicPlan.ts` (`437`), and `Workspace.tsx` (`389`).
- **Legacy coupling:** `src/types.ts:81` retains `HotelGraph`, while `src/buildings.tsx:19-20` retains `sampleBuilding.id = 'linden-sample'`. `directions.ts` imports `hotel`/`floors` from `./environments/hotel` as defaults in `routeDirections`/`routeFeatures`.
- **Mixed concerns:** `closures.ts` mixes pure filtering (`applyClosures`, `closableEdges`) with React state and `localStorage` (`wayfinding-closures:<id>`). `buildings.tsx` mixes Context, IndexedDB (`indoor-wayfinding`), `localStorage` (`deleted-sample-facilities`), URL aliases (`sampleEstParam`, `sampleMatchesEst`, `resolveBuiltInSample`), and **eagerly imports all 3 built-in plans** (`~147 kB` TS source; `154,046 B` with `hotel.ts`).
- **Dead CSS/DOM & fonts:** `main.jsx` loads 6 stacked stylesheets (`studio.css`, `usability.css`, `setup.css`, `features.css`, `concierge.css`, `theme.css`) with overrides and `.civic-*` classes. `concierge.css:210-216` hides `.map-disclosure`/`.facility-directory` and `:2039-2042` hides `.route-flow-line`/`.start-radar-pulse` still rendered in `HotelMap.tsx`. `main.jsx:7` bundles `@fontsource/inria-serif` (`42,908 B` woff/woff2) despite `--serif` aliasing `'Geist'`.

### 1.2 Routing Code & Data Format
- **Pure core (`routing.ts`, `geometry.ts`, `scan.ts`):** Zero DOM imports. Binary min-heap Dijkstra (`RouteQueue`, `1e-12` epsilon, lexicographical tie-break) enforces `validateGraph`/`geometryErrors`, `segmentIsWalkable`/`clearSegment`, fail-closed unreviewed edge gating (`clearanceGrids`), room-shortcut blocking (`category === 'room'`), and `accessible` pruning (`!edge.accessible || edge.kind === 'stairs'`).
- **Gaps:** `Edge` (`types.ts:47-62`) stores only `accessible: boolean` and `kind: PathKind`; BP 344 metrics (`slopeRatio`, `clearWidthM`, `doorWidthM`, `landingLengthM`, `thresholdMm`, `hasHandrails`, `hasTactilePaving`) live only in `subtitle` strings and tests. No `least-turns` profile or A* benchmark exists. `applyClosures` clones `edges`, forcing `graphSignature()` (`routing.ts:53-81`) to re-hash every node, edge, and grid cell. `urlState.ts` omits `floor`, `theme`, and `popstate`.

### 1.3 Mobile-First (`360–430px`) UX Problems
- **Header bloat:** Below `1240px` (`concierge.css:3554-3680`), `.workspace-bar` and `.site-header` stack to `~100px` (`769–1240px`) and `~140–170px` (`<=768px`) when wrapped.
- **No persistent map + bottom sheet:** At `<=768px` (`concierge.css:3682-3703`), `.guest-layout` stacks vertically (map `order: 1`, sidebar `order: 2`), forcing repeated scrolling.
- **Touch targets `<44×44 px`:** `.map-label` (`20×20px` mobile / `22×22px` desktop), `.zoom-controls .icon-button` (`24×24px` / `26×26px`), `.floor-tabs button` (`30×26px` / `34×28px`), `.picker-clear-btn` (`20×20px`), `.swap-button` (`26×26px`), `.workspace-*` (`32px` height), `.labels-toggle` (`30px` height; hides label `<=420px`).
- **Scale & loading:** `1600×1200` Mall and `1440×800` Campus plans render at `~0.21×` on `360px` screens without pinch-to-zoom. `SystemLoader` (`Workspace.tsx:211-214,240`) blocks non-sample `?est=` loads while `loadBuildings()` resolves and runs a `1,350 ms` timer.

### 1.4 WCAG 2.1 AA Accessibility Gaps
- **Contrast:** `--ink-subtle: #71717a` fails 4.5:1 AA on `#f4f4f5` (**4.40:1**) and dark surfaces (`#09090b` **4.12:1**, `#111113` **3.90:1**, `#18181b` **3.67:1**). In Dark Mode (`theme.css:67`), `.floor-image` stays light (`brightness(0.92)`), keeping `#115e46` and `.qr-code` readable on white plans, while `.path-halo` (`#ffffff`), `.alternative-path` (`#71717a`), `.graph-edge` (`rgba(39,39,42,0.45)`), and dark uploads lose contrast. No High-Contrast theme exists.
- **Keyboard & focus:** `HotelMap.tsx:234-235` closes `.map-pick-menu` on `Escape` without restoring trigger focus or ArrowUp/Down navigation; `App.tsx:180-185` scrolls `#route-directions` without moving focus; `LocationPicker.tsx:162-163` nests `<button tabIndex={-1}>` inside `<li role="option">` and fires `role="status"` per keystroke; `FloorPlanStudio.tsx:235-236` ignores `Space` on SVG `role="button"` items; `Workspace.tsx:372-373` keeps `aria-label="Dark mode"` static; `Workspace.tsx:253` uses `window.confirm()`.
- **Screen-reader summary:** `<svg className="map-overlay" aria-hidden="true">` and `<img alt="">` hide map info; `App.tsx:149-153` announces only distance (`"Accessible route: 37 meters."`), omitting origin, destination, mode, floor changes, steps, and comparison.

### 1.5 Performance Characteristics
Main JS (`611.41 kB`) is driven by eager sample plans and `gsap` (`HotelMap.tsx:120-141`, used only for a `0.8 s` dash reveal), plus `42,908 B` unused `inria-serif` font assets and `79.19 kB` CSS. `scan.worker.ts` (`4.93 kB`), `FloorPlanStudio` (`48.51 kB`), and `qrcode` (`25.78 kB`) are already split.

---

## 2. BP 344 Regulatory Thresholds & `bp344Config.ts` Plan

Thresholds move to `src/data/bp344Config.ts` (`enforcedValue`, `preferredValue`, `codeSection`, `sourceUrl`, `status: 'verified' | 'TODO'`). Two official references apply:
1. **1994/2009 Amended IRR (Appendix A)** — `docs/research/bp344-compliance-matrix.md`, affirmed by **DPWH NBCDO MC No. 03, s. 2025** (`dpwh.gov.ph`) as the **enforced interim baseline** for ramp slopes until the 2024 Revised IRR Appendix is published in the Official Gazette.
2. **2024 Revised IRR (RIRR)** (`ncda.gov.ph` / `dpwh.gov.ph`) — stricter targets requiring verification against the official published PDF.

|Element|1994/2009 IRR + MC 03 s. 2025|2024 RIRR / Preferred|Source|Status / `TODO`|
|---|---|---|---|---|
|**Ramp Slope**|**1:12 (8.33%)**|**1:20 (5.0%)**|DPWH MC 03 s. 2025; `bp344-compliance-matrix.md` App. A E.1|**`TODO`**: Pass `1:12` (warn `>1:20`) vs. strict `1:20`?|
|**Ramp Width**|**1.20 m** min|**1.20 m**|NCDA IRR; `bp344-compliance-matrix.md` App. A E.1|Verified (`>= 1.20 m`)|
|**Ramp Run/Landing**|**6.00 m** run; **1.50/1.80 m** landings|**10.50 m** run; **1.80 m** (`TODO`)|App. A E.1 vs. 2024 RIRR|**`TODO`**: Reconcile `6.00 m` vs. `10.50 m` run.|
|**Door Opening**|**0.80 m** min|**0.90 m** preferred (`TODO` req.)|App. A C.3; 2024 RIRR|**`TODO`**: Pass `0.80 m` (warn `<0.90 m`) vs. `0.90 m`?|
|**Corridor Width**|**1.20 m** / **1.50 m** passing|**1.50 m** (`TODO` req.)|App. A D.1; 2024 RIRR (`tests/routing.test.ts:311-313` checks `>=1.50 m`)|**`TODO`**: Hard cutoff `1.20 m` vs. `1.50 m`?|
|**Turning Space**|**1.50 m** diameter|**1.80–4.00 m** (`TODO`)|App. A F.1; 2024 RIRR|**`TODO`**: Confirm `1.50 m` vs. `1.80 m`.|
|**Elevator**|**1.10×1.40 m** car; **0.80 m** door|**1.50×1.40 m**; **0.90 m** (`TODO`)|App. A E.4; 2024 RIRR|**`TODO`**: Confirm `1.10×1.40/0.80` vs. `1.50×1.40/0.90`.|
|**PWD Parking**|**3.70×5.00 m** (1.20 m aisle), **<=30 m**|**4.00×5.00 m** preferred|App. A B.3 (`tests/routing.test.ts:305-309` checks bay/ramp link)|**`TODO`**: Confirm `3.70 m` vs. `4.00 m` width.|
|**Threshold Rise**|**25 mm** max (1:2 bevel >6 mm)|Unverified in 2024 RIRR|App. A C.2|**`TODO`**: Verify in official 2024 RIRR PDF.|
|**Rails & Stairs**|Rails **0.70/0.90 m** (+300 mm); tread **>=300 mm**, riser **<=150 mm**|2024 RIRR stair width **`TODO`**|App. A E.2–E.3 (`bp344-compliance-matrix.md`)|Verified (1994/2009 IRR); 2024 RIRR **`TODO`**|

- **Additional `bp344-compliance-matrix.md` Rules:**
  - *Edge-routing constraints:* Dropped curbs (`B.1.1–B.1.2`: `0.90 m`, `1:12`, `<=25 mm` lip), walkways (`B.2`: `1:20` max slope, `1:100` cross slope, `12.0 m` rest stops), vestibules (`C.1/C.5`: `1.50×1.50 m`), gratings/protrusions (`D.2–D.3`), TGSI (`H.4`).
  - *Node/facility compliance metadata:* Loading zones (`B.4`), door force/hardware (`C.4`: `<=4.0 kg` / lever), PWD restrooms (`F.1–F.8`), counters (`G.1`: `0.80 m`), cinema bays (`G.2`: `0.90×1.40 m`), dining aisles (`G.3`: `1.20 m`).
- **Missing Metrics on Custom/AI Edges:** Since `server/scan-service.mjs:24` omits slope/width, `evaluateEdgeCompliance` must define whether reviewed edges without metrics (a) honor their manual `accessible` flag with an `"unmeasured"` advisory badge, or (b) fail closed in strict BP 344 mode (`TODO` sign-off in §7).

---

## 3. Target Layered Architecture

- **`src/data/`:** `bp344Config.ts` (`evaluateEdgeCompliance`); `types.ts` (`FacilityGraph`, `Edge` with optional `slopeRatio?`, `clearWidthM?`, `doorWidthM?`, `thresholdMm?`, `hasHandrails?`, `hasTactilePaving?` deriving `accessible` via `bp344Config` while honoring reviewed legacy flags per §2, `RouteProfile = 'shortest' | 'step-free' | 'least-turns'`, `RoutingAlgorithm = 'dijkstra' | 'astar'`); lazy `samples/` (`civicPlan`, `mallPlan`, `campusPlan`); IndexedDB `storage.ts` with `HotelGraph`/`Building` adapter.
- **`src/routing/` (Zero DOM/UI/Storage Imports):** `geometry.ts`, `validator.ts` (signature-cached), `profiles.ts` (`shortest`, `step-free`, `least-turns` accepting `closedEdgeIds: ReadonlySet<string>` without cloning `edges` or busting `graphSignature()`), `dijkstra.ts` (primary) + `astar.ts` (Euclidean same-floor / zero cross-floor heuristic for Research/Phase 6), `directions.ts` (`generateDirections`, `generateRouteSummary`, decoupled from `hotel.ts`).
- **`src/state/`:** `urlSync.ts` (`URLSearchParams` + `popstate`, preserving `?est`, `?from`, `?to`, `?mode=shortest|accessible`, `?view=guest|studio|research` plus `floor`, `theme`, `profile`) and `store.ts` (`useSyncExternalStore` + Context managing `localStorage` keys `wayfinding-closures:<id>`, `deleted-sample-facilities`, and `project-akay-theme` synced with `index.html` anti-FOUC).
- **`src/ui/`:** `themes/` (`light`, `dark`, `high-contrast`), `guest/` (`360–430px` map + 3-detent Bottom Sheet -> `380px` desktop Side Panel), `map/` (SVG overlay, `>=44×44px` hit halos, pinch/zoom, focus return, SR summary), lazy `studio/` (plus `StaffTools`: `ClosuresDialog`, `StartPointSheet`, `aiScan.ts`), lazy `research/`.

```mermaid
flowchart TB
  subgraph UI["UI Layer (src/ui/) — React 19, WCAG 2.1 AA Neumorphism + Flat Map"]
    Guest["Guest View (Bottom Sheet / Side Panel)"]
    Map["SVG Map (44px+ Hit Targets, Pinch/Zoom, ARIA)"]
    Studio["Lazy Studio & StaffTools (ClosuresDialog, StartPointSheet)"]
    Research["Lazy Research & Phase 6 Eval (Dijkstra/A*, Export)"]
    Theme["Themes (Light / Dark / High-Contrast + Anti-FOUC)"]
  end
  subgraph State["State Layer (src/state/)"]
    Store["App Store (useSyncExternalStore + localStorage keys)"]
    URL["URL Sync (URLSearchParams + popstate)"]
  end
  subgraph Routing["Routing Layer (src/routing/) — Pure TS, Zero DOM/UI Imports"]
    Validator["Validator & geometry.ts"]
    Profiles["Profiles (closedEdgeIds Set; no edge cloning)"]
    Dijkstra["Dijkstra (Primary)"]
    AStar["A* (Optional Benchmark)"]
    Dirs["Directions & SR Summary"]
  end
  subgraph Data["Data Layer (src/data/)"]
    BP344["bp344Config.ts"]
    Samples["Lazy Samples (Civic, Mall, Campus)"]
    IDB["IndexedDB + Legacy Adapter"]
    Worker["scan.worker.ts + aiScan.ts (/api/scan-floor-plan)"]
  end
  Guest & Map --> Store
  Studio --> Store & Validator & IDB & Worker
  Research --> Store & Dijkstra & AStar
  Theme --> Guest & Map & Studio
  Store <--> URL
  Store --> Validator & Profiles & Dijkstra & Dirs
  Samples & IDB & BP344 --> Store
  BP344 --> Profiles & Validator
```

---

## 4. Architecture Decision Records

### DR-1: Framework
- **Context:** Runs Vite 6 + TypeScript + React 19 (`611.41 kB` main JS) with 115 tests, `FloorPlanStudio`, and `DijkstraPlayback`.
- **Options Compared & Trade-offs:**
  - *(A) Keep Vite + TS + React 19:* Zero rewrite risk, keeps Studio/Playback and tests; bloat stems from eager samples and `gsap`.
  - *(B) Svelte 5:* Trims `~30–35 kB` gzipped runtime, but forces 100% UI/test rewrite without speeding Dijkstra or SVG.
- **Decision:** **Option A (Vite + TypeScript + React 19)**.
- **Consequences & Heavy-Dependency Check:** Zero new runtime deps. Dropping `@fontsource/inria-serif` saves `42.9 kB` of font assets (`0 kB` JS); JS reduction comes from replacing `gsap` with CSS/WAAPI, pre-resolving `?est=` before mount (preserving `tests/campus-establishment.test.ts:240-258` synchronous render contract), and lazy-loading inactive samples/Studio/Research toward `<200 kB` initial JS.

### DR-2: Map Rendering
- **Context:** Overlays routes/pins on `1200×1000`–`1600×1200` / `1440×800` floor plans (`20 px/m`, up to **90** nodes/floor in `mallBuilding` 1F) needing `1×–3×` zoom, theming, and keyboard/SR access.
- **Options Compared & Trade-offs:**
  - *(A) SVG Overlay + Semantic HTML Pins:* Zoom-sharp, CSS-themable, native ARIA/focus, 1:1 `edgeGeometry` parity.
  - *(B) HTML5 2D Canvas:* Helps only above `5,000+` items; blurs without DPR scaling and needs custom hit-testing + shadow DOM ARIA.
- **Decision:** **Option A (SVG + Semantic HTML Overlay)**.
- **Consequences & Heavy-Dependency Check:** Zero new deps. Adds `>=44×44 px` hit halos and Pointer Events pinch/wheel zoom.

### DR-3: State & URL Sync
- **Context:** Deep links use root params (`/?from=main-entrance&to=library&est=mall&mode=accessible&view=research`); `urlState.ts` omits `floor`/`popstate` while `closures.ts`/`buildings.tsx` mix state and storage.
- **Options Compared & Trade-offs:**
  - *(A) Native `URLSearchParams` + `popstate` + `useSyncExternalStore`/Context:* Zero weight, unit-testable, preserves `?mode=` and `?view=`.
  - *(B) React Router + Zustand:* Extra bundle/boilerplate for a query-driven SPA.
- **Decision:** **Option A (Native `URLSearchParams` + `useSyncExternalStore`)**.
- **Consequences & Heavy-Dependency Check:** Zero new deps. Preserves `?view=research`, maps `?mode=accessible` <-> `RouteProfile = 'step-free' | 'least-turns'`, aligns `?theme=` precedence with `project-akay-theme` in `localStorage` and `index.html` anti-FOUC, and keeps `src/routing/` pure.

### DR-4: PWA & Offline Support
- **Context:** Concrete buildings weaken signal; `/api/scan-floor-plan` needs server access, and Sites (`worker/index.js`) + Vercel (`dist/client`) builds must stay intact.
- **Options Compared & Trade-offs:**
  - *(A) `vite-plugin-pwa` (Workbox precache + `NetworkOnly` `/api/*`) in Phase 5:* Safe asset versioning once UI stabilizes.
  - *(B) Manual `sw.js`:* Stale-cache risk. *(C) No SW:* Fails cold offline reload.
- **Decision:** **Option A (`vite-plugin-pwa` in Phase 5)**.
- **Consequences & Heavy-Dependency Check:** Dev-only `vite-plugin-pwa` (zero client bloat; needs approval before Phase 5). Requires Workbox `navigateFallbackDenylist: [/^\/api\//]` so `/api/*` 404s never return `index.html` (`tests/sites-worker.test.mjs:44-62`), preserves `worker/index.js`, and needs `GEMINI_API_KEY`/`AI_SCAN_ACCESS_CODE` on `v2-rebuild` Vercel Previews.

### DR-5: Testing Strategy
- **Context:** `npm test` (`tsx --test` + `renderToStaticMarkup`, 115/115) checks routing and static markup, not bottom sheets, `Escape` focus return, pinch/zoom, or SVG-over-plan contrast/pin overlaps.
- **Options Compared & Trade-offs:**
  - *(A) Keep `tsx --test`/`node --test` for pure routing, `tests/ai-scan-api.test.mjs`, and `tests/sites-worker.test.mjs` + add Vitest + RTL + Playwright + `@axe-core/playwright`:* Covers pure oracles, DOM hooks, `360–1280px` viewports, and WCAG audits.
  - *(B) Keep `tsx --test` + Playwright only:* Skips fast jsdom hook tests.
- **Decision:** **Option A (Existing `node:test`/`tsx` oracles + Vitest + RTL + Playwright + `@axe-core/playwright`)**.
- **Consequences & Heavy-Dependency Check:** Dev-only packages (zero production impact; needs approval before Phase 2/6). Playwright must include custom bounding-box/pixel checks for SVG-over-`<img>` route contrast and `360px` pin overlap, which `@axe-core/playwright` alone cannot check.

---

## 5. Neumorphism vs. WCAG 2.1 AA Mitigation Rules

1. **Boundary Contrast (SC 1.4.11, `>=3:1`):** Replace `--border: #e4e4e7` (`1.14:1`) and `--border-strong: #d4d4d8` (`1.34:1`) with `>=3:1` tokens (`#8a8a93`+ on `#f4f4f5` = `>=3.04:1`; `#71717a`+ on `#111113`; `>=4.5:1` High-Contrast) paired with `--shadow-neu-raised`/`--shadow-neu-inset`.
2. **Text & Disabled Contrast (SC 1.4.3, `>=4.5:1`):** Retire `--ink-subtle: #71717a` (`4.40:1` light, `3.67–4.12:1` dark); use `#52525b`+ (light) and `#a1a1aa`+ (dark). Avoid raw `opacity: 0.42` on disabled labels needing legibility; use explicit muted tokens + `aria-disabled` styling.
3. **Focus, Forced Colors & Contrast Media (SC 2.4.7 & 1.4.11):** Universal `2px` solid high-contrast `outline` (`outline-offset: 2px`), plus `@media (prefers-contrast: more)` and `@media (forced-colors: active)` fallbacks mapping shadows to `Canvas`/`CanvasText`/`Highlight` borders.
4. **Flat Map Routes Over `#ffffff` Plans (SC 1.4.1 & 1.4.11):** Since `.floor-image` stays light (`#ffffff` CAD plans, `brightness(0.92)` in `theme.css:67`), `#34d399` (`1.92:1`) and `#ffff00` (`1.07:1`) fail against `#ffffff`. Keep light/dark strokes high-contrast against `#ffffff` (`#115e46`/`#065f46` + opaque `#ffffff` halo; upgrade `.alternative-path` `#71717a` -> `#52525b`+), or pair bright strokes (`#34d399`/`#ffff00`) ONLY with a thick opaque `#09090b`/`#000000` halo (`>=10 px`) or inverted dark canvas; in `high-contrast`, use `#000000`/`#0000cc` inside an opaque `#ffffff` halo (or `#ffff00` inside `#000000` halo) + distinct dash patterns.
5. **High-Contrast Theme & `360px` Pin Collisions:** `data-theme="high-contrast"` disables shadows (`none`), enforcing `2px` `#000000`/`#ffffff` borders, `>=7:1` text, and `>=44×44 px` touch targets. On dense `20–35`-pin floors at `360px`, pair `>=44×44 px` hit halos with zoom-aware pin clustering/spacing and a searchable destination list fallback so halos never block panning.

---

## 6. Preserved Capabilities, Risks & Phased Migration Plan

**Preserved:** Dijkstra routing (`findRoute`); **SHORTEST** vs. **BP 344 STEP-FREE** comparison; built-in samples (**Civic Center** `linden-sample`, **Regional Shopping Mall** `mall`, **Multi-Building Campus** `campus`) + IndexedDB custom plans; deep links (`/?from=main-entrance&to=library`, `?est=`, `?mode=shortest|accessible`, `?view=guest|studio|research`) and dual Vercel/Sites builds.

**Risks & Mitigations:**
- *QR links / IndexedDB loss:* Keep `indoor-wayfinding` store name, add read-time `HotelGraph`/`Building` adapter, test all `?est=`/`?mode=`/`?view=`/`?from=`/`?to=` params.
- *Sites (`dist/.openai/hosting.json`, `worker/index.js`) or `/api/scan-floor-plan` break:* Keep `api/`, `server/`, `worker/`, `scripts/prepare-sites-build.mjs`, `vercel.json` untouched; run `npm run build && npm run test:sites` every phase.
- *Geometry regressions:* Keep all 115 tests (Floyd–Warshall oracle, no-double-back checks) running continuously.

**Migration Plan (Zero-Downtime Parity):** Production stays live on `main`; rebuild stages on `v2-rebuild` with Vercel previews (`GEMINI_API_KEY` + `AI_SCAN_ACCESS_CODE` set for preview `/api/scan-floor-plan` testing):
- **Phase 1 (Current):** Audit, architecture, DRs, BP 344 `TODO` sign-off -> **Stop**.
- **Phase 2:** `bp344Config.ts`, typed `Edge` metrics, pure `src/routing/` (`shortest`, `step-free`, `least-turns`, optional `astar`), parity tests.
- **Phase 3:** `src/state/` (`URLSearchParams` + `popstate` + store) + 3-theme Neumorphism tokens.
- **Phase 4:** Mobile-first (`360–430px`) bottom-sheet Guest UI, accessible SVG map (`>=44px` targets, pin collision handling, pinch/zoom, focus return, SR summary), pre-resolved + lazy samples.
- **Phase 5:** Lazy Studio/StaffTools refresh, `vite-plugin-pwa` (`navigateFallbackDenylist: [/^\/api\//]`).
- **Phase 6:** Playwright + `@axe-core/playwright` + custom SVG-contrast/pin-overlap checks (`360/390/768/1280px`), Dijkstra vs. A* and bundle benchmarks, cutover to `main`.

---

## 7. Open Questions & Sign-Off Required Before Phase 2

1. **BP 344 `TODO` Policy (Section 2):**
   - *Ramp slope:* Pass **1:12** (1994/2009 IRR & DPWH MC 03 s. 2025) with advisory warning if `>1:20`, or strictly enforce **1:20**?
   - *Ramp run, doors, corridors, turning circles, elevator, parking, threshold:* Reconcile **1994/2009 IRR** (`6.00 m`, `0.80 m`, `1.20 m`, `1.50 m`, `1.10×1.40 m / 0.80 m`, `3.70×5.00 m`, `25 mm`) vs. **2024 RIRR** (`10.50 m`, `0.90 m`, `1.50 m`, `1.80 m`, `1.50×1.40 m / 0.90 m`, `4.00×5.00 m`, threshold `TODO`).
   - *Unmeasured custom/AI edges:* Should reviewed edges lacking physical metrics honor their manual `accessible` boolean with an `"unmeasured"` badge, or fail closed in strict BP 344 mode?
2. **Framework & Tooling (DR-1, DR-4, DR-5):** Approve **React 19 + Vite + TS** (dropping `gsap` & `inria-serif`), dev test tools (`vitest`, `@testing-library/react`, `@playwright/test`, `@axe-core/playwright`), and `vite-plugin-pwa` in Phase 5.
3. **Routing Scope:** Approve `least-turns` as a 3rd profile and optional `A*` for Research/Phase 6 comparison while keeping Dijkstra as primary router.
4. **Missing Source Material:** Share the official **2024 Revised IRR of BP 344 PDF (with published Appendix)** or Phase 6 rubric tables from `Re-Iterated-BSCS-Research-Manuscript-Format.docx` if available.
