# Philadelphia local street and building layer

## Rebuild

Run in this directory with Python 3.13, Shapely 2.1, NumPy, requests, osmium, Python Playwright, Chrome and Node. The gitignored cache contains raw GIS pages and test exports. A clean cache refreshes live sources and can produce a different result. Keep the same pages to compare changes to the generator.

```sh
python fetch.py
python alleys.py
python verify.py export
python streets.py
python verify.py screen
python blocks.py
python overlays.py
python footprints.py
python verify.py connect detours
python junctions.py
python density.py
python validate.py
python verify.py network
python report.py
python verify.py gaps
python blocks.py
python footprints.py
python junctions.py
python density.py
python validate.py
python verify.py network
python report.py
python frontage.py
python verify.py district-links.js street-gps.js district-movement.js district-damage.js room
python verify.py district-rides.js ride-before ride-after innwalk.js
python verify.py district-endurance.js latest-after latest-before
python verify.py retention-before retention-after
python verify.py dispatch.js patrol.js gameplay-check.js gameplay-perf.js
python verify.py probe-before probe-after seed-after seed-before
python verify.py before after tour gallery-before gallery-after
python verify.py district-live.js district-transit.js district-journeys.js district-traversal.js
python verify.py clip-before clip-after
python clipcompare.py
python verify.py mission-check interior-check jobs-check final-check
python publish.py
python performance.py
python verify.py drive-boost.js street-physics.js room-traffic.js room-parking.js room-play.js philly.js
```

The verifier starts the local game server, uses a fresh profile per scenario and closes it afterwards. Set PORT to use a different port. ORIGINAL_CITY=1 disables reconstruction for comparison. The baseline export needs an existing checkout with the shipped district-data.js available. The runtime data files are js/district-data.js and js/district-junctions.js. Bake both from the same export. The live geometry and graph checks require both. The harness skips the opening film using TT.start. Browser reports and screenshots go to cache. Review results before committing the evidence produced by publish.py. From the repository root run `node --test raw/rig/*.test.cjs` for unit tests.

## Scope and integration

The three allowlists in streets.py select Robert Cheetham's neighborhood polygons. Named subdistricts like Temple and the Italian Market inherit the encompassing polygon. The South list includes the stadium, industrial and Navy Yard districts. The North list stops before the Kensington polygons, Northern Liberties, Fishtown and the Northwest. The separate Riverfront polygon is omitted to avoid extending into the River Wards. Use the geographic polygons over approximate street limits when these disagree. Street corridors must fit inside the union, so border-straddling segments are left to the original network. New rectangular lots and recolored or displaced existing lots must fit wholly inside. This conservative test can leave gaps near a boundary.

The original bake2.html merges streets and removes nearby parallel samples, with a 27-unit spacing threshold for core residential streets and a 42-unit minimum retained run. Original blocks.js and realLots then filter frontage slots for the thinned roads. Replacing the indexed road data would also affect grade, joins, fixes, train and bus alignments, and street-dependent mission coordinates. This layer instead exports the live baseline, checks municipal classes 2–5 and 18 and supplements them with selected OSM ways. Class and direction are source hints. Negative local road IDs never enter the scheduled vehicle graph. Existing terrain, cuts and rail headroom are sampled before baking. Asphalt and shoulders reuse roadStrip, drape and the tile's existing buffers.

Street corridors reserve space first. The bake narrows and splits runs around fixed obstacles and unsuitable terrain. It displaces unprotected row and large procedural lots, preserving churches and fixed sites. It assigns 488 displaced shop labels to the nearest available candidate fronts within 24 units before runtime exclusions. It tries progressively shallower fronts along straight runs, keeping sites with at least 23% mapped footprint overlap and 55% parcel overlap. The largest contributor supplies approximate height. The result is a simplified street-facing mass, sometimes combining several tiny houses. The bake uses 156,627 parcel polygons and counts footprint links separately. Ownership data is excluded. Where footprint evidence is weak, the original lot generator remains in charge. Runtime tests cover land use, parks, water, cuts, reserved space, interaction points, traffic and tracks. Foundations follow the standard terrain and tunnel-roof checks.

