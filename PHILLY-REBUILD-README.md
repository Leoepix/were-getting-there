# Philly 1:1 rebuild: handoff README

This file is for a Claude (or any coding agent) picking up this project with no earlier context. It covers the goal, how the owner wants things done, what exists, what is broken, what comes next, and where everything lives.

- **Repository:** https://github.com/Leoepix/were-getting-there (public)
- **State described here:** January 1, 2027, 2:45 PM Eastern. Fetch the branch and read the newest commits before trusting any status below.
- **Everything left to do, including the main game's content:** [PHILLY-TODO.md](PHILLY-TODO.md)
- **What changed lately, and what is being built:** the top of [CHANGELOG.md](CHANGELOG.md)
- **Road and rail fixes, with coordinates:** [docs/handover.md](docs/handover.md)
- **Quotes** are the owner's own words.

## Start here

The newest build is on `dox-branch-map-rebuild`. Work there, **not** on `main`.

```sh
git clone --depth 1 -b dox-branch-map-rebuild https://github.com/Leoepix/were-getting-there.git
cd were-getting-there
python3 play.py
```

The download is about 1 GB on disk. Then open http://127.0.0.1:8172/. You only need Git, Python 3 and a browser. On Windows, `py play.py` does the same, and double-clicking `PLAY.bat` should too: its server was fixed and tested, but not on Windows. The map data is already in the repo. Leave out `--depth 1` if you want the full history.

**Message to paste into the new Claude, along with this file:**

> Read this README fully. Clone the repo, check out `dox-branch-map-rebuild`, and read `PHILLY-TODO.md`. Tell me in a few lines what is newer than these files and what you would do next. For road or rail work, also read `docs/handover.md` and `docs/highways-todo.md`.

## The goal

The original game, "We're Getting There", is a first-person open-world Philadelphia in the browser: real streets and SEPTA routes, 30 stamps to collect, jobs, quests, and a boss under City Hall. It runs on three.js with plain scripts and no build step. Its map was squeezed to 0.3 of real size.

The rebuild makes the city again at true 1:1, where one unit is one real meter. Once the map is right, the old gameplay goes back on top.

> "im rebuilding the entire game from the ground up"

> "we're making the 1;1 build remember from the ground up, where we'll paste the game on top"

What you play today is a map you can walk, fly over and ride trains in, with the original game's player and movement (docs/player.md). It saves by itself, with cash, an inventory and markers for the original's places and friends (docs/ride.md). Driving, pedestrians and car traffic (docs/traffic.md) have been rebuilt for this map. The stamp minigames, friends' quests, bosses, the main story, jobs, races, random events, heists, homes, shops, side stories, city challenges and SEPTA+ are in too. PHILLY-TODO.md says what is still missing.

## How the owner wants it done

### The rules that matter most

- **Realism first.** "the most important part of this process is striving for realism, basing all of our decisions off of a realistic version of philly, using real data from whatever sources are available to solve issues."
- **Road clipping is the oldest problem.** "major road clipping still has persisted over numberous generations." Fix the pattern across the whole city, not only the reported spot.
- **Underpass rule.** "we should just make as a general rule, if a road runs under the highway or interstate, just add a underpass to it to avoid clipping."
- **Buses waited for the roads** and are in now. "i think we need to hold back on the bus update until we can make sure every road is working fine without clipping".
- **It has to run well.** "we need this to run properly you know".
- **Follow the numbered phase order** below. "always consult to the numbered deploy order".
- Earlier notes also say small shifts in position or height are fine where exact data looks wrong, as long as they are done carefully.

### Buildings

- Keep the original game's look. "this keeps the goofy vibe of the original game too."
- The original houses were liked, but "they were too small for spacing and would leave huge gaps in the blocks." The old build also "lacked building variety, and skyscrapers didnt look good."
- "philly has its fair share of unique and notable buildings, which will require their own unique model."
- Free models are fine as help, but "not for every building though, we need to do it tastefully and realistically". Philly has a "very distinct look".
- The current home types and landmarks are approved ("looks amazing"), and so are the houses on the streets. Don't restyle them.

