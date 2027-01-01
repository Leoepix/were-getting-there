# The 14 neighborhood minigames on the 1:1 map

`js/hood-games.js`. The games (`games6.js`, `games7.js`, `lastload.js`), the people and their words (`VENUES` in six.js) and the prize ladder (`LADDER`) are the original's, unchanged. `Mini.run` plays them through [mini-host.js](minigames.md).

## Playing them

- Each is in the quest list (L) under Games, and on both maps in lime green. Go there and press E.
- One to three stars each, 42 in all. A win is 10 XP, every new star 40 XP (`XP`, a first guess, the same as jobs). The cash is the original's.
- Once you have a star, the Esc menu has "Neighborhood stars". It shows the prizes and brings the vehicles you won to the street you stand on.
- Dev mode, tab You: go to any of them, +3 stars, the prizes, clear.

| Stars | Prize |
| --- | --- |
| 4 | $150 |
| 9 | Passyunk Piccolo scooter |
| 15 | Trophy for your place (stands in your homes) |
| 21 | Fairway Cruiser golf cart |
| 28 | $800 and a pinball machine, in your homes or from the prize list |
| 36 | The solid gold Brandywine Spider |

Last Load pays its own way: $1,000 and 20 more health the first time, then $90, $140 or $200. Its other prize, for also finishing Dead Air, isn't mentioned because Dead Air isn't here.

## Where they stand

`SPOT` has every place. `ll` uses the nearest free sidewalk, `at` is an exact spot. Nine are a person, a sign and a few things, or a shop front. The orchard (two games), Swarthmore's field, the rowing dock and the bocce court are the original's whole sets on open ground, each piece put at the height of the ground under it.

Moved from the original's coordinates: the orchard to West Knowlton Road, where Media's real orchard is; pinball to the 69th Street shopping blocks; rowing to Boathouse Row; bocce into Marconi Plaza; parking to Wolf Street itself. The climbing wall (`js/climb.js`) is on an open lot beside Fairview Road, where the original's spot is houses now. Last Load is flat on a blank wall on Frankford Avenue, about 170 m from the Transportation Center, because the walls right opposite belong to real shops.

Saved in `Game.save.hood` (`stars`, `prizes`) and `nightRewards`.

## Checked

`node raw/rig/hood-games.cjs PORT [PICTURE FOLDER] [IDS or prizes]`, 2026-12-31, headless Chromium: each place is reached, E starts the game, it runs for a few seconds on random keys, a win (score set by the script) pays and saves, and the player is back where they stood; all six prizes, and a reload. Not checked: Safari, touch, sound, a real graphics card, or anybody playing one through.
