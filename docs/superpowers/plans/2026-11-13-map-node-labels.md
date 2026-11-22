# Map Node Labels & Pathway Clarity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace always-visible full-text `.map-label` pills with compact `24×24px` icon pins, hover/focus popovers, compact Start/End pills, a touch-friendly `.map-pick-menu` title, and an on-demand `Labels` toggle so pathways and floor plans stay unobstructed.

**Architecture:** `src/HotelMap.tsx` wraps each facility label's text in `.map-label-text`, adds canvas-edge classes (`.flip-below`, `.align-left`, `.align-right`), tracks `showLabels` state (`false` by default) exposed via `.labels-toggle` beside `.zoom-controls` in `.map-footer`, and renders the selected node's name inside `.map-pick-menu`. `src/concierge.css` styles non-endpoint pins as compact circles by default while revealing `.map-label-text` on `:hover`, `:focus-visible`, `.is-menu-open`, or `.map-canvas.show-all-labels`.

**Tech Stack:** React 19, TypeScript, Vite, Phosphor Icons (`@phosphor-icons/react/dist/csr/Tag`), CSS (`src/concierge.css`), Node/tsx test runner (`tsx --test`).

**Spec:** [2026-11-13-map-node-labels-design.md](../specs/2026-11-13-map-node-labels-design.md)

## Global Constraints

- Do not alter routing graph coordinates (`x`, `y`, `labelX`, `labelY`), edge distances, or Dijkstra routing logic.
- Do not modify `FloorPlanStudio` editor pins or `ResearchView` trace overlays/edge weights.
- Preserve DOM text and `aria-label` on every `.map-label` button (required for screen readers and SSR tests like `Main entrance`, `Public library`, `Souvenir shop`).
- Preserve Sites handoff build integrity (`npm run build` and `npm run test:sites`).
- Respect `prefers-reduced-motion` and keep keyboard focus/escape behavior intact.

## Review Focus

1. **Top-edge clipping:** Nodes with `(labelY ?? y) / plan.height < 0.14` (e.g., `North Main Plaza Entrance`) must carry `.flip-below` so popovers/endpoint pills open downward inside the canvas rather than clipping off the top edge. *(Tested in Task 1)*
2. **Side-edge clipping:** Nodes near horizontal borders (`< 0.14` or `> 0.86` of `plan.width`, e.g., `West Garden Entrance`, `PWD Passenger Drop-off Zone`) must carry `.align-left` / `.align-right` so tooltips stay inside the frame. *(Tested in Task 1 & Task 2)*
3. **Touch / no-hover node discovery:** Tapping a compact pin has no hover state, so `.map-pick-menu` must display `menuNode.name` in `.map-pick-title` above `Start here` / `Go here`. *(Verified in Task 1 code + Task 2 browser check)*
4. **Research view isolation:** Rendering `HotelMap` with `research={true}` must omit guest `.map-label` pins and `.labels-toggle` so research graph debugging remains untouched. *(Tested in Task 1)*
5. **Long Start/End endpoint names:** Active `.endpoint-label` badges clamp width (`max-width: 170px` with ellipsis) so adjacent kiosks/paths stay readable, expanding cleanly on hover/focus without hiding the SVG `start-dot` / `destination-dot`. *(Verified in Task 2 browser check across Mall 1F–3F)*

---

### Task 1: Compact Pin Markup, Edge Positioning Classes, Menu Header & Labels Toggle

**Files:**
- Modify: `src/HotelMap.tsx:1-141`
- Test: `tests/building-ui.test.ts:1-154`

