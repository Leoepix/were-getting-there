# The eleven bosses on the 1:1 map

Five ride the trains, six wait on street corners. Each gives a key. The dungeon under City Hall needs all eleven later; the dungeon and Gridlock are not built here yet.

## When they open

XP level opens them, not stamps (dox2, 2026-12-31). The levels are a first guess. They stand in one table, `LEVEL` at the top of `js/bosses.js`, with `HP` right under it.

| Level | Boss | Where |
|---|---|---|
| 3 | Signal Problem | any El train |
| 5 | Big Boot | any Broad Street Line train |
| 6 | Expired | Walnut Street at Rittenhouse Square |
| 8 | Double-Parked Derrick | any G trolley |
| 9 | Pothole Pete | Broad and Olney |
| 11 | The Jersey Devil | any PATCO train |
| 12 | The Rotary | Logan Circle |
| 14 | The Phantom Express | any M train (Norristown) |
| 15 | Lady Detour | Main Street, Manayunk |
| 17 | The Toll | Independence Mall East, near the Ben Franklin Bridge |
| 20 | Rush Hour | Broad and Pattison |

The quest list (B) has a Bosses filter: it says what level each needs, and following one puts a beam over the corner or the nearest station of the line. Names stay hidden until you have met them.

## How a fight goes

- **Trains.** Two seconds after the doors close, the boss takes the train. It runs past its stops at 15 m/s at most and halts 42 m before the last one. You stay in the car you are in. Jump over a charge; the jump is higher during these fights. Afterwards the train goes back to its timetable.
- **Street.** Walk into the beam and press E. Cars keep out of a 21 m circle. Running 49 m away ends it.
- **The Toll** blocks from the front: get behind, hit mid-charge, or pay with E ($20, then $15 more each time).
- After a hit nothing else hurts for 0.55 s, and 0.36 s after a dodge, as in the first game.
- Every loss leaves the boss a tenth weaker, four times at most, until the page is reloaded.
- A win pays 300 XP plus 20 per level the boss needs, cash, and full Health.

## Perks of the six

Paid in Full, Sure Feet, Right of Way, Exact Change and Second Wind work as in the first game. Local Knowledge differs: random events show by name on the map before you get there, because this map has no hidden things yet.

## Code

- `js/bosses.js`: levels, places, train and street fights, wins, list entries, dev buttons. The bosses themselves are still `combat.js` and `bosses8.js`, their words `story8.js`.
- `FriendKit.carFight()` runs `Combat` inside a moving car. `Metro.wheel(true)` and `Trains.wheel(true)` let somebody else drive while the player stays put.
- Saved in `bosses` and `s8.lt`, the first game's fields.
- Dev mode, tab You: a button per boss at any level, "Win this fight", "Forget the keys".
- Test: `python3 play.py 8172 & node raw/rig/bosses.cjs`

## Not checked

Safari, a real graphics card, touch, sound, and difficulty by hand. All eleven were started, hit and beaten by a script in Chromium.
