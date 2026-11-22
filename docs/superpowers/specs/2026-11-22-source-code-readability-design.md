# Short Design: Source-Code Readability & Decision Signposts (Option 1)

- **Intent & Why:** Make Project AKAY's core routing and UI code immediately readable during live source-code checking so the team can walk through every crucial decision (shortest vs. BP 344 accessible routing, service closures, wall checks, room-shortcut barriers, direction merging, and playback) without decoding compressed one-liners.
- **Approaches Considered:**
  1. **Core routing & decision pipeline + Mall/Campus edge signposts (Chosen):** Smallest, lowest-risk diff; covers every file backing the defended Input–Process–Output (IPO) model.
  2. *Core + custom floor-plan studio & AI scan (~16 files):* Rejected — doubles diff size for features outside the defended research scope.
  3. *All cramped `src/` + `server/` files (~20 files):* Rejected — adds churn to minor UI helpers with no routing decisions.
- **Goals:** Expand condensed one-line code into clean multi-line TypeScript/React; add concise "why / decision" comments where non-obvious logic or research routing decisions occur.
- **Non-goals / Anti-goals:** No edits to Floor Plan Studio, AI/local scanners, CSS, or tests; no renaming of preserved legacy symbols (`HotelGraph`, `hotel.ts`, `HotelMap.tsx`, `linden-sample`); zero behavior changes and no noisy comments restating obvious syntax.
- **Constraints:** Preserve `1e-12` epsilon and deterministic node-ID tie-breaking in `src/routing.ts`, preserve all DOM IDs/classes/ARIA attributes and exact JSX text assertions in `tests/building-ui.test.ts`, and keep `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:sites` passing.

## File Scope (11 `src/` files)
1. `src/types.ts` — Multi-line graph model types mapped to $G = (V, E, w, a)$.
2. `src/routing.ts` — Unpack dense declarations in `RouteQueue.pop`, `graphSignature`, and `validateGraph`; document `validationCache`.
3. `src/closures.ts` — Multi-line closure state & `applyClosures` pre-Dijkstra pruning note.
4. `src/geometry.ts` — Unpack variable chains; document thin-wall midpoint checks and cross-floor alignment validation.
5. `src/directions.ts` — Multi-line direction builder; document corridor merging and multi-floor vertical transfer collapsing.
6. `src/scenarios.ts` — Multi-line benchmark scenarios; document the 4-point `routeInvariant`.
7. `src/App.tsx` — Multi-line hooks, handlers, and JSX; signpost closures, dual Dijkstra run, and unreachable fallback.
8. `src/DijkstraPlayback.tsx` — Multi-line trace playback; signpost `settled` vs. `frontier` reconstruction.
9. `src/HotelMap.tsx` — Multi-line map overlay, drag/zoom, and label collision logic; document SVG draw order and preserved naming.
10. `src/mallPlan.ts` *(L215–L270 only)* — Decision comments on steps/escalators/fire stairs (`accessible = false`) vs. 1:12 ramps and 3 elevators (`accessible = true`).
11. `src/campusPlan.ts` *(L224–L260 only)* — Decision comments on Building 1 & 2 stairs (`accessible = false`) vs. elevators (`accessible = true`) and exterior steps vs. 1:12 ramps.

## Verification
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run test:sites`