### Parks and trees

- "i love parks and they should be realistic in game."
- Rittenhouse Square is approved: "looks perfect, dont go further."
- Parks outside Center City: "we can roughly just add a fountain and some basic paths to each."
- The Wissahickon is the exception: "that needs real planning since its so large". The approved plan is further down.
- Trees use the original game's style. The city lists about 151,000; that many aren't needed, "we can just roughly estimate". More in busy areas, and don't load them all at once.

### Transit

- "we intend to fully port every piece of transit to philly by the way"
- "every station needs to be perfect, excruciating detail" and "every route perfect also." Compare each station with photos of the real one before building it.
- PATCO was first limited to "just a little into camden and slightly beyond". On 2026-12-31 the owner asked to "Extend the PATCO train line", and it now runs to Lindenwold.
- Station stairs may move from their mapped spot, but must sit parallel to the road and off the roadway.
- Of the old transit code, only the models were expected to be useful. The new system replaces the rest.

### Working together

- Test in Safari by default. Most automated tests so far ran in Chromium, so say plainly when Safari hasn't been checked.
- "Launch in Safari" means start the build and open it for them. A direct link to the spot is the best way to show a change.
- Screenshots and short plain answers work well. Technical detail can stay in the docs.
- When a batch of fixes is finished, it goes to `dox-branch-map-rebuild`, "so chatgpt can intake the new changes and start helping us bring old changes back in".
- Keep the rebuild off `main`, with no pull requests, until the owner says so.

## Branches

| Branch | What it holds |
| --- | --- |
| `dox-branch-map-rebuild` | **The live build.** Everything below is merged here |
| `claude/project-thread-pspl4e`, `-q1tafz`, `-4dty1t` | The earlier live build, station rebuild and road fixes. All merged, nothing left to take |
| `claude/project-thread-4whlu3`, `-muz8ar`, `-o1x45h` | Buildings, parks and trees, and the 18th & Walnut street details. All merged |
| `main` | The original 0.3-scale game, with all its gameplay. Leave it alone until the owner says otherwise |
| `philly-architecture` (PR 56) | An older 1:2 attempt. The owner chose the 1:1 rebuild instead. Useful only for borrowing models |

**Not on GitHub:** the in-game issue reports. The pictures and notes are only on the owner's computer, in a folder called `issue-reports` beside the game folder. Ask for that folder if you need the pictures. The open ones are described below.

## What is built

**City and terrain**
- All of Philadelphia inside the city line at real size, with real hills and 546,000 real building outlines, loaded in pieces as you move.
- Past the city line: the Main Line, Delco, Norristown and King of Prussia, with roads, railways and homes from real data. See `docs/suburbs.md`.

**Roads**
- Streets are real 3D surfaces, not paint on the ground. Highways and bridges sit at heights measured by a 2022 laser survey.
- Underpasses opened citywide, about 860 streets by the road work's own count. I-95 stands on viaducts and has drive-through tunnels near Penn's Landing.
- About 35,000 crosswalks fitted from curb to curb, plus stop lines, lane lines and bike lanes.

**Ground**
- Asphalt, sidewalks, parking lots, yards, lawns, woods and riverbanks, painted from city surveys.

**Buildings**
- Every outline has a designed model. The city's property and zoning records give 99% of them a real use, so shops and offices are where they really are.
- Detailed landmarks: City Hall, One and Two Liberty, Art Museum, both Comcast towers, BNY Mellon, PSFS, Independence Hall, Christ Church and Cira Centre.
- Shops carry real store names, up to 100 in each neighborhood and town (docs/buildings.md). The rest keep invented names. About three in four of the named shops can be walked into through their own door (docs/stores.md); other buildings stay closed.

