# Minigames and stamps on the 1:1 map

All 30 stamp minigames of the first game run in the city. Their code (mini.js, mini3d.js, beat.js, games6.js, games7.js) is unchanged. Two files make them work here.

## js/mini-host.js: what stands round a game

`Mini.run(id, name, done)` works as before. The city stands still, the keys, mouse and touch belong to the game, and a 3D game gets the scene to itself. `done(stars)` or `done(null)` runs with the player back where they stood. The neighborhood minigames can be started the same way.

- `MiniHost.on` is true while a game or a card is up. `MiniHost.frame()` is the first thing in the frame of rebuild.js.
- Any `UI.card(html)` of the first game also stops the city until `UI.card(null)`, so ported story cards need nothing extra. The weapon wheel and the car radio are left out by their ids.
- An open, empty `<dialog id="mini-host">` is how other files know that something is open.

## js/stamps.js: stamps and what they are worth

- Fun spots: E starts the game, with a "Buy food" button on its card. Food spots: E opens the counter, which has the game at the top.
- Winning gives one to three stars. Eating the signature dish of a food spot gives one star, and its game can raise that to three.
- The stamp pays `FIRST` (100) XP to the character level, once. Every new star is worth `STAR` (100) XP for one skill that the player picks on a card. All twelve skills are offered, except those already at 100. A boost put off for later is kept in `Game.save.boost`, and the menu then has a "Stamp boost" line.
- To change the reward, change those two numbers, or `give()` for another kind of boost.
- The ten permanent perks of the first game are not given.
- The boardwalk's game starts from the cart at Lindenwold.
- Dev mode, tab You, has a button for every game, "+300 stamp boost" and "Clear stamps".

Test: `node raw/rig/minigames.cjs PORT [PICTURE FOLDER] [IDS]`. Give some ids, or `reward`, to split it into runs side by side.

## Strength and dunks

`js/dunk.js` adds dunks and breakable backboards to the Big 5 Shootout at the Cecil B. Moore Hoops stamp (Space or the DUNK button, then again in the gold). `js/gym-city.js` has the weight bench next to it: clean reps raise strength from 1 to 10, from 7 a perfect dunk breaks the glass. Saved in `save.gym`. Check: `node raw/rig/late-places.cjs 8172 "" gym`, `node --test raw/rig/dunk.test.cjs`.
