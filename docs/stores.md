# Shops you walk into

Walk through the door of a shop and you are inside the building, with no loading and no other place. `js/stores.js` makes the rooms, `js/store-kinds.js` says what is in them and what they sell. `?nostores` turns it off.

## What is there

- Every shop with a real name whose building has a shop door, if a room fits behind it. In five neighborhoods that was 363 of 481 names. The invented corner stores on unnamed buildings work the same way.
- Closed: names on towers and other buildings without a shop front, and doors where the ground rises more than 40 cm behind them. The second door of a corner store is locked.
- 28 kinds, chosen by the store's category in Overture Maps (`raw/shops/kinds.py` writes one letter a store into `map/shops.bin`). A deli has coolers and shelves, a barber has chairs and mirrors, a laundromat has washers.
- Seven of the nine real gun shops are open and on the quest list under Shops. The nearest to the start is Firing Line in Pennsport. Every gun in the game hangs on the wall: E in front of one buys it. The counter lists them all, attachments for the guns you own (docs/guns.md), and a vest that takes a quarter off damage.
- Food, drinks, medicine, clothes, outfits, haircuts and manicures do what they say. Flower, pet, book, phone, music and furniture shops, galleries, banks and offices only have somebody to talk to so far.
- Fire a gun inside and the clerk ducks behind the counter and sells nothing for 18 seconds.
- Aim a gun at the clerk to rob the place ([robberies.md](robberies.md)).

## How it works

1. `shop()` in `js/block-types.js` draws every shop front. It reports each bay through `ctx.bay`: where the door is, how high the glass goes, and which triangles are its own.
2. `js/model-stream.js` keeps bays and signs per building in `t.stores`.
3. `plan()` gives each name its nearest door, then `room()` finds the largest rectangle behind it that stays inside the surveyed outline, off the neighbors and above the ground.
4. Within 27 m, `raise()` builds the room a few milliseconds a frame, at most seven rooms at a time and none from a fast car. `open()` then flattens the triangles of the door and glass in the building's mesh, and `walls()` ends the outline's collider at the doorway. `close()` undoes both.
5. `Stores.floor()` is one more floor in `Rebuild.deckAt`, so walking, jumping and falling need nothing special.

A saved game remembers the last spot outside, not inside a shop.

## Adding to it

- A model: a function in `raw/blender/stores.py`, then `python3 raw/blender/build_stores.py`. Models stand on the floor, face -y in Blender, and use the color slots in `S`. Slot 0 becomes the shop's own color.
- A kind: a row in `KIND`. The comment at the top of `js/store-kinds.js` explains the fields.
- A service: `deals: [[name, price, what it does, function]]`.

Dev mode, You tab, Stores: a button for each kind goes to the nearest one.

`Stores.swap(kind, room)` turns one room into another kind: the walk-in clinics (`js/sick-city.js`, kind `H`) and Fine Lil Jawn's bakery on McKean Street (`js/jawn-city.js`, kind `J`), where she bakes, warm cookies heal 8 more, and the first is free. A kind may have `word` (the line about E), `run` (instead of the shop card) and `extra` (things only it has).

## Check

`node raw/rig/stores.cjs` with `python3 play.py 8172` running. Add letters and a folder for pictures: `node raw/rig/stores.cjs 8172 gdC /tmp/shops`.
