# The 200 city challenges

Ten games with twenty levels each, from the first game. This first part is about the 1:1 map, the rest is the first game's own note.

## On the 1:1 map

`js/city-challenges.js` puts them in the city, `js/challenge-places.js` is the list of places. The games are still `js/city-games.js`, played by `Mini.run` through [mini-host.js](minigames.md).

- **Playing:** a gold G on both maps, and under Challenges in the quest list (L). Somebody stands on the sidewalk with a sign, a gold ring and a few things that show the game. Press E.
- **Pay:** the first game's cash, $6 to $12 a win. A win is 5 XP, every new star 15 XP (`XP`, a first guess, lower than the neighborhood games because there are so many).
- **Where:** 100 in Philadelphia and 100 past the city line, 31 of those in New Jersey. Every game has ten in each. Corner stores are at real convenience stores, market stalls at groceries and bakeries, transit games at stations and trolley stops, cleanups at parks, and so on (`KIND` in the script below). No two are closer than about a kilometer. Level 1 is the closest to City Hall, level 20 the farthest.
- **Saved** in `Game.save.challenges`, id to stars. Dev mode, tab You: the nearest one of each game that isn't finished, +3 stars, clear.

Changed in the game itself: the basket of the market stall no longer jumps to the mouse when a keyboard player lets go of the keys.

Later levels are faster only in the workshop, market stall, driving course and rec center. In the other six games a level is a different puzzle of the same difficulty, as in the first game. The four 3D games need a keyboard, apart from the rec center's targets.

`node raw/rig/challenge-places.cjs` picks the places again, about three minutes, with `python3 play.py` running. It visits each and keeps only those on a level, free sidewalk. Run it after sidewalks or streets change.

### Checked

`node raw/rig/city-challenges.cjs PORT games|places|ui [PART/PARTS] [PICTURE FOLDER]`, 2027-01-01, headless Chromium. It takes every other level, 1, 3, 5 ... 19 of each game, 100 in all; `ALL=1` takes all 200.

- games: a simple player with only keys and mouse reaches three stars in all 100.
- places: all 100 can be walked up to, start with E, pay and save, and leave the player where they stood.
- ui: list, maps, losing, leaving, a reload, a damaged save.

Not played: levels 2, 4, 6 ... 20. Their places were visited when the list was made. Not checked: Safari, touch, sound, a real graphics card, or a person playing.

## The first game's note

200 new, separately scored street challenges: 20 scenarios in each of ten rule sets. 120 are 2D (checkout arithmetic, color-pattern memory, timing, catching, sorting, grid navigation); 80 use actual 3D game geometry and camera (slalom, cleanup, target practice, parking). These are distinct scenario IDs, not 200 unrelated engines. All use the existing Mini lifecycle, per-game high scores, monetary rewards and passport credits. They appear under the existing side-games map category, marked G; walk to the golden marker and press E.

The placement algorithm uses named drivable streets, avoids water, cuts, known solids and rail/road conflicts, prefers actual mapped storefront slots (BLKN, derived from Overture Maps), prioritizes parks where possible, and distributes remaining sites by farthest-first coverage from existing activities. Named storefront challenges occur near the mapped shop frontage, not a replica of the interior. On approach, streamed collision checks re-evaluate the marker within 12 world units. No unsafe marker is activated. World geometry and existing minigames remain unchanged.

## Coverage and tests
A simplified offline check of the original baked street geometry (without live geometry, cuts, water or collision, or additional v8 streets) found 200 sites, 40 commercial assignments, and 14,939 sampled street center points; median straight-line distance 296 world units, 90th percentile 438, 95th percentile 474, maximum 610. Base on-foot movement is 5 world units per second (300–600 units in 1–2 minutes), so this is a useful placement target, not a verified walking-time guarantee. Actual walking paths, river crossings, elevation, streamed obstructions and late-generated roads can increase walking time.

Run `node --test raw/rig/city-games.test.cjs` and `node raw/rig/city-games-coverage.cjs`. The former exercises all 200 scenario init/update/draw contracts with rendering stubs, scoring and deterministic placement logic. Actual browser playtesting is still needed for camera and controls, marker accessibility and final performance.
