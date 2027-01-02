# People and police

The original game's people on the street and its police, on the 1:1 map. Everything loads after `js/skills.js` and `js/driver.js`, in this order:

| File | What it does | Ported from |
| --- | --- | --- |
| `js/walkways.js` | Where people walk and patrol cars drive: sidewalks, corners, crossings, the way by street | new; the old map had its own sidewalks |
| `js/park-people.js` | People in the parks: the paths, how many, benches, grass, dogs | new |
| `js/crowd.js` | People: looks, how many, walking, talking, sitting, fear, being hit | `life.js`, `on-foot.js`, `hours.js`, `panic.js` |
| `js/riders.js` | People in the stations and on the trains: waiting, wandering, getting on and off | new |
| `js/police.js` | Wanted level, officers on foot, patrol cars, warnings, taser, arrest | `cars.js` (`Heat`), `law.js`, `dispatch.js`, `posse.js`, `pursuit.js` |

`on-foot.js`, `hours.js`, `panic.js`, `posse.js` and `pursuit.js` are on `main`, not on this branch.

## How it fits together

- `Rebuild` calls `Crowd.update`, then `Police.update`, once a frame while nothing is loading. The police stand still while you are in freecam.
- `Walkways` finds a street's sidewalks from the painted ground (`GroundCover`) the first time somebody is near it, one street every second frame, because that is slow. Past the city line it uses the width of the street's kind.
- How many people there are comes from the neighborhood (`CROWD` in `js/life.js`), the hour (real counts, [SOURCES.md](../SOURCES.md), "Time of day") and the weather, 224 at most.
- People wait for the walk signal, or for a gap in the traffic where there is none.
- A shot or somebody hurt makes people run, and fear spreads to whoever is beside them.
- A crime counts once the police know. An officer sees it, or a witness calls 911, which takes 4 to 7 seconds. No witness, no heat; put every caller down and the call is cut off.
- One patrol car comes per dot, six at five dots, from at least 120 m away, out of sight and from different sides. Losses are replaced every 7 to 14 seconds, and only while they see you.
- Officers spread round you. From three dots they put two cars across the road ahead when you drive fast.
- Seen from close by you are recognized at once; far off it takes up to 1.5 seconds, longer in a crowd, at night or in a car they don't know.
- Out of sight they search 35 m plus 12 for every dot round the last place they saw you. After 10 seconds plus 5 for every dot they give up, twice as fast outside that area. Stand still beside an officer for 3 seconds and you are arrested.
- Officers who see you shoot fire back at once, at any number of dots, until the police have lost you (`Police.hot`).
- From four dots SWAT vans come (js/swat.js): the first car, then about every second one, four vans at most, with four officers each. Their plates stop a quarter of every bullet. Explosions, cars and fists count in full.
- Two tanks at five dots, the second six seconds after the first (`TANKS` in js/heavy-rebuild.js, the model in js/tank-model.js).
- Somebody on a knife spree turns on an officer who chases them 40 times in 100 (`TURN` in js/trouble.js). Then the officers shoot. Hitting, shooting or blowing up somebody who is attacking or robbing people is no crime, and up to three stray hits on others beside them are forgiven.
- The helicopter (one at four dots, two at five) circles 105 m up, 130 m out, and higher over towers. It sees you only in its searchlight with nothing overhead, stays 75 seconds and is gone for 45.
- Some people on the street are officers on their round. They turn into real officers when they see a crime.

## Stations and trains

`js/riders.js`, the same looks in a list of their own (`Riders.a`), because people on the street belong to a sidewalk and these don't.

- On the El, the Broad Street and Ridge lines, PATCO, Regional Rail, the trolley tunnel and the suburban trolley stops with a platform. Buses and street stops have riders of their own, in `js/buses.js`.
- How many wait: the station's weekday boardings (`ON`) x the share of this hour x 6 to 12 minutes, 44 at most. About a third as many wander about, in the hall upstairs too. The minutes (`WAIT`) are a choice, a little fuller than the real timetable would make it. `Crowd.amount` scales all of it.
- A station becomes a half-metre grid (`lay`), found by asking the floors that hold the player up, 1.5 ms a frame from 260 m away. Every exit keeps the way to it, so a walk down the stairs costs nothing. Shorter walks are searched, three a frame at most.
- They wait where the doors will open. Those getting off come first, then those waiting go in, sit or stand, and get off at a later stop. Whoever isn't inside when the doors close stays.
- Up to 110 people in stations and 60 on trains. Underground ones only exist while you are down there.
- They reach the street as ordinary walkers (`Crowd.join`). Shots make them run for an exit away from you, and they can be hurt and call 911 like anybody else.
- Trains are read from `Metro.trains` and `Trains.now`, so a changed timetable needs nothing here.

## Parks

`js/park-people.js` adds the paths of 415 parks (593 km), Independence Mall and the Wissahickon included, to `Walkways` as streets for feet only. `js/crowd.js` then moves these people like any others (`Crowd.a`, with `park: 1`), so cars, police, shots and random events know them, and people go from the park into the street and back.

