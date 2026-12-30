# Road bridges and highway markings

[HighwayPhase](../js/highway-phase.js) reads the output of [the transport compiler](../raw/rebuild/transport.py). Ground highway paint uses `transit.main`. Elevated roads and their contacts use `transit.way`. The compiler reserves the Vine Street cut and Benjamin Franklin Bridge for the dedicated geometry. Cross streets and I-95 below the Franklin retain their own surfaces. No bridge is inferred from the crossing of two lines alone.

The compiler supplies width, elevation and accumulated distance in metres. Line paint uses 3.05 m dashes at 12.2 m intervals. Lane count is estimated from deck width. Markings, widths and deck supports are approximations. Ground paint does not create an elevated surface.

## Geometry

- Adjacent tile records share a miter only at matching three-dimensional endpoints with equal widths. Branches and sharp forks keep separate edges. The renderer suppresses parapets that would cross a nearby lane at the same height.
- Height queries use the actual diagonal and vertex precision of both deck triangles. A contact more than 44 cm from current foot height is ignored. Dropping a tile clears all its contact references, including those indexed across neighboring boundaries.
- The underside is modeled separately from the driving surface. Clear spans receive longitudinal girders. Piers are inferred at intervals in open water, with exclusions for rail and road corridors and the Franklin alignment. No land pier is added without a verified clear site.
- The page index contains bridge-only ends where roads return to terrain. A bare end is a review location, not proof of a broken route. The floor query does not establish legal vehicle directions, usable ramp merges or signal behavior.

## Verification

The snapshot after the endpoint height pass contained 18,337 road bridge segments. The isolated JS check used the compiled records, a geometry recorder, the map's ground grid for support placement, and the real HighwayPhase floor lookup. For every segment it sampled 10%, 50% and 90% of length, each at the centerline and 72% of the half-width on either side. All 165,033 queries found contact. The largest difference from the linearly interpolated centerline height plus paving depth was 4.0 cm.

A separate check sampled both sides and the center at 17,607 same-width paired through joints. It excluded branches, sharp forks and changes in width. All 52,821 queries found contact, including 2,895 where the owner tiles differed. The check also dropped all tiles and verified that the endpoint contacts disappeared. These tests do not certify real-world elevations, continuity of every bridge approach, or pedestrian and vehicle clearance across every merge.
