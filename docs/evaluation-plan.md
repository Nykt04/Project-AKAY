# Project AKAY — Evaluation Plan & Manual Accessibility Verification Checklist

This document provides (1) a ready-to-run **usability and algorithm evaluation plan** formatted for the BSCS research paper, and (2) the **manual accessibility verification checklist** covering assistive technologies and visual modes that automated scanners cannot fully verify.

---

## Part 1: Usability & Routing Evaluation Plan (Paper Protocol)

### 1.1 Study Design & Participants (`n = 5` Formative Usability Cohort)

Following Nielsen’s formative usability heuristic (5 participants uncover ~80–85% of major interface issues), conduct moderated one-on-one sessions (~20–25 minutes each) on a real smartphone (`360–430 px` viewport, touch) plus optional desktop/keyboard check:

| Participant Slot | Suggested Profile | Focus Area |
|---|---|---|
| **P1** | First-time visitor, mobile touch user (no prior exposure to Project AKAY) | Cold-start discoverability, search autocomplete, route clarity |
| **P2** | Older adult or visitor reporting fatigue/stair avoidance (aligned with Chapter 3 Table 5: 51.0% stair difficulty) | Shortest vs. Step-free comparison & plain-language avoided-barrier trust |
| **P3** | Wheelchair user / person with mobility impairment (or mobility-aid user via local PWD office / campus advocacy group) | BP 344 step-free trust, ramp/elevator step comprehension, one-handed phone ergonomics |
| **P4** | Low-vision user or participant testing at 200% browser zoom / High-Contrast mode | Readability (Atkinson Hyperlegible), solid vs. dashed map lines, focus visibility |
| **P5** | Facility staff / building administrator (tablet or laptop) | Floor Plan Editor: image upload, 2-point scale calibration, BP 344 edge audit, route preview |

> **Research Integrity Note:** Software unit tests, Playwright/axe-core checks, and Dijkstra vs. A\* benchmarks measure **algorithmic and technical compliance only**. They never substitute for empirical participant scores collected during this moderated study.

---

### 1.2 Moderated Usability Test Script

**Pre-Session Setup (3 min):**
1. Obtain written informed consent; clarify that the **interface** is being tested, not the participant.
2. Open the live build (`/?plan=civic` on a smartphone, cleared `localStorage` so onboarding appears naturally).
3. Explain think-aloud instructions: *"Please speak aloud what you expect to happen before you tap, and tell me whenever anything feels unclear."*
4. Do not intervene unless a participant is blocked for >90 seconds (mark as *Assisted Success* or *Fail*).

**Core Participant Tasks (12–15 min):**

| ID | Scenario Prompt Read to Participant | Target Screen / Flow | Success Criterion |
|---|---|---|---|
| **T1 — Find a Route** | *"You just arrived at the Civic Center Main Entrance and need to reach Function Hall 1 on the 3rd floor without using stairs. Find a route and tell me which floor transition it recommends."* | `/` (`375 px` mobile, one hand) | Selects `Main entrance` → `Function Hall 1` in `Step-free (BP 344)` mode and correctly identifies **1:12 ramp + Elevator (1F→3F)** from the RouteCard / StepList. |
| **T2 — Compare Shortest vs. Step-Free** | *"Check how much shorter the standard Shortest path is compared to the Step-free path, and explain what barrier the Step-free route avoids."* | Route comparison cards + `SegmentedToggle` | Switches between `Step-free (BP 344)` and `Shortest`, reads exact distance delta (`97 m` vs. `65 m`, `+32 m`) and avoided barrier (`avoids 2 staircases`). |
| **T3 — Share the Exact Route** | *"A companion is meeting you at the entrance. Share a link so they open this exact route and accessibility setting on their phone."* | `Share route link` / `View URL` dialog | Copies or reveals URL containing `from=main-entrance`, `to=hall-1`, and `mode=stepfree`, and verifies reopening it restores identical state. |
| **T4 — Multi-Building Floor Navigation** | *"Switch to the Multi-Building Campus and find an accessible route from PWD Parking to the B2 Computer Lab. Switch floors on the map to inspect the destination floor."* | `/?plan=campus` + `FloorSwitcher` | Loads Campus plan, views cross-building route (`88.8 m` step-free vs. `68.5 m` shortest), switches to `2F` on map. |
| **T5 — Error / Edge-State Recovery** | *"Open a broken deep link (`/?from=unknown-room&to=library`) and check what the app tells you, or switch to High-Contrast mode for bright outdoor glare."* | Invalid deep link toast + Theme toggle | Recognizes non-blocking recovery toast, confirms fallback route, and activates `High Contrast` theme cleanly. |
| **T6 — Staff Floor Plan Calibration *(P5 only)*** | *"Open the Floor Plan Editor, load a copy of Civic Center, inspect a stair edge, change a corridor slope to steeper than 1:12, and check what the BP 344 compliance panel reports."* | `/?view=editor` (tablet/desktop) | Observes derived `BP 344 Step-Free: FAIL (Excluded)` banner automatically trigger without hand-typing `accessible`, then previews dual routes. |

