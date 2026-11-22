# Revised Chapter 3 — Presentation, Analysis, and Interpretation of Data

> **Notes on scope and data integrity:**
> - All survey frequencies, percentages, and weighted means (`Tables 1–11`, `Tables 17–22`) match the original manuscript verbatim; only decimal formatting, row order (`Table 5`), sample-size labels (`n = 294` vs. `n = 300`), and clarifying table notes were added.
> - `Table 14` and the distance summary under `Table 15` (and Section `3.2`) were reconciled against the 40 verified test cases in `docs/mall-campus-test-cases.md`, `docs/mall-campus-test-cases.docx`, and `docs/mall-campus-test-results.xlsx`, where `C-20` (*B2 Steps Closed*) has a shortest route of `83.5 m` (rather than `68.5 m`, which belonged to `C-15`). Verify that Appendix D reflects `C-20 = 83.5 m` before pasting into the final manuscript.
> - Citations used below are restricted exclusively to sources already present in the paper’s **References** list.

---

## Aligned List of Tables (Chapter 3)

| Table No. | Table Title |
|---|---|
| Table 1 | Age Group of the Respondents |
| Table 2 | Frequency of Respondents Visiting Unfamiliar Indoor Establishments |
| Table 3 | Indoor Establishments Visited by Respondents in the Past Six Months |
| Table 4 | How the Respondents Usually Find Their Destination |
| Table 5 | Mobility-Related Difficulties Experienced by the Respondents |
| Table 6 | Frequency of Indoor Navigation Challenges |
| Table 7 | Importance of the Proposed Features |
| Table 8 | Conditions an Indoor Facility Finder Should Prioritize |
| Table 9 | Preferred Route When Several Routes Are Available |
| Table 10 | Preferred Way of Displaying Directions |
| Table 11 | BP 344 Compliance of the Floor Plan Data and Pathfinding |
| Table 12 | Results of the Route Validation Checklist |
| Table 13 | Test Cases by Type |
| Table 14 | Mean Distance of the Shortest and Accessible Routes |
| Table 15 | Comparison of the Accessible Route and the Shortest Route |
| Table 16 | Route Generation Time of the System (ms) |
| Table 17 | Evaluation of the Route Accuracy of the System |
| Table 18 | Evaluation of Compliance with Accessibility Needs |
| Table 19 | Evaluation of Usability and Overall Effectiveness |
| Table 20 | Summary of the Evaluation of the System |
| Table 21 | Rating Scale for the Survey Questionnaire |
| Table 22 | Rating Scale for the Evaluation of the System |

---

# Chapter 3
## PRESENTATION, ANALYSIS AND INTERPRETATION OF DATA

### 3.1 Data Analysis and Presentation

This section presents the profile of the respondents and the data on the challenges and needs of persons navigating unfamiliar indoor establishments, answering Specific Problem 1 of the study. Data for Tables 1 to 10 were collected through the online needs-assessment survey (n = 294), which was open to respondents with or without mobility limitations because the standard shortest-route feature of the system is designed for all building visitors.

---

**Table 1. Age Group of the Respondents**

| Age Group | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| 15 to 24 years old | 177 | 60.2 |
| 25 to 34 years old | 56 | 19.0 |
| 35 to 44 years old | 39 | 13.3 |
| 45 to 54 years old | 4 | 1.4 |
| 55 to 64 years old | 13 | 4.4 |
| 65 years old or above | 5 | 1.7 |
| **Total** | **294** | **100.0** |

*Note. "15 to 24 years old" reflects the predefined age bracket in the survey instrument; all participating respondents were 18 years old and above.*

Table 1 presents the age distribution of the survey respondents. Most respondents belonged to the 15 to 24 age bracket (60.2%), followed by 25 to 34 (19.0%) and 35 to 44 (13.3%), whereas only 7.5% were aged 45 and above. Because the questionnaire was distributed online through group chats and digital communities, the sample predominantly represents younger, digitally active adults rather than older adults who are more likely to experience age-related mobility limitations. This implies that while the findings reliably capture general visitor wayfinding needs, respondent feedback alone cannot define every accessibility requirement for older or mobility-impaired users, aligning with the sampling limitation noted in Chapter 1. In application, the system’s accessibility rules are anchored not only on survey responses but also on statutory Batas Pambansa Blg. 344 (BP 344) dimensions (National Council on Disability Affairs [NCDA], 2024) and Universal Design principles (Connell et al., 1997) so that older adults and persons with mobility limitations remain accommodated; future deployment studies should also purposively sample older adults and wheelchair users.

---

**Table 2. Frequency of Respondents Visiting Unfamiliar Indoor Establishments**

| Frequency of Visits | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| 3 or more times a week | 159 | 54.1 |
| 1 to 2 times a week | 36 | 12.2 |
| 1 to 3 times a month | 39 | 13.3 |
| Less than once a month | 37 | 12.6 |
| Not visited in the past six months | 23 | 7.8 |
| **Total** | **294** | **100.0** |

Table 2 shows how often the respondents visited unfamiliar indoor establishments. More than half (54.1%) visited unfamiliar buildings three or more times a week, and 66.3% did so at least once a week. Only 7.8% had not visited an unfamiliar indoor establishment in the past six months, meaning 92.2% encountered unfamiliar indoor layouts during that period. The implication for the study is that navigating unfamiliar interior environments is a routine, recurring challenge rather than a rare event, supporting prior observations on the everyday complexity of indoor wayfinding (Jamshidi et al., 2020; Kunhoth et al., 2020). In application, this high visit frequency justifies building a reusable indoor facility finder that requires no prior familiarity with a building’s floor plan, allowing first-time visitors to select a start point and destination immediately upon entering a multi-floor venue.

---

**Table 3. Indoor Establishments Visited by Respondents in the Past Six Months**

