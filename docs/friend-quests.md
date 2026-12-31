# The twelve friends' quests on the 1:1 map

All twelve quests of the first game run in the city. Words, fights and steps are the original's. A finished quest pays XP (`XP` in `js/friend-kit.js`, 200 to 600) and its gift. No stamp.

| File | What it does |
| --- | --- |
| `js/friend-kit.js` | What the old quests call, made for this map: `Talk` (the window), `Marks` (beams you walk into), `Mates` (who walks with you, also on trains), `Cast` (who stands there), `Game.streetFight` (goons), `Miss` (one timed job at a time) |
| `js/friend-quests.js` | Luca, Lyle, Dox, Gabe, Trey's premiere and Charlie written for this map, every gift, and where the beam points |
| `js/friends.js`, `js/friend-journeys.js`, `js/crew.js`, `js/arms.js` | Unchanged originals. Theo, Isaac, James, Jameo, Leo, Bryce and most of Trey run from here |
| `css/friends.css` | The window |

Progress is `Game.save.q[id]`: 0 not asked, 99 done. The fields are at the end of `FIELDS` in `js/ride.js`. Dev mode, tab You, has "Forget all twelve".

## Different from the original

- **Isaac:** rides count from 4 seconds aboard. The bike is an Indego bike, $1 at any dock.
- **Luca:** deliveries go from the nearest food spot to a street 250 to 1,100 m away.
- **Lyle:** he wants any bus, trolley or train and then City Hall. If the game is reloaded on the way, he went home and can be asked again.
- **Gabe:** the hatch is on PATCO's 8th-Market platform. The sealed room hangs 22 m under it and is only there while you are in it.
- **Charlie:** his house is back at the original's place, in the woods off Stoke Road. The race is Old Gulph Road from Villanova to the bend in Bryn Mawr, 3 km. Grandpa's car is taken with E, without the hot-wiring game. CJ's people have to be beaten first.
- **C** calls your last car. C again within 9 seconds swaps to the bicycle or the Wissahickon '64.

## Not here yet

- Jameo's Hype Man fills a crowd meter this map doesn't have. Winston can be walked again.
- Lyle's token finder has no tokens to find.
- Charlie's guest wing waits for homes.
- The wearable keepsakes and the friends' songs.

## Checked

In Chromium, by script, on 2026-12-31: every quest from the first word to the gift, a real-key drive of CJ's race, all six kinds of ride for Isaac, the bat, the cannon, the medical kit, swapping cars with C, and a reload in the middle of eight quests. The script jumped between places and ended fights and the two minigames by itself, so nobody has judged how hard they are. Not checked in Safari, by hand, or by touch.
