# Building trial

Four places drawn as real models in the 1:1 map: Clarion Street, Hazel Avenue, City Hall and One Liberty Place. Add `?oldmodels` to compare with the previous drawing.

- `js/mason.js`: geometry builder and the one material (brick, stone, slate, glass and tower panels are drawn in its shader, in metres).
- `js/rowhomes.js`: `south()` and `west()` fit a house to a surveyed outline. Doors, windows and steps keep human size; wider lots get more windows.
- `js/landmarks-real.js`: `cityHall()` and `oneLiberty()`.
- `js/models-trial.js`: which outlines are claimed (`ZONES`, `SPECIAL`). Everything else is still drawn by `js/blocks-rebuild.js`.

Survey colliders and the building count stay as they were, except where City Hall's four archways open. Porches and steps are solid and cannot be climbed yet.

Run `raw/rig/building-trial.cjs` with the repository served on 8172.

Before using this citywide, distant houses need a cheaper version: a detailed house is about 1,000 to 2,000 triangles and City Hall about 340,000.