| Establishment | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| Shopping malls | 240 | 81.6 |
| Government offices | 204 | 69.4 |
| Commercial buildings | 184 | 62.6 |
| Schools | 167 | 56.8 |
| Hospitals | 122 | 41.5 |
| Transport terminals | 91 | 31.0 |
| Hotels | 89 | 30.3 |
| Residential buildings | 72 | 24.5 |
| Other indoor establishments | 48 | 16.3 |
| None of the above | 8 | 2.7 |

*Note. Multiple responses were allowed; percentages are based on n = 294 respondents and do not sum to 100.0%.*

Table 3 shows that the four most visited establishment types were shopping malls (81.6%), government offices (69.4%), commercial buildings (62.6%), and schools (56.8%), followed by hospitals (41.5%). These venues are large public structures with multiple floors, numerous rooms, and mixed vertical connectors such as stairs, ramps, and elevators, where navigation difficulties and mobility barriers frequently arise. This implies that indoor wayfinding gaps affect high-traffic public facilities covered by BP 344 accessibility mandates (NCDA, 1983). In application, choosing a commercial mall and a multi-building school campus as the study’s two simulated environments directly reflects two of the top four venues visited by respondents; moreover, because the system models any floor plan as a weighted graph, administrators of other frequently visited facilities—such as government offices and hospitals—can apply the same framework by encoding and verifying their own floor plans.

---

**Table 4. How the Respondents Usually Find Their Destination**

| Method | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| Ask staff or security personnel | 250 | 85.0 |
| Follow signs or directory boards | 247 | 84.0 |
| Explore the building until the destination is found | 155 | 52.7 |
| Ask a companion or another visitor | 129 | 43.9 |
| Use printed or posted maps | 120 | 40.8 |
| Use a digital map or navigation application | 75 | 25.5 |
| No usual method | 6 | 2.0 |

*Note. Multiple responses were allowed; percentages are based on n = 294 respondents and do not sum to 100.0%.*

Table 4 indicates that respondents predominantly rely on human assistance and static visual aids, with 85.0% asking staff or security personnel and 84.0% following signs or directory boards. More than half (52.7%) explore the building by trial and error until they locate their destination, whereas only 25.5% use a digital map or navigation application. This implies that digital indoor routing remains underutilized and that conventional aids—which provide general directions without filtering for physical barriers (Prandi et al., 2021)—leave visitors dependent on staff or exploratory walking that can expose mobility-limited users to unnecessary stairs and fatigue. In application, the proposed system functions as a self-service digital wayfinder that supplies complete start-to-destination guidance without requiring visitors to seek assistance, while also equipping building staff and information desks with a consistent tool for giving barrier-free directions.

---

**Table 5. Mobility-Related Difficulties Experienced by the Respondents**

| Difficulty | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| Walking long distances | 243 | 82.7 |
| Moving between floors | 226 | 76.9 |
| Using stairs | 150 | 51.0 |
| Passing through narrow pathways | 32 | 10.9 |
| Walking on uneven surfaces | 19 | 6.5 |
| Using elevators | 9 | 3.1 |
| Using ramps | 8 | 2.7 |
| Maintaining balance while walking | 7 | 2.4 |
| None of these difficulties | 33 | 11.2 |

*Note. Multiple responses were allowed; percentages are based on n = 294 respondents and do not sum to 100.0%.*

Table 5 shows that the most common mobility-related difficulties were walking long distances (82.7%), moving between floors (76.9%), and using stairs (51.0%). Only 11.2% reported experiencing none of the listed difficulties, meaning 88.8% experienced at least one. Conversely, very few respondents reported difficulty using elevators (3.1%) or ramps (2.7%). This implies that travel distance and stair-dependent vertical movement are widespread physical burdens—affecting general building visitors as well as persons with disabilities—while ramps and elevators are broadly usable alternatives rather than barriers. In application, these findings directly shape both the graph attributes and dual-route functionality of the system: edge weights record distance in meters to minimize physical effort in line with Universal Design’s *Low Physical Effort* principle (Connell et al., 1997), stairs are excluded in accessibility-aware mode in favor of ramps and elevators, and both shortest and accessible routes are provided so any visitor can select the path that fits their mobility needs.

---

**Table 6. Frequency of Indoor Navigation Challenges**

