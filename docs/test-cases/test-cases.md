# Project AKAY — System Test Cases (Simple Summary)

**System:** Project AKAY — Indoor & Step-Free Facility Finder  
**Date:** 2026-11-15  
**Mall & Campus Deliverables (40 Cases):** [mall-campus-test-cases.docx](mall-campus-test-cases.docx) · [mall-campus-photo-evidence.docx](mall-campus-photo-evidence.docx) · [mall-campus-test-results.xlsx](mall-campus-test-results.xlsx) · [mall-campus-test-cases.md](mall-campus-test-cases.md)

> [!NOTE]
> Results below come from automated checks, live browser runs, and sample builds. Software checks confirm map logic; physical building safety still requires on-site inspection.

---

## Overall System Check Results

| Check | Coverage | Result | Status |
|---|---|---|---|
| **Auto System Checks** | All `8` test files (`Civic Center`, `Mall`, `Campus`, scans, UI) | **113 passed, 0 failed** | Pass |
| **App Error & Package Check** | Type check, website build & hosting test | **0 errors**; **4/4** web checks passed | Pass |
| **Speed Check** | `500`-point route search & floor image scan | Routes **~2.7 ms**; image scan **~17.6 ms** | Pass |
| **Live Browser Test** | Visitor controls, closures, QR posters & phone view | All flows worked; **0** crashes | Pass |

---

## 1. Shortest vs. Step-Free Path Rules (`TC-RT`)

| Test ID | Test Title | Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| `TC-RT-01` | Outdoor Steps vs. Ramp | Parking → Main Entrance | Shortest uses steps; Accessible uses `1:12` ramp | Shortest **`14 m`**; Accessible **`37 m`** | Pass |
| `TC-RT-02` | Indoor Steps vs. Ramp | Entrance → `1F` Elevator | Shortest uses lobby steps; Accessible uses indoor ramp | Shortest **`33 m`**; Accessible **`46 m`** | Pass |
| `TC-RT-03` | Stairs vs. Elevator Up | Main Entrance → Public Library (`2F`) | Shortest uses stairs; Accessible uses ramp + lift | **`63 m`** vs. **`91.5 m`**; Lift **`24 m`**; Stairs **`17 m`** | Pass |
| `TC-RT-04` | Same Spot Selected (`0 m`) | Main Entrance → Main Entrance | Returns `0 m` and arrival message | **`0 m`**, `"You are already at main entrance."` | Pass |
| `TC-RT-05` | Missing Start / End | Blank start → Library | Asks visitor to pick both points cleanly | Showed `"Choose a starting point..."` | Pass |
| `TC-RT-06` | Locked / Staff-Only Room | Main Entrance → Records Room | Reports no public path available | Properly returned no route | Pass |
| `TC-RT-07` | No Shortcuts Through Rooms | Hallway A → Hallway B past a room | Stays in hallways; never cuts through private rooms | Routed around via public hallway | Pass |
| `TC-RT-08` | Tied Routes & Zero Gaps | Two equal `5 m` routes; `0 m` doorway | Picks consistent tie route and accepts `0 m` link | Returned consistent **`5 m`** and **`0 m`** | Pass |
| `TC-RT-09` | Block Broken Maps / Wall Cuts | Negative lengths or glass-wall shortcuts | Rejects broken distances and wall crossings | Bad data & glass-wall cuts blocked | Pass |
| `TC-RT-10` | Double-Check All Pairs | All `48` spots & `22 × 22` pairs | Matches independent math check `100%` | **`100%`** match in both modes | Pass |

---

## 2. Built-In Buildings (`TC-BP`)

| Test ID | Test Title | Scope | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| `TC-BP-01` | Civic Center Layout | `3` floors (`48` points, `50` paths) | `2F`/`3F` CRs align; labels match meters | Exact `3`-floor layout & meter labels | Pass |
| `TC-BP-02` | Civic Doorway Entries | All `10` rooms & `22` spots | Enters real doors only; no U-turn loops | All `10` doors clean (Shop **`13.5 m`**) | Pass |
| `TC-BP-03` | Shopping Mall (`?est=mall`) | Plaza → Cinema; PWD Bay → Food Hall | Accessible uses ramps & lifts (never stairs) | **`74.5 m`** / **`88.5 m`**; **`141.5 m`** / **`150 m`** | Pass |
| `TC-BP-04` | Mall Atrium & Stalls | All `88` mall spots (`219` points) | Avoids open atrium void, kiosks & escalators | Zero void/stall hits across `88 × 88` pairs | Pass |
| `TC-BP-05` | Multi-Building Campus | Parking → `B1-304`; Registrar → Principal; Roof | Uses ramps, promenade & both building lifts | All routes exact (**`80.45 m`**–**`193.35 m`**) | Pass |
| `TC-BP-06` | Campus Rooms & Closed Roof | `48` campus spots (`4` floors) | Counter via Dining Hall; B2 ends at `3F` | All rules & `48 × 48` pairs passed | Pass |
| `TC-BP-07` | Venue Links & Delete/Restore | `?est=mall`, `?est=campus`, Delete/Restore | Direct links open right building; restore works | Synced cleanly live & in tests | Pass |

---

## 3. Out-of-Service Elevators & Ramps (`TC-CL`)

