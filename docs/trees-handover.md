# Trees, woods and parks: handover

For whoever continues this. Each piece of work has its own section. How the parks work is in [parks.md](parks.md).

## Wissahickon trails, bridges and woods

**Done (2026-12-30).** The whole valley, x -6656 to -1792, z -14848 to -6784: Forbidden Drive (8.3 km), 828 trails, 49 bridges (three more were already in the city map), creek, dams, fences, benches, lamps, and woods whose trees stand where the 2022 laser survey found them.

**Files.** `js/wild.js` (ground, trails, trees, far woods), `js/wild-places.js` (bridges), `raw/parks/wissahickon.py` (makes `map/parks/wissahickon.bin`), `raw/trees/lidar.py` (finds trees in the survey), `raw/rig/wissahickon.cjs` (walk test).

**Checked by script.** Forbidden Drive walked end to end both ways with nothing in the way and no holes. All 49 bridges walked both ways. Every trail longer than 25 m (about 100 km) walked once, and the ones that had blocked spots again after the fixes.

**Settled from the City's 2025 air photos** (`GONE` in wissahickon.py). Two outlines in the city's building file are open walled places with a path through them, not buildings, and are left out: file id 121 beside Forbidden Drive at (-5830,-14502), and 11206 at the Lincoln Drive parking lot, (-2483,-8355). Their low walls are not modelled.

**Left.**
- A spike in the terrain at (-4604,-10102), about 15 m wide and 65 m high where the ground is 43 m, blocks the trail under the Henry Avenue Bridge. It looks like a bridge pier left in the ground heights. For whoever does the terrain.
- The trail ending at (-3037,-8938) meets a raised road there; the walk test reports it, but you can carry on along the road.
- A train wire pole stands on the Lincoln Drive Trail at (-3680,-7006). You can walk round it. In the photo there is no pole on the trail. For whoever does the railways.
- Landmarks have their own section below. `wissahickon.py` keeps trees and rocks out of the rings in `raw/parks/landmarks.json`; run it again after changing the file.
- Speed on a software renderer, against 60e078a at two spots on Forbidden Drive: an ordinary frame costs the same (about 0.2 s both), a frame that redraws the shadows about twice as much (0.96 s against 0.49 s). Probably because the surveyed trees are taller; not looked into. Not measured on a real graphics card, not checked in Safari.

**To run it again.** `python3 raw/trees/lidar.py fetch DIR`, then `find DIR` (8 GB, about 25 minutes), `python3 raw/parks/fetch.py OV`, then `python3 raw/parks/wissahickon.py OV DIR/tops` (half a minute).

<!-- wissahickon landmarks -->
## Wissahickon landmarks

Files and camera links: [wissahickon-landmarks.md](wissahickon-landmarks.md).

- **Done:** Teedyuscung on Council Rock (-4841, -12856), Toleration on Mom Rinker's Rock (-3085, -9188), Gorgas Cave with a walk-in tunnel (-4212, -10109), Historic RittenhouseTown's seven buildings around (-2300, -8560), and the Environmental Center (-6000, -14295).
- **Left, all small:** porches and front steps can't be climbed, because walls block the player by the survey outline. The Center's shed (outline 417562) is still the plain model.
- **Not checked:** Safari. A real graphics card. Wall colours of RittenhouseTown's 208, 209, 210 and barn are estimates, and so are the Center's back and ends.
- **How to continue:** add a builder to `HOUSE` in `js/wild-houses.js` and its outline id to `AT`. Statues and rocks come from `raw/parks/landmarks.py`.
<!-- end wissahickon landmarks -->

<!-- street trees -->
## Street, yard and lot trees

**Done and pushed (December 30, 2026).** 780,385 trees outside the parks at first; about 729,000 since West Philadelphia and Center City were redone (next heading). `?nocitytrees` turns them off. Start at `?start=hazel` to see a street.

| File | What it does |
| --- | --- |
| `js/city-trees.js` | Loads the pages near the player, drops trees that ended up on a road, track, raised road or station stair, narrows crowns beside trains |
| `js/suburb-trees.js` | Draws them, together with the suburbs' own trees |
| `map/trees/street` | The packed trees. `map/trees/park` is the same format, for the other parks |
| `raw/trees/crowns.py` | Finds one tree a crown in West Philadelphia and Center City (60 pages) |
| `raw/trees/street.py` | Places and packs them |
| `raw/rig/city-trees.cjs` | Looks under and over every trunk at nine places, or at `x,z` places you name |

### Branches over roads (December 31, 2026)

