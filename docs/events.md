# Random events

The original game's random events on the 1:1 map, with its words, odds, rewards and songs. Written on 2026-12-31 and **not played or tested yet**.

| File | What it does | Ported from (`main`) |
| --- | --- | --- |
| `js/events.js` | Levels, places, people, goon fights, missions with a clock, neighbors, orange marks, crimes, ambushes, train fights, daredevils, fed-up drivers, the page behind Esc | `six.js`, `pins8.js`, `streetlife.js`, `game/play.js`, `street-drama.js`, `fed-up.js` |
| `js/events-party.js` | Party music, block party, house party, warehouse rave, car meet | `party-events.js`, `takeovers.js` |
| `js/disasters-city.js` | Tornado, volcano, tsunami, earthquake, hurricane, hailstorm | `disasters.js`, `disaster-fx.js`, `disaster-ui.js`, `river-cloud.js` |

## When they come

`LEVEL` at the top of `js/events.js` is the only place that says from which XP level each kind starts. The original used stamps and acts. Neighbors, crimes, parties, car meets and traffic trouble start at level 1, orange marks and disasters at 2, ambushes and train fights at 3, the minute leak and runaway meter at 5, the chrome convoy at 10. These numbers are a first guess.

Nothing new starts during a fight, a mission, a disaster or a police chase. Players switch kinds off, and start disasters by hand, under Esc, "Random events". Dev mode has a button for each event (T, World).

## Music

`Tunes` plays the 57 songs listed in `js/party-catalog.js` from `audio/parties/`. Every party shuffles its own list. House parties and block parties get the house songs, raves the rave songs, car meets all of them. Only the nearest party is heard, louder and clearer the closer you are.

## Different from the original

- Pictures are taken with E near the scene or with the phone's camera, and pay when you send them on the phone's tip line.
- Standing with somebody who is harassed is one press of E. How it ends depends on chance, on a passer-by and on how often you have done it.
- The corner crowd wants 4 seconds of drift, donut or burnout. There are no wheelies here yet.
- You can't go inside a house party or a rave. Interiors are a task of their own.
- Disasters throw loose cars about but don't break street furniture.
- Car meets avoid crossings with trolley tracks. Traffic waits outside while one is on.

## Adding one

A part is `{k, update(dt), hand(), pins(), clear(), off(kind)}`, added with `Events.parts.push(part)`. `Events.seek({lo,hi,...}, f)` finds a free spot on a sidewalk, a few milliseconds a frame. `Events.folk` and `Events.actor` make people, `Events.start(list, {win, lose})` a goon fight, `Events.begin({n, t, upd, off})` a mission with a clock. `Traffic.shut` holds circles `{x,y,z,r}` that cars and buses don't enter.