A second pass fits short row ends with at least 47% footprint and 75% parcel support. The audit viewer flags 1,663 frontage gaps, 1,186 parcel candidates and 20 orientation candidates for review. These estimates precede runtime exclusions and do not establish that a lot is buildable.

The block shell shares the original instanced facade batch and its night shader. Middle distance adds the shoulder, parapet and roof shapes. Nearby tiles add doors, trim, small shop canopies, lit windows, steps and signs. Historic shutters, upper bays, industrial loading doors and rear garage fronts share the close tile batch. Phone settings omit selected detail. Beyond 165 units the facade shader blends into a simpler window grid, skipping detailed wall shading past 260 units. A per-site cache retains only static suitability. Interaction and mutable keep-out checks still run on reload. The existing grid controls streaming, eviction, frustum culling and hysteresis. The new layer uses a 32-unit proximity index, groups geometry by tile and skips unrelated tiles. No per-building update loop or per-window lights. The transit preference is an optional flag on the existing pin. Destruction and room damage use the normal lot colliders.

LocalRouting connects ambient cars and pedestrians at nearby endpoints using height, heading, clearance and municipal direction flags. Cars avoid walks and alleys. Police can request a short A* detour on foot or in a vehicle when a target is obscured. Searches stop at 420 expansions and fall back to normal pursuit. The local layer does not renumber transit lines.

In Dev mode, zoom into the map. The overlay button cycles through loaded buildings, colliders, tile detail, mesh and triangle counts, camera visibility, transit clearances, street widths, grades and off. Counts describe submitted geometry candidates before renderer culling. Turquoise shows additional streets and service roads, coral shows alleys, yellow shows walks and blue shows loaded infill. Full dev readout includes counts. Use District.audit() in the rig for the current streamed area.

## Coverage and density

The baseline export had 741 original road objects intersecting the mask, spanning about 677.1 km inside it, including highways. A road object can cover many municipal segments. The comparison checks at 18%, 50% and 82% of each source line. Two samples within 2.2 game units of road centerlines count as a match. A nearby parallel street or a partial run can qualify. Only lines of at least one game unit with their buffered corridor inside the selected union qualify. The distance column totals newly matched source lengths at geographic scale.

| Class | Source | Baseline | New matches | Matched km added | Unmatched |
|---|---:|---:|---:|---:|---:|
| Small | 4,086 | 551 | 3,509 | 374.2 | 26 |
| Local | 4,995 | 4,673 | 319 | 25.2 | 3 |
| Avenue | 2,663 | 2,393 | 256 | 27.4 | 14 |
| Alley | 454 | 2 | 450 | 45.4 | 2 |
| Service | 104 | 6 | 97 | 10.8 | 1 |
| Walk | 79 | 6 | 70 | 6.6 | 3 |

Municipal classes 2–5 rose from 7,617 to 11,701 of 11,744 segments (64.9% to 99.63%). The last three rows are separate. The game adds 4,637 pieces totaling 463.8 km. [Coverage by neighborhood](evidence/coverage.csv) separates terrain rejections and other [unresolved segments](evidence/review.csv). Connectivity is a separate question. [736 endpoints](evidence/ends.csv) have no other centerline within 1.5 units, including dead ends and clipped streets.

Of 144,404 footprints, 142,828 had a parcel link. 34,011 sites yielded 33,116 active infill lots. Starting with 18,660 lots and displacing 8,793 gives an estimated 42,983 total (2.30×). Another 4,333 existing fronts qualified for styling. See [neighborhood estimates](evidence/density.csv). Rounded geometry checks found zero outside additions, cross-tile or same-tile overlaps, intersections with retained lots or fixed obstacles, or building-road collisions.

[Massing estimates](evidence/massing.csv) give frontage, footprint and gross floor area in game units plus height bands for proposed sites before runtime exclusions.

## Rear volumes and street walls