About a quarter of the street trees hung into the lanes at car height, because the models' crowns start at 20 to 30% of their height. `prune` in `js/city-trees.js` now raises the lowest leaves of any tree whose crown reaches a roadway to 4.6 m, as far as its height allows (55% of it); small trees that stay under 3.3 m get a crown up to half as wide too. `js/parks.js` does the lifting in the leaf shader: `lift` per tree, `crown` per point. The shadow keeps the old shape. Trees also keep clear of road decks that come from `map/outer` (`Outer.ways`), and crowns stay off raised roads past the city line too. Trees away from roads are unchanged.

### West Philadelphia and Center City, redone (December 31, 2026)

They looked overgrown, Drexel most of all. The first finder read a thin sample of the survey: it split big crowns into several trees, and took roof edges, awnings and poles for trees (some 40 m tall against towers). `crowns.py` reads four times the points and keeps one tree for each crown. 132,006 trees became 80,635 on those 60 pages; Drexel's core 883 became 559, Penn's 1,695 became 1,153, Center City from Broad to about 5th Street 3,056 became 1,828.

- Trunks stand where the City's list has them, else at the crown's middle. Listed trees keep their kind; others get one that fits the street and the height.
- Unlisted trees under 5.5 m or with a crown under 2.9 m wide are left out as shrubs, and trees keep 3.8 m apart outside woods. To thin or thicken, change these two numbers in `street.py`.
- The owner asked not to chase exactness. Trees cut down since 2022 may still stand, for example on the building site at 33rd and Chestnut.
- Trees inside City parks (`map/trees/park`) were not touched.
- Ready-made inputs (`crowns/`, `inventory.json`, `landuse.json`) are in the project's shared files, `trees/`. With only those in SCRATCH the packer redoes these 60 pages and leaves the rest alone. `tops/` and `wild.json` for the rest of the city are not there any more.

**Run the packer again** after streets or buildings change. The game already hides trees that land on a moved road; the packer puts them back at the new curb.

```sh
python3 raw/trees/landuse.py SCRATCH      # City land use
python3 raw/trees/inventory.py SCRATCH    # City tree list
python3 raw/trees/street.py SCRATCH       # about a minute, needs numpy, scipy, shapely 2
```

`SCRATCH` also needs `tops/` (trees found in the 2022 laser survey, by `lidar.py`) and `wild.json` (the outline js/wild.js plants). The project's thread for the Wissahickon made both.

**Left**

- 14 of 3,250 checked trees touch a house or awning, because the model is wider than the building's outline. The check gave places for nine: (-577, 163), (-613, 450), (-541, 396), (-468, 294), (-4129, -2397), (-4944, -533), (9312, -10283), (9315, -10282), (9350, -10179). The fix belongs in the packer: more than 0.75 m between trunk and outline.
- 95,166 trees have the City's recorded kind. Other kinds are estimates, and twelve models stand for all species.
- Not checked: Safari, a real graphics card, and trunks anywhere but the nine places.

**Decisions for the owner:** none open.
<!-- end street trees -->

<!-- city parks -->
## The other city parks

How it works and what is invented: [parks.md](parks.md), "The other parks".

**Done and pushed (December 30, 2026).** Every City park but the Wissahickon and Rittenhouse Square: about 157,000 trees where the 2022 survey found them, 148 km of missing paths, 87 small footbridges, steps, walls, hedges, benches, lamps and 344 fountains. Swann Fountain in Logan Square is at its real size.

**Files.** `js/city-parks.js`, `raw/parks/cityparks.py`, `raw/parks/grounds.cjs`, `map/parks/city`, `map/trees/park`.

**Look at:** `?cam=-597,40,-560,0,-0.6` (Logan Square), `?cam=990,54,640,0.1,-0.5` (Washington Square), `?cam=2467,40,-3300,0,-0.45` (Norris Square), `?cam=-1690,4,5770,0.4,0` (FDR Park), `?cam=-7180,82,700,0.2,-0.45` (Cobbs Creek).

**Checked by script.** All 87 footbridges walked end to end. The few that failed were left out by hand (list in `cityparks.py`). 30 paths walked: none blocked for good, but a bench or low wall brushes a few, for example at (6031, -12967) and (-424, -8669). Trunks at Washington Square, Clark Park and Cobbs Creek: 1 of 1,590 stands under a house edge.

**Not checked:** Safari, a real graphics card, most parks by eye.

**Left.**
- Paths that run into a building outline: (6350, -12725), (-2570, -1973).
- Creeks near the city line show two blues side by side, for example Cobbs Creek at (-7510, 75). That is the ground's water, older than this work.
- Statues, playground equipment and fences are mapped but not drawn.
- All fountains but Swann share one design.

**For the owner to decide:** 315 fountains are invented, following "just add a fountain and some basic paths to each". Many stand in playgrounds and recreation centers. Say so if those should go; it is one line (`PLAIN` in `cityparks.py`).
<!-- end city parks -->
