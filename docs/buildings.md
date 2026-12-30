# Buildings at real size

Homes, walk-up apartments and landmarks are designed models fitted to the surveyed outlines. Other buildings are still drawn by `js/blocks-rebuild.js`. Add `?oldmodels` to compare.

- `js/mason.js`: geometry builder and the one material. Brick, stone, slate, glass and tower panels are drawn in its shader, in metres.
- `js/rowhomes.js`: shared parts (windows, doors, steps, cornices, bays) and the South and West Philly homes.
- `js/home-types.js`: colonial, brownstone, italianate, worker, modern, porchrow, airlite, schist, cape and walkup. `LOOK` holds each design, `AREAS` says which neighborhoods get which mix (bounds are approximate).
- `js/landmarks-real.js`, `js/landmarks-more.js`: landmarks, registered by footprint id in `Landmarks.BY_ID`. Each is a generator that yields between parts so it can be built over several frames.
- `js/model-stream.js`: `claim()` picks the outlines. Every home is in one simple mesh per tile. 64 m cells within 135 m get a middle version and within 42 m the full one. Landmarks switch at 150 m; close up, the simple version only casts the shadow.

`g.lod` is 0 close, 1 middle, 2 far. The same code draws all three, so a new part must handle each. Random choices that change a home's look have to come before any `g.lod` test, or the home changes as you walk up to it.

Survey colliders and the building count stay as they were, except where City Hall's archways open. Porches and steps are solid and cannot be climbed yet. The museum steps are drawn over the existing slope.

Run `raw/rig/buildings.cjs` with the repository served on 8172.
