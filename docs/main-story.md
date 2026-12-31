# The main story on the 1:1 map

Ported from the first game: Gridlock on the El, the night everything stops, seven floors under City Hall, the last three fights, the choice, the parade, Dot's radio, the opening film and the first lesson. The rooms, fights and words are still `dungeon8.js`, `final8.js`, `story8.js`, `opening9.js` and `Final` in `combat.js`. New are `js/depths.js`, `js/story-film.js` and `css/story.css`.

## The order of things

1. A new game opens with the film (about a minute, Space skips it) and then "First stop" at the Tower Theater. It only starts by itself without anything in the address and without a saved game. E beside Dolores ends the lesson.
2. Dot calls after the first stamp. More calls follow with stamps and keys (`BEATS` in story8.js).
3. All eleven keys and all twelve friend quests bring Gridlock. Ride the El where it runs above the street (69th to 46th, or Spring Garden to Frankford). Two headlights, then the engine.
4. Everything stops: `Story.frozen()`. People and cars stand still, trains and buses run. No police, thieves or street events.
5. The door is on the sidewalk by City Hall and on the B list. Seven floors, each with a gate that opens when its job is done. Out of Health means the top of the same floor. `s8().lv` keeps the deepest floor, so a reload goes on from there, but what was half done on a floor is forgotten.
6. The Driver, The Interchange, Barnaby Gridley. Then the choice, the parade and free play. The door stays open and the last fight can be played again.

## How it fits in

- The floors lie right under City Hall, 40 to 124 m down (`DX` in dungeon8.js is 0). `Depths.begin()` hides the city, swaps `COL` for the floors' own walls and answers for `Rebuild.move`, `footing`, `sample` and the like. `Depths.drop()` puts all of it back. `Rebuild.start`, `go`, `eye` and `aboard` call it, so any jump on the map leaves safely.
- `Rebuild.frame` hands over to `Depths.frame` down there. A system that has to run below must be called from it.
- The train part of the first fight is in bosses.js, under the id `grid`. `sky()` keeps the train out of the tunnel.
- `Film.play(shots, done)` plays any list of shots with the free camera while the city runs.
- `Traffic.still` and `Crowd.still` stop the street.

## Numbers that are a guess

`HP` and `XP` at the top of depths.js: headlights 2,200 each, engine 4,000, last three fights 7,500, 8,000 and 8,500. XP: 1,200 for the El, 120 for each new floor, 2,500 for the end.

## Different from the first game

- The lesson shoots the orange sign, because pretzels aren't thrown here. That one line of Dolores has no recording.
- The El isn't stopped on the first ride. Gridlock only speaks.
- The parade is on South Broad Street, towards City Hall.

## Not here yet

SEPTA+, the corkboard at home (waits for homes), the call about the five banks (waits for the heists), the "Gridlock's grip" meter.

## Trying it

Dev mode, T, tab You, "Main story": a button for each fight, floor, call and film, "Open every gate" and "Win this fight".

`python3 play.py 8172 &  node raw/rig/main-story.cjs 8172 [folder for pictures] [locked,el,floors,last,film]`. Safari, touch, sound and difficulty have not been tried.
