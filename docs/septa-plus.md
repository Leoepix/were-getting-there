# SEPTA+ on the 1:1 map

After the story the player builds transit lines and runs them. The kinds, prices, unlocks, words and Pittsburgh are the first game's (`air.js`, `plus.js`, `pitts.js`); everything about the real city is new.

## In the game

- Four seconds after the ending, back on the street, the board offers the network and $4,000. From then on the city map (G) has a **SEPTA+** button: the control room.
- Pick a kind, tap the map for stops (or bends), read what is wrong in red, open it. Lines can be changed (85% of what they cost counts) or taken down (60% back). "Free build" unlocks everything and earns nothing.
- Bus and trolley are open from the start. 2,500 riders a day unlocks subway and regional rail, 9,000 skytrains, 20,000 flying bullets, 30,000 the leg to Pittsburgh. Fares are paid every 2.5 minutes.
- Stations have a lift on the nearest sidewalk (E). Every line can be boarded, ridden and driven like the real ones.
- A bullet that "flies on to Pittsburgh": press E on board at its last stop, or on that platform.
- Dev mode, T, tab You, "SEPTA+": a finished line of each kind, the offer, Pittsburgh at once. None of it is saved.

## Files

| File | What |
| --- | --- |
| `js/plus-land.js` | `PlusLand.make(route, earlier lines)` gives the line and what is wrong with it. `KIND` holds speeds, slopes, heights and sizes |
| `js/plus-city.js` | saved lines (`sync`), money, the control room, guideways, tunnels, stops, lifts, the flight (`West`), dev mode |
| `map/plus.bin` | the land every 32 m and every roof over 11 m, for the whole map. Made by `raw/rebuild/plus-survey.cjs`; run it again after big map changes |
| `css/plus.css` | the control room |
| `raw/rig/plus-city.cjs` | lays one of each, boards and leaves through every door, the offer, a reload, and SEPTA's own lines |

Buses and trolleys follow the lanes cars drive (`Traffic`), out and back as one ring. The others are curves through their stops: over roofs, 8.6 m over other tracks and the El, 8 m under other tunnels. Rail and skytrains refuse anything more than about 47 m tall. A line gives way to lines built before it, so order in the save matters.

Street heights are looked up where the tiles are loaded (`pave`). Chunks of guideway are built one a frame within 1,250 m; their legs wait until the ground there is loaded and avoid roads, buildings and tracks.

## Small hooks in other systems

`Trains.lay/lift`, `RailPlan.rule`, `make`/`glide`/`ahead`/`back` in `RailCars.SPEC`, `Stations.add/drop`, `Traffic.exits/joint`, `CityMap.over/tap/look`, `Rebuild.nearestStreet`, and `PlusCity.room` in `city-trees.js`. SEPTA's own routes, roads, jobs and shifts are untouched.

## Known

- Checked by script in headless Chromium only. Safari, touch and the balance of costs and fares are unchecked.
- Trees already standing stay until their block is loaded again, so one can poke a new viaduct for a while.
- Legs of a guideway stand only where there is room; over a dense block a span can be long.
- Players' lines are not shared in multiplayer.
