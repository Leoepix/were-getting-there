# End-to-end pose and boarding geometry check

Run `node raw/rig/scale-ride.cjs --metric` from the project root with Playwright and Chrome available. Omit the flag for the legacy comparison. The script uses the same fresh local browser loader as `scale-transit.cjs` and prints JSON. The two adjacent JSON snapshots record the results after the shared B2 terminal fix. Re-run after geometry or service changes.

The harness moves the complete consist via the production `placeTrain` and `railLeadS` functions from one end to the other and back. Each step spans at most one route unit. Thin Three.js roots replace rendered cars to keep the sweep cheap. A nonfinite pose, bad pole, missing route or missing visit fails the command. Horizontal motion above 2.2 units or a vertical change above 0.24 in a single step is flagged for review. Rows retain maxima and chainages. A trailing car can add a second flag at the same location.

The harness also places the lead car at each open stop in both directions and transforms every listed door to world space. For island platforms, the door approach 1.9 units left of center must lie along the actual slab, within 0.6 horizontally of its edge and 0.45 vertically of its top. For street stops the script uses `Hail.dock`, the right-hand approach point and the 3.4-unit `Hail.door` radius. A flag means standing at the exact pole is too far for an immediate boarding action. The player may be able to step toward the door. End-of-line curb departures are excluded from radius flags.

| Check | Legacy | Metric |
| --- | ---: | ---: |
| Directions | 340 | 340 |
| Consist samples | 1,610,124 | 5,366,396 |
| Individual car samples | 2,084,102 | 6,946,190 |
| Stop visits including two closed | 9,222 | 9,222 |
| Door probes | 18,590 | 18,590 |
| Open platform visits with every lead door aligned | 597/598 | 598/598 |
| Horizontal flags | 23 | 0 |
| Vertical flags | 0 | 0 |
| Pole radius flags | 2,770 | 2,367 |

The remaining legacy platform flag is a partial offset on NOR at 30th Street. The B2 reverse trip previously missed NRG entirely because duplicate tunnel geometry has no separate tail. The lead bounds now use the local line’s terminal extension when B2 shares its final stop and track. Run `node --test raw/rig/scale-ride-terminal.test.cjs raw/rig/world-stability.test.cjs` for bounds and vehicle regressions.

This is a geometric traversal. It does not step game-time operations, test doors opening, ride passenger avatars, validate traffic or collision clearance, or verify access from the street. Use `ride.js`, clip scans and actual boarding sessions for those checks.

Before interpolation, 20 horizontal flags came from buses on routes 1, 49, 54, 99, 109, 111, 123, 124, 125 and 139. The largest was 3.66 m in direction −1 on route 111 at s=15083.69. The old transform switched sideways direction abruptly at a segment boundary and rounded lane widths at the nearest sample. Interpolating both quantities in the metric bus network brought the count to zero. This changes the path within bends and needs independent obstacle checks.

Run `node raw/rig/scale-ride-links.cjs` to compare the metric network both before and after calling `linkStops()` with the independent legacy inventory. Both checks matched all 315 two-way transfer pairs.
