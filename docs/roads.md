# Street geometry and bike facilities

The rebuild reads the city Bike Network, Street Centerline and Curbs from the Philadelphia GIS snapshots processed by `raw/rebuild/transport.py`, `city.py` and `paving.py`. Each fractional station is measured along a complete offset line before clipping. The road painter consumes the clipped alignment, source ID, side, direction and station. The renderer uses the path directly because the compiler already measured its lateral offset relative to street and curb positions.

## What is modeled

- Surveyed pavement boundaries become 19 cm wide curb edges rising 12.5 cm above the ground. They follow the terrain and stop at the actual tile edge. The clipped polygon's temporary closing edges stay outside the rendered interval. The separately modeled Vine Street cut skips these curbs.
- Yellow paired lines and crosswalks are inferred for two-way class 2 and 3 city streets on tiles with surveyed pavement. These stripes are illustrative. Junction detection requires both a shared node ID and nearby endpoint coordinates.
- The municipal bike inventory controls the location and category. Shared lanes receive a bicycle and chevrons. Dedicated lanes receive a bicycle and arrow, paired in opposing directions for modeled two-way lanes. The paint color, symbols and their spacing are visual approximations.
- Only recorded on-street separated bike lanes receive flexible posts. The compiler supplies the side, and the renderer puts posts on the edge facing motor traffic. The spacing of 8 m and exclusion of posts near crossing roads are estimates. No city inventory of individual post locations was used.
- Pavement symbols and curbs share one geometry batch per occupied tile. Curbs and flexible posts have no rigid collision boxes. The existing continuous street surface controls walking.

## Crosswalks, stop lines and bike lanes

`python3 raw/rebuild/markings.py <scratch>` writes `map/markings/`, one record per tile, from the curb polygons, the street network and the City's Bike_Network and Intersection_Controls layers. A crosswalk runs from curb to curb across the real width of the road. Lane lines, stop lines and traffic islands come from the same pass. Bike lanes are plain asphalt between white lines; green blocks are drawn only where a lane crosses a junction. `js/roads.js` draws the records. A lane on a street's own bridge is not drawn on the deck.

## Checks

Run `node raw/rig/roads-phase2.cjs` from this worktree. The first citywide run examined 19,651 clipped bike pieces, 5,340 occupied terrain tiles and 5,935 modeled post placements. A further bike tile for feature 28 lies entirely outside the city limits, so there is no terrain to attach there.

With Playwright and Chrome installed and the build served on port 8172, add `--browser` to visit bike facility 2416. The test checks for browser errors and confirms at most one street-detail batch per tile. It writes a view to the system temporary directory as `phl-2416.png`.

The tests also check both side offsets, the crossing exclusion, continuity across clipped segments, the absence of synthetic curb walls at tile boundaries, and placement of bicycle markings on sloping ground. Coverage checks do not verify every painted stripe against a field survey.
