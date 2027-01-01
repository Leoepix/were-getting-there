# Stadiums

Six venues are modelled at real size: Lincoln Financial Field, Citizens Bank Park, Xfinity Mobile Arena, Franklin Field, the Palestra and Liacouras Center. The first two and Franklin Field are open: you can walk in through the gates, along the concourse, down the aisles and onto the field. The other three are outsides only.

Go straight to one with `?stadium=linc`, `cbp`, `arena`, `franklinField`, `palestra` or `liacouras`, or pick "Stadium · …" from the list of starts. `?nostadiums` brings the plain outlines back.

Subaru Park is missing because Chester is outside the map. Smaller college gyms keep their ordinary buildings.

## What is measured and what is a guess

Plan, seating decks and their slopes, roofs, towers, light banks and heights were read off the 2022 laser survey. Citizens Bank Park's field distances and wall heights are the club's published ones. Main colours, the Linc's steelwork and cross-braced panels, the arena's brown blocks and white walls, Liacouras Center's gable and the ballpark's bell were corrected against openly licensed photographs. Facade bay counts, most lettering, food stands, scoreboard pictures and statues are still estimates. No close photograph of the ballpark's outside walls was found.

## Code

`js/stadiums.js` is the kit, loaded before `stadium-linc.js`, `stadium-cbp.js`, `stadium-arena.js` and `stadium-penn.js`.

- `Stadiums.add({id,name,fid,model,start,area,level,drop,open})` registers a venue. `fid` is the survey building it replaces, `level` flattens ground under it, `area` keeps street trees out, `open` means the outline is no wall.
- `model(g,b,t)` runs twice, like the other landmarks. The far drawing has `g.lod` 1 and the tile `t`; colliders, floors, fields and boards go in then. The close drawing, within 150 m, has `t` null.
- `tier` makes a bank of seats, `ramp` a ramp or stair, `slab` a deck, `field` painted turf, `board` a sign or screen. Each one that you can stand on is drawn and walked on from the same numbers.
- The survey splits an open stadium into several outlines (15 for Citizens Bank Park). `grade` keeps the largest one, so the model is built once.
- `mason.js` has three finishes for this: `seat`, `stand` and `lamp`.

## Other models

`raw/sports-complex/` holds a separate set of GLB models of the South Philadelphia venues, with interiors. Nothing loads them. Use one set or the other, never both.

`Stadiums.ruins` holds the ids of stadiums that are gone on this save ([side-stories.md](side-stories.md)).

## Known limits

- Concourses are dark at night: their ceilings have no lights yet.
- At the Linc, an open slot runs behind the south upper stand at concourse level. It has not been checked against a picture.
- Stands are empty and gates are always open.
- Not every aisle and upper deck was walked. Checked: the Linc's west gate, north-east stair and field stair; the ballpark's third base gate, field stair and the ramps to the upper walkway; Franklin Field's tunnel, 33rd Street gate and lower north stand.
