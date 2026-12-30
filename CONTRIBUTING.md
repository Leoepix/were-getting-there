# Working on this together

1. Make a branch from `main` for each change: `git checkout -b fix-roslyn-bridge`.
2. Play the part you changed, and check that the browser console shows no errors.
3. Push the branch and open a pull request. Say what changed and how you checked it.

## Things that are easy to get wrong

- **Load order matters.** Files are plain scripts listed in `index.html`, and later files wrap functions from earlier ones.
- **Don't hand-edit generated files.** They include `data.js`, `streets.js`, `ground.js`, `grade.js`, `joins.js`, `blocks.js`, `highways.js`, `ramps.js`, `routes8.js`, `rails8.js`, `people.js`, `fleet.js`, `midblock-data.js` and the `meshes*.js` files. `CLAUDE.md` says what makes each one. Fix single places on the map in `js/fixes.js`.
- **Two people rebuilding the same generated file will conflict**, and git can't merge them sensibly. Agree on who is rebuilding, then rebuild again instead of merging by hand.
- **Old saves must keep loading.** The save key is `wgt`; new fields go in `SAVE0_EXTRA`.
- **This repository is public, and git keeps deleted files.** Don't commit photos of people, personal details, keys or chat logs.

## Test tools

`raw/rig/` runs the game in a headless browser. It needs Node and Playwright; start with its [README](raw/rig/README.md).
