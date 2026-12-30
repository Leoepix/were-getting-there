# Philadelphia at player scale

Run `PORT=8124 node server/server.js --local` and visit <http://localhost:8124/?scale=1>. The default URL still loads legacy. Browser storage is specific to the hostname and port.

One world unit represents one meter in the preview. City Hall is the origin, east is positive X and south is positive Z. The player stands 1.8288 m tall with a 1.71 m eye line. Use CityScale.project and inverse for geographic positions. The local projection approximates distances across the region. Existing road simplifications and baked offsets remain.

The legacy bake encodes geographic samples at 0.3 units per meter. Keep source-indexed corrections in source space. assembleMetricWorld converts shared points once and rebuilds spatial indexes before geometry is streamed. Track gauge, vehicles, props, doors and interaction radii retain human dimensions. Do not apply a scale transform to the entire scene. The old building slot cache is bypassed in metric mode. Review lot coverage and commercial assignments before making this the default.

The skyline uses fitted source buildings in place of overlapping legacy stand-ins. City Hall has separate horizontal and vertical scales. The tower deck is a gameplay platform on the modeled pedestal. Recheck the two Liberty roof matches when rebaking footprints. Most procedural heights and transport grades still need field comparisons. Pittsburgh remains a separate compressed destination.

## Verification and remaining work

Run `node --test raw/rig/*.test.cjs raw/rig/*-test.cjs`. Chrome probes require Playwright. See [network and clearance](scale-transit.md), [route motion](../raw/rig/scale-ride.md), [saves](scale-save.md) and [render comparison](scale-perf.md).

Prioritize walking paths from poles to doors, stairs and supports at station crossings, sidewalk obstructions and sparse blocks. Validate travel times, timed missions, custom routes and campaign progression through ordinary play. The platform grid and vehicle pose probes cannot establish pedestrian access or complete a campaign.
