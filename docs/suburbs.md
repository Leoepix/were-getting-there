# The land past the city line

Everything the original map covered outside Philadelphia, at 1:1: Delco, the Main Line, Conshohocken, Norristown, King of Prussia, the near Montgomery and Bucks suburbs, and the New Jersey side. 1,015 pages of 1024 m. The city's own files in `map/` are not changed.

## How it loads
- `js/suburbs.js` `Suburbs` unpacks `map/suburb/U_V.bin` into the same tile records the city uses (`Survey.data.tiles`), so streets, homes, walking and freecam need nothing new. `Geography` loads and drops these pages with the city's.
- A city tile on the line keeps its own heights and gets only the streets and homes that stand outside the limit (`merge`, records marked `add`). Its ground classes outside the county line come from the suburbs (`beyond`); streets and sidewalks the city survey saw stay.
- `js/ground-cover.js` asks `Suburbs.ground(i,j)` for the ground classes; they are drawn from an 8 m grid and outlines instead of being stored.
- `js/outer.js` still carries the city's bridges to their far bank, and draws no land where a page exists.
- `?nosuburbs` turns it all off.

## Files
`map/suburb/`: `index.json` (pages; `uses`, the table of [use, zone, kind, back] that a building points into), `names.bin` (street names, one a line), `U_V.bin`. A page is whole numbers as zigzag varints, deflated: city tiles in the page, 8 m heights, edges copied from the city, ground grid, outlines, lines, streets, highway paint, decks and ramps, buildings. `write()` in pack.py and `decode()` in suburbs.js must stay in the same order. Building ids are strings: `sU_V_n`.

## Rebuild
From `raw/rebuild/suburb`, with downloads in the folders named in `common.py`: `net.py` (streets and heights), `cover.py` (ground), `buildings.py` (homes, see docs/suburb-homes.md), then `pack.py`.

Rules:
- Ground bends to the city's edge within 200 m, and the shared edge is copied exactly.
- A street the city already draws is cut away; the cut end is moved onto the city's own line.
- A deck runs from the ground at one end to the ground at the other. If it would be under 5.4 m over a road or 7.2 m over a track it is raised, and every road reaching it climbs at 6%.
- Where a road runs under a bridge and the survey shows a bank, the ground is opened.
- The ground is brought to the city's own highways past the line (`grade`), and cut back wherever it would poke through a raised road.
- A short tunnel in the source is a road under a railway or another road. It is opened: a crossing road becomes a bridge, or the ground is dug 5.5 m below it. Under a railway the cut is made only in pack.py (`pits` in net.pkl; the places are in `under`), so the track above can still read the old bank height. The track needs a bridge drawn there.
- `open` in index.json lists stretches of the city's embankments past the line that a road runs under; js/outer.js draws them as spans.
- `NOBUILD=1 python pack.py` leaves the buildings out.

## Checks
With the game served on PORT (8172): `raw/rig/crossings.cjs` measures and walks every place where a road meets the city's (list from net.py), `raw/rig/suburb-check.cjs decks|walk|time`, and `raw/rig/suburb-shots.cjs` for pictures.