| Challenge | Valid n | Always (5) | Often (4) | Sometimes (3) | Rarely (2) | Never (1) | Wt. Mean | Desc. Rating |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| 1. Difficulty locating the intended room | 286 | 17 (5.9) | 133 (46.5) | 118 (41.3) | 12 (4.2) | 6 (2.1) | 3.50 | Often |
| 2. Difficulty locating the intended facility | 294 | 5 (1.7) | 163 (55.4) | 114 (38.8) | 12 (4.1) | 0 (0.0) | 3.55 | Often |
| 3. The layout of the building was confusing | 294 | 30 (10.2) | 128 (43.5) | 117 (39.8) | 15 (5.1) | 4 (1.4) | 3.56 | Often |
| 4. Difficulty finding specific amenities | 294 | 8 (2.7) | 133 (45.2) | 129 (43.9) | 22 (7.5) | 2 (0.7) | 3.42 | Often |
| 4.1 Restrooms | 288 | 15 (5.2) | 125 (43.4) | 127 (44.1) | 17 (5.9) | 4 (1.4) | 3.45 | Often |
| 4.2 Exits | 281 | 9 (3.2) | 135 (48.0) | 111 (39.5) | 21 (7.5) | 5 (1.8) | 3.43 | Often |
| 4.3 Elevators | 289 | 24 (8.3) | 97 (33.6) | 132 (45.7) | 30 (10.4) | 6 (2.1) | 3.36 | Sometimes |
| 4.4 Ramps inside the facility | 291 | 17 (5.8) | 89 (30.6) | 132 (45.4) | 47 (16.2) | 6 (2.1) | 3.22 | Sometimes |
| 5. Had to reverse direction because of a navigation problem | 288 | 47 (16.3) | 135 (46.9) | 83 (28.8) | 19 (6.6) | 4 (1.4) | 3.70 | Often |
| 5.1 Turned back because the route was restricted | 286 | 38 (13.3) | 128 (44.8) | 91 (31.8) | 27 (9.4) | 2 (0.7) | 3.60 | Often |
| 5.2 Retraced steps because a route was restricted | 287 | 34 (11.8) | 115 (40.1) | 109 (38.0) | 27 (9.4) | 2 (0.7) | 3.53 | Often |
| 5.3 Turned back because a route was inaccessible | 294 | 57 (19.4) | 105 (35.7) | 112 (38.1) | 18 (6.1) | 2 (0.7) | 3.67 | Often |
| 5.4 Retraced steps because the route was inaccessible | 294 | 48 (16.3) | 104 (35.4) | 119 (40.5) | 21 (7.1) | 2 (0.7) | 3.60 | Often |
| 5.5 Encountered stairs that made it difficult to reach the destination | 294 | 30 (10.2) | 119 (40.5) | 118 (40.1) | 27 (9.2) | 0 (0.0) | 3.52 | Often |
| 5.6 Difficulty identifying an accessible alternative to stairs | 294 | 21 (7.1) | 110 (37.4) | 125 (42.5) | 38 (12.9) | 0 (0.0) | 3.39 | Sometimes |
| 6. Travelled farther than necessary | 294 | 22 (7.5) | 135 (45.9) | 111 (37.8) | 24 (8.2) | 2 (0.7) | 3.51 | Often |
| 7. Needed assistance from another person | 286 | 14 (4.9) | 130 (45.5) | 118 (41.3) | 22 (7.7) | 2 (0.7) | 3.46 | Often |
| 8. Signs or maps did not provide enough information | 294 | 18 (6.1) | 135 (45.9) | 111 (37.8) | 26 (8.8) | 4 (1.4) | 3.47 | Often |
| 8.1 Signs did not provide enough information | 294 | 16 (5.4) | 101 (34.4) | 135 (45.9) | 38 (12.9) | 4 (1.4) | 3.30 | Sometimes |
| 8.2 Maps did not provide enough information | 294 | 6 (2.0) | 122 (41.5) | 138 (46.9) | 28 (9.5) | 0 (0.0) | 3.36 | Sometimes |
| **Overall (main items 1 to 8)** | | | | | | | **3.52** | **Often** |

*Note. Values inside parentheses represent row percentages based on Valid n. Valid n varies from 281 to 294 where respondents left specific items unanswered or non-applicable. The overall weighted mean is the arithmetic average of main items 1 to 8.*

Table 6 shows that respondents often experienced indoor navigation challenges, with an overall weighted mean of 3.52 (*Often*). Having to reverse direction was the most frequent problem (3.70, with 63.2% answering *Always* or *Often*), driven largely by turning back due to inaccessible routes (3.67, with 55.1% answering *Always* or *Often*) and restricted routes (3.60), alongside confusing building layouts (3.56), encountering stairs (3.52), and travelling farther than necessary (3.51). By contrast, finding elevators (3.36) and ramps (3.22), as well as the adequacy of standalone signs (3.30) and maps (3.36), occurred slightly less frequently (*Sometimes*). This pattern implies that the most disruptive navigation failures stem not merely from locating individual amenities, but from embarking on paths that turn out to be inaccessible or restricted mid-route—confirming why accessibility must be engineered directly into path computation rather than left to static signage (Park et al., 2020; Lüders et al., 2022). In application, the system directly targets these highest-frequency challenges: Dijkstra’s algorithm computes the shortest complete path to cut excess walking, stair edges are filtered out prior to accessible pathfinding so users avoid dead-end barriers, and staff can update closed pathways so visitors do not have to turn back upon encountering restricted areas.

---

**Table 7. Importance of the Proposed Features**

| Feature | Weighted Mean (n = 294) | Descriptive Rating |
|---|---:|---|
| 16. Searching for a destination by room number | 4.29 | Extremely Important |
| 17. Searching for a destination by room or facility name | 4.36 | Extremely Important |
| 18. Selecting specific route preferences | 3.98 | Very Important |
| 18.1 Selecting route preferences such as avoiding stairs | 3.69 | Very Important |
| 18.2 Prioritizing routes that use ramps or elevators | 3.82 | Very Important |
| 19. Viewing the total distance and estimated walking time | 3.86 | Very Important |
| 20. Comparing different route options | 4.02 | Very Important |
| 20.1 Comparing the shortest route with an accessible alternative | 4.08 | Very Important |
| 21. Receiving a clear message when no route is available | 4.32 | Extremely Important |
| 21.1 Receiving a clear message when routes do not meet the selected preferences | 4.40 | Extremely Important |
| **Overall** | **4.08** | **Very Important** |

*Note. Item numbers correspond to the survey questionnaire. The overall weighted mean is the average across all 10 listed items.*

Table 7 shows that respondents rated every proposed system feature as *Very Important* or *Extremely Important*, with an overall weighted mean of 4.08 (*Very Important*). The four highest-rated features—all in the *Extremely Important* band—were receiving a clear message when routes do not meet selected preferences (4.40), searching by room or facility name (4.36), receiving a clear message when no route is available (4.32), and searching by room number (4.29), followed closely by comparing the shortest route with an accessible alternative (4.08). Even the lowest-rated item, avoiding stairs (3.69), remained firmly *Very Important*. This implies that users prioritize rapid destination lookup, transparent side-by-side comparison, and honest system feedback whenever accessibility constraints cannot be satisfied—avoiding misleading or incomplete routes. In application, these ratings directly guide the system’s functional interface: users search and select endpoints by room or facility name/number, view the standard shortest and accessibility-aware routes together with total distance for informed comparison, and receive an explicit unavailable-route warning whenever Dijkstra’s algorithm finds no valid accessible path.

