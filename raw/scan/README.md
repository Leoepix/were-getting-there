# Filling empty streets and setting real heights

`js/infill-data.js` is generated here. Rebuild it after roads, tracks, landmarks or the first building bake change.

1. Open the game with `/?nofill` and run `dump.js` in the page: every empty stretch of street and every large lot.
2. `node match.mjs dump.json <folder> match.json`: what really stands there. The folder holds `all.bin` (x, z, width, depth, turn, area, height, floors, kind of every building), `big.jsonl` and `land.bin` (land use, 2-unit cells), read from Overture Maps 2026-12-16. They are not in this repo.
3. `place.js` in the page, with `const MATCH = <match.json>;` in front: keeps only buildings clear of streets, tracks, buses, water, cuts, landmarks, quest spots and each other.
4. `node pack.mjs place.json js/infill-data.js`.

Parks, golf courses, cemeteries, water, parking lots and open country stay open.