The optional geometry layers in the viewer share the footprint tiles used by footprints.py. A 5×5 occupancy sample across a parcel-backed envelope keeps the full street wall and recedes the rear third where mapped buildings thin out. The model has 4,024 active open yards and 1,212 rear wings. Each wing has its own collider, instanced shell and damage state. Wings count as extensions of the original buildings. Rectangular subvolumes approximate the survey and do not reproduce every cadastral boundary. The original full envelope is still used for conservative keep-outs and for the massing table.

[Block estimates](evidence/blocks.csv) cover 2,762 closed faces of at least 80 square units inside the mask. The boundaries use numbered surface streets and restored vehicle streets before grade separation. Estimated frontage is the share of that face's outer perimeter within seven units of a building whose centroid lies inside. The average across faces increased from 43.3% to 60.7%. The estimate includes proposed sites before runtime exclusions. These are road-defined blocks, so complex interchanges and gaps can skew the figures.

## Connectivity and review

Serve the repository root with `python -m http.server 8000 --bind 127.0.0.1` and open [the street audit](http://127.0.0.1:8000/raw/rebuild/audit-map.html). Select a neighborhood, class and travel mode. Green and blue show existing and newly matched source segments. Red marks missing lines, gray marks exclusions and yellow marks actual isolated game pieces. Choose Block estimates to compare original and proposed frontage or coverage. Select a block to see both estimates and lot counts. These estimates use the neighborhood filter and remain independent of street class and travel mode. The optional lot overlay draws candidate footprints. For optional surveyed footprints, parcel outlines, retained and displaced lots and protected obstacles, run overlays.py after the bake, expand Local GIS overlays and zoom into a block. These 469 optional tiles stay in the local cache. The game loads none of this review data. Run `python -c "import publish; publish.standalone('audit.html')"` here to create a portable viewer without the optional GIS tiles.

For obstructed corridors, streets.py tries offsets up to 1.95 units and tests up to six units of forward extension at an open end. It keeps the polygon and protected-site checks. The terrain screen retries narrower approaches and retains short safe pieces. This reduced isolated endpoints from 926 to 765 before the final connectivity passes brought the count to 736. A final gap search tested 13 offsets up to 2.1 units, recovering runs on Commerce Street and North Fifth. Of the 43 remaining unmatched municipal streets, 25 failed terrain screening and 18 lack enough unobstructed geometry.

When refreshing the base export without replacing the existing road IDs, run refit.py against the previous screened safe.json, then rerun blocks.py, footprints.py, junctions.py and validation. The bus access update required a shorter Commerce Street approach and a 1.2-unit offset on Mount Vernon Street.

After the initial building bake, connect.py runs the live graph twice. The first pass extends isolated approaches toward connected streets. The second tries paths around obstacle corners and separate pedestrian exits. Run the two passes in order on a fresh bake. Road IDs and existing vertices stay fixed. The search checks the district boundary, fixed obstacles, retained and new lots, rail headroom, water, cuts and slope. A vehicle approach can narrow to 2.44 units. Separate pedestrian exits do not carry cars. [Extension records](evidence/extensions.json) list mode, zero-based index, name, endpoint, old position, added vertices, target and half-width. Negative targets encode numbered roads as −1 minus the index. The [live checks](evidence/link-checks.json) stream each site, sample collision clearance and verify the matching junction.

The GPS, AI and audit share a road surface check. Some numbered roads use fill for small adjustments to the terrain. A fill can join only where its height differs from the terrain by at most 0.35 units and neither adjacent profile sample is a cut, tunnel or elevated deck. The existing 0.6 limit between roads still applies.

The [network audit](evidence/connectivity.json) probes the road index at most one unit apart, checks nearby centerlines within 1.5 units, rejects grade differences greater than 0.6 and floods local components from numbered surface roads. The driving pass omits alleys, walks and links less than 2.4 units wide. This measures geometric access to the numbered network. It cannot establish universal traversability.

| Mode | Pieces reaching base | Isolated groups | Legal starting directions | Have a turn | Reach base by following turns |
|---|---:|---:|---:|---:|---:|
| Walk | 4,586 / 4,637 | 45 | 9,274 | 8,504 | 8,405 |
| Drive | 4,227 / 4,277 | 44 | 5,520 | 4,850 | 4,758 |

The [baseline](access-baseline.json) stores the isolated IDs, names and first vertices from commit a92bcb8. The [new audit](evidence/connectivity.json) found 79 previously isolated walking pieces and 68 driving pieces now connected. No previously connected pieces became isolated. The map highlights these recoveries in pink and the remaining isolated pieces in yellow. All original road IDs and vertices remain. The bake extended 27 approaches and added three pedestrian paths. The browser checked 1,085 positions across all 30 approaches with streamed collision and verified each GPS junction. These short connections approximate local access. They have not been surveyed in person.

The last column traces actual endpoint decisions backward from exits, including direction flags and the colliders loaded at audit time. With straight-ahead priority alone, 7,569 walking and 4,254 driving directions reached an exit. The new search considers up to 32 turn candidates when alternatives exist. Some cul-de-sacs, interior crossings and clipped segments have no endpoint turn.

## Directions

Drop a pin or select a place on the map. On the street, the HUD shows the next street and distance along the route. The full and mini maps use teal for walking and gold for vehicles. The map panel offers transit directions for the current pin. Original transit and job routing remain available. Pins outside the graph or without a usable connection fall back to the existing guide.

junctions.py exports 19,727 candidates from intersecting lines and near endpoints. The lazy graph matches numbered streets by name, endpoints and length. It checks actual road elevations before creating links. StreetGPS splits at interior crossings and uses A* over legal directions. It can end a drive within 22 units of the destination and mark the remaining distance on foot. It does not model temporary obstructions or predict closures. [Eight live routes](evidence/street-gps.json) exercised four pairs on foot and in cars. One vehicle trip ended six units from the destination. Rows contain driving mode, route length in units, planning milliseconds, first turn and final walk in units. The HUD shares planning across frames in roughly two-millisecond slices. Synchronous diagnostic timing includes the whole search.

## Performance and visual comparisons

All [68 paired captures](evidence/gallery.md) matched camera transforms and time, including eight outside controls, two driving views, an El ride, two rooftop views and two rainy scenes. The last four use Medium and the others use Lite.

### Earlier High measurements

The separate [timing samples](evidence/performance.json) used Chrome SwiftShader at 960×540, four warm-up frames, then ten frames including GPU readback at each TT.geo target. The five matched camera pairs used High and clear weather. The baseline used originalCity before the new draw order and shader changes. The reconstruction used the updated renderer before the final junction lookahead and single-face detail changes. Traffic and concurrent machine load varied.

Opaque building instances now draw before street furniture and sort once on tile creation. Shadow and ambient occlusion samples rotate a vector in the shader with the same tap counts. Across 50 frames per configuration the mean went from 3,281 to 3,220 ms (1.9% lower). The median went from 3,278 to 3,191 ms and the 95th percentile from 4,309 to 4,204 ms. North was 8% slower in this run. These short tests have insufficient samples for reliable 1% lows.

| Camera | Mean ms before → after | Calls before → after | Loaded lots before → after | Screens |
|---|---:|---:|---:|---|
| Center City | 3425 → 3407 | 406 → 398 | 4844 → 10422 | [Before](evidence/before-center.jpg) · [After](evidence/after-center.jpg) |
| South | 3452 → 3144 | 399 → 396 | 6802 → 15033 | [Before](evidence/before-south.jpg) · [After](evidence/after-south.jpg) |
| North | 2847 → 3075 | 387 → 381 | 6693 → 14155 | [Before](evidence/before-north.jpg) · [After](evidence/after-north.jpg) |
| Old City | 4206 → 4068 | 612 → 604 | 3775 → 6448 | [Before](evidence/before-old.jpg) · [After](evidence/after-old.jpg) |
| West | 2476 → 2405 | 423 → 428 | 5122 → 5565 | [Before](evidence/before-west.jpg) · [After](evidence/after-west.jpg) |

A [separate North run](evidence/north.json) on the updated renderer compared originalCity (2,430 ms), reconstruction with box details (2,589 ms) and reconstruction with flush door, window and trim panels (2,730 ms). A second comparison fixed the initial random seed and reversed the order. OriginalCity averaged 2,751 ms against 2,757 ms for reconstruction (+0.2%). The scene has more geometry and the observed timings vary enough that these runs cannot establish a speedup at this location. Each new panel uses two triangles in place of twelve. Projecting features retain their depth. The historical boxes sample was saved as cache/probe-boxes.json before changing the mesh.

West's streaming radius reaches the reconstruction area. Counts include distant loaded tiles. These short software-rendered samples cannot establish device frame rates. GPU and mobile profiling are outstanding. A separate tour rendered [lite](evidence/tour-lite.jpg), [phone](evidence/tour-phone.jpg), [low](evidence/tour-low.jpg), [medium](evidence/tour-med.jpg), [high](evidence/tour-high.jpg), [ultra](evidence/tour-ultra.jpg) and [the dev map](evidence/map.jpg). The destruction probe had two roof ray hits before damage, zero after, and no remaining solid at the center.

The latest renderer also groups continuous low-rise fronts beyond three tile widths and restores individual shells below 2.65 tile widths. Phone and Lite use a shorter 2.15 / 1.9 pair to fit their streaming radii. Detailed collision stays active. Damaged groups switch back to individual shells. The close view retains projected bays, shop canopies, stepped crowns and lights. Existing material batches supply emissive accents. The comparisons above predate these changes.

### Lite timing

[Renderer trials](evidence/stages.json) compare five fixed views at 960×540 in Chrome SwiftShader, four warm-up frames and ten timed frames per stop including readback. The merged build averaged 887.23 ms. The trial using diffuse lighting was discarded. Lite now applies contrast-sensitive edge smoothing in the final pass instead of two-sample MSAA. Thin edges may look different. The [initial tuning run](evidence/tuning.json) averaged 345.35 ms with reconstruction and 334.18 ms with the original city on the tuned renderer. The final Lite run averaged 348.11 ms per frame versus 887.23 ms at the PR #44 merge, a 60.8% reduction. The original city on the same tuned renderer averaged 314.98 ms, so reconstruction still cost 10.5% on average. Five matched views in Chrome SwiftShader at 960×540 included readback. These short runs do not measure hardware FPS.

| View | Merge (ms) | Tuned original (ms) | Tuned reconstruction (ms) |
|---|---:|---:|---:|
| Center | 977.35 | 333.94 | 356.30 |
| South | 628.13 | 285.30 | 324.41 |
| North | 789.46 | 274.90 | 335.90 |
| Old City | 1366.09 | 381.96 | 428.00 |
| West control | 675.12 | 298.80 | 295.94 |

See [per-frame measurements](evidence/lite.json). North has the largest remaining difference. Profile it on a hardware GPU before further quality tradeoffs.

### Earlier simulation timings

The CPU-only gameplay-perf.js rig ran 600 simulation frames per stop after 90 warm-up frames. [Original city](evidence/cpu-before.json) and [reconstruction](evidence/cpu-after.json) means in milliseconds were 1.69 → 1.85 at City Hall, 0.64 → 0.63 at Havertown and 1.24 → 1.41 on the El at Berks. The largest 95th percentile went from 2.7 to 3.0 ms. Use ORIGINAL_CITY=1 to repeat the baseline. This is separate from GPU readback.

## Regression checks

All 201 Node tests passed. gameplay-check.js passed legacy save recovery, 281 rail locations, same-size resize, 2D and 3D mini games and train return. The browser audit found zero missing infill colliders or same-tile overlaps. Sampling both directions of 170 transit lines every 1.2 game units in the test envelope plus interactions produced 562,163 clearance checks. One Chestnut Hill West conflict prompted a wider rail margin. The repeat found zero conflicts.

drive-boost, room-traffic, room-parking, room-play, philly and street-physics passed with TT.start. After integrating the patrol update, dispatch.js passed delayed arrival, occlusion, pursuit, cover, warning and escape checks. patrol.js passed with four meshes and 1,168 triangles. Local detours use only the last reported target and yield to dispatch cover and retirement. The dashboard fixture now inspects the active cabin, and the wage fixture isolates unrelated goal rewards. district-live exercises twelve visits across six presets, traffic and pedestrian updates, directional restrictions, turns and police waypoints. The post-merge run sampled 64 walkers and 55 cars on local roads, returned 12 police waypoints and found 9 valid turns in 12 probes. Counts are observations across visits. The stream held 20–102 tiles.

[Vehicle movement](evidence/district-movement.json) exercised walking, bicycle, dirt bike, motorcycle, ATV, horse, commuter car, box truck and a top-speed sports car on three restored streets. [Demolition and repair](evidence/district-damage.json) verified 143 fewer instances on the sampled distant tile, a destroyed lot after eviction and reload, and restoration after repair. [Two local WebSocket clients](evidence/room.json) in independent Chrome profiles confirmed replicated destruction at identical coordinates with High and Lite settings. The Lite profile emulated touch. [Interior flood fills](evidence/innwalk.json) found no missed use points or escapes in 24 locations.

The [service run](evidence/district-rides.json) boarded all 170 installed lines at 40% of line length and simulated six seconds each. Route 150 stood still. An earlier run also saw route 411 step 1.43 units further than speed alone predicted. [Original](evidence/ride-before.json) and [reconstructed](evidence/ride-after.json) repeated those two results outside the mask. These are spot checks, not full journeys.

The [mission panel run](evidence/mission-check.json) exercised 147 entries. Eight initial failures are preserved for comparison. The [retry](evidence/mission-retry.json) passed the final City Hall floor after fixing its developer completion action, plus seven repeatable street events after checking their actual spawn. To repeat only the flagged cases, run `python verify.py mission-retry` before overwriting mission-check.json. The [assisted finale](evidence/final-check.json) reached the ending and returned to the street. [Job tests](evidence/jobs-check.json) used assisted movement, checked busking availability and verified four shift starts. [Interior checks](evidence/interior-check.json) exercise entry and exit and record which locations have scripted activities. These are separate from an unaided campaign playthrough.

The [placement sweep](evidence/district-journeys.json) sampled both directions on 170 lines at 537,044 positions. A separate [moving El test](evidence/district-traversal.json) stepped two minutes with a rotating camera and 80 rendered frames, accepting a replacement train only on reversal at the terminal. [Triangle contacts](evidence/clip-diff.json) matched across the two sweeps with 1,768 distinct contacts each, including tunnel checks. Existing contacts remain. Instanced building clearance uses the separate transit rig.

[Ten simulated minutes](evidence/district-endurance.json) exercised five circuits of six teleports, camera rotation and all six presets over 18,000 simulation steps without drawing frames. The first run uncovered a parked-vehicle group leak. Releasing nested parking groups during full-tree disposal bounded parking groups to 5–9 in the repeat. Tile and collider counts matched by location across laps 2–5. This tests retained scene objects, not GPU memory or heap size.

A separate [original](evidence/retention-before.json) and [reconstruction](evidence/retention-after.json) run drew once at each stop and forced Chrome garbage collection after every lap. The two browsers ran concurrently, so use these for memory only. From lap 1 to 5 the JS heap grew from 186.4 to 188.4 MB for the original and from 193.4 to 195.3 MB for reconstruction. Backing storage ended at 569.0 and 540.1 MB respectively. Renderer counts ended at 1,544 geometries and 347 textures versus 1,546 and 349. These figures do not measure GPU bytes or rule out slower leaks.

## Limits and expansion

- Review the 43 unmatched municipal segments and isolated endpoints individually before extending routes through protected areas.
- Architecture and backyard treatments are procedural approximations. The audit does not establish individual property accuracy or cover every prop, mission, ride or route.
- Full campaign, remote multiplayer under network jitter, long continuously rendered traversal, GPU memory profiling and hardware GPU/phone validation remain open.
- Expand the source envelope, allowlists, export bounds, style selection and outside controls together. Refresh original bakes first after base road or transit changes.