Overall, in answer to Specific Problem 1, respondents regularly experienced indoor navigation challenges (overall weighted mean of 3.52, *Often*), most notably reversing direction (3.70) and turning back from inaccessible paths (3.67). Their primary mobility difficulties involved walking long distances (82.7%), moving between floors (76.9%), and using stairs (51.0%), and they rated all proposed features as *Very Important* or *Extremely Important* (overall mean of 4.08), especially clear preference/unavailability alerts (4.40) and destination search by name (4.36).

---

The next section presents the data used to determine the variables needed to represent indoor locations as nodes and pathways as weighted connections, answering Specific Problem 2 of the study. It covers the routing conditions prioritized by respondents, route preference and direction display preferences (n = 294), and the evaluation of BP 344 compliance of the mapped floor plan data and pathfinding (n = 300). The complete node and edge characteristics of the two simulated environments are detailed in Appendix C.

---

**Table 8. Conditions an Indoor Facility Finder Should Prioritize**

| Condition to Prioritize | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| Minimize walking distance | 211 | 71.8 |
| Use an elevator when moving between floors | 206 | 70.1 |
| Avoid all stairs | 126 | 42.9 |
| Avoid steep slopes or ramps | 69 | 23.5 |
| Avoid narrow pathways or doorways | 60 | 20.4 |
| Avoid uneven walking surfaces | 56 | 19.0 |
| Unsure | 29 | 9.9 |
| No particular requirement | 28 | 9.5 |

*Note. Multiple responses were allowed; percentages are based on n = 294 respondents and do not sum to 100.0%.*

Table 8 shows that minimizing walking distance (71.8%) and using an elevator when moving between floors (70.1%) were the top priorities, followed by avoiding all stairs (42.9%). Secondary physical conditions—avoiding steep slopes or ramps (23.5%), narrow pathways or doorways (20.4%), and uneven surfaces (19.0%)—were selected by fewer than one-fourth of respondents, while 9.9% were unsure and 9.5% reported no particular requirement. This implies that travel distance and stair-free vertical movement represent the core routing criteria shared by most visitors, reinforcing Fernando et al.’s (2021) finding that distance remains fundamental even in accessibility-oriented navigation, while secondary surface and width factors are less frequently prioritized. In application, these top three conditions directly define the weighted-graph variables used in the system: physical distance in meters serves as each edge’s weight, while stairs, ramps, and elevators serve as each edge’s accessibility attributes (with stair edges excluded in accessible mode). Meanwhile, the presence of users with no particular requirement (9.5%) justifies retaining the standard shortest route alongside the accessible option, leaving slope, pathway width, and surface texture for future graph extensions beyond the study’s scope.

---

**Table 9. Preferred Route When Several Routes Are Available**

| Preferred Route | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| The route with the shortest distance | 213 | 72.4 |
| The route that passes seating or rest areas | 84 | 28.6 |
| The route with the fewest turns | 66 | 22.4 |
| The route with the fewest floor changes | 29 | 9.9 |

*Note. Multiple responses were allowed; percentages are based on n = 294 respondents and do not sum to 100.0%.*

Table 9 demonstrates that shortest distance was overwhelmingly the preferred selection criterion (72.4%), far ahead of passing seating or rest areas (28.6%), fewest turns (22.4%), and fewest floor changes (9.9%). This implies that when multiple feasible routes exist—even among visitors who require step-free access—minimizing total travel distance remains the primary indicator of an efficient route. In application, this justifies modeling edge cost strictly by measured physical distance and using Dijkstra’s algorithm (Dijkstra, 1959; Samah et al., 2020; Salleh & Abdulrahim, 2023) not only for standard routing, but also on the stair-excluded subgraph so that the accessibility-aware route is always the shortest step-free path available, upholding Universal Design’s *Low Physical Effort* principle (Connell et al., 1997). Secondary preferences such as rest-area proximity, turn penalties, and floor-change limits are outside the current graph model and can be explored in future multi-criteria routing extensions.

---

**Table 10. Preferred Way of Displaying Directions**

| Preferred Display | Frequency (n = 294) | Percentage (%) |
|---|---:|---:|
| A highlighted map and written directions | 242 | 82.3 |
| A map with a highlighted route | 43 | 14.6 |
| Written step-by-step directions | 9 | 3.1 |
| **Total** | **294** | **100.0** |

Table 10 shows that 82.3% of respondents prefer combining a highlighted map with written directions, compared with only 14.6% preferring a highlighted map alone and 3.1% preferring written instructions alone. This implies that single-format directions are insufficient for unfamiliar multi-floor spaces: a visual map helps users grasp overall spatial orientation, while sequential text clarifies specific turns, doorways, and floor transitions (Jamshidi et al., 2020). In application, this preference is implemented directly in the Output stage of the system’s IPO framework, which renders the computed route visually on the building’s floor plan alongside written step-by-step directions so visitors can follow both spatial layout and ordered instructions together.

---

To further validate the floor-plan variables and accessibility modeling, a separate system evaluation questionnaire (n = 300) was administered to assess the developed system. Table 11 presents the first section of that evaluation, covering how well the mapped floor plan data and pathfinding conform to the minimum requirements of the revised BP 344 (NCDA, 2024; Department of Public Works and Highways & Department of Transportation and Communications, 1994).

**Table 11. BP 344 Compliance of the Floor Plan Data and Pathfinding**

