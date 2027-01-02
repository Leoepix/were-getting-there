# Places to go inside

Real buildings with a door on the sidewalk and a room at its real size behind it. `js/indoors.js` is the shared part. `js/rooms-downtown.js` has the first five: City Hall, Reading Terminal Market, 30th Street Station, the Wanamaker Building and Independence Hall. Tasks, people and plaques come from the first game (`INN` in `js/landmarks85.js`); the rooms are new.

## In the game

A green sign on the sidewalk, E, a fade, and you are in. The map corner shows the room, and a dot for everything you can use. A building's task pays its first game's money and 150 XP, once. The first visit to each pays $25 and 40 XP. When there are 20 or more places and all have been visited, the key to the city halves every counter's prices.

- **City Hall**: north vestibule, corridor, Mayor's Reception Room, Conversation Hall. The elevator goes to the deck on the real tower model, 149.8 m above its foot, with the real city around it. Binoculars name what you look at.
- **Reading Terminal Market**: 36 stalls, all selling. Eat something before the pig takes your dollars. Market Shift starts at the kitchen on the back wall, and at the stand on the sidewalk.
- **30th Street Station**: the three suitcases are where the information desk says.
- **The Wanamaker Building**: the stair to the organ console is in the east aisle. The real court has no stair there; this one was added so that you can get up.
- **Independence Hall**: the sheet is on the table in front of the rising sun chair.

## Adding one

`Indoors.add(id, {...})`; the fields are listed at the top of `js/indoors.js`. The door is at z = 0 and the building runs towards -z, in metres. `build(B)` gets a `Hall`, which has everything `Rooms` (inside85.js) has, plus:

- `B.tex(kind)`, or `tex:` on walls, floors, ceilings and stairs: marble, travertine, terrazzo, wood, herringbone, plaster, brick, carpet, tile, stone, concrete
- `B.arcade` (walls with round arches), `B.window`, `B.coffers`, `B.doors`, `B.label` (signs that cost one draw together), `B.part` (things that move or vanish)
- `B.light`, as many as you like

**The sign.** `ll` alone takes the nearest free sidewalk, which can be across the street. With `wall:'N'` (or S, E, W) and an `ll` inside the building, it stands outside that wall. Market and Chestnut Streets have no free sidewalk along the Wanamaker's walls on this map, so its one sign is on Juniper Street.

**Light.** The old rooms had two lamps and were almost black. Here everything is cut into pieces no longer than `cell` metres, and the light at each corner is worked out once, with walls in the way, then evened out to `sky`. It costs nothing per frame. A big room can take a larger `cell`.

**Mirror.** `shine:true` makes the floor at height 0 reflect, on High graphics and up.

## Checking

`python3 play.py 8172`, then `node raw/rig/indoors.cjs 8172 all /some/folder`. It goes in at every door with E, floods the room on foot to see that everything can be reached, plays the five tasks twice (they must pay once), starts the kitchen shift, leaves by every exit, walks round the deck and reads the save back. In dev mode (T) the "You" tab has Go there, Go in and Task done for each.

## Not checked, or a guess

- Nobody has played these yet, and they were not run in Safari or on a real graphics card.
- Published sizes were used where there are any (see SOURCES.md). Where stairwells, stalls, benches and tables stand was laid out to look right. So were the corridor and vestibule widths in City Hall and the paint and floors in Independence Hall.
- The biggest rooms are a few hundred thousand triangles in 40 to 80 draws. They took about a second to build on a computer without a graphics card, behind the fade.
