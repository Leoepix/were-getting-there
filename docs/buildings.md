# Buildings at real size

Every surveyed outline gets a designed model: homes, landmarks, shops, offices, towers, mills, warehouses, schools, apartment blocks and sheds. `js/blocks-rebuild.js` keeps the colliders and the building count. Add `?oldmodels` to see its old drawing.

- `js/mason.js`: geometry builder and the one material. Brick, stone, slate, glass and tower panels are drawn in its shader, in metres.
- `js/rowhomes.js`: shared parts (windows, doors, steps, cornices, bays) and the South and West Philly homes.
- `js/home-types.js`: colonial, brownstone, italianate, worker, modern, porchrow, airlite, schist, cape and walkup. `LOOK` holds each design, `AREAS` says which neighborhoods get which mix (bounds are approximate).
- `map/uses.bin`: recorded use, zoning, kind and whether it is a back building, by footprint id. 541,114 of 546,430 outlines have a use. `Geography` decodes it to `uses[fid]=[use,zone,kind,back]`. Rebuild with `raw/rebuild/uses.py fetch <dir>`, then `build <dir>`. Read `kind` before `use`: hotels are recorded as apartments, medical offices as offices, and gas stations, garages, bars and banks all as shops.
- `js/block-types.js`: everything that is not a home or landmark. `byRecord()` turns the city's record into a model; `pick()` judges from zoning, size and place only where the record is silent. `KNOWN` holds the named towers by footprint id. Windows are real openings up close and one sheet drawn in the shader far away; keep `FRAC` equal to the fractions in `mason.js`.
- `js/place-types.js`: churches, gas stations, garages, banks, restaurants, hotels, parking, stations, hospitals, libraries and civic buildings, recreation, transit and storage.
- `js/landmarks-real.js`, `js/landmarks-more.js`: landmarks, registered by footprint id in `Landmarks.BY_ID`. Each is a generator that yields between parts so it can be built over several frames.
- `js/model-stream.js`: `claim()` picks the outlines. Every home is in one simple mesh per tile. 64 m cells within 135 m get a middle version and within 42 m the full one. Landmarks switch at 150 m; close up, the simple version only casts the shadow.

`g.lod` is 0 close, 1 middle, 2 far. The same code draws all three, so a new part must handle each. Random choices that change a home's look have to come before any `g.lod` test, or the home changes as you walk up to it.

## Store names
- `map/shops.bin` (290 KB): 18,577 real stores on 13,224 outlines, up to 100 in each of 156 city neighborhoods and 108 towns. `raw/shops/match.py` writes it and prints the count for every area.
- `js/shop-names.js` letters the boards the models offer (`ctx.sign`) and hangs more where a building has more stores than boards. Letters exist only within 240 m of the player, one tile a frame. `?noshopnames` brings the invented names back. Shops with no real name on record keep an invented one.
- "Best known" is a score, not visitor numbers: how well recorded a place is, website and social pages, how many sources list it, chains, the kind of store, and a list of famous Philadelphia names (`KNOWN`). Nothing was checked store by store, so some may have closed or moved.
- Where an area has under 50, that is what the map has: few stores, or no business outline within 45 m of them.
- Rebuild with the game served on 8172: `python3 raw/shops/fetch.py WORK`, then `node raw/shops/dump.cjs WORK/b0.json 0/3` (and 1/3, 2/3), then `python3 raw/shops/match.py WORK`. Do it after `map/uses.bin`, `map/suburb` or the rules in `block-types.js` change.

Tower setbacks and the split of Centre Square into two towers are drawn only: the collider is still the full outline.

Survey colliders and the building count stay as they were, except where City Hall's archways open. Steps can be walked up and city porches stood on (docs/player.md); suburban porches still stop you at the top step. The museum steps are drawn over the existing slope.

Run `raw/rig/buildings.cjs` with the repository served on 8172.
