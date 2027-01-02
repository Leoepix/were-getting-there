# The bars, restaurants, arcade and apartments

`js/bar-rooms.js`: six places to go inside, built with [indoors.js](interiors.md). The tasks, words and pay are the first game's; the rooms are new, in metres.

| Place | Door | Task | Pays |
| --- | --- | --- | --- |
| McGillin's Olde Ale House, two floors | its real building on Drury Street | Win the quizzo | $50, and the quizzo's own $25 to $100 |
| Ralph's Italian Restaurant, two floors and the kitchen | its real building on South 9th Street | Eat three courses | $110 |
| Dalessandro's Steaks | its real building on Henry Avenue | Order right. A wrong order sends you to the back of the line | $90 |
| The Velvet Room | a big store on Weccacoe Avenue | Hit three light cues in order. A wrong one starts over | $100 and the Brass pendant |
| Pulse Rhythm Arcade | a shop on South Street | A star at each of the three cabinets | $175 and the Neon token |
| Switchback Apartments | an apartment building on Silverwood Street, Manayunk | Carry the parcel up to 2B | $90 and the Spare key |

The first three are real places, the size of their mapped buildings. The other three were invented for the first game, so their addresses are too. The Velvet Room is a cabaret with a live band.

At Dalessandro's you can also work the window for an hour. The bars and tables sell food.

## How it fits together

- The quizzo and the cabinets are [side-games.js](side-games.md). `Inn.play` calls back with the stars. The clean sweep's $175 and token come from there, so the room only marks its task done.
- `Stores.away` holds names of shops with a room of their own. `stores.js` leaves its usual room out there, or there would be two behind one door.
- `chalk()` is a sandwich board beside a door the building already has. `front()` is a pair of doors, a canopy and a lit sign for a building without one. It stands out far enough to cover the shop sign behind it.
- Wood is brown already, so its colours go through `pale()`.

## Checking

`python3 play.py 8172`, then `node raw/rig/bar-rooms.cjs 8172 rooms|doors|tasks [ids] [picture folder]`.

- rooms: walks each room in 10 cm steps on both floors; everything on E can be reached and nobody gets out through a wall.
- doors: goes to each door in the city, in with E and out again.
- tasks: plays each task with E, and checks the pay, the saved state and the keepsakes.

All three passed on 2027-01-02 in headless Chromium.

## Not checked, or a guess

- Nobody has played these, and they were not run in Safari or on a real graphics card.
- What is known about the real rooms is in SOURCES.md. Where the furniture stands is a guess, and so are upstairs at McGillin's and Ralph's, both kitchens and the menus' prices.
