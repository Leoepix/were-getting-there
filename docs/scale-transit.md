# Transit inventory at 0c63a6d

Two fresh headless Chrome launches returned the same 170 built-in services. The 139 bus and three trackless trolley routes account for 142 services. The rest comprise 13 Regional Rail, six metro (including PATCO) and nine tram services. The assembled network has 4,611 stop visits, including 4,311 curb visits, one closed visit and 315 two-way transfer links. A shared station counts once per route visit. These counts do not imply 4,611 distinct buildings or independently verified platforms.

From the repo root with Playwright on Node's module path and Chrome installed, run:

- `node raw/rig/scale-transit.cjs` checks the current legacy build against the frozen snapshot.
- `node raw/rig/scale-transit.cjs --metric` checks the migrated build at `?scale=1` against an approximate scale conversion. Expect this to fail before the metric switch. Review discrepancies instead of replacing the baseline.
- `node raw/rig/scale-transit.cjs --capture > candidate.json` exports the current live network to a separate file.
- `node --test raw/rig/scale-transit.test.cjs` tests the comparison logic without a browser.

The browser loads local game assets only. Each JSON entry records a line's ID, name, type, termini, car count, length and ordered visits. Each visit contains [name, distance along route, x, z, curb, closed, transfer destinations]. Destinations use line ID and zero-based stop index. Measurements use legacy game units rounded to hundredths. The metric check flags a difference above 0.5% or five meters, whichever is larger, per component. It is a regression check against the old map, not a survey. Independently verify geographic locations, platform access, ordinary walking links, clearances and end-to-end rides.

## Platform and road clearance

Run `node raw/rig/scale-crossings.cjs` or add `--metric` to audit the opt-in build. The two JSON reports in `raw/rig/scale-crossings*.json` use their respective runtime units. Each grid point is spaced at most half a unit from its neighbor. The grid covers the platform slab between the two limits returned by `platEnds`, including underground and shared platform visits. The test considers all nearby road segments returned by `Knit.near` within each road's half-width and samples their actual `surfY`. An overlap counts one stop visit and one road, even if the two are safely separated vertically.

The report flags road surfaces in the slab, less than 3.6 units between a road below and the slab underside, or less than two units of headroom above. Where there is a pitched canopy, its height is also required. These are game screening thresholds. Results retain the worst sample per stop/road/category. A clean result cannot exclude unsampled corners, stairs, supports, road deck thickness, station furniture, train bodies or approach problems.

The legacy scan sampled 527,865 points across 300 platform visits including 111 underground. It found 496 projected stop/road pairs and no flagged samples. The closest upper road surface was 2.353 units above the platform at Lawndale (Robbins Street). The closest lower road surface was 4.698 units below the slab at Bryn Mawr (Morris Avenue).

The metric preview sampled 534,555 points across the same 300 visits including 111 underground. It found 181 projected stop/road pairs and no flagged samples. The closest upper surface was 15.391 m above Radnor South (Radnor Lane), and the closest lower surface was 15.314 m below Holmesburg Junction (Rhawn Street). Those large gaps warrant checking real elevations. The smaller overlap count reflects changes to geometry and is not a count of repaired collisions.