- Walkers alone and in pairs, joggers, up to 14 dogs on a leash, people talking, on benches and picnic tables, and by day on the grass, some on a blanket.
- `map/parks/people.bin` comes from `raw/parks/people.py` (12 seconds): the paths as a graph, no piece longer than 80 m. Run it again after parks or trails change.
- How many: `BUSY` and `KIND` in that script, people per 100 m of path at the best hour, which are a judgement and not a count, x the hour, the dark and the weather, 80 at most. `Crowd.amount` scales it.
- A path is looked at only once its footbridges and steps are built (`ready`).
- Not in: children, people playing on courts and fields, other federal and private parks.

`node raw/rig/park-people.cjs [PORT] [PICTURE FOLDER] [NAME ...]` checks up to eight parks, about a minute for three. Run on January 1, 2027 at Rittenhouse Square, Independence Mall, Forbidden Drive, Clark Park, Norris Square, FDR Park and Logan Square, in a software renderer, so it says nothing about speed on a real graphics card.

## Cyclists

`js/cyclists.js` puts people on bikes, `js/bike-flow.js` says how many, `js/bike-data.js` holds the counts (generated by `raw/gen/bikes.py`, [SOURCES.md](../SOURCES.md), "Bikes"). A street with a count of its own gets that count, others the usual number for what they have for bikes, scaled by the counts within 1.5 km. Then the hour of the day, half of it in rain, 30 riders at most within 230 m.

- They ride in the painted bike lane where the tile has one (`transit.bike`), else along the right edge of the right-hand lane, and on park paths at least 2.4 m wide. Most stop at red lights.
- A rider is one of `Crowd.a` with `p.ride`, so cars see them, they can be hit, and they fall off and walk on. `Cyclists.amount` is 1 as counted, 0 none.

## For other systems

| Hook | Use |
| --- | --- |
| `Walkways.traffic.push(add => add(x, z, vx, vz))` | Anything that drives: buses, cars. Call `add` for every vehicle, in m and m/s. People then wait for it at the kerb |
| `Walkways.route(from, to)` | The way by street, as points to drive for, kept to the right |
| `Guns.people.push(() => list)` | People who can be shot. Each needs `x, y, z, a, hp, up`, a mesh `m` and clothes `w` |
| `Crowd.on('shot' \| 'hurt' \| 'down' \| 'cop', f)` | The player fired, hurt or put down somebody, or scared an officer on their round |
| `Crowd.alarm(x, z, radius, gun)` | Everybody near there runs |
| `Crowd.strike(person, damage, direction, speed, mine)` | Hit by something other than a bullet |
| `Crowd.amount` | 0 none, 1 normal |
| `Police.crime(dots, why, officer, loud)` | A crime at the player's place, worth so many dots more. `officer`: `true` if it was done to the police, who then know at once. `loud`: how far it is heard, in m |
| `Police.status` | `level`, `state` (none, call, coming, seen, search, clear, held), `left` in seconds, `text`: what the wanted display shows |
| `Police.at` | Where they last saw you |
| `Police.on`, `Police.set(0 to 5)`, `Police.clear()` | Switch, wanted level, and everybody gone at once |

Dev mode has buttons for the crowd, the wanted level and patrol cars in the World tab, under People, Police and Trouble. Trouble only shows when `Trouble` or `Heavy` is loaded.

## Not ported yet

- Nothing more for buses: `js/buses.js` has its own riders and people waiting at stops ([buses.md](buses.md)).
- People with a name or a job: story, quests, friends, shops.

## Tests

`node --test raw/rig/{swat,cyclists,moments}.test.cjs` checks the rules for the vans, the bike numbers and the odds of [the sidewalk events](events.md).

`node raw/rig/riders.cjs [PORT]` opens three stations at once: people are there, get on and off, and stay on the floor. Half a minute.

`node raw/rig/npcs.cjs [PORT]` with `play.py` running, half a minute. It draws nothing, so look at the game too. `node raw/rig/police.cjs [PORT] [START] [FOLDER]` checks witnesses, search, roadblock and helicopter; `ONLY=heli` picks a part.

Tried once on December 31, 2026 in WebKitGTK 2.52 (Ubuntu's `webkit2gtk-driver`), which shares its engine with Safari but is not Safari on a Mac: the page loads, the crowd fills up, a crime brings patrol cars and officers, no script or shader errors. It drew in software, so it says nothing about speed.

## Handover, 2026-12-31

Every part is on `claude/project-thread-kmb5ku`, made to be merged into
`dox-branch-map-rebuild`. `js/heavy-rebuild.js` holds the helicopter (4 dots)
and the tank (5 dots), `js/trouble.js` the knife attackers, shooters, armed
bystanders, pickpockets and the police who come for them. The parts were checked
one by one with scripts; together they only had a short run.

Known: the tank goes through poles and thin trunks; trees don't hide anybody;
the road on Anderson Avenue in Ardmore climbs a railway bank and police cars
stick there; a person clips a house corner near (-277, 2444) now and then;
the port has nobody on foot.