| BP 344 Requirement | Fully Compliant Freq. (n = 300) | Fully Compliant (%) | Partially Compliant Freq. (n = 300) | Partially Compliant (%) |
|---|---:|---:|---:|---:|
| Unobstructed path of travel | 148 | 49.3 | 152 | 50.7 |
| Accessible ramp routing | 150 | 50.0 | 150 | 50.0 |
| Turning and maneuvering space | 150 | 50.0 | 150 | 50.0 |
| Multi-floor elevator access | 148 | 49.3 | 152 | 50.7 |
| Mapping and tagging of PWD facilities | 155 | 51.7 | 145 | 48.3 |
| Clear wayfinding and signage cues | 155 | 51.7 | 145 | 48.3 |
| **Overall (1,800 ratings)** | **906** | **50.3** | **894** | **49.7** |

*Note. Every item summed to n = 300 across Fully Compliant and Partially Compliant; Non-Compliant and Not Applicable received 0 responses (0.0%) across all six requirements and are omitted for conciseness.*

Table 11 indicates that none of the six BP 344 requirements received a *Non-Compliant* or *Not Applicable* rating. Across all 1,800 item ratings, 50.3% were *Fully Compliant* and 49.7% were *Partially Compliant*, with *Fully Compliant* shares tightly clustered between 49.3% and 51.7%. This even split implies that while general evaluators recognized the inclusion of BP 344 accessibility features in the mapped layouts and pathfinding—with no single criterion standing out as defective—non-specialist users could not conclusively certify technical dimensional tolerances (such as exact ramp gradients or clear turning radii) from a software view alone. In application, these results show that BP 344 compliance tables effectively inform graph variable design, but live adoption in actual establishments must pair digital mapping with physical verification by licensed architects or building officials (as stated in the study’s limitations), while the interface can display BP 344 facility labels and ramp/elevator indicators more prominently to increase user confidence.

In answer to Specific Problem 2, the essential graph variables representing an indoor facility are nodes (rooms, hallways, intersections, entrances, and exits), connecting edges representing walkable pathways, edge weights measured in meters, and pathway accessibility attributes indicating stairs, ramps, and elevators. These variables are supported by respondents’ top priorities—minimizing walking distance (71.8%), using elevators (70.1%), and avoiding stairs (42.9%)—as well as the absence of *Non-Compliant* BP 344 ratings. Using these variables, the simulated mall was modeled with 131 nodes and 141 edges, and the simulated campus with 104 nodes and 110 edges.

---

The following section presents the technical trial results and respondent evaluation (n = 300) assessing the system’s capability to generate accurate, accessible indoor routes and its route generation speed, answering Specific Problem 3 of the study. Forty test cases—20 in the campus and 20 in the mall—were executed in both standard (shortest) and accessibility-aware modes and checked against the route validation checklist.

---

**Table 12. Results of the Route Validation Checklist**

| Validation Check | Campus (n = 20) | Mall (n = 20) | Total (n = 40) |
|---|---:|---:|---:|
| Connects the start and the destination | 20/20 | 20/20 | 40/40 |
| Accessible route avoids stairs | 20/20 | 20/20 | 40/40 |
| Uses ramps or elevators where a detour is needed | 20/20 | 20/20 | 40/40 |
| Expected outcome matches the result | 20/20 | 20/20 | 40/40 |
| **Accuracy rate** | **100.0%** | **100.0%** | **100.0%** |

*Note. For test cases whose shortest route was already step-free, the ramp/elevator detour check was rated Pass because no detour was needed.*

Table 12 shows that all 40 test cases passed every item on the route validation checklist, yielding a 100.0% accuracy rate in both the campus (20/20) and the mall (20/20). Because Dijkstra’s algorithm is deterministic for a given weighted graph, this confirms that the nodes, edge weights, and pre-computation stair-exclusion rules were encoded accurately across two distinct building architectures of different sizes (104 vs. 131 nodes). This implies that the routing engine’s accuracy is layout-independent—consistent with prior indoor applications of Dijkstra’s algorithm (Samah et al., 2020; Salleh & Abdulrahim, 2023)—provided the underlying graph accurately reflects physical connectivity. In application, facility administrators can replicate this graph-encoding and checklist-validation protocol when onboarding new buildings; however, because software checks verify only mapped graph paths and the 40 cases did not include a disconnected no-accessible-route scenario, real-world deployment must include physical site audits and explicit edge-case testing of unavailable-route notifications before public use.

---

**Table 13. Test Cases by Type**

| Test Case Type | Campus Freq. (n = 20) | Campus (%) | Mall Freq. (n = 20) | Mall (%) | Total Freq. (n = 40) | Total (%) |
|---|---:|---:|---:|---:|---:|---:|
| No floor change | 6 | 30.0 | 5 | 25.0 | 11 | 27.5 |
| With floor change | 14 | 70.0 | 15 | 75.0 | 29 | 72.5 |
| **Total** | **20** | **100.0** | **20** | **100.0** | **40** | **100.0** |
| *Subset: With service closure (counted under "With floor change")* | *4* | *20.0* | *4* | *20.0* | *8* | *20.0* |

*Note. All eight service-closure test cases involved floor changes and are included within the "With floor change" category rather than added again to the total.*

Table 13 summarizes the composition of the 40 technical test cases. Nearly three-quarters (72.5%, or 29 of 40) involved floor changes—where shortest routes commonly rely on stairs or escalators—while 27.5% (11 of 40) remained on the same floor. Eight of the floor-change cases (20.0%, four per establishment) introduced temporary service closures affecting elevators, escalators, stairs, or entrance steps. In all eight closure scenarios, the system avoided every closed segment—for example, rerouting M-04 from the closed Scenic elevator to the East service lift. This implies that the 100.0% validation accuracy in Table 12 reflects meaningful stress-testing of vertical barriers and disrupted pathways rather than trivial flat paths, confirming that the graph model handles dynamic unavailability cleanly. In application, building administrators can leverage this closure-handling mechanism during elevator maintenance, repairs, or temporary hallway restrictions by updating affected edges in the graph, ensuring mobility-limited visitors are immediately redirected to working lifts or ramps instead of encountering blocked routes on-site.