**Trains and trolleys**
- Rideable trains on a timetable on their real tracks: the El, the Broad Street lines (B1 to B3), 13 Regional Rail lines, trolleys T1 to T5 and G1, and PATCO to Lindenwold.
- Tunnels, stations and stairs down from the street. Underground depths are estimates, because no published depths were found.

**Parks**
- Rittenhouse Square in full detail, and the whole Wissahickon: Forbidden Drive, trails, bridges, creek and woods.

**Tools in the game**
- Dev mode (` or F2, then T): jump anywhere, board or skip to any train, set time and weather, read back reports. See `docs/dev-mode.md`.
- Freecam that drops you where you flew, a zoomable map with a transit overlay, and an issue reporter.
- Street details citywide: signals, signs, streetlights, bins, shelters (`docs/street-details.md`).

## In progress and still broken

The full list, with coordinates, files, checks to rerun and traps, is in [docs/handover.md](docs/handover.md). In short:

- **Bridge ends** that still look wrong, and uneven ground beside I-95.
- **Highways and interchanges:** [docs/highways-todo.md](docs/highways-todo.md).
- **Checks owed:** the citywide train clearance scan, underpasses and ramps, and everything in Safari.

### Older known problems

- A walker still gets stuck on Roosevelt Blvd near (-559, -7303).
- I-76 by Manayunk: a hillside covers a corner at (-6797, -9207), and there is a 1.3 m hump at (-5215, -7893).
- Bridges at (2279, -12139) sit too low over a street.
- A few Wissahickon trail spots stop you; they are listed in `docs/parks.md`.
- 30th Street: the El and trolleys share one level under the railroad. The depths are estimates.
- The owner flagged a "highway floating" west of the river at 39.96036, -75.18189. Check whether later road work fixed it.
- Drawing Aramingo Ave at I-95 got slower with the new underpasses, from 6.3 to 10.3 ms a frame. It still held 60 fps on the owner's Mac. The cause hasn't been found.
- Most of the recent work has not been checked by automated tests in Safari.

## To-do list

Everything left to do is in one file: [PHILLY-TODO.md](PHILLY-TODO.md). It has the main game's content, the owner's changes and the open fixes.

The owner's phase order, with where each phase stands:

1. **Terrain and city streaming.** Done.
2. **Roads, highways, railways, freecam.** Done as a base. 2.1, the infrastructure fixes, has spots left.
3. **Buildings.** Mostly done. Three landmarks are left.
4. **Trees and parks.** Done, with small fixes left.
5. **Street details.** Done citywide.
6. **Vehicles, people and transit.** Done as a base: trains, buses, driving, traffic, people and police.
7. **Bring back the original gameplay,** quests and interiors. **This is the current work.**
8. **Citywide inspection,** with an optimization update and a graphics update.

### Bus spec (built, see `docs/buses.md`)

- Every stop modeled after the real one, with signs.
- Every route has a rideable bus at normal intervals, driving its real route on the road.
- Accurate route numbers and rotating destination signs on the buses.
- Riders sometimes get on and off at stops. "just look at the original game and how bus's worked there and use those features."
- It is SEPTA's network of December 2026, the owner's choice, not the one that starts on February 21, 2027.

### Wissahickon plan (approved; the drive, trails and bridges are built)

1. Play the Valley Green to Devil's Pool trial in Safari, measure the speed, and adjust tree distances.
2. Finish Forbidden Drive in both directions.
3. Add side trails and upper woods by rule. The forest grows from a formula as you move and is never stored tree by tree.
4. Add the remaining landmarks one at a time: Thomas Mill Covered Bridge, the Teedyuscung and Toleration statues, Mom Rinker's Rock, Gorgas Cave, Rittenhouse Town and the Environmental Center.

Detail follows where people walk: full models at landmarks, rich detail along Forbidden Drive, simple dirt paths elsewhere, and generated trees between them.

## Playing and testing

**Controls**

| Key | Action |
| --- | --- |
| WASD, Shift, mouse | Walk, sprint, look. Click to capture the mouse, Esc to free it |
| Space, X | Jump, dodge |
| V | First or third person |
| 1 to 9, 0 | A kind of weapon each, empty hands (docs/guns.md) |
| Z, H | Weapon wheel, gun away or out (docs/guns.md) |
| K | Skill map: levels, perks (docs/skills.md) |
| Q | Crouch |
| Click, right click, R | Shoot, aim, reload while a gun is out |
| B | Report an issue, also with a gun out |
| F2, then F | Dev mode, freecam on or off. E and Q go up and down |
| G | City map: scroll to zoom, drag to move, click a street or station to go there |
| R | Report a problem: click the spot, add a note, press Enter |

**Useful links**
- `?start=cityhall`, `rittenhousesq`, `hazel`, `clarion`, `devilspool`, `bsl` (a Broad Street Line platform), `yard` (30th Street lower level), `18th`. The repo's `README.md` lists more.
- `?station=Susquehanna-Dauphin` stands you on a subway platform. Add `&line=R` for Regional Rail or `&line=T` for trolleys.
- `?cam=x,y,z,yaw,pitch` opens an exact freecam view.

**Issue reports** save to `issue-reports` beside the game folder, but only when the game runs through `play.py`. With any other server they go to Downloads.

**Automated tests** need Node, Playwright and Chrome, with the game running on port 8172:

| Command | Checks |
| --- | --- |
| `node raw/rig/under.cjs` | Walking through underpasses and tunnels |
| `node raw/rig/ramps.cjs` | Ramps and bridge approaches |
| `node raw/rig/corridor.cjs`, `station-link.cjs` | Vine Street, and I-76 by 30th Street |
| `node raw/rig/rails.cjs` | Every platform can be walked to the street. `PART=0/3` splits it up |
| `node raw/rig/railclip.cjs` | Nothing stands in a train's way. `PART=0/4` splits it up |
| `node raw/rig/metro.cjs` | The El |
| `node raw/rig/streaming.cjs` | The map keeps up with a car at 95 m/s |
| `node raw/rig/guns.cjs` | Every gun hits, walls stop bullets, reloads, keys |
| `node raw/rig/skills.cjs` | XP, perks, the skill map, its dev buttons |
| `node raw/rig/player.cjs` | Running, jumping and dodging against walls, falls, health |
| `node raw/rig/stores.cjs` | Walks into the gun shops, buys a gun, and the building is whole again afterwards |
| `node raw/rig/npcs.cjs` | People walk, nobody inside buildings, police come and go |
| `node raw/rig/riders.cjs` | People in train stations wait, wander, board and get off; nobody leaves the floor |
| `node raw/rig/parks.cjs`, `buildings.cjs`, `freecam.cjs`, `citymap.cjs`, `report.cjs` | One feature each |

Not every failure is new: `rails.cjs` gives a false alarm at Chestnut Hill East, `regions.cjs` times out in cloud browsers, and `districts.cjs` fails at the map overlay, probably because the map page was replaced.

**Passing tests don't prove a road looks right.** Earlier versions passed while visible breaks remained, so always look at screenshots of the spots you changed.

## Technical guide

**Coordinates.** x is meters east, z is meters south, y is height, and City Hall is close to the origin.

**Which docs to trust.** `CLAUDE.md` and `TODO.md` mostly describe the **original** game. For the rebuild, use the docs below. The roadmap in the repo's `README.md` and parts of `docs/rebuild.md` are older than this file.

| Topic | Doc | Main code |
| --- | --- | --- |
| Overall build | `docs/rebuild.md` | `js/rebuild.js`, `js/geography.js` |
| Streets, markings, bike lanes | `docs/roads.md` | `js/road-surface.js`, `js/roads.js` |
| Highways, bridges, heights | `docs/highway-phase.md` | `js/highway-phase.js`, `js/interchange.js` |
| Loading at car speed | `docs/streaming.md` | `js/pace.js`, `js/rebuild.js`, `js/geography.js` |
| Ground surfaces | `docs/ground.md` | `js/ground-cover.js`, `js/surface-detail.js` |
| Buildings | `docs/buildings.md` | `js/model-stream.js`, `js/block-types.js`, `js/home-types.js`, `js/landmarks-real.js` |
| Trains, trolleys, stations | `docs/rail.md` | `js/rails.js`, `js/stations.js`, `js/trains.js` |
| Buses, stops, Indego | `docs/buses.md` | `js/buses.js`, `js/buscars.js`, `js/bus-stops.js`, `js/bike-share.js` |
| The El | `docs/metro.md` | `js/metro.js` |
| The player, movement, health | `docs/player.md` | `js/hero.js`, `js/player.js` |
| Guns | `docs/guns.md` | `js/guns.js`, `js/arms.js`, `js/gun-sounds.js`, `js/gun-effects.js`, `js/weapon-wheel.js`, `js/gun-parts.js` |
| People and police | `docs/npcs.md` | `js/walkways.js`, `js/crowd.js`, `js/riders.js`, `js/police.js` |
| Shops you walk into | `docs/stores.md` | `js/stores.js`, `js/store-kinds.js`, `raw/blender/stores.py` |
| Skills | `docs/skills.md` | `js/skills.js`, `js/gun-perks.js`, `js/skill-map.js`, `js/moves.js`, `js/melee.js`, `js/grit.js`, `js/sneak.js`, `js/hustle.js`, `js/goons.js` |
| Parks | `docs/parks.md` | `js/parks.js`, `js/wild.js` |
| Street details | `docs/street-details.md` | `js/street-details.js` |
| Vehicles and driving | `docs/cars.md` | `js/driver.js`, `js/car-specs.js`, `js/drive-physics.js`, `js/car-models.js` |
| PHL airport | `docs/airport.md` | `js/airport.js`, `map/airport/` |
| Stadiums | `docs/stadiums.md` | `js/stadiums.js`, `js/stadium-*.js` |
| Chinatown | `docs/chinatown.md` | `js/chinatown.js` |
| Eastern State Penitentiary | `docs/penitentiary.md` | `js/penitentiary.js` |
| Willow Grove Park Mall | `docs/willow-grove.md` | `js/willow-grove.js` |
| Short waits for buses and trains | `docs/buses.md`, `docs/rail.md` | `js/short-wait.js`, `js/buses.js` |
| Driving trains, super speed, express trains | `docs/driving-trains.md` | `js/operator.js`, `js/express-city.js` |
| Saves, cash, inventory, quest list | `docs/ride.md` | `js/ride.js`, `js/bag.js`, `js/quests.js` |
| Main story and bosses | `docs/main-story.md`, `docs/bosses.md` | `js/depths.js`, `js/story-film.js`, `js/bosses.js` |
| Friend quests | `docs/friend-quests.md` | `js/friend-quests.js`, `js/friend-kit.js` |
| Stamp and neighborhood minigames, city challenges | `docs/minigames.md`, `docs/hood-games.md`, `docs/city-games.md` | `js/mini-host.js`, `js/stamps.js`, `js/hood-games.js`, `js/city-games.js` |
| Jobs, deliveries, races | `docs/jobs.md` | `js/city-jobs.js` |
| Random events and disasters | `docs/events.md` | `js/events.js`, `js/events-party.js`, `js/disasters-city.js` |
| Heists, tow lots, traffic jams | `docs/heists.md` | `js/heist-city.js`, `js/street-work.js` |
| Tire runs, clinic escorts, car theft | `docs/crime-work.md` | `js/tire-runs.js`, `js/clinic-escorts.js`, `js/car-theft.js` |
| Robbing stores | `docs/robberies.md` | `js/stickup.js` |
| Musician missions and side stories | `docs/side-stories.md` | `js/star-missions.js`, `js/dead-air.js`, `js/spa-city.js`, `js/river-city.js` |
| Bank, homes, cars for sale | `docs/bank-homes-cars.md` | `js/bank-city.js`, `js/home-city.js`, `js/motor-city.js` |
| The phone | `docs/phone.md` | `js/phone-city.js`, `js/handset.js` |
| Fishing | `docs/fishing.md` | `js/fishing.js` |
| Diseases, clinics, the Ebola quest | `docs/diseases.md` | `js/diseases.js`, `js/sick-city.js`, `js/twentyone.js` |
| Neighbors, wise dox, Woods Party | `docs/neighbors.md`, `docs/woods-party.md` | `js/neighbors.js`, `js/wise-dox.js`, `js/woods-party.js` |
| SEPTA+ | `docs/septa-plus.md` | `js/plus-land.js`, `js/plus-city.js` |
| Car traffic | `docs/traffic.md` | `js/traffic.js` |
| Screen and menus | `docs/hud.md` | `js/hud.js`, `css/hud.css` |

Generated map data is in `map/`, and the Python scripts that make it are in `raw/rebuild/`. On the road side, `under.py` opens underpasses (writes `map/under/`) and `markings.py` makes the crosswalks and lane lines (writes `map/markings/`).

**Traps already hit**

- **Don't merge `map/*.bin` files with git.** They are compressed and rewritten by several scripts. Take one side whole, or rerun the scripts in order. For rail, follow the script order in `docs/handover.md`.
- **Run the road scripts in this order:** `grade.py`, `markings.py`, `under.py`, `bridges.py`. Rerun the last two whenever `map/rails.bin` changes. `under.py` and `markings.py` need survey and city downloads that aren't in the repo, so fetch those again first. Playing the game doesn't need them. Don't commit a whole new run: bring over single places with `patch.py` (see `docs/highways-todo.md`).
- **`under.py` only lowers ground.** It leaves the area around station stairs alone. Stairs have fixed heights, so don't change the ground beside them.
- **The old road generator stays off.** Mixing old roads with survey data caused the original clipping.
- **The terrain was measured from the air.** It has solid banks under bridges and counts park covers over sunken highways as ground.
- **Script order matters** in `index.html`, because later files extend earlier ones.
- **Put anything new that lies on a street through `RoadSurface.Drape`,** or it will flicker or leave gaps where map tiles meet.
- **At 30th Street, the parking deck is real** and the railyard runs underneath it. The spot beside I-76 is a fenced work yard, not a parking lot.
- **A line that crosses itself** must only be matched to track heading the same way, or trains run on the wrong side.

## Data sources

Full links, dates and credits are in `SOURCES.md` in the repo.

| Data | Source |
| --- | --- |
| Building outlines, streets, curbs, bike lanes, zoning, property use, poles, signals | City of Philadelphia, `services.arcgis.com/fLeGjb7u4uXqeF9q` |
| Ground surfaces, land cover, tree list, 2025 aerial photos | City of Philadelphia, through PASDA |
| Terrain, bridge and track heights | NOAA 2022 Philadelphia laser survey |
| Rail tracks, tunnels, station entrances, trails | OpenStreetMap |
| Park details, platforms, street furniture | Overture Maps (OpenStreetMap data) |
| Routes, stops and schedules | SEPTA's December 2026 feed, in `raw/gtfs8.json` (stored at 0.3 scale; divide by 0.3) |
| Land outside the city | USGS elevation, ESA WorldCover, OpenStreetMap |

**License points**
- OpenStreetMap and Overture data must be credited in the game.
- SEPTA's license allows use of its feed but can be revoked, and it bars commercial use of its trademarks. That matters if the game is ever sold.
- The repo's rules forbid building from Google Street View or Google Earth.
- The repo is public. Don't commit reference photos, photos of people, saves, logs or anything personal.
