# Presenter Script & Mastery Notes — Project AKAY Final Research Defense

**Title:** Accessibility-Aware Indoor Facility Finder System Using Dijkstra’s Algorithm  
**Team:** **RE-ITERATED** — Julce Lian Canlas, Dale Cyrus Edroslan, Gian Karlo Reguindin  
**Adviser / Panelist:** Dr. Rodelia Sansano  
**Total Pacing:** **15 min 30 sec** (under the **17-minute** limit; ~90-second safety margin)  
**Canva Presenter View:** [Edit / Present in Canva](https://www.canva.com/d/E-pksotYo-0fU9B) (all 13 slides already include these notes in Speaker Notes!)

> **Panel Reminder (Dr. Rodelia Sansano's Defense Rules):**  
> **NO SCRIPTS DURING THE ACTUAL DEFENSE.** Do NOT read from paper, phones, or screens, and do NOT recite memorized paragraphs robotically. Use the **Walkthrough Script** below strictly to rehearse and internalize the logical flow, then rely only on the **3-Second Glance Anchors** during your delivery—especially since Dr. Rodelia picks who speaks per section at random.

---

## Slide 1 — Title Slide (`0:00 – 0:45` | `45 sec`)
- **3-Second Glance Anchors:** Greet Dr. Rodelia Sansano • Team RE-ITERATED (Canlas, Edroslan, Reguindin) • Project AKAY • Dual-route comparison (Shortest vs. BP 344 Accessible)
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "Good afternoon, Dr. Rodelia Sansano, and welcome to our final oral defense. We are Team RE-ITERATED—Julce Lian Canlas, Dale Cyrus Edroslan, and Gian Karlo Reguindin—from the Bachelor of Science in Computer Science program. Today, we present our research titled *Accessibility-Aware Indoor Facility Finder System Using Dijkstra’s Algorithm*, implemented in our prototype called **Project AKAY**. Our system addresses a practical everyday challenge: helping visitors and persons with mobility limitations navigate large, unfamiliar indoor spaces by computing both the standard shortest path and a BP 344-compliant accessible route side by side."

---

## Slide 2 — 1.1 Background of the Study (`0:45 – 2:00` | `1 min 15 sec`)
- **3-Second Glance Anchors:** Indoor complexity + GPS fails (*Naser et al., 2023*) • BP 344 mandate • 2 silos (distance-only Dijkstra vs. single-group accessible) • Core problem = balance distance & accessibility side by side
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "Navigating unfamiliar multi-story buildings like malls or large campuses often leads to confusion, extra walking, and backtracking—especially because satellite GPS loses accuracy indoors due to structural interference, as shown by Naser et al. (2023), while static directory maps do not account for mobility barriers. Under Philippine law, **Batas Pambansa Blg. 344** requires public buildings to install ramps and elevators, yet existing digital wayfinding solutions fall into two separate silos: standard Dijkstra pathfinders compute only the shortest distance and can still direct users up stairs, while specialized accessible systems focus on a single disability group without giving general users a side-by-side comparison. Our study closes this gap by modeling indoor buildings as weighted graphs so Dijkstra’s algorithm computes both the standard shortest route and a BP 344-aligned accessible route—and clearly alerts the user when no accessible path exists."
- **Transition:** *"To formalize what our system sets out to solve, here are our exact study objectives."*

---

## Slide 3 — 1.2 Objectives of the Study (`2:00 – 3:00` | `1 min 00 sec`)
- **3-Second Glance Anchors:** General Objective (efficiency + accessibility) • SOP 1 (user challenges & needs) • SOP 2 (nodes, weighted edges, stairs/ramps/lifts) • SOP 3 (accuracy, generation time, unreachable alert)
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "Our General Objective is to develop an Accessibility-Aware Indoor Facility Finder using Dijkstra’s Algorithm that provides both efficient and accessible indoor routes tailored to distance and the user’s mobility requirements. To achieve this, we anchored the study on three specific objectives—displayed verbatim here from Section 1.2:  
  First, we identify the real navigation challenges and needs of persons with mobility limitations inside unfamiliar indoor buildings.  
  Second, we determine the exact variables needed to represent indoor locations as nodes and pathways as weighted connections incorporating mobility features such as elevators, ramps, and stairs.  
  Third, we assess the system’s ability to produce efficient and accessible routes—or detect when no satisfactory route exists—measured objectively by route accuracy and route generation time in milliseconds."
- **Transition:** *"Next, let us examine how prior literature frames this problem and defines our research gap."*

---

## Slide 4 — 1.3 Review of Related Studies (`3:00 – 4:15` | `1 min 15 sec`)
- **3-Second Glance Anchors:** Theme 1 (Kunhoth/Jamshidi/Khan complexity + Naser GPS fails) • Theme 2 (Samah/Salleh Dijkstra works + Fernando distance-only bias) • Theme 3 (Park/Prandi/Lüders/Ugalde single-group accessible routing) • Gap = Unified comparison + unreachable alerts
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "We synthesized related literature across three thematic areas:  
  First, **Indoor Complexity and GPS Limits**: Kunhoth et al. (2020), Jamshidi et al. (2020), and Khan et al. (2022) show that multi-floor buildings demand specialized spatial modeling, while Naser et al. (2023) confirm outdoor GPS fails indoors due to signal interference.  
  Second, **Dijkstra Shortest-Path Modeling**: Samah et al. (2020) at KLIA2 Airport and Salleh and Abdulrahim (2023) in a university library proved Dijkstra reliably computes shortest indoor paths—yet Fernando et al. (2021) noted distance remains the dominant criterion, overlooking barriers.  
  Third, **Barrier-Free Routing**: Park et al. (2020), Prandi et al. (2021), Lüders et al. (2022), and Ugalde et al. (2022) built accessible rerouting around stairs or broken ramps, but only for a single target group.  
  This reveals our **explicit research gap**: none of the reviewed studies unify both shortest-path efficiency and BP 344 accessibility in one system that lets any user compare both routes side by side and warns clearly if no accessible route exists."
- **Transition:** *"That brings us to the theoretical pillars and beneficiaries of our study."*

---

## Slide 5 — 1.4.1 Theoretical Framework & 1.5 Significance (`4:15 – 5:15` | `1 min 00 sec`)
- **3-Second Glance Anchors:** Keep high-level & concise! Graph Theory ($V, E$, meter weights, Dijkstra) • Universal Design (Equitable Use, Flexibility, Low Effort) • BP 344 IRR Rule II Sec. 1.3.4 • 5 Beneficiaries
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "At a high level, our study is anchored on three pillars:  
  First, **Graph Theory** (West, 2001) models rooms, intersections, and entrances as Nodes and walkable links as meter-weighted Edges, enabling Dijkstra’s Algorithm (1959) to compute minimum-distance paths after pruning unsuitable stair edges.  
  Second, **Universal Design** (Connell et al., 1997) guides Equitable Use for all mobility levels, Flexibility in Use through dual-route selection, and Low Physical Effort by minimizing travel without barriers.  
  Third, **Batas Pambansa Blg. 344** (IRR Rule II, Section 1.3.4) sets the statutory dimensions for 1:12 ramps, elevators, and turning spaces.  
  Directly, this benefits: **Persons with Mobility Limitations** for independent stair-free navigation; general **Visitors** for fast room finding; **Facility Admin and Staff** for visitor guidance and closure updates; and both **current and future Researchers** with a validated indoor graph model."
- **Transition:** *"To see how these theories translate into software execution, here is our Conceptual Framework."*

---

## Slide 6 — 1.4.2 Conceptual Framework: IPO Model (`5:15 – 6:15` | `1 min 00 sec`)
- **3-Second Glance Anchors:** Trace left to right — INPUT (BP 344 plans, V/E meter weights + tags, start/end + closures) $\rightarrow$ PROCESS (Weighted graph $G=(V,E)$, Dual Dijkstra, 4-pt validation + ms timing) $\rightarrow$ OUTPUT (Shortest vs. Accessible routes, map + steps, unreachable warning, 100% accuracy, 0.23–0.24 ms)
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "Our operational workflow follows the Input–Process–Output model shown here from left to right.  
  In the **Input** stage, the system takes BP 344-aligned floor plans for our 3-storey Mall and 4-storey Campus, encodes locations as nodes and walkable corridors as meter-weighted edges tagged with stairs, ramps, or elevators, and accepts the user’s start point, destination, route preference, and any active service closures.  
  In the **Process** stage, it builds the weighted graph $G = (V, E)$ at a `20 px/m` metric scale and runs Dijkstra’s algorithm in two modes: Standard Mode considers all open edges, while Accessibility-Aware Mode removes stair, step, and escalator edges prior to shortest-path relaxation so it routes strictly via ramps and elevators. Simultaneously, we log checklist accuracy and execution time in milliseconds.  
  In the **Output** stage, the system renders the highlighted map path alongside step-by-step written directions, lets users compare both routes—or displays a clear unreachable warning—achieving **100% accuracy in 0.23 to 0.24 milliseconds**."
- **Transition:** *"Now let us move to our core focus: Methodology and Results."*

---

## Slide 7 — 2.1–2.2 Methodology: Design, Locale & Architecture (`6:15 – 8:00` | `1 min 45 sec`) **[CORE FOCUS]**
- **3-Second Glance Anchors:** Developmental + Quantitative Design • Mall (`72×48 m`, 3F, 88 dest, 131N/141E, 3 lifts) vs. Campus (`72×40 m`, 4F, 48 dest, 104N/110E, 3.50 m promenade) • 40 Scenarios (20+20) • SOP 2 variables $G=(V,E,w,a)$ • Pre-relaxation stair pruning
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "We adopted a Developmental Research Design with a Quantitative Assessment component: first building the facility finder around the IPO model and BP 344 dimensions, then evaluating it via an online survey ($n = 294$), 40 controlled routing trials, and a system evaluation ($n = 300$).  
  For our locale, we designed two contrasting simulated BP 344 environments so we could test same-floor paths, multi-floor transfers, detours, and closures under exact known ground-truth geometry:  
  First, a **3-storey Regional Commercial Mall** measuring `72.0 × 48.0 m`, with `88` destinations, `131` mapped nodes, and `141` meter-weighted edges—featuring 1:12 ramps, escalators, fire stairs, a 2F skybridge, stacked PWD restrooms with `1.50 m` turning circles, and three elevators (Scenic, West, and East).  
  Second, a **4-storey Multi-Building Campus** measuring `72.0 × 40.0 m`, with `48` destinations, `104` nodes, and `110` edges—linking a 4-floor West Building (including an accessible rooftop garden) and a 3-floor East Building (with closed 4F roof slab) across a `3.50 m` accessible promenade.  
  Addressing Specific Problem 2, each layout is encoded as $G = (V, E, w, a)$, where Nodes $V$ represent rooms and landings, Edges $E$ carry exact metric weights $w$ in meters at `20 px/m`, and accessibility tags $a$ flag stairs, steps, escalators, ramps, lifts, and active closures. In Accessibility-Aware Mode, stair, step, and escalator edges are filtered out before Dijkstra relaxation, guaranteeing a stair-free shortest path or an explicit unreachable warning."
- **Transition:** *"Next, let us examine our instruments, trial matrix, and statistical treatment."*

---

## Slide 8 — 2.3–2.7 Methodology: Instruments, Data & Statistics (`8:00 – 9:30` | `1 min 30 sec`) **[CORE FOCUS]**
- **3-Second Glance Anchors:** Survey ($n=294$, 5-pt Likert) • Evaluation ($n=300$, BP 344 + 4-pt scale) • Technical Matrix (40 cases: 11 same-floor, 29 multi-floor, 8 closures) • 4-pt Validation Checklist • 31-run median after 10 warm-ups • Stats (Freq/%, WM, Accuracy %, Mean & SD)
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "To evaluate both user needs and algorithmic performance rigorously, we used four instruments:  
  First, an online survey questionnaire ($n = 294$ adults aged 18+) using checklists and 5-point Likert scales to measure challenge frequency and proposed feature importance.  
  Second, a system evaluation form ($n = 300$) checking six BP 344 criteria (1,800 total ratings) alongside a 4-point effectiveness scale covering route accuracy, accessibility compliance, and usability.  
  Third, our Test Scenario Matrix comprising 40 controlled cases—20 in the Campus and 20 in the Mall: 11 same-floor cases (27.5%), 29 multi-floor cases (72.5%), and 8 service closure cases (20.0%, where elevators, escalators, or stairs are closed). Every scenario was verified against a 4-point Route Validation Checklist confirming start-to-end connectivity, complete stair avoidance, ramp/lift detours, and floor-plan ground-truth agreement.  
  Fourth, embedded timing scripts recorded each scenario’s median generation time in milliseconds across 31 runs after 10 warm-up runs to eliminate JIT cold-start noise.  
  Statistically, we applied Frequency and Percentage for profiles and graph variables, Weighted Mean for Likert ratings, Accuracy Rate (%) over 40 trials, and Arithmetic Mean and Standard Deviation for distance trade-offs and generation speed."
- **Transition:** *"With the methodology established, let us now present our key findings, starting with Specific Objective 1."*

---

## Slide 9 — 3.1 Results (SOP 1): Challenges & User Needs (`9:30 – 11:00` | `1 min 30 sec`) **[CORE FOCUS]**
- **3-Second Glance Anchors:** $n=294$ • 66.3% weekly visits • Malls (81.6%) & Schools (56.8%) validate locales • 85% ask staff vs. 25.5% apps • Difficulties: Distance 82.7%, Floor changes 76.9%, Stairs 51.0% (lifts 3.1%, ramps 2.7%) • Challenges WM = 3.52 Often (Reverse 3.70, Inaccessible 3.67) • Features WM = 4.08 Very Imp (4.40 preference-unmet alert, 4.36 search, 4.08 compare)
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "Turning to our results for Specific Problem 1 ($n = 294$):  
  First, **66.3%** of respondents visit unfamiliar indoor buildings at least once a week, with Shopping Malls (**81.6%**) and Schools (**56.8%**) ranking among the top venues—directly validating our two simulated test environments. Yet **85.0%** still rely on asking staff and **52.7%** wander by trial and error, while only **25.5%** use a digital navigation app.  
  Second, **88.8%** experienced mobility-related difficulties—led by walking long distances (**82.7%**), moving between floors (**76.9%**), and using stairs (**51.0%**). Notice that difficulty using elevators (**3.1%**) and ramps (**2.7%**) was minimal, confirming that ramps and lifts are the solutions users need to reach.  
  Third, in Table 6, indoor challenges occur **Often** with an overall Weighted Mean of **3.52**—topped by reversing direction (**3.70**) and turning back because a route was inaccessible (**3.67**). Backtracking due to blocked paths outranked simply locating ramps (3.22) or elevators (3.36).  
  Fourth, all proposed features in Table 7 scored **Very Important** (overall WM = **4.08**), led by receiving a clear alert when preferences cannot be met (**4.40**), searching by room or facility name (**4.36**), clear unavailable-route alerts (**4.32**), and comparing shortest versus accessible routes (**4.08**)."
- **Transition:** *"Next, let us see how user priorities validate our graph model and how the system performed in the 40 technical trials."*

---

## Slide 10 — 3.1 Results (SOP 2 & 3): Priorities & Technical Trials (`11:00 – 12:45` | `1 min 45 sec`) **[CORE FOCUS]**
- **3-Second Glance Anchors:** SOP 2 (71.8% min dist, 70.1% elevator, 42.9% no stairs, 82.3% map+steps, 0% BP 344 Non-Compliant) • SOP 3 Accuracy 100% (40/40, 8/8 closures) • Trade-off: 60% longer (`+18.22 m` / `+20.0%`, max `+45.0 m` in `M-04`) vs. 40% same • Speed: `0.24 ms` std vs. `0.23 ms` acc (zero filtering overhead)
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "For Specific Problem 2 (Tables 8 to 11), respondents prioritized minimizing walking distance (**71.8%**), using an elevator between floors (**70.1%**), and avoiding stairs (**42.9%**) —which directly validates modeling meter distances as edge weights and stairs, ramps, and lifts as edge attributes. Moreover, **82.3%** preferred seeing both a highlighted map and written step-by-step directions, and across 1,800 BP 344 ratings, zero items (**0.0%**) were rated Non-Compliant (50.3% Fully, 49.7% Partially Compliant).  
  For Specific Problem 3’s technical trials (Tables 12 to 16), the system achieved **100% route validation accuracy**—40 out of 40 test cases across both the Mall and Campus, including all 8 service-closure reroutes.  
  Comparing distances highlights the key real-world trade-off: while **40%** (16/40) of cases shared the same route, in **60%** (24/40) the accessible route required a longer detour—averaging **`+18.22 m` (`+20.0%`) longer** (`+20.98 m` on Campus due to cross-wing ramps, and `+14.35 m` in the Mall, peaking at `+45.0 m` in closure case `M-04`). This proves why presenting both routes side by side matters.  
  Finally, in Table 16, mean generation time was **`0.24 ms`** for standard routes and **`0.23 ms`** for accessible routes (worst case `1.06 ms` in `M-04`). Removing stair edges added zero runtime penalty, enabling instant dual-route computation."
- **Transition:** *"Next, let us review the 300-respondent system evaluation and demonstrate these exact comparisons live."*

---

## Slide 11 — 3.1 System Evaluation & Live System Demo (`12:45 – 14:45` | `2 min 00 sec`) **[CORE FOCUS + LIVE DEMO]**
- **3-Second Glance Anchors:** $n=300$ Evaluation (Accuracy 3.36, Accessibility 3.25, Usability 3.21, Overall **3.27 Very Effective**; 95.3% solved mobility needs) • Explain 3.15 perceived speed vs. 0.24 ms algo (SVG rendering vs. Dijkstra) • LIVE DEMO (`http://localhost:5173/`): (1) Campus cross-wing (`?est=campus`), (2) Mall `M-04` Scenic Lift closure (`?est=mall`), (3) Unreachable guardrail
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "Supporting our technical trials, 300 respondents evaluated the system (Tables 17 to 20), giving an overall Weighted Mean of **3.27 (Very Effective)**: led by **Route Accuracy at 3.36** (same-floor 3.41, connectivity 3.35, multi-floor 3.32), **Accessibility Compliance at 3.25** (avoiding stairs 3.28, clear warning 3.26, elevators 3.25, ramps 3.20), and **Usability at 3.21** (with 95.3% agreeing it solves mobility navigation challenges at 3.26). Notice that perceived speed scored lowest at 3.15 despite our 0.24 ms algorithm speed—showing that any user-perceived latency comes from initial browser map rendering rather than Dijkstra’s computation."

- **Live Demo Narration Script (~75 Seconds at `http://localhost:5173/`):**
  1. **Campus (`?est=campus`):** *"Here in our Campus map, watch how the baseline Standard Shortest route directs us across entrance steps and internal stairs from Building 1 to Building 2. Switching to Accessibility-Aware mode prunes all steps and guides us along the 1:12 concrete ramp, 3.50-meter promenade, and elevator."*
  2. **Mall Closure `M-04` (`?est=mall`):** *"Now in the Mall, simulating Case M-04: when staff mark the Scenic Glass Elevator closed for maintenance, the system dynamically detours away from escalators to the East Service Lift (`+45.0 m` detour) in under `1.06 ms`."*
  3. **Unreachable Guardrail:** *"Finally, if all accessible lifts to an upper floor are closed, the system refuses to route via stairs and shows a clear unreachable-route warning."*
- **Transition:** *"Returning to the deck, let us wrap up with Chapter 4."*

---

## Slide 12 — Chapter 4: Summary, Conclusions & Recommendations (`14:45 – 15:30` | `45 sec`)
- **3-Second Glance Anchors:** Summary (SOP 1 WM 3.52/4.08 • SOP 2 131N/141E Mall & 104N/110E Campus • SOP 3 100% accuracy, 0.23–0.24 ms, +18.22 m detour, 3.27 rating) • 3 Conclusions (Dual-mode needed, Zero overhead, UI vs. algo) • 3 Recommendations (UI ramp/render cues, slope/width/surface/rest weights, BP 344 audits & PWD field testing)
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "To summarize our findings across all three objectives: respondents face indoor barriers Often (WM 3.52) and strongly value clear mismatch warnings (4.40) and dual-route comparison (4.08); our meter-weighted graph models match user priorities (71.8% distance, 70.1% elevators, 82.3% map plus written steps); and across 40 trials the system achieved 100% accuracy in 0.23 to 0.24 milliseconds while earning a 3.27 Very Effective evaluation.  
  From this, we conclude three things: first, because 60% of accessible paths add an average +18.22 m detour while 40% match the shortest route, dual-mode side-by-side routing is essential; second, pre-Dijkstra stair pruning guarantees 100% stair-free accuracy with zero runtime overhead; and third, lower ratings on perceived speed (3.15) and ramp cues (3.20) reflect UI rendering rather than the routing engine.  
  Accordingly, we recommend upgrading visual ramp cues and SVG render speed, adding multi-criteria edge weights (slope grade, width, surface evenness, and rest stops), and conducting certified BP 344 architectural audits plus real-building field trials with older adults and persons with disabilities."
- **Transition:** *"That concludes our formal presentation."*

---

## Slide 13 — Thank You & Q&A (`15:30` | End of Presentation)
- **3-Second Glance Anchors:** Thank Dr. Rodelia Sansano • Open floor for Q&A • Keep live prototype tab ready at `http://localhost:5173/`
- **Conversational Walkthrough (For Rehearsal & Mastery):**  
  "Thank you very much for listening, Dr. Rodelia Sansano. We are Team RE-ITERATED, and we are now ready for your questions, feedback, and any deeper demonstration of our methodology, routing trials, or live system."
