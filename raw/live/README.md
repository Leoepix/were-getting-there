# Streets of the original game in the 1:1 city

`js/live-roads.js` tells the original game's traffic how wide each street really is and which way one-way streets run. Rebuild it when `js/streets.js` or the city's map pages change.

1. Open the game (`/?start=love`) and wait until it runs.
2. Run `roads.js` in the page inside an async function, with these set before it: `PART` (0, 1, 2 ...), `PARTS` (how many pages share the work), `LIMIT` (milliseconds, 420000 is plenty), `HALFS = [7,7,6,4.5,3.4,2.25]`, and `let RESULT, DONE`. Save `RESULT` as `part0.json` and so on. Three pages side by side take about three minutes.
3. `python3 raw/live/pack.py part0.json part1.json part2.json`

Widths come from the curb lines in the map pages, directions from the City of Philadelphia street centerlines in `Geography.graph` (sources in SOURCES.md).