**Interfaces:**
- Consumes: `HotelMap` props (`floor`, `onFloor`, `route`, `alternative`, `onDestination`, `onStart`, `research`, `focusEdgeIds`, `fitKey`, `closed`, `trace`) and `useBuilding()`.
- Produces DOM classes & attributes consumed by Task 2 CSS:
  - `.map-canvas.show-all-labels` (when `showLabels && !research`)
  - `.map-label` containing `<FacilityIcon category={n.category} size={14} />` and `<span className="map-label-text">{n.name}{...}</span>`
  - Modifier classes on `.map-label`: `.endpoint-label`, `.is-destination-label`, `.is-menu-open`, `.flip-below` (`ly / plan.height < 0.14`), `.align-left` (`lx / plan.width < 0.14`), `.align-right` (`lx / plan.width > 0.86`)
  - `.map-pick-menu` containing `<div className="map-pick-title">{menuNode.name}</div>` before menu items
  - `.map-footer-actions` wrapping `<button type="button" className="labels-toggle" aria-pressed={showLabels}>` (when `!research`) and `.zoom-controls`

- [ ] **Step 1: Add failing SSR tests in `tests/building-ui.test.ts`**

Append tests importing `HotelMap` from `../src/HotelMap` verifying:
1. Default guest `HotelMap` renders `<button ... class="labels-toggle" ... aria-pressed="false"`, wraps node text in `class="map-label-text"`, and adds `flip-below`, `align-left`, `align-right` on edge-positioned nodes (`left: 4%`, `top: 5%` and `left: 95%`, `top: 50%`) while keeping `.map-canvas` free of `show-all-labels`.
2. `HotelMap` with `research={true}` omits `.labels-toggle` and `.map-label` pins.

```ts
test('map renders compact label markup, edge alignment classes and Labels toggle off by default in guest view', () => {
  const edgeBuilding: Building = {
    ...building,
    floors: [{ ...building.floors[0], width: 1000, height: 500 }],
    graph: {
      nodes: [
        { id: 'north', name: 'North Gate', floor: 7, x: 50, y: 25, facility: true, category: 'entrance' },
        { id: 'east', name: 'East Gate', floor: 7, x: 950, y: 250, facility: true, category: 'entrance' },
      ],
      edges: [{ id: 'ne', from: 'north', to: 'east', kind: 'corridor', distance: 10, accessible: true, traversable: true, reviewed: true }],
    },
  };
  const guestHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: edgeBuilding },
    createElement(HotelMap, { floor: 7, onFloor: () => {}, route: null, alternative: null, onDestination: () => {} })));
  assert.ok(guestHtml.includes('class="labels-toggle"'));
  assert.ok(guestHtml.includes('aria-pressed="false"'));
  assert.ok(!guestHtml.includes('show-all-labels'));
  assert.ok(guestHtml.includes('class="map-label-text">North Gate</span>'));
  assert.ok(guestHtml.includes('flip-below'));
  assert.ok(guestHtml.includes('align-left'));
  assert.ok(guestHtml.includes('align-right'));

  const researchHtml = renderToStaticMarkup(createElement(BuildingContext.Provider, { value: edgeBuilding },
    createElement(HotelMap, { floor: 7, onFloor: () => {}, route: null, alternative: null, onDestination: () => {}, research: true })));
  assert.ok(!researchHtml.includes('labels-toggle'));
  assert.ok(!researchHtml.includes('class="map-label '));
});
```

- [ ] **Step 2: Run the new test to verify it fails**

Run: `npx tsx --test tests/building-ui.test.ts`
Expected: FAIL because `labels-toggle`, `map-label-text`, `flip-below`, `align-left`, and `align-right` do not exist in `src/HotelMap.tsx` yet.

- [ ] **Step 3: Update `src/HotelMap.tsx`**

1. Import `Tag` from `@phosphor-icons/react/dist/csr/Tag`.
2. Add `const [showLabels, setShowLabels] = useState(false);` alongside existing map UI state (`zoom`, `failed`, `menu`).
3. Add `show-all-labels` class to `.map-canvas` when `!research && showLabels`.
4. In the facility `.map-label` mapping (line 123):
   - Compute `const lx = n.labelX ?? n.x, ly = n.labelY ?? n.y;`.
   - Build edge/state classes: `endpoint-label` (`n.id === start || n.id === end`), `is-destination-label` (`n.id === end`), `is-menu-open` (`menu === n.id`), `flip-below` (`ly / plan.height < 0.14`), `align-left` (`lx / plan.width < 0.14`), `align-right` (`lx / plan.width > 0.86`).
   - Pass `size={14}` to `<FacilityIcon>` and wrap `{n.name}` (plus the `records-room` `<small>Staff only</small>`) inside `<span className="map-label-text">...</span>`.