---

**Table 14. Mean Distance of the Shortest and Accessible Routes**

| Measure | Campus (n = 20) | Mall (n = 20) | Overall (n = 40) |
|---|---:|---:|---:|
| Mean shortest route (m) | 70.09 | 78.25 | 74.17 |
| Mean accessible route (m) | 84.02 | 85.43 | 84.72 |
| Mean added distance, all test cases (m) | 13.94 | 7.18 | 10.56 |

*Note. Mean added distances were computed from unrounded test-case totals (Campus exact: 70.0875 m vs. 84.0225 m, diff = 13.9350 m; Mall exact: 78.2500 m vs. 85.4250 m, diff = 7.1750 m; Overall exact: 74.1688 m vs. 84.7238 m, diff = 10.5550 m), so differences between rounded row values may vary by 0.01 m.*

Table 14 compares the mean distances of the standard shortest route and the accessibility-aware route across both environments. On average, the accessible route was longer than the shortest route overall (84.72 m vs. 74.17 m, adding 10.56 m across all 40 cases), with nearly twice the average added distance on the multi-building campus (13.94 m) compared with the compact mall (7.18 m). This implies that step-free compliance introduces a real, measurable distance trade-off shaped directly by architectural layout—particularly how far 1:12 ramps and elevators are positioned from direct stairs or promenade steps. In application, showing exact route distances alongside accessible paths helps mobility-limited visitors anticipate travel effort and manage physical pacing in line with Universal Design’s *Low Physical Effort* principle (Connell et al., 1997). Beyond individual wayfinding, facility planners and campus administrators can also apply these distance-gap figures diagnostically to pinpoint buildings or entrances where ramp or lift placement creates disproportionately long accessible detours.

---

**Table 15. Comparison of the Accessible Route and the Shortest Route**

| Result | Campus Freq. (n = 20) | Campus (%) | Mall Freq. (n = 20) | Mall (%) | Total Freq. (n = 40) | Total (%) |
|---|---:|---:|---:|---:|---:|---:|
| Accessible route same as the shortest route | 6 | 30.0 | 10 | 50.0 | 16 | 40.0 |
| Accessible route longer than the shortest route | 14 | 70.0 | 10 | 50.0 | 24 | 60.0 |
| **Total** | **20** | **100.0** | **20** | **100.0** | **40** | **100.0** |

Table 15 breaks down how often the accessible route diverged from the shortest route. The two routes were identical in 16 of the 40 cases (40.0%), while the accessible route was longer in 24 cases (60.0%)—occurring more frequently on the campus (70.0%) than in the mall (50.0%). Across those 24 longer cases, added distance ranged from 2.6 m to 45.0 m, averaging 17.59 m (19.0% longer): 19.91 m (20.8%) on the campus—where cross-building paths required ramps and accessible walkways instead of promenade steps—and 14.35 m (16.4%) in the mall. The largest detour occurred in M-04 (+45.0 m), where closing the Scenic elevator forced rerouting to a farther lift. This implies that relying on a conventional shortest-path finder would yield unusable paths in 60.0% of scenarios for persons with mobility limitations, while forcing all users onto step-free routes would impose avoidable extra walking on general visitors—illustrating the core divide noted in the literature (Prandi et al., 2021; Fernando et al., 2021). In application, these results directly validate and operationalize the system’s side-by-side dual-route interface: wheelchair users automatically bypass impassable stairs, while visitors with varying mobility levels can weigh exact distance penalties and choose the route best suited to their needs, applying Universal Design’s *Flexibility in Use* principle (Connell et al., 1997).

---

The route generation time of each test case was recorded as the median execution time of the route function across 31 runs after 10 warm-up runs. Table 16 summarizes the mean, standard deviation, minimum, and maximum computation times across the 20 test cases per environment.

**Table 16. Route Generation Time of the System (ms)**

| Route Type | Environment | Mean Time (ms) | Standard Deviation (ms) | Minimum (ms) | Maximum (ms) |
|---|---|---:|---:|---:|---:|
| Standard (shortest) route | Mall (n = 20) | 0.34 | 0.20 | 0.17 | 1.06 |
| | Campus (n = 20) | 0.15 | 0.04 | 0.10 | 0.24 |
| | **Overall (n = 40)** | **0.24** | **0.17** | **0.10** | **1.06** |
| Accessibility-aware route | Mall (n = 20) | 0.32 | 0.13 | 0.18 | 0.60 |
| | Campus (n = 20) | 0.14 | 0.05 | 0.09 | 0.23 |
| | **Overall (n = 40)** | **0.23** | **0.13** | **0.09** | **0.60** |

*Note. Each test case time is the warm-cache median across 31 runs following 10 warm-up runs; rendering and map display times are excluded.*

Table 16 shows that mean route generation time was 0.24 ms for the standard route and 0.23 ms for the accessibility-aware route, with a maximum of 1.06 ms (M-04). Although the campus had more floors, the mall took slightly longer (0.34 ms and 0.32 ms vs. 0.15 ms and 0.14 ms) because the mall graph contained more nodes and edges (131 nodes and 141 edges vs. 104 nodes and 110 edges). Standard deviations remained tightly bounded (0.04 to 0.20 ms), and filtering stair edges for accessibility-aware routing added no runtime overhead; even cold first runs without warm-up completed in roughly 2 to 3 ms. This implies that Dijkstra’s algorithm is not a performance bottleneck at building scale and runs consistently across multi-floor graphs. In application, sub-millisecond execution allows the system to compute and display both standard and accessible routes simultaneously with virtually no computational delay—even on modest visitor devices—meaning performance optimization efforts should focus on front-end map rendering and asset loading rather than replacing Dijkstra’s algorithm.

