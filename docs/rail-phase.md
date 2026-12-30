# Rail rendering in the city rebuild

The geographic entry point calls RailPhase.build once for each 128 m tile. Its meshes belong to the tile group and share the game’s vertex-color material. Unloading the tile also unloads the geometry.

## Data and ownership

- raw/rebuild/transport.py compiles the repository’s OpenStreetMap railway tags, the city outline and the elevation grid. Run raw/rebuild/joins.py after that bake. The renderer shares a joint only when mode, coordinates and corrected elevation agree. At a two-way bend, both strips use one miter. Sleeper spacing uses route distance across tile boundaries.
- The municipal Railroad Lines layer fills otherwise empty track corridors. A 9 m buffer suppresses repeated alignments near detailed tracks. A 12 m buffer around underground paths suppresses city centerlines above tunnels. Grades exceeding 10% and samples near or below zero elevation are excluded from the municipal fallback. Neither rule determines whether an isolated siding is currently active.
- The municipal layer also contains about 130 km of trolley track laid in streets, some of it out of service. Those pieces are drawn as rails flush with the paving, without ties or ballast.
- The El inside the city is drawn by js/metro.js, see metro.md.
- The Ben Franklin crossing uses East.center and East.height to carry PATCO beside the bridge. The side offset, longitudinal transition and deck height below the road are model estimates. The elevated span ends at the imported city boundary. There is no operational cross-river train service in the map viewer.
- Inside the station survey rectangle the original West geometry owns all rails. RailPhase.yardSpan clips each span at the boundary and blends its elevation toward the matching external track by distance along the connected yard graph. Boundary corrections do not jump between tracks running alongside one another. The west yard, station facade, and track-number caveats are described in west.md.

## Regeneration checks

The tie table in js/rail-phase.js pairs boundary intersections of map/station.bin and map/transit after clipping at x = −2176, x = −1152, z = −1408 and z = 512. Review it after refreshing either source. Twenty-one of 22 external end points have distinct municipal partners. Two tracks near x = −2028 on the north boundary approach one common alignment. Only the closer one receives a forced tie until the turnout is verified. The vertical controls are inferred from the two profiles. The maximum numerical residual at paired West rail centers is 0.00050 m in this snapshot. This measures agreement in the model, not positional accuracy of the surveys.

For a quick browser test use the yard start, walk along the lower tracks, then visit West Philadelphia, the Ben Franklin Bridge and North Broad. Return to the yard. Check the console and inspect the tile meshes named Railway · tracks and spans or Surveyed yard track. The first page should show the station at the original level. The in-game track system has no signal logic, active trains, tunnel interiors, or turnouts controlled by the player at this phase.