5. Inside `.map-pick-menu` (line 124), render `<div className="map-pick-title">{menuNode.name}</div>` above the `Start here` / `Go here` buttons.
6. In `.map-footer` (line 137), wrap `{!research && <button type="button" className="labels-toggle" aria-pressed={showLabels} aria-label={showLabels ? 'Hide facility labels on map' : 'Show all facility labels on map'} onClick={() => setShowLabels(v => !v)}><Tag size={15} aria-hidden="true" /><span>Labels</span></button>}` and `.zoom-controls` inside `<div className="map-footer-actions">...</div>`.

- [ ] **Step 4: Run `tests/building-ui.test.ts` to verify it passes**

Run: `npx tsx --test tests/building-ui.test.ts`
Expected: PASS (all existing + new assertions pass).

---

### Task 2: Compact Pin, Popover, Endpoint, Menu Header & Footer Toggle CSS + End-to-End Verification

**Files:**
- Modify: `src/concierge.css:1723-1755`, `src/concierge.css:3913-4036`, `src/concierge.css:4355-4427`, `src/concierge.css:4475-4498`

**Interfaces:**
- Consumes exact classes/attributes produced by Task 1 in `src/HotelMap.tsx`: `.map-canvas.show-all-labels`, `.map-label`, `.map-label-text`, `.endpoint-label`, `.is-destination-label`, `.is-menu-open`, `.flip-below`, `.align-left`, `.align-right`, `.map-pick-title`, `.map-footer-actions`, `.labels-toggle`.

- [ ] **Step 1: Read Impeccable craft floor before UI edits**

Read `C:\Users\Gian Karlo\.gemini\config\skills\impeccable\reference\craft-floor.md` per Impeccable skill setup Step 3.

- [ ] **Step 2: Style compact icon pins, hover/focus/toggle `.map-label-text`, edge alignment, and compact Start/End pills in `src/concierge.css`**

In `src/concierge.css`:
1. `.map-pick-title` (near line 1723): compact header inside `.map-pick-menu` (`padding: 4px 10px 6px`, `font-size: 11px`, `font-weight: 700`, `color: var(--civic-obsidian)`, `border-bottom: 1px solid var(--border-subtle)`, `margin-bottom: 2px`).
2. Default `.map-label:not(.endpoint-label)` (replacing the always-pill sizing at lines 3936–3999):
   - Compact `24×24px` circular pin (`width: 24px; height: 24px; padding: 0; justify-content: center; transform: translate(-50%, -50%);`) with crisp `rgba(255, 255, 255, 0.94)` fill, `1px solid #64748b`, `box-shadow: 0 2px 6px rgba(15, 23, 42, 0.16)`, `z-index: 10`. Hide `.map-label::after` on compact pins (show tail only on full pills or `.endpoint-label`).
   - `.map-label-text` inside non-endpoint pins: positioned floating tooltip (`position: absolute; left: 50%; bottom: calc(100% + 7px); transform: translateX(-50%); background: rgba(255, 255, 255, 0.98); border: 1px solid #64748b; border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 600; color: var(--civic-obsidian); box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16); white-space: nowrap; opacity: 0; visibility: hidden; pointer-events: none;`).
   - Edge alignment overrides for `.map-label-text`:
     - `.map-label.flip-below .map-label-text`: `bottom: auto; top: calc(100% + 7px);`
     - `.map-label.align-left .map-label-text`: `left: 0; transform: none;`
     - `.map-label.align-right .map-label-text`: `left: auto; right: 0; transform: none;`
   - Reveal state on `:hover`, `:focus-visible`, `.is-menu-open` (raises button `z-index: 28`, highlights emerald border, shows `.map-label-text` with `opacity: 1; visibility: visible;`).
   - Toggle-all state `.map-canvas.show-all-labels .map-label:not(.endpoint-label)`: restores inline pill layout (`width: auto; height: auto; padding: 3px 9px 3px 7px; transform: translate(-50%, calc(-100% - 8px));` or `translate(-50%, 8px)` for `.flip-below`) and sets `.map-label-text` back to `position: static; transform: none; opacity: 1; visibility: visible; background: none; border: 0; padding: 0; box-shadow: none; font-size: 10.5px;`.
