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

Tower setbacks and the split of Centre Square into two towers are drawn only: the collider is still the full outline.

Survey colliders and the building count stay as they were, except where City Hall's archways open. Porches and steps are solid and cannot be climbed yet. The museum steps are drawn over the existing slope.

Run `raw/rig/buildings.cjs` with the repository served on 8172.