| Test ID | Test Title | Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| `TC-CL-01` | Civic Lift Closed | Close `1F ↔ 2F` elevator | Shows notice; Accessible stops; stairs stay **`63 m`** | Notice shown; Accessible **Unavailable** | Pass |
| `TC-CL-02` | Mall Scenic Lift Detour | Close Scenic Lift (`1F–2F`) | Step-free users detour via East Lift | Detoured cleanly at **`119.5 m`** | Pass |
| `TC-CL-03` | Campus B1 vs. B2 Lift Names | Close `B1 Elevator` (`1F ↔ 2F`) | Separates B1 vs. B2 lifts; B2 keeps working | `B1-304` blocked; B2 Lab stayed **`88.8 m`** | Pass |
| `TC-CL-04` | Reopen All Lifts | Click **Reopen all** | Clears warning and restores step-free route | Notice cleared; route returned to **`91.5 m`** | Pass |

---

## 4. Visitor Screen, QR Posters & Mobile (`TC-UI`)

| Test ID | Test Title | User Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| `TC-UI-01` | App Name & Dynamic Title | Load Civic Center or custom venue | Shows **Project AKAY** + chosen venue title | Matched built-in, custom & blank names | Pass |
| `TC-UI-02` | Search Room Menu | Type, arrow-key, clear, bad spot ID | Filters smoothly; resets missing spots safely | Safe `"Choose a location"` fallback | Pass |
| `TC-UI-03` | Swap Start & End | Click **Swap** twice | Flips and restores endpoints cleanly | **`63 m`** / **`91.5 m`** both ways | Pass |
| `TC-UI-04` | Step-by-Step Guide | Click **Start step-by-step**, press **Next** | Switches floor automatically at elevators | `1F → 2F` & `1F → 3F` merged cleanly | Pass |
| `TC-UI-05` | Labels, Zoom & Pin Gaps | Toggle **Labels** & **Zoom** buttons | Zooms smoothly; nearby pin labels never clash | Labels shifted & zoom states clean | Pass |
| `TC-UI-06` | Printable QR Posters | Open **Start-point QR codes** | Excludes private/unconnected rooms | Civic **21**, Mall **88**, Campus **48** QR codes | Pass |
| `TC-UI-07` | Phone Screen Fit | Shrink screen to **`390 × 844`** | Text, route cards & map stay easy to use | Clean mobile view & accessibility markup | Pass |

---

## 5. Staff Map Builder & Scanners (`TC-ST`)

| Test ID | Test Title | Staff Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| `TC-ST-01` | 4-Step Setup & Draft Delete | Click **+ New**, test locks, **Delete** | Locks next stage until current is ready | Gated stages & deleted draft cleanly | Pass |
| `TC-ST-02` | Image Type & Size Limit | Check PNG/JPG/WebP vs. PDF or >12 MB | Only supported images `≤ 12 MB` allowed | Checked in code (*not uploaded live*) | Not Run (Code Checked) |
| `TC-ST-03` | Built-In Hallway Scan | Scan L-corridors & blank/solid sheets | Follows corners; avoids guessing blank walls | `5/5` auto-scan tests passed | Pass |
| `TC-ST-04` | AI Access Code & Consent | Try AI scan missing consent/code or too fast | Blocks unapproved scans before sending | Privacy, staff code & cooldown passed | Pass |
| `TC-ST-05` | Safe AI Failure Messages | Simulate timeout or messy AI answer | Shows clear error without leaking keys | Safe errors shown; zero bad drafts saved | Pass |
| `TC-ST-06` | Block Flawed AI Shortcuts | Feed AI lines crossing walls or rooms | Ignores AI guesses; blocks wall/room cuts | `12/16` flawed AI lines safely blocked | Pass |
| `TC-ST-07` | Manual Drawing & Hidden Drafts | Draw links, test thin walls, toggle view | Stops wall cuts & room shortcuts | All manual rule checks passed | Pass |
| `TC-ST-08` | Meter Scale Calibration | Set 2-point ruler; omit one floor scale | Converts pixels accurately; blocks missing scale | Exact meters & missing-scale block verified | Pass |
| `TC-ST-09` | Multi-Floor Link & Review Lock | Link lifts; try marking stairs accessible | Stairs stay non-accessible; needs full review | All publish safety locks passed | Pass |
| `TC-ST-10` | Draft Saving & Backup File | Save draft & check **Download backup** | Saves locally & downloads backup file | Draft & backup download verified | Pass |

---

## 6. Verification View, Speed & Build (`TC-RS`)

| Test ID | Test Title | Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| `TC-RS-01` | Map Totals & Table | Open **Research view** on Civic Center | Shows `48` points, `50` paths, `3` floors & routes | Rendered totals & comparison table cleanly | Pass |
| `TC-RS-02` | Step Animation | Click **Next step** & **Reset playback** | Steps in meter order (`0 → 2.5 → 3 m`) | Exact step animation & clean reset | Pass |
| `TC-RS-03` | `14` Built-In Scenarios | Click **Run tests** | Passes all `14` reference tests + export | Displayed `"14 of 14 scenarios passed"` | Pass |
| `TC-RS-04` | Large-Map Speed | Benchmark `500` points & image scan | Finishes in milliseconds | Routes **2.729 ms**; scan **17.562 ms** | Pass |
| `TC-RS-05` | Website Build & Host | Run build & hosting checks | Clean bundle; `/api/` stays non-HTML | Zero build errors; **4/4** hosting checks | Pass |

---

## 7. Skipped in Live Clicking (Verified Automatically Instead)

1. **Live Google AI Key Call:** Not sent to live paid servers; tested safely with mock responses and real sample plans.
2. **Manual Mouse Image Upload / Drawing:** Checked by automated image, scale, and wall rules instead of manual mouse clicks.
3. **Physical Phones & Screen-Reader Audio:** Checked at `390 × 844` mobile screen size, not on physical phones or voice-reader apps.
