# The land past the city line

Everything the original map covered outside Philadelphia, at 1:1: Delco, the Main Line, Conshohocken, Norristown, King of Prussia, the near Montgomery and Bucks suburbs, and the New Jersey side. 1,015 pages of 1024 m. The city's own files in `map/` are not changed.

## How it loads
- `js/suburbs.js` `Suburbs` unpacks `map/suburb/U_V.bin` into the same tile records the city uses (`Survey.data.tiles`), so streets, homes, walking and freecam need nothing new. `Geography` loads and drops these pages with the city's.
- A city tile on the line keeps its own ground and gets only the streets and homes that stand outside the limit (`merge`, records marked `add`).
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
