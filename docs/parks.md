# Parks in the 1:1 map

Two parks are in: Rittenhouse Square in full, and the whole Wissahickon valley from the Schuylkill to the city line: all of Forbidden Drive, 828 trails (115 km), 52 bridges, creek, dams and woods. Starts: `?start=rittenhousesq`, `valleygreen`, `forbidden`, `devilspool`. `?noparks` turns everything off, for comparing speed.

| File | What it does |
| --- | --- |
| js/parks.js | Loads map/parks, builds a park in slices of 3.5 ms a frame, tree pools, materials |
| js/wild.js | The Wissahickon by rule: woods, level trails, creek, rocks, dams, the arch; Valley Green Inn |
| js/wild-places.js | The Wissahickon's bridges: timber, steel, stone arches, the red Thomas Mill Covered Bridge. Their decks and rails |
| map/parks/index.json | Which parks exist, where, and the line of Forbidden Drive |
| map/parks/rittenhouse.bin | From raw/blender/park_pack.py |
| map/parks/wissahickon.bin | From raw/parks/wissahickon.py, half a minute. Needs fetch.py's Overture files and the tree tops of raw/trees/lidar.py |
| map/parks/trees.bin, leaves.png | From raw/blender/tree_pack.py |
| raw/rig/wissahickon.cjs | Walks Forbidden Drive, the bridges and the trails, in parts: `drive 0 4`, `bridges 0 2`, `trails 0 3` |
| raw/rig/parks.cjs | Walks both parks, checks solids, bare ground at the seams of Forbidden Drive, build time and clean-up |

## Hooks in shared files

Keep these when merging:

- index.html: `js/parks.js` and `js/wild.js`, after model-stream.js, before report.js.
- rebuild.js `boot`: `Parks.init()` before `Survey.load()`, `Parks.load()` after `buildWeather()`.
- rebuild.js `stream`: `Parks.update(focus,all)` last.
- rebuild.js `move`: `Parks.floor(x,z,y)` as the last choice for `deck`.
- rebuild.js `starts` and the `?start=` list: four entries at the end of each, in the same order.
- geography.js `load`: `Parks.claim(id,t)` for each tile. Inside the Wissahickon box it removes trails that the city lists as streets, and Forbidden Drive's asphalt, and sets `t.wild`.
- blocks-rebuild.js: where `D.wild` is set, creeks are not painted on the ground, because wild.js draws level water.
- ground-cover.js `tile`: where `t.wild` is set, surveyed water becomes woodland, and surveyed road within 10 m of Forbidden Drive (`t.drive`) becomes earth.

## Rules

- No heights are stored. Everything reads `Rebuild.surface`, so terrain can be regraded without packing parks again. Flat pieces are cut along the 4 m terrain triangles.
- Trees: full models to 46 m, light ones to 150 m, then one treetop surface over a wood. A square's trees stay light to 620 m. A tree's place, kind and size come from its position, so a wood always grows back the same.
- Trails are level across, raised at most 0.3 m above their middle. `Wild.floor` holds the player up and eases off 0.7 m beyond the edge.
- After changing streets or buildings near the park, run wissahickon.py again: trees keep clear of what was there when it ran.

## Known

- Forbidden Drive can be walked end to end both ways. Beside Valley Green Inn, from (-4679,-11525) to (-4787,-11697), it is Valley Green Road, a paved city street.
- Spots that stop the player: the bridge ends at (-3666,-6943) and (-4088,-10458), and trails at (-4413,-12068), (-5836,-14504), (-4559,-11491) and (-2873,-8713). About 14 km of the 115 km of trails were walked.
- The creek can be walked on. Horses, people and leaves on the ground are not in.
- Speed was measured on a software renderer only.

## Trees everywhere else

`js/city-trees.js` holds the city's trees outside js/parks.js, and `js/suburb-trees.js` draws them together with its own: full models to 46 m, light ones to 150 m, plain crowns to the end of the drawn tiles. `?nocitytrees` turns them off.

- `map/trees/street`: 780,385 trees, 3.5 MB in 409 pages. 281,122 stand within 5 m of a curb, the rest in yards, lots and cemeteries. From `raw/trees/street.py`, one minute.
- `map/trees/park`: the same format, for land inside the outlines in raw/parks/parks.json.gz. A missing page or folder is fine.
- Place, height and crown width are the 2022 laser survey's (`raw/trees/lidar.py`). A tree at a street is moved to 0.9 m behind the curb. For 95,166 trees the kind is the City's own record (`raw/trees/inventory.py`), and small listed trees the survey missed are added. Other street trees mostly take a kind listed within 70 m, the rest are drawn by lot from the page's mix (`raw/trees/plan.json`). Twelve models stand for all species; only cherries, plums, crabapples and redbuds are pink.
- Left out: parks, buildings, water, decks, tracks, crosswalks, and industrial, airport and port land (`raw/trees/landuse.py`).
- When roads or buildings move, run `street.py` again. Until then the game leaves out, as a tile loads, any tree on a roadway, bike lane, raised road, track or station stair (`blocked`), and narrows crowns beside trains, the El and raised roads (`room`).
- Soil squares are drawn where the sidewalk is paved.
- Check: `node raw/rig/city-trees.cjs` looks under and over every trunk at nine places. Known: about 0.5% stand under an awning or cornice wider than the building's outline.

## The other parks

`js/city-parks.js` draws paths, steps, footbridges, walls, hedges, benches, lamps and fountains in every City park but the Wissahickon and Rittenhouse Square. `?noparks` turns it off. `raw/parks/cityparks.py` makes the data:

- `map/parks/city/U_V.bin`: deflated JSON for each 1,024 m page, about 0.4 MB in all. `paint` is [width, ground class, points], `lawn` outlines where the ground under trees is grass, `fountains` [ring, 1 if invented], `things` [kind, x, z, turn].
- `map/trees/park/U_V.bin`: 158,000 trees from the 2022 laser survey, each with its kind from the City list where listed, drawn by js/city-trees.js.

How it works:

- Paths and lawns are written into the ground's own cells (`CityParks.paint`, from `GroundCover.tile`), so they lie on the terrain. Only stretches the survey didn't already show as paved are added, 148 km. `GroundCover.page` loads the park page first.
- `CityParks.floor` holds the player up on footbridges. `CityParks.taken(x, z)` tells other code that a path, bridge or fountain is there.
- Hooks: ground-cover.js `page` and `tile`, rebuild.js `stream` and `move`, suburb-trees.js `list`, one script in index.html after wild.js.

Real: tree places and heights, mapped paths, bridges, walls, hedges, benches, lamps, and 29 fountains (Swann in Logan Square at its real 124 feet). Invented, by the owner's rule of a fountain and basic paths in each park: 315 fountains, the paths of 22 parks that had none, and lamps and benches in small parks where nobody mapped any. All fountains share one design. 43 parks had no level open spot for one. Golf courses, farms, the zoo and drainage land get none.

Rebuild after roads, buildings, tracks or ground change (three minutes): `raw/parks/fetch.py`, then `node raw/parks/grounds.cjs REPO GRIDS U_V ...` for the pages, then `cityparks.py`; its first lines name the inputs. `NOTREES=1` skips the trees.

Not in: fences, statues, playground equipment, and footbridges that cross a street, a track or a building.
