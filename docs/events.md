# Random events

The original game's random events on the 1:1 map, with its words, odds, rewards and songs. Written on 2026-12-31. Parties, car meets and disasters were run from start to finish by script on 2027-01-02, not yet by a person.

| File | What it does | Ported from (`main`) |
| --- | --- | --- |
| `js/events.js` | Levels, places, people, goon fights, missions with a clock, neighbors, orange marks, crimes, ambushes, train fights, daredevils, fed-up drivers, the page behind Esc | `six.js`, `pins8.js`, `streetlife.js`, `game/play.js`, `street-drama.js`, `fed-up.js` |
| `js/events-party.js` | Party music, block party, house party, warehouse rave, car meet | `party-events.js`, `takeovers.js` |
| `js/moments.js` | Somebody asks for a smoke, poop from a roof, top hats | `moments.js` |
| `js/disasters-city.js` | Tornado, volcano, tsunami, earthquake, hurricane, hailstorm | `disasters.js`, `disaster-fx.js`, `disaster-ui.js`, `river-cloud.js` |

## When they come

`LEVEL` at the top of `js/events.js` is the only place that says from which XP level each kind starts. The original used stamps and acts. Neighbors, crimes, parties, car meets and traffic trouble start at level 1, orange marks and disasters at 2, ambushes and train fights at 3, the minute leak and runaway meter at 5, the chrome convoy at 10. These numbers are a first guess.

Nothing new starts during a fight, a mission, a disaster or a police chase. Players switch kinds off, and start disasters by hand, under Esc, "Random events". Dev mode has a button for each event (T, World).

Since January 2, 2027 every wait between events is half of what it was, with the same chance each time. Two kinds go by windows of time instead:

- **A smoke?** 3% in every five minutes that somebody you walk past asks. Say no and one in five pulls a knife, stabs once and runs. Fighting back is no crime.
- **Poop from a roof**, 3% in every ten minutes: 30 seconds of blurred sight and 30% slower legs. Only where a roof edge has a clear line to your head.

One person in a hundred wears a top hat and drops twice the money.

## Music

`Tunes` plays the 57 songs listed in `js/party-catalog.js` from `audio/parties/`. Every party shuffles its own list. House parties and block parties get the house songs, raves the rave songs, car meets all of them. Only the nearest party is heard, louder and clearer the closer you are.

## Different from the original

- Pictures are taken with E near the scene or with the phone's camera, and pay when you send them on the phone's tip line.
- Standing with somebody who is harassed is one press of E. How it ends depends on chance, on a passer-by and on how often you have done it.
- The corner crowd wants 4 seconds of drift, donut or burnout. Wheelies are in [stunts.md](stunts.md) and don't count for it.
- House parties only come to homes and raves only to warehouses, factories, lofts and storage buildings, by the city's records. Where there are none nearby, like Center City, nothing comes. In the suburbs guests stand on the lawn.
- A car meet keeps a lane clear in every street that leads to it, so you can drive in.
- You can't go inside a house party or a rave. Interiors are a task of their own.
- Disasters throw loose cars about but don't break street furniture.
- Car meets avoid crossings with trolley tracks. Traffic waits outside while one is on.

## Testing

`python3 play.py 8172`, then `node raw/rig/parties-disasters.cjs 8172`. It starts house parties, raves, car meets and all six disasters, follows each disaster's hint and ignores it, and lets them come by themselves for seven minutes. About two minutes in all.

## Adding one

People made with `Events.folk` may have no sidewalk (`p.way`). `Crowd.scare` leaves those alone, so the event says itself when they run (`Events.release`).


A part is `{k, update(dt), hand(), pins(), clear(), off(kind)}`, added with `Events.parts.push(part)`. `Events.seek({lo,hi,...}, f)` finds a free spot on a sidewalk, a few milliseconds a frame. `Events.folk` and `Events.actor` make people, `Events.start(list, {win, lose})` a goon fight, `Events.begin({n, t, upd, off})` a mission with a clock. `Traffic.shut` holds circles `{x,y,z,r}` that cars and buses don't enter.

## What the goons do

`js/goons.js` holds who comes at which level (`pool`) and what each kind does beyond walking up and swinging (`ACT`).

| Goon | From level | What it does |
|---|---|---|
| Cone-Head, Boot Crab, Rogue Pigeon, Ticket Bandit | 1 | Swing, peck or throw. The pigeon takes $2, a ticket up to $4 |
| Tow Crew | 5, guns from 5, 9 and 15 | Hook Men run up. Lookouts, Pumps and rifles aim with a red line first, then shoot. They only come for somebody who owns a gun, as in the first game |
| Out-of-Town Fan | 7 | Throws and swings |
| Road Rager, Delay Phantom | 11 | The Phantom moves somewhere else in a puff, and its orbs slow you down. It rides trains too |
| Repo Man, Red Light Camera | 13 | The hook pulls you in: jump its line or dodge. The camera flashes whoever moves: stand still |
| Riot Plate | 13 in trains, 15 on the street | The plate stops most of it from the front. Get behind, hit during the wind-up, or break it (Cracked Bell). It charges |

From level 4, two to four of them also stand on a corner with a lockbox ("Crews on corners" behind Esc). They don't know you are there until they see or hear you (docs/skills.md). Take the box under their noses, take them out one by one, or start a fight. Dev mode, You tab: one of each, an ambush, a crew.

## Checking js/events.js

With `python3 play.py 8172` running: `node raw/rig/events.cjs 8172 PART`, one to four minutes each. A simple bot walks up, presses E and does what the event asks.

| Part | What it plays |
|---|---|
| `neighbors`, `marks`, `scenes` | Every neighbor, orange mark, crime and harassment scene, to the end |
| `fights`, `trains`, `traffic` | Ambushes four ways, fights on the El, T1, B1 and PATCO, fed-up drivers and daredevils |
| `suburbs` | Whether all 17 kinds find a place in Ardmore, Camden and King of Prussia |
| `hurt` | Somebody in the event is knocked over or hit: the game goes on and the event ends |
| `alone` | Six minutes with nothing started by hand |

`ONLY='cat|smash'` in front runs single steps. Difficulty isn't judged: the bot is often knocked out at level 12, also when it runs away.

Where things stand, in case you add one:

- `curb(q, m)` is the place on the road m metres from the kerb beside a sidewalk spot. Don't use `r.kerb` for that, it can belong to the other side of the street.
- A scene that needs more width than the sidewalk has takes open, level grass beside it (`verge`).
- Nothing new starts during a quest, job, race, boss, heist or in a room (`busy`).
- While an event shows its E line (`Events.asking`), cars and quests nearby don't show theirs.
