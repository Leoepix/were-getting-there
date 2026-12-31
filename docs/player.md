# The player

The original game's player on the 1:1 map: `js/hero.js`, with the body and six outfits from `js/player.js` and `js/kit.js`, chained hops from `js/bunny-hop.js` and gravity from `js/gravity.js`.

| | Value | From |
| --- | --- | --- |
| Walk, sprint outdoors | 5 and 8 m/s | original `Game.move` |
| Station platforms, train cars | 4.4 and 3.1 m/s, sprint 1.6 times that | original |
| Jump | 0.8 m high, 0.7 s | original (4.7 m/s, gravity 13) |
| Dodge (X) | 11 m/s for 0.22 s, every 0.85 s | original |
| Chained hops | from the fourth clean hop, up to 1.75 times the speed | original |
| Fall damage | starts at a drop of about 7 m | original |
| Health | 100; at 0 you wake on the nearest street with 70 | original, wake-up spot simplified |
| Resting | 5 health a second after 6 s unhurt | **new**, until food is back |

Different from the original: jumps are lower in stations and on trains because of the ceilings, and there is no music yet. The saved game, cash and inventory are in docs/ride.md. The view and outfit are remembered in `localStorage` (`wgt-rebuild-player`).

## How it fits together

`Rebuild.move`, `Metro`, `Stations` and `Trains` still decide what can be stood on. During a step `Game.P.y` is the floor; `Hero.begin` and `Hero.end` add the height above it, so between frames `Game.P.y` is where the feet are. Code that moves the player just writes `Game.P`: the next `begin` notices and stands there.

- In the air outdoors the floor comes from `Rebuild.footing`, which asks `deckAt` for real heights (`exact`). A `floor` function that rounds its answer towards the feet, as `Wild.floor` does for walking, lifts a jumper along with it. Only a falling player lands. Edges can be walked off; cracks under a metre are stepped over. Station platforms and trains keep their edges closed.
- Road barriers (1 m) are higher than a jump, so they hold. The river still stops you.
- Steps and porch floors are climbed by walking. `js/model-stream.js` turns each flight a model asks for (`ctx.block`) into one solid per step, tagged `walk`, and `ledge` lifts the feet onto them. A new model gets this by itself if its steps have the depths of `Rowhomes`' stoop or `PlaceTypes`' steps.
- A porch inside the surveyed outline calls `ctx.porch(line, n, front, f, [u0, u1], deep, y, rails)`: the outline's walls end at the house front, and the porch gets a floor and rails.
- The tops of other low solids can be stood on after a jump.

## For skills and perks later

- `Hero.bonus.sprint = 1.1` scales any number in `Hero.BASE` (walk, sprint, jump, dash, dashEvery, health).
- `Hero.on('hop' | 'dash' | 'land' | 'hurt' | 'ko', f)` reports what the player did, for experience.
- Nothing reads the old stamps or levels.

Test: `node raw/rig/player.cjs`.