---

The remaining sections of the system evaluation questionnaire (n = 300) are presented in Tables 17 to 20 as user-based supporting evidence of the system’s effectiveness. Items were rated on a four-point scale: 4 = *Strongly Agree (Very Effective)*, 3 = *Agree (Effective)*, 2 = *Disagree (Ineffective)*, and 1 = *Strongly Disagree (Very Ineffective)*. Item numbers 7 to 16 follow the six BP 344 items reported in Table 11.

**Table 17. Evaluation of the Route Accuracy of the System**

| Item | Strongly Agree (4) | Agree (3) | Disagree (2) | Strongly Disagree (1) | Wt. Mean | Desc. Rating |
|---|---:|---:|---:|---:|---:|---|
| 7. Connects the starting point to the destination | 116 | 174 | 10 | 0 | 3.35 | Strongly Agree (Very Effective) |
| 8. Clear routes for destinations on the same floor | 137 | 152 | 7 | 4 | 3.41 | Strongly Agree (Very Effective) |
| 9. Clear routes for destinations on a different floor | 111 | 173 | 16 | 0 | 3.32 | Strongly Agree (Very Effective) |
| **Average** | | | | | **3.36** | **Strongly Agree (Very Effective)** |

*Note. n = 300 respondents per item.*

Table 17 reports an average weighted mean of 3.36 (*Strongly Agree / Very Effective*) for route accuracy, with 94.7% to 96.7% of respondents agreeing or strongly agreeing on each statement. Same-floor clarity scored highest (3.41), whereas multi-floor clarity scored slightly lower (3.32). This implies that respondent perceptions align strongly with the 100.0% technical validation accuracy in Table 12, confirming user trust in the routes; at the same time, the dip on cross-floor routes suggests that vertical transitions across stairs, ramps, and elevators impose higher cognitive demand on readers than flat single-floor paths. In application, while the routing logic is dependable for visitor guidance, multi-floor map views and written instructions should emphasize clearer floor-transition cues (such as explicit elevator/floor-switch indicators) so multi-level routes achieve the same visual clarity as same-floor routes, while still backing user perception with floor-plan verification.

---

**Table 18. Evaluation of Compliance with Accessibility Needs**

| Item | Strongly Agree (4) | Agree (3) | Disagree (2) | Strongly Disagree (1) | Wt. Mean | Desc. Rating |
|---|---:|---:|---:|---:|---:|---|
| 10. The accessible route option avoids stairs | 94 | 195 | 11 | 0 | 3.28 | Strongly Agree (Very Effective) |
| 11. Guides users through ramps when a detour is needed | 93 | 181 | 18 | 8 | 3.20 | Agree (Effective) |
| 12. Guides users through elevators when changing floors | 109 | 160 | 29 | 2 | 3.25 | Agree (Effective) |
| 13. Displays a clear warning when no accessible route exists | 93 | 192 | 15 | 0 | 3.26 | Strongly Agree (Very Effective) |
| **Average** | | | | | **3.25** | **Agree (Effective)** |

*Note. n = 300 respondents per item.*

Table 18 shows an average weighted mean of 3.25 (*Agree / Effective*), with 89.7% to 96.3% agreeing or strongly agreeing across the four criteria. Avoiding stairs (3.28) and displaying a clear warning when no accessible route exists (3.26) both reached *Strongly Agree*, whereas guiding users through ramps during detours (3.20) and through elevators between floors (3.25) drew the highest disagreement (26 and 31 respondents, respectively, including 8 *Strongly Disagree* responses on ramps). This implies that while stair exclusion and unavailable-route warnings are clear to evaluators, longer detours via ramps and elevators (observed in 60.0% of test cases in Table 15) are harder for some users to interpret or follow visually. In application, future iterations of the system should make ramp and elevator segments visually more distinct on the map and explicitly note detour reasons in the written instructions, helping mobility-limited users understand why the system routes them through specific BP 344 access features rather than direct steps.

---

**Table 19. Evaluation of Usability and Overall Effectiveness**

| Item | Strongly Agree (4) | Agree (3) | Disagree (2) | Strongly Disagree (1) | Wt. Mean | Desc. Rating |
|---|---:|---:|---:|---:|---:|---|
| 14. Generates the requested route quickly | 71 | 207 | 19 | 3 | 3.15 | Agree (Effective) |
| 15. The visual map is easy to follow | 85 | 199 | 13 | 3 | 3.22 | Agree (Effective) |
| 16. Overall, solves the navigation challenges of persons with mobility limitations | 91 | 195 | 14 | 0 | 3.26 | Strongly Agree (Very Effective) |
| **Average** | | | | | **3.21** | **Agree (Effective)** |

*Note. n = 300 respondents per item.*

Table 19 yields an average weighted mean of 3.21 (*Agree / Effective*), the lowest among the three evaluated areas, though overall effectiveness in addressing mobility navigation challenges still achieved *Strongly Agree* (3.26, with 95.3% agreeing or strongly agreeing). Perceived route-generation speed was the lowest-rated item in the entire evaluation (3.15, with 22 respondents disagreeing), followed by visual map ease of use (3.22). Contrasting the 3.15 speed rating with the 0.24 ms computational benchmark in Table 16 implies that any delay perceived by users originates from front-end map loading and screen rendering rather than from Dijkstra’s algorithm itself. In application, this diagnostic gap directs post-prototype engineering priorities toward user-interface optimization—streamlining floor-plan rendering, improving visual contrast and legibility of highlighted paths, and refining map readability—so that the speed of the routing engine translates into a noticeably smoother visitor experience.

---

**Table 20. Summary of the Evaluation of the System**

