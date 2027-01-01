# Fishing on the 1:1 map

`js/fishing.js`, css at the end of `css/bag.css`. The fish, the junk, the words and the pay are the first game's (`js/rivers.js` on main).

## Playing it

- Stand at the edge of the Schuylkill or the Delaware and press E. Any bank, pier or wharf will do, up to 8 m above the water.
- Wait for the bobber to go under and press E within about a second. Then hold E (or the mouse button) to reel and let go when the fish runs. A full red line snaps, a slack one throws the hook.
- Ten kinds of fish: seven live in the Schuylkill, eight in the Delaware... see `r` in `FISH`. About one bite in eight is junk.
- Everything goes back in the water. A tag pays by kind and weight, half as much again for a new kind. A new kind is 25 XP, all ten are $1,000 and 250 XP, once (`NEW`, `ALL`; the XP is a first guess).
- Fourteen signed places bite sooner and run bigger. They are in the quest list (L) under Fishing and a blue F on both maps, and go pale once you caught something there. Dusk, night and dawn bite sooner too.
- After the first catch the Esc menu has the Fishing log: what you caught and your best of each.

## How it works

- `FISHSPOTS` has where each sign stands and which way it faces. They were found by searching the bank nearest to the real place for dry, free ground three to five meters from open water, then written down.
- Water is whatever `GroundCover.at` calls water within `r` meters of a river's middle line (`RIVERS`). The lines were traced from this map's own water, so they follow every bend; the first game's left out about a third of the Schuylkill, such as the loop by the airport and the bends around Conshohocken. `level()` is its height: the tide below the Fairmount dam, the land model above it.
- While the line is out the file takes E and the left mouse button before anybody else, the gun is put away, and the player stands still. Walking for half a second, a fight, a gun in hand or any window ends it.
- Saved in `Game.save.fish` (`n`, `best`, `at`, `total`, `all`).
- The fight with the line is easier than the first game's. With its numbers a run took back more line than a calm stretch gave, so a fish of average strength and up could hardly be landed.

## Test

`python3 play.py 8172`, then `node raw/rig/fishing.cjs 8172 PICTURES banks,works` (or `rules`, or nothing for all). Two or three places at a time take a minute. In dev mode, tab You goes to each place, and picks what bites.
