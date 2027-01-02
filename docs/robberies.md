# Robbing stores

Any shop you can walk into ([stores.md](stores.md)) can be robbed, if somebody works there. Code: `js/stickup.js`.

## How it goes

1. Walk in with a gun out and aim at the clerk for a moment (right click, or Aim on a phone). Their hands go up and the money starts to come.
2. Keep the gun on them. Look away for more than 1.6 seconds and they duck and call the police.
3. Leave whenever you like. An untouched register takes 11 seconds to empty. After 4 to 16 seconds somebody presses the silent alarm, and if nobody did, they call once you are out of the door.
4. Lose the police and the money is yours. Knocked out or arrested, the bag is gone. Several stores can go into one bag.

- **Armed clerks** (`ARMED`): every gun shop, about a third of pawn shops and jewelers, fewer bars, beer stores and delis, 5 in 100 elsewhere. They pull it a few seconds in, or when you look away.
- **With the clerk down,** E at the counter empties the register. Hurting anybody is a crime of its own, as on the street.
- **Money** (`PAY`): $40 to $90 in a small shop, up to $700 at a jeweler. The Hustle skill adds to it like to any other money.
- **Police:** two dots, three for jewelers and gun shops, one more if they are after you already.
- **They remember you:** for 15 minutes of play the register holds only what you left in it and the shop sells you nothing. You also stop being a regular there.
- 20 XP for the first getaway, 5 after that.
- **Not here:** banks (they have [heists](heists.md)), the walk-in clinics, Fine Lil Jawn's bakery, the recording studio, and shops you own a share of. Places with rooms of their own ([interiors.md](interiors.md), [bar-rooms.md](bar-rooms.md)) have no registers to rob either.

## How it works

- People in a shop are entries in `Guns.people` with `civ` set while you are inside, so `js/crowd.js` and `js/police.js` treat a hit on them like one on the street.
- `StoreKinds.hook.word` and `.counter` let it answer in place of the shop's counter.
- `kitPerson` has two more poses: `hands` (up) and `aim`.
- Saved in `save.rob`: `bag`, `n`, `take` and `done` (when each shop was robbed and what was left).

## Check

Dev mode, You tab, Store robberies. With `python3 play.py 8172` running: `node raw/rig/stickup.cjs 8172 rob,away,armed,clerk,kinds [folder for pictures]`. Each part also runs alone.

Checked by script only. Nobody has played it by hand or in Safari, so the pay and the timing are guesses.
