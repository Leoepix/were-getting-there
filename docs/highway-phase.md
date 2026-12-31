# Road bridges and highway markings

[HighwayPhase](../js/highway-phase.js) reads the output of [the transport compiler](../raw/rebuild/transport.py). Highways on the ground are `road` ribbons in `transit.way` too; `transit.main` only remains inside the hand-fitted interchanges. Elevated roads and their contacts use `transit.way`. The compiler reserves the Vine Street cut and Benjamin Franklin Bridge for the dedicated geometry. Cross streets and I-95 below the Franklin retain their own surfaces. No bridge is inferred from the crossing of two lines alone.

The compiler supplies width, elevation and accumulated distance in metres. Line paint uses 3.05 m dashes at 12.2 m intervals. Lane count is estimated from deck width. Markings, widths and deck supports are approximations. Ground paint does not create an elevated surface.

## Geometry

- Adjacent tile records share a miter only at matching three-dimensional endpoints with equal widths. Branches and sharp forks keep separate edges. The renderer suppresses parapets that would cross a nearby lane at the same height.
- Height queries use the actual diagonal and vertex precision of both deck triangles. A contact more than 44 cm from current foot height is ignored. Dropping a tile clears all its contact references, including those indexed across neighboring boundaries.
- The underside is modeled separately from the driving surface. Clear spans receive longitudinal girders. Piers are inferred at intervals in open water, with exclusions for rail and road corridors and the Franklin alignment. No land pier is added without a verified clear site.
- The page index contains bridge-only ends where roads return to terrain. A bare end is a review location, not proof of a broken route. The floor query does not establish legal vehicle directions, usable ramp merges or signal behavior.

## Surveyed heights and approaches

`transport.py` estimates a deck from the ground at its two ends. That left long bridges up to 37 m low, and about 150 decks stopped in the air because the 4 m terrain falls away before the abutment. Three later passes replace those estimates. Run them in this order from raw/rebuild, after joins.py and banks.py, with a scratch directory outside the repo:

    python "$R/outer.py" SCRATCH      # land, rivers and roads past the city limit
    python "$R/survey.py" SCRATCH     # NOAA 2022 point cloud along every bridge and approach, about 1.3 GB cached
    python "$R/grade.py" SCRATCH      # fits the profiles, writes map/transit, map/outer.bin and the terrain pages

outer.py and grade.py edit the generated pages in place. Start again from freshly compiled pages when a source changes. outer.py keeps the first water.bin it sees as SCRATCH/water0.bin, so clear that file then too.

- grade.py fits one smooth curve through each bridge and 320 m of the roads that continue from it. Class 17 is the deck, class 2 the road on the ground. The long river spans have neither, so their unclassified returns are used. A lower deck shows the deck above it, and those points lose their weight.
- An approach that stands above the terrain is a `fill` record (eighth field): the deck ribbon with walls to the ground. `span` marks a bridge continued past the city limit. Reruns replace both.
- Terrain that pokes through a road by less than 4 m is cut down to it. Tiles of the Vine Street cut, the I-76 interchange and 30th Street keep their fitted geometry.
- Piers on land are placed clear of streets, tracks and buildings. Their positions are inferred.
- The survey caught I-95 under reconstruction near Cottman Avenue. The profile there is smoothed through the works.

[Outer](../js/outer.js) draws the land past the limit from USGS elevation and OpenStreetMap water, parks and roads. It is scenery without buildings. Players stop at the limit.

## Shared road surfaces

- [RoadSurface](../js/road-surface.js) holds the one asphalt colour (`ROAD`) and `RoadSurface.Drape`, a small canvas-like API (line, polygon, dash, clip) that cuts pavement and markings to the terrain triangles and lays them 2 cm above. Streets are meshes, not a texture, so their edges stay sharp. Put anything new that lies on a street through it.
- [lay.py](../raw/rebuild/lay.py) decides both edges of every ribbon from the whole network: widths taper, and the arms of a fork stand side by side. A `way` record is `[a, b, width, bridge, distance, mode, name, tag, [edgeA, edgeB], lines]`, an edge is `[left x, z, right x, z, middle x, z]`, and `lines` 0 leaves out the lane markings.
- grade.py also grades the terrain to each highway, keeps neighbouring carriageways at two heights from running through each other (`part`), carries highways two tiles past the limit and refines the land there to 4 m (`refine`), eases I-76 onto the river interchange (`meet`), and ends a highway at a portal where it runs under a cover (`mouths`, `under`). `graph.tunnels` shortens tunnels whose ends lie open in the terrain.
- [lids.py](../raw/rebuild/lids.py) measures the covers over the Vine Street cut in the point cloud, and [vine.py](../raw/rebuild/vine.py) builds the cut from them.
- [decks.py](../raw/rebuild/decks.py) writes the edges of the hand-made river interchange to map/decks.bin. Run it again after changing a width or a path in interchange.js.

The order is vine.py, decks.py, then grade.py on freshly compiled pages.

[clips.py](../raw/rebuild/clips.py) scans the whole city for roads under terrain, ribbons that overlap, low crossings, steps, loose ends, dips and buildings in the road, in about a minute. On 2026-12-30 it went from 407 to 85 places with terrain over a road (two above 1.1 m; about half are past the city limit, which the first scan left out) and from 34 to 6 with overlapping ribbons. `loose` and `dip` also list many places that are right, such as ramps that end on a street. Look at the picture before changing one.

