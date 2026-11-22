# Map Node Labels & Pathway Clarity Design

**Date:** 2026-11-13  
**Size:** Small change (`src/HotelMap.tsx`, `src/concierge.css`, `tests/building-ui.test.ts`)

## 1. Intent & Why
In [HotelMap.tsx](../../../src/HotelMap.tsx), every facility on the active floor renders as an always-visible, `nowrap` full-text `.map-label` pill anchored above `(labelX ?? x, labelY ?? y)`. On dense floors (Regional Commercial Mall 1F–3F, Campus, multi-node uploaded plans), pills overlap adjacent labels, cover rooms/doorways/blueprint names, and block the active route path—even active Start/Destination pills obscure nearby atrium kiosks and corridors.

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Keep corridors, doorways, and Dijkstra route lines visually unobstructed by default.
  - Preserve one-click/tap on-map node selection (`Start here` / `Go here`) and keyboard focus.
  - Keep active Start and Destination endpoints clearly identifiable without blocking the SVG endpoint dot or incoming path.
  - Provide an optional `Labels` toggle (`aria-pressed`) for visitors or staff on custom uploaded plans without printed room text.
- **Non-Goals:**
  - Changing graph node/edge coordinates (`x`, `y`, `labelX`, `labelY`), edge distances, or Dijkstra routing.
  - Modifying `FloorPlanStudio` editor nodes or `ResearchView` trace node IDs/weights.
  - Building dynamic label collision-avoidance physics.
- **Anti-Goals:**
  - Removing `aria-label` or DOM facility text (needed by screen readers and SSR tests).
  - Breaking touch discovery where mouse `:hover` does not exist.

## 3. Constraints
- Follow [DESIGN.md](../../../DESIGN.md): facility icons remain paired with accessible names, keyboard navigation stays intact, transitions respect `prefers-reduced-motion`.
- `.facility-directory` (`Explore this floor`) is hidden in [concierge.css](../../../src/concierge.css#L2490), so on-map hover/focus tooltips, `.map-pick-menu`, `LocationPicker`, and the `Labels` toggle carry facility name discovery.
- Keep existing assertions in [tests/building-ui.test.ts](../../../tests/building-ui.test.ts) passing (`Main entrance`, `Public library`, `Souvenir shop`).

## 4. Approaches Considered
1. **Compact icon pins + hover/focus name + Start/End callouts + `Labels` toggle (Selected):** Replaces permanent full-text pills with `24×24px` circular icon pins by default, reveals full name on hover/focus or tap menu, keeps Start/End compactly labeled, and exposes an on-demand `Labels` toggle. Best clarity/usability ratio with minimal code.
2. **Start/End only (hide all other map pins/labels):** Minimal diff, but prevents clicking/discovering rooms directly on the map and hurts unlabelled custom uploads.
3. **Zoom-adaptive + collision offset:** Complex bounding-box math and dense clusters (e.g., 8 Food Hall stalls, 4 Atrium kiosks) still crowd when zoomed in.

## 5. Design Details
- **`src/HotelMap.tsx`:**
  - Add `const [showLabels, setShowLabels] = useState(false)` and apply `.show-all-labels` on `.map-canvas` when enabled.
  - Wrap text inside `.map-label` in `<span className="map-label-text">...</span>` so CSS controls visual presentation without removing accessible DOM text.
  - Mark top-edge labels (`(n.labelY ?? n.y) / plan.height < 0.14`) with `.flip-below` so tooltips/endpoint pills open downward instead of clipping at the top edge.
  - Add `is-menu-open` class when `menu === n.id`, and render a compact node-name header (`menuNode.name`) inside `.map-pick-menu` above `Start here` / `Go here` so touch users immediately see which pin they tapped.
  - Add a tactile `Labels` toggle button (`aria-pressed={showLabels}`) inside `.map-footer` grouped beside `.zoom-controls`.
- **`src/concierge.css`:**
  - Default `.map-label:not(.endpoint-label)`: compact `24×24px` circular pin (`20×20px` on `<=760px`) centered at `translate(-50%, -50%)` with crisp white fill, slate border, and emerald icon.
  - `.map-label-text`: hidden by default; renders as a floating pill (`z-index: 28`, above pins) on `:hover`, `:focus-visible`, `.is-menu-open`, or `.map-canvas.show-all-labels`.
  - `.map-label.endpoint-label` (`start` / `end`): compact pill (`max-width: 170px`, ellipsis when long, full text on hover/focus) anchored cleanly clear of the SVG `start-dot` / `destination-dot`.
  - Group `.labels-toggle` + `.zoom-controls` in `.map-footer-actions` matching existing pill/tactile token styling on desktop and mobile.
- **Testing:** Add SSR/DOM checks in `tests/building-ui.test.ts` for `Labels` toggle state, compact label markup, and `.map-pick-menu` name header, then verify visually in browser across Mall 1F–3F, Civic Center, Campus, and mobile viewport.

## 6. Left to Builder
- Tune exact padding, shadows, and `@media (max-width: 760px)` sizing against existing `concierge.css` tokens, and run `npm test`, `npm run build`, and visual verification before closing.
