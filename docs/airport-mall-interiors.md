# Inside the airport and the King of Prussia mall

Five places to walk into, in `js/travel-rooms.js`. They use the shared way into a room in `js/indoors.js`: a sign at a real door, E, a fade, and a room at real size. The tasks and the jokes are the first game's; the rooms are new.

| Place | Task | What is in there |
| --- | --- | --- |
| PHL Terminal A | Go upstairs, read the transit board ($70) | Ticket hall under white vaults, check-in, a gallery over the airfield, a scale that weighs your guns |
| PHL Terminal B | Read the transit board ($70) | Baggage claim with three turning belts under a concrete coffered ceiling |
| PHL Terminals C & D | Read the transit board ($70) | A 96 m walkway with moving walks, rocking chairs and eight pictures |
| PHL Terminals E & F | Get through security, read the transit board ($70) | Fourteen scanner lanes you can walk through, a food hall, a quiet room |
| King of Prussia mall | Find the food court upstairs, buy something ($130) | Two floors, 32 shops to walk into, escalators, a fountain |

- **Transit boards** show the next trains from `Trains.arrivals`. Every terminal also has a way down that puts you on its real platform.
- **Doors** are at real terminal doors and two real mall entrances. You leave by the door you choose, so you can go in at E and come out at F.
- **Flights** are invented. No airline is named.

## Not like the real thing

- Plans are not copied from the real buildings. Each room is one hall that stands for a terminal. The mall has 32 shops, not 450, and one of its two food courts.
- Shop names are made up. The airfield in the windows is painted.
- No photographs of the insides were used. What the plaques say comes from the pages in [SOURCES.md](../SOURCES.md).

## Changing it

- A room is a function (`A`, `Bt`, `CD`, `EF`, `mall`) listed in `LIST` with its doors. A door's angle is the way the wall faces, away from the building.
- `SHOPS` holds the shops: name, color, fittings, then what you can buy or the line you get.

## Test

With `python3 play.py 8172` running: `node raw/rig/travel-rooms.cjs 8172`, or one place by id (`phla`, `phlb`, `phlcd`, `phlef`, `kop`), plus a folder for pictures. It opens each door with E, checks that everything can be reached on foot, presses every button, does the task twice to see that it pays once, rides the escalators and leaves by every exit. All passed on January 2, 2027, in headless Chromium. Not tried in Safari, on a phone, or on a real graphics card.
