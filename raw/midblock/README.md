# Filling Center City's blocks

`js/midblock-data.js` is generated here and read by `js/midblock.js`. It holds the buildings that close the gaps between houses and fill the middle of the blocks, from Vine Street to South Street and from the Schuylkill to the Delaware. The rest of the map is not touched.

`bash make.sh` does all of it: it reloads the game with `/?nomid&nogrove`, runs the three scripts in the page one after the other and saves the result through the test server. The result is always the same for the same map.

1. `map.js` draws a map of the area with quarter-unit cells, turned to line up with the street grid. Each cell says why nothing can stand there (street and pavement, lane, water, park, track, cut, landmark, or a spot the player has to reach) or that a building already does.
2. `pack.js` splits the free land into blocks and places buildings. First it closes gaps in the rows and carries corner houses out to the corner, then it lines the lanes, then it fills what is left in the middle. A block without a lane keeps one alley, 2.75 units wide, that reaches a street. Heights, styles and colors follow the neighbors, with some taller and some lower. Last come the houses on the ground that Delancey Place keeps for itself (`own()`), so that nothing before them moves. Strips between a street and a lane that are too thin for a house are listed as beds (`beds()`); alleys.js plants a hedge and small trees there.
3. `write.js` tests every footprint again against the game itself (streets, lanes, buses, tracks, water, landmarks, doors) and writes the list.

What stays open: parks and land zoned as parks, plazas and forecourts of landmarks, lanes, the alleys, and everything the player walks to (stops, doors, cash machines, quest and job spots, races), each with a way to the pavement.

`node --test raw/rig/filled-blocks.test.cjs` checks the list for overlaps, blocked alleys and buildings outside the area. `/?nomid` shows the city without it.
