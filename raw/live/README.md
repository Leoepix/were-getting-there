# Streets of the original game in the 1:1 city

`js/live-roads.js` tells the original game's traffic how wide each street really is and which way one-way streets run. Rebuild it when `js/streets.js` or the city's map pages change.

1. Open the game (`/?start=love`) and wait until it runs.
2. Run `roads.js` in the page inside an async function, with these set before it: `PART` (0, 1, 2 ...), `PARTS` (how many pages share the work), `LIMIT` (milliseconds, 420000 is plenty), `HALFS = [7,7,6,4.5,3.4,2.25]`, and `let RESULT, DONE`. Save `RESULT` as `part0.json` and so on. Three pages side by side take about three minutes.
3. `python3 raw/live/pack.py part0.json part1.json part2.json`

Widths come from the curb lines in the map pages, directions from the City of Philadelphia street centerlines in `Geography.graph` (sources in SOURCES.md).

## Places

`js/live-spots.js` says where every shop, hub, home and landmark of the game stands in the 1:1 city. Rebuild it when the city's buildings change.

1. Open `/?logspots&nospots&start=love` and wait until it runs.
2. Run `places.js` in the page, then `await BAKEPLACES(part, parts)`. One part of one gives the whole file as text.
3. Save the text as `js/live-spots.js`. Look at the places afterwards; a few doors are set by hand in `LivePlaces.DOORS` (js/live-rooms.js).

For places that are new, load `/?logspots&start=love` instead (without `nospots`) and run `await BAKEPLACES(0, 1, ['jawn', 'climb'])` with the names of their files. What is baked already stays; add the lines of `out` to `js/live-spots.js`.

## Express trains

`node raw/live/expresses.cjs` works out which express trains fit into the city's timetable and writes `js/express-city.js`. Check with `SUBURB=1 EXPRESS=1 node raw/rig/train-gap.cjs`.