---

### 1.3 Quantitative & Qualitative Metrics

Record every metric per participant in a spreadsheet (`P1–P5`):

1. **Task Success Rate (%):**
   - **Unassisted Pass (1.0):** Completed accurately without facilitator hints.
   - **Assisted Pass (0.5):** Completed after one facilitator prompt.
   - **Fail (0.0):** Abandoned, wrong mode/destination reported, or >180s timeout.
   - *Target benchmark:* `>= 85%` unassisted completion across T1–T5.
2. **Time on Task (seconds):** Elapsed seconds from end of prompt reading to verbal confirmation (report median and IQR, not mean alone, due to `n = 5`).
3. **Navigation Errors & Backtracks:** Count of wrong taps, accidental mode switches, or requests for clarification.
4. **System Usability Scale (SUS — Brooke, 1996):**
   - Administer the standard 10-item 5-point Likert questionnaire (1 = Strongly Disagree … 5 = Strongly Agree) immediately after T1–T5.
   - **Scoring formula:**
     - Odd items (1, 3, 5, 7, 9): `score = rating - 1`
     - Even items (2, 4, 6, 8, 10): `score = 5 - rating`
     - `SUS = (sum of 10 item scores) × 2.5` (range `0–100`)
   - *Interpretation bands:* `< 51` Poor · `68` Industry Average · `>= 80.3` Grade A / Excellent.
5. **Post-Task Debrief (3 open questions):**
   - *"Was the difference between the Shortest and Step-free paths obvious on the map and in the text steps?"*
   - *"Did any buttons, labels, or shadows make the screen harder to read or tap?"*
   - *"What single change would make you more confident following this route inside a real building?"*

---

### 1.4 Methodology: Comparing Shortest vs. Step-Free & Dijkstra vs. A\*

To evaluate algorithmic behavior rigorously alongside usability (reproducible via `npm run benchmark:v2`, 5 warm-ups + 30 measured runs per scenario on Node v20):

| Metric | Definition & Formula | Purpose in Research Paper |
|---|---|---|
| **Distance Detour ($\Delta d$)** | $d_{\text{step-free}} - d_{\text{shortest}}$ (meters) and $(\Delta d / d_{\text{shortest}}) \times 100\%$ | Quantifies the spatial cost of avoiding non-BP 344 barriers (stairs, steep ramps, narrow doors). |
| **Turn Delta ($\Delta \tau$)** | $\text{turns}_{\text{step-free}} - \text{turns}_{\text{shortest}}$ | Measures cognitive/maneuvering overhead for wheelchair users. |
| **Avoided Barrier Count** | Barriers present on the `shortest` path eliminated by `step-free` (e.g., `2 staircases`). | Proves functional accessibility differentiation (BP 344 filter effectiveness). |
| **Optimality Parity** | $|d_{\text{Dijkstra}} - d_{\text{A*}}| \le 10^{-6}\text{ m}$ | Confirms admissible A\* heuristic preserves exact shortest-path optimality. |
| **Expanded Node Reduction** | $(\text{visited}_{\text{Dijkstra}} - \text{visited}_{\text{A*}}) / \text{visited}_{\text{Dijkstra}} \times 100\%$ | Evaluates search-space efficiency on same-floor vs. multi-floor indoor graphs. |
| **Latency (median / p95 ms)** | Wall-clock `performance.now()` over 30 runs after 5 warm-ups. | Confirms real-time interactive responsiveness (`< 5 ms` p95 across all 3 venues). |

**Recorded Software Baseline (`npm run benchmark:v2`, Node v20.20.0):**

| Scenario (Graph Size) | Shortest | Step-Free (BP 344) | Detour | Avoided Barriers | Dijkstra Visited | A\* Visited (Reduction) | Median Time (Dijk / A\*) |
|---|---:|---:|---:|---|---:|---:|---:|
| Civic Center: Main Entrance → Library (`48n / 50e`) | 63.0 m (4 turns) | 91.5 m (6 turns) | +28.5 m (+45.2%) | 2 staircases | 40 | 38 (−5.0%) | 0.64 / 0.54 ms |
| Civic Center: Main Entrance → Function Hall 1 (`48n / 50e`) | 65.0 m (4 turns) | 97.0 m (6 turns) | +32.0 m (+49.2%) | 2 staircases | 43 | 42 (−2.3%) | 0.32 / 0.32 ms |
| Regional Mall: North Entrance → Cinema 1 (`219n / 233e`) | 74.5 m (11 turns) | 88.5 m (11 turns) | +14.0 m (+18.8%) | 2 staircases | 137 | 127 (−7.3%) | 2.69 / 2.07 ms |
| Regional Mall: Supermarket → PWD Restroom 1F (`219n / 233e`) | 48.5 m (5 turns) | 48.5 m (5 turns) | 0.0 m (0.0%) | None | 72 | 20 (−72.2%) | 1.88 / 1.84 ms |
| Campus: PWD Parking → B2 Computer Lab (`104n / 110e`) | 68.5 m (6 turns) | 88.8 m (8 turns) | +20.3 m (+29.6%) | 2 staircases | 74 | 58 (−21.6%) | 0.63 / 0.60 ms |
| Campus: B1 Registrar → B1 Roof Garden (`104n / 110e`) | 44.35 m (3 turns) | 45.55 m (3 turns) | +1.2 m (+2.7%) | 1 staircase | 49 | 47 (−4.1%) | 0.54 / 0.54 ms |