3. Active `.map-label.endpoint-label` (`start` / `end`, lines 4001–4035):
   - Keep pill clearly visible above `(labelX ?? x, labelY ?? y)` (`width: auto; height: auto; padding: 4px 10px 4px 7px; transform: translate(-50%, calc(-100% - 10px));`), flipping below when `.flip-below` (`transform: translate(-50%, 10px);` and arrow `::after` pointing up) and shifting horizontal origin on `.align-left` / `.align-right` (`translate(0, ...)` / `translate(-100%, ...)`).
   - Clamp `.map-label.endpoint-label .map-label-text` to `max-width: 170px; overflow: hidden; text-overflow: ellipsis;` (`max-width: none` on `:hover` / `:focus-visible` so full name is always readable on demand).
4. `.map-footer-actions` & `.labels-toggle` (around line 3913 and mobile breakpoints at lines 4355–4498):
   - `.map-footer-actions`: `pointer-events: auto; display: flex; align-items: center; gap: 8px; flex-shrink: 0;`.
   - `.labels-toggle`: tactile pill matching `.zoom-controls` / `.floor-tabs` surface (`height: 38px; padding: 0 12px; border-radius: var(--radius-group); background: rgba(255, 255, 255, 0.96); border: 1px solid var(--border-strong); box-shadow: 0 6px 20px -4px rgba(15, 23, 42, 0.1); font-size: 12px; font-weight: 600; color: var(--civic-slate-ink); display: inline-flex; align-items: center; gap: 6px; cursor: pointer;`). Pressed `[aria-pressed="true"]`: `background: var(--sovereign-emerald); border-color: var(--sovereign-emerald); color: #ffffff;`.
   - Mobile (`<= 760px`): `.map-label:not(.endpoint-label)` `20×20px`, `.labels-toggle` `height: 34px; padding: 0 9px; font-size: 11px;` (at `<= 420px`, icon-only or compact `gap: 4px` so `.map-legend` keeps space).

- [ ] **Step 3: Run full automated checks and Impeccable detector**

Run:
1. `npm test` (Expected: all 8 test suites pass)
2. `npm run typecheck` (Expected: 0 TypeScript errors)
3. `npm run build` and `npm run test:sites` (Expected: `dist/client/index.html`, `dist/server/index.js`, `dist/.openai/hosting.json` built and Sites tests pass)
4. `& 'C:\Users\Gian Karlo\.gemini\config\skills\impeccable\scripts\impeccable.cmd' detect --json src/HotelMap.tsx src/concierge.css`

- [ ] **Step 4: Visual verification in local browser**

Start local Vite dev server (`npm run dev`), open preview via browser subagent, and inspect:
1. Mall 1F (`?est=mall`), 2F, 3F with an active route (e.g., Atrium/Food Hall/Cyberzone): verify pathways, corridors, and rooms are clear of floating text, hovering a pin shows its pill, clicking a pin shows `.map-pick-title`, and clicking `Labels` toggles all pills on/off.
2. Civic Center (default) & Campus (`?est=campus`): verify Start/End pills and `North Main Plaza Entrance` / edge pins don't clip or block the route.
3. Mobile viewport (`390×844`): verify `.map-footer-actions` (`Labels` + zoom controls) and compact `20×20px` pins fit cleanly.