Known: terrain covers a corner of I-76 at (-6797,-9207); I-76 has a 1.3 m hump at (-5215,-7893); bridges at (2279,-12139) stand 3.8 m over a street; five buildings overlap a road (at the airport it is a real passage under the terminal); highway portals are closed, so nothing can drive through a cover yet.

Run `node raw/rig/ramps.cjs 7` with the server up to walk a sample of the joints both ways.

## Suburban ribbons

`js/highway-land.js` reads `map/highway/U_V.bin`; a page with `own: 1` replaces all of `map/suburb`'s ribbons and highway paint there. A row is `[mode, width, distance, kind, lines, x, h, z, X, H, Z, 12 edge numbers]`: width and distance in metres, the rest in cm. `kind` is 0 deck, 1 fill, 2 road. `lines` is 0 none, 1 normal, 2 one-way (drawn like a motorway), plus 4 for a center barrier on the left. These segments carry `past`, and the renderer takes their barrier from `median` instead of working it out.

## Where a highway ribbon meets a street

- A highway on the ground stands about 10 cm above it. Where the land beside it was up to 1.2 m lower, its edge was a ledge nobody could step over, also across a street's lanes where a ramp leaves. `HighwayPhase.level` (called by `js/rebuild.js` after `Cuts.banks`) brings that land up to the road, one 4 m square past its edge. It leaves tracks, stairs, water and hand-made ground alone, and never lifts land through a road.
- `clearOf` in `js/highway-phase.js` ends parapets and dividers where another road crosses at the same height and at an angle. Drawing and collision use the same pieces.
- [missing.py](../raw/rebuild/missing.py) holds bridges the map compiler lacks: City Ave eastbound over the I-76 ramps and the west end of Girard Ave's bridge over the Main Line. Run it after grade.py; bridges.py restores the street behind them.

## Roads below highways

Every street or ramp that runs below a highway gets an open underpass. `python3 raw/rebuild/under.py <scratch>` (about 3 minutes) writes `map/under/`: ground heights under decks and along the streets through them, embankment pieces that become open decks, ramp ends joined to their street, and the inside of the covered stretches of I-95. It only ever lowers ground, and leaves alone the ground around station stairs and the deck beside 30th Street. Run it after grade.py, and again whenever `map/rails.bin` changes.

`under.py` leaves the last 9 m of a bridge on its bank. Land beside those metres that the air survey drew at deck height used to stay as spikes and torn walls, up to 51 m high. `Cuts.banks` in `js/cuts.js` brings such points down to a slope of 0.6 over the open land within 12 m, once, when a tile is built. Points under a road, or near a street, track, stair or building, are left alone. Step 4 of `under.py` holds the same rule, so after its next run the game has little left to do there.

`js/highway-phase.js` draws abutments, tunnel interiors, the median barrier and the parapets. A parapet is left out where the ground beside the deck is level with it, because that is a junction.

`js/cuts.js` holds the walls placed by hand beside 30th Street: the portals of the Powelton yard and of the tracks under JFK Boulevard, the work yard by I-76, and the parked Silverliners. The coordinates follow the terrain and survey tracks; the wall, column and portal details are inferred.

`python3 raw/rebuild/bridges.py` gives every street bridge its street's real width, sidewalks and parapets. `RoadSurface` lifts the street's own paint onto the deck and leaves nothing of it below. `VIADUCTS` and `CLOSED` in under.py hold the two places set by hand: I-95 by the Franklin Bridge stands on columns, and N 5th Street stays at ground level there because PATCO's tunnel roof lies just below it.

Where a deck meets its street, [approach.py](../raw/rebuild/approach.py) (called by bridges.py) carries the road's grade on into the 4 m terrain and bridges.py writes it as `lift`, separate from the `h` of under.py, so it can be run again and again. The squares across the deck's end still slope into the underpass, so an approach slab of 6 m or more (a `ride` record with 17 fields) covers them: asphalt, sidewalks, walls and an abutment. `RoadSurface` cuts the street's pavement along the slab and lays its paint on top. `flat` lists the embankment ribbons this replaces. Ends that go on as a highway, or that were fitted by hand, are left alone.

Test on foot: `node raw/rig/under.cjs 14` walks every 14th crossing and all covered stretches. `ONLY='<street name>'` limits it to one street.

## Verification

The snapshot after the endpoint height pass contained 18,337 road bridge segments. The isolated JS check used the compiled records, a geometry recorder, the map's ground grid for support placement, and the real HighwayPhase floor lookup. For every segment it sampled 10%, 50% and 90% of length, each at the centerline and 72% of the half-width on either side. All 165,033 queries found contact. The largest difference from the linearly interpolated centerline height plus paving depth was 4.0 cm.

A separate check sampled both sides and the center at 17,607 same-width paired through joints. It excluded branches, sharp forks and changes in width. All 52,821 queries found contact, including 2,895 where the owner tiles differed. The check also dropped all tiles and verified that the endpoint contacts disappeared. These tests do not certify real-world elevations, continuity of every bridge approach, or pedestrian and vehicle clearance across every merge.

`js/station-roads.js` lays the bend of Arch Street into Schuylkill Avenue as one outline (`BEND`), copied from the City's curb lines, on the lid over I-76. The lane lines there are inferred.