*Key Analytical Takeaway for Paper:* On same-floor queries in larger venues (Regional Mall 1F, 219 nodes), admissible Euclidean A\* expands **72.2% fewer nodes** than Dijkstra while maintaining **100% distance parity**. On multi-floor routes, the heuristic stays strictly admissible across floor transitions (`h = 0` across floors unless vertical lower-bound is met), yielding smaller reductions (`2.3%–21.6%`) while guaranteeing zero suboptimal detours.

---

## Part 2: Manual Accessibility Verification Checklist

Run these manual checks before major releases or thesis defense demos. Automated tests (`npm run test:e2e`, `npm run check:contrast`) cannot validate spoken screen-reader phrasing, browser zoom reflow perception, or OS-level contrast preferences.

### 2.1 Screen Reader Flow (NVDA on Windows Chrome/Firefox or VoiceOver on macOS/iOS)

- [ ] **Landmarks & Skip Links:** Pressing `Tab` on load immediately speaks *"Skip to route controls"* and *"Skip to turn-by-turn directions"*; activating either moves focus cleanly into the target landmark without visual traps.
- [ ] **Heading Hierarchy:** Navigating by headings (`H` in NVDA / `VO+Cmd+H` in VoiceOver) announces a single `<h1>` (`Project AKAY` on wayfinder; `Project AKAY Floor Plan Editor` on editor) followed by logical `<h2>` sections with no skipped levels.
- [ ] **Combobox Autocomplete (`From` / `To`):** Typing *"Library"* announces expanded listbox state, `ArrowDown`/`ArrowUp` reads each facility label + floor metadata via `aria-activedescendant`, and `Enter` selects the destination.
- [ ] **Live Route Announcement:** Switching between `Step-free (BP 344)` and `Shortest` via `ArrowLeft`/`ArrowRight` on the segmented toggle triggers the polite `role="status"` summary (mode, origin, destination, meters, estimated minutes, floor span, and avoided barriers).
- [ ] **Non-Visual Completeness:** Verify the entire journey can be understood from `StepList` alone without viewing the SVG map (`aria-hidden="true"` prevents redundant SVG node chatter, paired with a screen-reader map summary paragraph).
- [ ] **Modal Dialog & Focus Return:** Opening **Settings & Views** or **Share Route Link**, pressing `Escape`, returns focus cleanly to the exact triggering button (announced by NVDA/VoiceOver).

### 2.2 200% Browser Zoom & Text Reflow (WCAG 1.4.4 & 1.4.10)

- [ ] At `1280 px` desktop zoomed to **200%** (`Ctrl++`), verify all text remains legible with **zero horizontal page scrollbar**, no clipped button labels, and no overlapping text in `RouteCard`, `StepList`, or `FloorSwitcher`.
- [ ] At `375 px` mobile width, verify **BottomSheet** `Min` / `Half` / `Full` buttons stay tappable without wrapping off-screen and the map remains pannable above the collapsed/half sheet.
- [ ] On `/?view=editor` at `1024 px` / `150–200%` zoom, confirm inspector inputs, BP 344 compliance banner, and toolbar buttons remain accessible without clipping.

### 2.3 High-Contrast Mode & OS Forced Colors (WCAG 1.4.3 & 1.4.11)

- [ ] Switch to **High Contrast** via the topbar theme toggle (or `/?theme=high-contrast`) and confirm:
  - All soft neumorphic drop/inset shadows disappear (`box-shadow: none`).
  - Every card, input, button, toggle, and dialog uses solid `2px` `#000000` borders on `#FFFFFF` with `>= 7:1` AAA text contrast.
  - Map routes remain unmistakably distinct via **both** stroke style (solid step-free vs. dashed shortest) and high-contrast opaque halos.
- [ ] Enable Windows **Contrast Themes** (*Aquatic* / *Desert* / *Dusk*) to verify `@media (forced-colors: active)` preserves focus rings, selected states, and button outlines using system `Canvas`/`CanvasText`/`Highlight` colors.

### 2.4 Reduced Motion (`prefers-reduced-motion: reduce`, WCAG 2.3.3)

- [ ] Enable OS **Reduce motion** (Windows: *Settings → Accessibility → Visual effects → Animation effects = Off*; macOS: *System Settings → Accessibility → Display → Reduce motion*).
- [ ] Reload Project AKAY and verify:
  - Bottom sheet detent transitions (`Min`/`Half`/`Full`) snap immediately with no sliding bounce.
  - Selecting a turn-by-turn step pans/highlights without dizzying smooth-scroll or stroke draw-in animations.
  - Skeleton loading shimmer animation is paused (`animation: none`).
