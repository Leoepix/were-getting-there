# Eastern State Penitentiary

`js/penitentiary.js` draws the whole site at real size and registers it with the stadium kit ([stadiums.md](stadiums.md)). Go there with `?stadium=easternstate` or "Landmark · Eastern State Penitentiary" in the list of starts. `?nostadiums` brings the plain outlines back.

The gate is open. Walk through it, across the court and down the south corridor to the hub, then along any of the seven original cellblocks and out of its far end into the yards. About one cell in six can be entered.

## Measured

Plan, heights, wall, gatehouse, towers, cellblock axes, widths, eaves and ridges, and where the newer blocks stand, were read off the 2022 laser survey (`raw/industry/dsm.py`, box -900,-1890 to -660,-1645). Numbers in the file are metres on the map's own datum. The front's arrangement, the stone gate housing of 1938, the barred gates, the guard tower with its clocks, the galleries and the lower storeys' outside follow photographs.

## Estimated

Number and size of slits and windows, cell doors, which cells are open, colours, the inside of the hub and of the south corridor, and the shapes of the chapel and the kitchens. The court is flattened to 28.2 m and the yards to 29.5 m.

## Not done

- Blocks 8 to 12, 14, 15 and the workshops are closed shells. Galleries can't be walked.
- No museum exhibits (Al Capone's cell, the synagogue) and no Cellblock 12 as a real place: the minigame still has its own rooms. Its cart stands beside the gate.

## Code

- `WINGS` holds the seven blocks; `block()` draws one in a frame running out from the hub.
- Shadows come from the simple drawing (`g.lod` 1), and only from faces turned away from the sun. Anything with an inside needs an underside and inner walls there, or sunlight falls through the roof.
- Test: `node raw/rig/penitentiary.cjs PORT` walks every open block and pushes against the outer wall.
