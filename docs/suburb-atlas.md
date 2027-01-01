# Map screen and landmarks past the city line

## Map
- `map/suburb/atlas.bin` (0.8 MB) holds water, woods and parks, streets with names, county lines and 126 town names for the whole outer land. `python raw/rebuild/suburb/atlas.py` writes it from the suburb build's `net.pkl` and `cover.pkl` and from Overture. Town names stand at their station or post office where one was keyed by hand, otherwise at Overture's middle of the locality.
- `js/outer-map.js` (`OuterMap`) reads it 4 seconds after the start, or when the map opens. `draw`, `cells` and `mini` paint the big map and the live minimap in the city's colours, `street(x,z)` looks in the pages in memory, `nearest(x,z)` in the whole file. The city's own `map/atlas.png` is unchanged.
- Travelling, landing (F), the street name in the panel and `Geography.find` work on both sides of the line.
- Stops: `?start=` `69th lansdowne ardmore brynmawr villanova wayne kop conshohocken norristown media swarthmore jenkintown haddonfield willowgrove`. New ones go after the last static row in `starts` and at the same place in the list of names, before `el15`.
- Chester is not a stop: the outer land ends at about z 10240 west of the river, north of Chester, as the original map did.

## Landmarks
`python raw/rebuild/suburb/landmarks.py [--show]` finds the real outline (Overture) at a point and writes `map/suburb/landmarks.bin`. `OuterLandmarks.place(page)` in `js/landmarks-outer.js` puts each into its tile when `js/suburbs.js` reads a page, takes away ordinary buildings at the same spot, and enters the model in `Landmarks.BY_ID` as `o0`, `o1`... To add one: a row in `landmarks.py`, a model in `landmarks-outer.js`.

Looks follow the original game's models. Footprints are Overture's. These are estimates:
- heights without an entry in Overture, and all heights above the walls: the domes of the two courthouses (about 43 and 33 m), Bryn Mawr Hospital (20 m), the Tower Theater's spire, the mall's stores
- St. Thomas of Villanova's spires are 42 m (138 feet, from memory; Overture says 30 m). Camden City Hall is 113 m (371 feet, documented)
- the Anthony Wayne Theater has no outline in Overture; its plot is a guess beside 105 W. Lancaster Avenue
- Haddy stands at the mouth of the lane between the shops on Kings Highway; the exact spot is a guess
- Pembroke's gate tower and the lettering on buildings are placed by eye
