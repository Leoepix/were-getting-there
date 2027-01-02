# Museums, libraries and bookshops inside

Seven places with new rooms and the first game's tasks. `js/rooms-museums.js` has the Art Museum and the Franklin Institute, `js/rooms-books.js` the other five. They are built with `Indoors.add` ([interiors.md](interiors.md)). `RoomKit`, at the top of rooms-museums.js, holds what they share: shelves, tables, lamps, glass cases, framed paintings, steps with drawn edges.

| Place (`id`) | Task | Pays |
| --- | --- | --- |
| Philadelphia Museum of Art (`art`) | Straighten three crooked paintings, different ones each visit | $130 |
| The Franklin Institute (`frank`) | Walk through the Giant Heart the way the blood goes | $130 |
| Free Library, Parkway Central (`parkwaylibrary`) | Read the Friends stories | $50 |
| Free Library, Fishtown (`fishtownlibrary`) | The same | $50 |
| Head House Books (`headhousebooks`) | The same | $50 |
| West Philly Book Nook (`westphillybooks`) | The same | $50 |
| Friends' Central School (`friendscentral`) | Sort five library returns; also gives its keepsake | $85 |

Extras: the locomotive's whistle, a pulse machine, Grip the raven and a rare books room. Stories you have read are now kept in the save (`Ride.FIELDS.reading`).

## Measured, and made up

Sources are in [SOURCES.md](../SOURCES.md).

- **Measured:** the Franklin hall (82 feet each way) and statue, Diana's height, Baldwin 60000's wheels, Head House Books' floor area (about 1,700 square feet), which floor the Fishtown balcony serves.
- **Art Museum:** the Great Stair Hall's size (26 by 18 m high) is a guess. Thirteen Barberini tapestries exist; fewer hang here. The paintings are made up for the game, not copies. Arms and armor is really on the top floor.
- **Franklin Institute:** the heart is bigger than the real one so that two people can pass. The pendulum knocks pegs down much faster than the real one. The halls stand closer together.
- **Parkway Central:** rare books and Grip are one floor lower than in the real building, and only the front of it is here.
- **Friends' Central:** the room and the name Blackburn Library come from the first game.
- **West Philly Book Nook** is not a real shop.

## Street doors

The museum's sign is at the east portico, on top of the steps. The Franklin's is on 20th Street. Head House Books is on 2nd Street at its surveyed building; the city's own shop there keeps its ordinary room if you find its door. The Book Nook's sign is on 45th Street.

## Checking

`python3 play.py 8172`, then `node raw/rig/rooms-culture.cjs 8172 [ids] [picture folder]`. It goes in from the sidewalk with E, floods every floor on foot, checks that everything can be reached, does the task, leaves by the door and reads the save back. `Inn.live` asks for the player's height, so a flood has to set `P.y` as it climbs, or stairs look blocked.

## Not checked

Nobody has played these. Not run in Safari, on a phone or on a real graphics card. The Franklin is the heaviest, about 700,000 triangles in 68 meshes, and took 1.6 s to build here.