| Area | Weighted Mean (n = 300) | Descriptive Rating |
|---|---:|---|
| Route accuracy | 3.36 | Strongly Agree (Very Effective) |
| Compliance with accessibility needs | 3.25 | Agree (Effective) |
| Usability and overall effectiveness | 3.21 | Agree (Effective) |
| **Overall** | **3.27** | **Strongly Agree (Very Effective)** |

*Note. Overall weighted mean (3.27) reflects the arithmetic average of the three area means (3.273) and matches the item-weighted average across all 10 items (3.271).*

Table 20 consolidates the system evaluation results across all three dimensions: route accuracy rated highest (3.36, *Very Effective*), followed by compliance with accessibility needs (3.25, *Effective*) and usability and overall effectiveness (3.21, *Effective*), resulting in an overall mean of 3.27 (*Very Effective*). Because 3.27 sits just 0.01 above the 3.26 threshold for *Strongly Agree (Very Effective)*, **this implies** that the system is best interpreted as solidly effective—excelling in its core routing accuracy while showing clear room for refinement in visual usability and ramp/elevator detour guidance. In application, combined with 100.0% validation accuracy and sub-millisecond computation (0.24 ms and 0.23 ms) in the technical trials, these results indicate that the core Dijkstra-based routing architecture is ready to serve multi-floor venues such as campuses and malls, whereas real-world rollout should pair deployment with UI readability upgrades and on-site BP 344 verification.

In answer to Specific Problem 3, the system produced accurate routes across all 40 technical test cases (100.0% in both the campus and the mall), consistently avoided stairs in accessibility-aware mode, and rerouted cleanly through ramps and working elevators during service closures. The accessible route was longer than the shortest route in 24 of 40 cases by an average of 17.59 m (19.0%), and route generation averaged 0.24 ms for standard routes and 0.23 ms for accessible routes (Table 16). Respondents likewise evaluated the system positively overall (weighted mean of 3.27, *Very Effective*), with highest confidence in route accuracy (3.36).

---

### 3.2 Summary on Interpretation of Data (Descriptive Rating)

**Table 21. Rating Scale for the Survey Questionnaire**

| Mean Range | Frequency of Challenges | Importance of Features |
|---|---|---|
| 4.21 to 5.00 | Always | Extremely Important |
| 3.41 to 4.20 | Often | Very Important |
| 2.61 to 3.40 | Sometimes | Moderately Important |
| 1.81 to 2.60 | Rarely | Slightly Important |
| 1.00 to 1.80 | Never | Not Important |

Table 21 defines the five equal 0.80-point intervals used to interpret the weighted means of the needs-assessment survey (Tables 6 and 7), ranging from 1.00–1.80 (*Never / Not Important*) to 4.21–5.00 (*Always / Extremely Important*). Applied to the survey results, the overall challenge mean of 3.52 falls in the *Often* range, while the overall feature-importance mean of 4.08 falls in the *Very Important* range. This implies that indoor wayfinding obstacles occur regularly across respondents and that the proposed capabilities align directly with real visitor demand rather than hypothetical needs. In application, these rating bands establish a clear prioritization guide for system development and institutional adoption—ensuring capabilities in the highest *Extremely Important* tier (4.21–5.00), specifically destination search by room or facility identifier and clear alerts when routes cannot meet accessibility preferences, are implemented as core, non-negotiable functions.

---

**Table 22. Rating Scale for the Evaluation of the System**

| Mean Range | Agreement | Descriptive Rating |
|---|---|---|
| 3.26 to 4.00 | Strongly Agree | Very Effective |
| 2.51 to 3.25 | Agree | Effective |
| 1.76 to 2.50 | Disagree | Ineffective |
| 1.00 to 1.75 | Strongly Disagree | Very Ineffective |

Table 22 defines the four equal 0.75-point intervals used to interpret the weighted means of the system evaluation questionnaire (Tables 17 to 20), from 1.00–1.75 (*Strongly Disagree / Very Ineffective*) to 3.26–4.00 (*Strongly Agree / Very Effective*). Against this scale, the overall system mean of 3.27 falls at the lower edge of *Very Effective* (+0.01 above 3.26), with route accuracy firmly in *Very Effective* (3.36) and accessibility compliance (3.25) and usability (3.21) positioned in *Effective*. This implies a clear diagnostic distinction: the algorithmic accuracy of the system already meets the highest effectiveness tier, whereas user-facing presentation and detour guidance remain one tier below. In application, this scale serves as a practical quality benchmark for post-prototype iteration—guiding developers to target improvements specifically in *Effective*-tier areas (map readability, perceived loading responsiveness, and ramp/elevator visual cues) to elevate overall user experience firmly into the *Very Effective* tier prior to real-world building deployment.

In summary, respondents frequently encountered indoor navigation challenges (3.52, *Often*)—primarily reversing direction (3.70) and turning back from inaccessible paths (3.67)—and rated all proposed features as *Very Important* or *Extremely Important* (4.08). Minimizing walking distance (71.8%), using elevators (70.1%), and avoiding stairs (42.9%) emerged as the core routing criteria, directly validating the study’s weighted-graph variables (131 nodes and 141 edges for the mall; 104 nodes and 110 edges for the campus). In technical trials, all 40 test cases passed every checklist check (100.0% accuracy) with sub-millisecond average computation times (0.24 ms standard; 0.23 ms accessible). Because the accessible path added distance in 60.0% of scenarios (averaging 17.59 m across the 24 longer cases), side-by-side display of both routes is practically essential. Respondents evaluated the system positively overall (3.27, *Very Effective*), led by route accuracy (3.36), demonstrating that the routing engine reliably delivers efficient, accessibility-aware indoor guidance while highlighting visual display and ramp/elevator cue clarity as the highest-impact areas for future improvement.
