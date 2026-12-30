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
python validate.py
python verify.py network
python report.py
python overlays.py
python verify.py dispatch.js patrol.js gameplay-check.js gameplay-perf.js
python verify.py probe-before probe-after seed-after seed-before
python verify.py before after tour gallery-before gallery-after
python publish.py
python verify.py drive-boost.js street-physics.js room-traffic.js room-parking.js room-play.js philly.js
```

The verifier starts the local game server, uses a fresh profile per scenario and closes it afterwards. Set PORT to use a different port. ORIGINAL_CITY=1 disables reconstruction for comparison. The baseline export needs an existing checkout with the shipped district-data.js available. The generator writes only that JS file. The harness skips the opening film using TT.start. Browser reports and screenshots go to cache. Review results before committing the evidence produced by publish.py. From the repository root run `node --test raw/rig/*.test.cjs` for unit tests.

## Scope and integration

The three allowlists in streets.py select Robert Cheetham's neighborhood polygons. Named subdistricts like Temple and the Italian Market inherit the encompassing polygon. The South list includes the stadium, industrial and Navy Yard districts. The North list stops before the Kensington polygons, Northern Liberties, Fishtown and the Northwest. The separate Riverfront polygon is omitted to avoid extending into the River Wards. Use the geographic polygons over approximate street limits when these disagree. Street corridors must fit inside the union, so border-straddling segments are left to the original network. New rectangular lots and recolored or displaced existing lots must fit wholly inside. This conservative test can leave gaps near a boundary.

The original bake2.html merges streets and removes nearby parallel samples, with a 27-unit spacing threshold for core residential streets and a 42-unit minimum retained run. Original blocks.js and realLots then filter frontage slots for the thinned roads. Replacing the indexed road data would also affect grade, joins, fixes, train and bus alignments, and street-dependent mission coordinates. This layer instead exports the live baseline, checks municipal classes 2–5 and 18 and supplements them with selected OSM ways. Class and direction are source hints. Negative local road IDs never enter the scheduled vehicle graph. Existing terrain, cuts and rail headroom are sampled before baking. Asphalt and shoulders reuse roadStrip, drape and the tile's existing buffers.

Street corridors reserve space first. The bake narrows and splits runs around fixed obstacles and unsuitable terrain. It displaces unprotected row and large procedural lots, preserving churches and fixed sites. It assigns 489 displaced shop labels to the nearest available candidate fronts within 24 units before runtime exclusions. It tries progressively shallower fronts along straight runs, keeping sites with at least 23% mapped footprint overlap and 55% parcel overlap. The largest contributor supplies approximate height. The result is a simplified street-facing mass, sometimes combining several tiny houses. The bake uses 156,627 parcel polygons and counts footprint links separately. Ownership data is excluded. Where footprint evidence is weak, the original lot generator remains in charge. Runtime tests cover land use, parks, water, cuts, reserved space, interaction points, traffic and tracks. Foundations follow the standard terrain and tunnel-roof checks.

The block shell shares the original instanced facade batch and its night shader. Middle distance adds the shoulder, parapet and roof shapes. Nearby tiles add doors, trim, small shop canopies, lit windows, steps and signs. Historic shutters, upper bays, industrial loading doors and rear garage fronts share the close tile batch. Phone settings omit selected detail. Beyond 165 units the facade shader blends into a simpler window grid, skipping detailed wall shading past 260 units. A per-site cache retains only static suitability. Interaction and mutable keep-out checks still run on reload. The existing grid controls streaming, eviction, frustum culling and hysteresis. The new layer uses a 32-unit proximity index, groups geometry by tile and skips unrelated tiles. No per-building update loop, per-window lights or new save fields. Destruction and room damage use the normal lot colliders.

LocalRouting connects ambient cars and pedestrians at nearby endpoints using height, heading, clearance and municipal direction flags. Cars avoid walks and alleys. Police can request a short A* detour on foot or in a vehicle when a target is obscured. Searches stop at 420 expansions and fall back to normal pursuit. The local layer does not renumber transit lines.

In Dev mode, zoom into the map. Turquoise shows additional streets and service roads, coral shows alleys, yellow shows walks and blue shows loaded infill. Full dev readout includes counts. Use District.audit() in the rig for the current streamed area.

## Coverage and density

The baseline export had 673 original road objects intersecting the mask, spanning about 675.5 km inside it, including highways. A road object can cover many municipal segments. The comparison checks at 18%, 50% and 82% of each source line. Two samples within 2.2 game units of road centerlines count as a match. A nearby parallel street or a partial run can qualify. Only lines of at least one game unit with their buffered corridor inside the selected union qualify. The distance column totals newly matched source lengths at geographic scale.

| Class | Source | Baseline | New matches | Matched km added | Unmatched |
|---|---:|---:|---:|---:|---:|
| Small | 4,086 | 551 | 3,508 | 374.1 | 27 |
| Local | 4,995 | 4,665 | 327 | 25.6 | 3 |
| Avenue | 2,663 | 2,390 | 258 | 27.5 | 15 |
| Alley | 454 | 2 | 450 | 45.4 | 2 |
| Service | 104 | 6 | 96 | 10.8 | 2 |
| Walk | 79 | 6 | 70 | 6.6 | 3 |

Municipal classes 2–5 rose from 7,606 to 11,699 of 11,744 segments (64.8% to 99.62%). The last three rows are separate. The game adds 4,632 pieces totaling 462.9 km. [Coverage by neighborhood](evidence/coverage.csv) separates terrain rejections and other [unresolved segments](evidence/review.csv). Connectivity is a separate question. [765 endpoints](evidence/ends.csv) have no other centerline within 1.5 units, including dead ends and clipped streets.

Of 144,404 footprints, 142,828 had a parcel link. 32,461 sites yielded 31,593 active infill lots. Starting with 18,662 lots and displacing 8,793 gives an estimated 41,462 total (2.22×). Another 4,334 existing fronts qualified for styling. See [neighborhood estimates](evidence/density.csv). Rounded geometry checks found zero outside additions, cross-tile or same-tile overlaps, intersections with retained lots or fixed obstacles, or building-road collisions.

[Massing estimates](evidence/massing.csv) give frontage, footprint and gross floor area in game units plus height bands for proposed sites before runtime exclusions.

## Connectivity and review

Serve the repository root with `python -m http.server 8000 --bind 127.0.0.1` and open [the street audit](http://127.0.0.1:8000/raw/rebuild/audit-map.html). Select a neighborhood, class and travel mode. Green and blue show existing and newly matched source segments. Red marks missing lines, gray marks exclusions and yellow marks actual isolated game pieces. The optional lot overlay draws candidate footprints. For optional surveyed footprints, parcel outlines, retained and displaced lots and protected obstacles, run overlays.py after the bake, expand Local GIS overlays and zoom into a block. These 469 optional tiles stay in the local cache. The game loads none of this review data. Run `python -c "import publish; publish.standalone('audit.html')"` here to create a portable viewer without the optional GIS tiles.

For obstructed corridors, streets.py tries offsets up to 1.95 units and tests up to six units of forward extension at an open end. It keeps the polygon and protected-site checks. The terrain screen retries narrower approaches and retains short safe pieces. This reduced isolated endpoints from 926 to 765. Of the 45 remaining unmatched municipal streets, 26 failed terrain screening and 19 lack enough unobstructed geometry.

The [network audit](evidence/connectivity.json) probes the road index at most one unit apart, checks nearby centerlines within 1.5 units, rejects grade differences greater than 0.6 and floods local components from numbered surface roads. The driving pass omits alleys, walks and links less than 2.4 units wide. This measures geometric access to the numbered network. It cannot establish universal traversability.

| Mode | Pieces reaching base | Isolated groups | Legal starting directions | Have a turn | Reach base by following turns |
|---|---:|---:|---:|---:|---:|
| Walk | 4,502 / 4,632 | 97 | 9,264 | 8,390 | 8,237 |
| Drive | 4,157 / 4,275 | 87 | 5,517 | 4,784 | 4,641 |

The last column traces actual endpoint decisions backward from exits, including direction flags and the colliders loaded at audit time. With straight-ahead priority alone, 7,569 walking and 4,254 driving directions reached an exit. The new search considers up to 32 turn candidates when alternatives exist. Some cul-de-sacs, interior crossings and clipped segments have no endpoint turn.

## Performance and visual comparisons

[52 paired captures](evidence/gallery.md) match camera transforms and time on Lite, including eight outside controls. The separate [timing samples](evidence/performance.json) used Chrome SwiftShader at 960×540, four warm-up frames, then ten frames including GPU readback at each TT.geo target. The five matched camera pairs used High and clear weather. The baseline used originalCity before the new draw order and shader changes. The reconstruction used the updated renderer before the final junction lookahead and single-face detail changes. Traffic and concurrent machine load varied. The larger Lite gallery predates the latest geometry and upstream model changes.

Opaque building instances now draw before street furniture and sort once on tile creation. Shadow and ambient occlusion samples rotate a vector in the shader with the same tap counts. Across 50 frames per configuration the mean went from 3,281 to 3,220 ms (1.9% lower). The median went from 3,278 to 3,191 ms and the 95th percentile from 4,309 to 4,204 ms. North was 8% slower in this run. These short tests have insufficient samples for reliable 1% lows.

| Camera | Mean ms before → after | Calls before → after | Loaded lots before → after | Screens |
|---|---:|---:|---:|---|
| Center City | 3425 → 3407 | 406 → 398 | 4844 → 10422 | [Before](evidence/before-center.jpg) · [After](evidence/after-center.jpg) |
| South | 3452 → 3144 | 399 → 396 | 6802 → 15033 | [Before](evidence/before-south.jpg) · [After](evidence/after-south.jpg) |
| North | 2847 → 3075 | 387 → 381 | 6693 → 14155 | [Before](evidence/before-north.jpg) · [After](evidence/after-north.jpg) |
| Old City | 4206 → 4068 | 612 → 604 | 3775 → 6448 | [Before](evidence/before-old.jpg) · [After](evidence/after-old.jpg) |
| West | 2476 → 2405 | 423 → 428 | 5122 → 5565 | [Before](evidence/before-west.jpg) · [After](evidence/after-west.jpg) |

A [separate North run](evidence/north.json) on the updated renderer compared originalCity (2,430 ms), reconstruction with box details (2,589 ms) and reconstruction with flush door, window and trim panels (2,730 ms). A second comparison fixed the initial random seed and reversed the order. OriginalCity averaged 2,751 ms against 2,757 ms for reconstruction (+0.2%). The scene has more geometry and the observed timings vary enough that these runs cannot establish a speedup at this location. Each new panel uses two triangles in place of twelve. Projecting features retain their depth. The historical boxes sample was saved as cache/probe-boxes.json before changing the mesh.

West's streaming radius reaches the reconstruction area. Counts include distant loaded tiles. These short software-rendered samples cannot establish device frame rates. GPU and mobile profiling are outstanding. A separate tour rendered [lite](evidence/tour-lite.jpg), [phone](evidence/tour-phone.jpg), [low](evidence/tour-low.jpg), [medium](evidence/tour-med.jpg), [high](evidence/tour-high.jpg), [ultra](evidence/tour-ultra.jpg) and [the dev map](evidence/map.jpg). The destruction probe had one roof ray hit before damage, zero after, and no remaining solid at the center.

The CPU-only gameplay-perf.js rig ran 600 simulation frames per stop after 90 warm-up frames. [Original city](evidence/cpu-before.json) and [reconstruction](evidence/cpu-after.json) means in milliseconds were 1.69 → 1.85 at City Hall, 0.64 → 0.63 at Havertown and 1.24 → 1.41 on the El at Berks. The largest 95th percentile went from 2.7 to 3.0 ms. Use ORIGINAL_CITY=1 to repeat the baseline. This is separate from GPU readback.

## Regression checks

All 187 Node tests passed after the local updater merge. gameplay-check.js passed legacy save recovery, 281 rail locations, same-size resize, 2D and 3D mini games and train return. The browser audit found zero missing infill colliders or same-tile overlaps. Sampling both directions of 170 transit lines every 1.2 game units in the test envelope plus interactions produced 562,163 clearance checks. One Chestnut Hill West conflict prompted a wider rail margin. The repeat found zero conflicts.

drive-boost, room-traffic, room-parking, room-play, philly and street-physics passed with TT.start. After integrating the patrol update, dispatch.js passed delayed arrival, occlusion, pursuit, cover, warning and escape checks. patrol.js passed with four meshes and 1,168 triangles. Local detours use only the last reported target and yield to dispatch cover and retirement. The dashboard fixture now inspects the active cabin, and the wage fixture isolates unrelated goal rewards. district-live exercises twelve visits across six presets, traffic and pedestrian updates, directional restrictions, turns and police waypoints. The post-merge run sampled 49 walkers and 47 cars on local roads, returned 12 police waypoints and found 9 valid turns in 12 probes. Counts are observations across visits. The stream held 20–102 tiles.

## Limits and expansion

- Review the 45 unmatched municipal segments and isolated endpoints individually before extending routes through protected areas.
- Architecture and backyard treatments are procedural approximations. The audit does not establish individual property accuracy or cover every prop, mission, ride or route.
- Run full campaign, live multiplayer, long traversal, memory and hardware GPU/phone tests before setting performance budgets.
- Expand the source envelope, allowlists, export bounds, style selection and outside controls together. Refresh original bakes first after base road or transit changes.
