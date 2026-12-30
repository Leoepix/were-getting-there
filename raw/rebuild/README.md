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
python verify.py audit
python report.py
python verify.py before after tour
python verify.py drive-boost.js street-physics.js room-traffic.js room-parking.js room-play.js philly.js
```

The verifier starts the local game server, uses a fresh profile per scenario and closes it afterwards. Set PORT to use a different port. ORIGINAL_CITY=1 disables reconstruction for comparison. The baseline export needs an existing checkout with the shipped district-data.js available. The generator writes only that JS file. The harness skips the opening film using TT.start. Browser reports and screenshots go to cache. Review results before copying evidence into this directory.

## Scope and integration

The three allowlists in streets.py select Robert Cheetham's neighborhood polygons. Named subdistricts like Temple and the Italian Market inherit the encompassing polygon. The South list includes the stadium, industrial and Navy Yard districts. The North list stops before the Kensington polygons, Northern Liberties, Fishtown and the Northwest. The separate Riverfront polygon is omitted to avoid extending into the River Wards. Use the geographic polygons over approximate street limits when these disagree. Street corridors must fit inside the union, so border-straddling segments are left to the original network. New rectangular lots and recolored or displaced existing lots must fit wholly inside. This conservative test can leave gaps near a boundary.

The original bake2.html merges streets and removes nearby parallel samples, with a 27-unit spacing threshold for core residential streets and a 42-unit minimum retained run. Original blocks.js and realLots then filter frontage slots for the thinned roads. Replacing the indexed road data would also affect grade, joins, fixes, train and bus alignments, and street-dependent mission coordinates. This layer instead exports the live baseline, checks municipal classes 2–5 and 18 and supplements them with selected OSM ways. Class and direction are source hints. Negative local road IDs never enter the scheduled vehicle graph. Existing terrain, cuts and rail headroom are sampled before baking. Asphalt and shoulders reuse roadStrip, drape and the tile's existing buffers.

Street corridors reserve space first. The bake displaces only unprotected row lots and avoids fixed colliders. It tries progressively shallower fronts along straight runs, keeping sites with at least 23% mapped footprint overlap. The largest contributor supplies approximate height. The result is a simplified street-facing mass, sometimes combining several tiny houses. The city's parcel link is counted for provenance. Separate legal parcel polygons and ownership data are not used. Where footprint evidence is weak, the original lot generator remains in charge. Runtime tests cover land use, parks, water, cuts, reserved space, interaction points, traffic and tracks. Foundations follow the standard terrain and tunnel-roof checks.

The block shell shares the original instanced facade batch and its night shader. Middle distance adds the shoulder, parapet and roof shapes. Nearby tiles add doors, trim, small shop canopies, lit windows, steps and signs. Phone settings omit selected detail. The existing grid controls streaming, eviction, frustum culling and hysteresis. The new layer uses a 32-unit proximity index, groups geometry by tile and skips unrelated tiles. No per-building update loop, per-window lights or new save fields. Destruction and room damage use the normal lot colliders.

In Dev mode, zoom into the map. Turquoise shows additional streets and service roads, coral shows alleys, yellow shows walks and blue shows loaded infill. Full dev readout includes counts. Use District.audit() in the rig for the current streamed area.

## Coverage and density

The baseline export had 673 original road objects intersecting the mask, spanning about 675.5 km inside it, including highways. A road object can cover many municipal segments. The source comparison calls a segment present when at least two of three samples are within 2.2 game units of original roads. It does not prove route connectivity or direction. Segment lengths below are in original geographic scale.

| Class | Source | Present | Added | Added km | Remaining |
|---|---:|---:|---:|---:|---:|
| Small | 4,086 | 551 | 2,138 | 226.7 | 1,397 |
| Local | 4,995 | 4,665 | 189 | 13.6 | 141 |
| Avenue | 2,663 | 2,390 | 188 | 18.4 | 85 |
| Alley | 454 | 2 | 197 | 21.0 | 255 |
| Service | 104 | 6 | 18 | 3.1 | 80 |
| Walk | 79 | 6 | 46 | 4.1 | 27 |

Estimated class 2–5 street coverage rose from 7,606 to 10,121 of 11,744 segments (64.8% to 86.2%). The 99% target remains open. The separate shortcut rows include overlaps with newly added streets in the remaining column. The bake rejected 29 candidates at the terrain and rail screen. [Coverage by neighborhood](evidence/coverage.csv) includes lengths in metres. [Review candidates](evidence/review.csv) include duplicates, short runs and conflicts with protected sites. [400 isolated endpoints](evidence/ends.csv) have no other centerline within 1.5 game units. Some are genuine dead ends.

Of 144,404 selected footprints, 142,828 had a parcel link. The generator proposed 25,724 sites. The live audit found 24,874 new lots after exclusions, all with colliders. Against 18,662 baseline lots wholly inside the polygon, 5,170 displaced lots imply about 38,366 total, or 2.06×. Another 6,049 existing fronts were selected for styling. See [neighborhood estimates](evidence/density.csv). The rounded-data validator found zero outside corridors or lots, overlapping new pairs, intersections with retained buildings or exported fixed obstacles, or new building overlaps with road surfaces. This checks the exported geometry. Dynamic vehicles, interactive props, signs and every playable route need separate tests.

## Performance and visual comparisons

Chrome SwiftShader at 960×540 in disposable desktop profiles. Same TT.geo latitude, longitude, angle, daytime and preset defaults, with four warm-up frames then ten timed frames including GPU readback. Traffic, weather and concurrent work were uncontrolled. These are short comparative render costs. They cannot predict hardware FPS, 1% lows, long-session memory or mobile performance. The paired captures predate the final sign, map, mobile-detail and proximity-filter adjustments. See [all frame times, draw counts, triangles, textures and geometry counts](evidence/performance.json).

| Camera | Mean ms before → after | Calls before → after | Loaded lots before → after | Screens |
|---|---:|---:|---:|---|
| Center City | 2421 → 2690 | 381 → 387 | 4844 → 9393 | [Before](evidence/before-center.jpg) · [After](evidence/after-center.jpg) |
| South | 2141 → 2214 | 359 → 364 | 6802 → 13991 | [Before](evidence/before-south.jpg) · [After](evidence/after-south.jpg) |
| North | 2243 → 2230 | 359 → 351 | 6693 → 12976 | [Before](evidence/before-north.jpg) · [After](evidence/after-north.jpg) |
| Old City | 2812 → 2758 | 603 → 599 | 3775 → 5943 | [Before](evidence/before-old.jpg) · [After](evidence/after-old.jpg) |
| West | 1925 → 2046 | 411 → 412 | 5122 → 5533 | [Before](evidence/before-west.jpg) · [After](evidence/after-west.jpg) |

West's streaming radius reaches the reconstruction area. Counts include distant loaded tiles. Center City was about 11% slower in this sample. GPU and mobile profiling are outstanding. A separate tour rendered [lite](evidence/tour-lite.jpg), [phone](evidence/tour-phone.jpg), [low](evidence/tour-low.jpg), [medium](evidence/tour-med.jpg), [high](evidence/tour-high.jpg), [ultra](evidence/tour-ultra.jpg) and [the dev map](evidence/map.jpg). The destruction probe had one roof ray hit before damage, zero after, and no remaining solid at the center.

## Regression checks

All 163 Node tests passed, including the new street index, grip, tile ownership and bake exclusion checks. The live browser audit counted zero missing infill colliders and zero same-tile overlaps under Town.over. The separate polygon check includes cross-tile comparisons.

With TT.start in fresh profiles, drive-boost, room-traffic, room-parking, room-play and philly passed. These exercise both car types, simulated ownership and handoff, passengers, collisions, room damage, activities, entrances and progression. The first attempt using Game.begin with the film held failed several startup assertions and a wage check. The rig now enters the street directly. street-physics still stops at its live dashboard assertion, including with ORIGINAL_CITY=1. The remaining assertions in that script are unverified. Chrome also logged an unidentified resource 404 with both configurations. Neither run reported a failed district script request.

## Remaining work

- Resolve blocked segments through local parcel and clearance review. Verify each suspected gap against the public street and access data before changing routing. The layer currently supports manual travel, surface grip and map lookup. AI traffic, pedestrians, police and routing still follow their existing networks.
- Add independent parcel boundaries, more historic and industrial frontage types, intersection-specific treatments and authored skyline landmarks. Current generation uses neighborhood palettes and modular geometry.
- Profile traversal and long sessions on real devices before tuning a fourth skyline LOD, transitions and streaming budgets. The complete screenshot itinerary, campaign, networked multiplayer and every transit route have not been replayed.
- For expansion, update the source envelope, polygon allowlists, baseline export bounds, style selection and regression controls together. Refresh the original bakes first whenever transit or base roads change.
