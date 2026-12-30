# Street-level scale comparison

Run `node raw/rig/scale-perf.cjs` from the repository root with Playwright and Chrome installed. The runner loads the current checkout in separate browser contexts, first with default coordinates, then with `?scale=1`. It emits JSON lines and saves six camera captures to `/tmp/scale-perf-{legacy,metric}-{cityhall,south,north}.png`.

## Preview measurements

Headless Chrome reported ANGLE Metal on Apple M3 Pro. Both builds used Low graphics, an 800 × 450 drawing buffer, a fixed quality factor of 1 and the same time of day. Initial navigation to the ready message took 10.99 seconds for legacy and 12.81 seconds for metric in one run. These include local request interception and initial scene preparation.

The benchmark samples the nearest sidewalk from the same geographic anchors at the same yaw. Physical curb offsets and collision adjustments can change the final eye position. It settles streaming with 60 steps and warms up 3 rendered frames. Each of the next 100 samples includes one 16 ms simulation step, rendering and a synchronized pixel readback. The table gives observed frame cost in milliseconds. These are stationary samples, independent of the display refresh rate.

| Location | Scale | Mean | P95 | P99 | Mean simulation | Mean draws | Mean triangles | Active tiles | Active lots | JS heap MiB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| City Hall | Legacy | 13.47 | 16.4 | 17.7 | 1.44 | 564 | 1,756,817 | 93 | 4,830 | 859 |
| City Hall | Metric | 6.92 | 11.0 | 11.5 | 0.96 | 359 | 837,561 | 92 | 1,913 | 816 |
| South 11th | Legacy | 11.26 | 14.1 | 17.5 | 1.02 | 391 | 1,390,921 | 102 | 6,672 | 1,027 |
| South 11th | Metric | 4.29 | 5.0 | 6.3 | 0.56 | 221 | 687,519 | 88 | 5,812 | 885 |
| North Broad | Legacy | 13.47 | 14.3 | 14.8 | 1.15 | 380 | 1,239,314 | 93 | 6,623 | 1,171 |
| North Broad | Metric | 5.42 | 8.2 | 8.8 | 0.57 | 245 | 604,479 | 93 | 2,938 | 941 |

Metric scenes drew about half as many triangles. Active lot counts also fell substantially, especially at City Hall and North Broad. Recheck after adding geographic infill and matching the extent of visible detail. These results cannot establish sustained FPS, heap stability, mobile performance, high-speed streaming cost or gameplay balance. No page or browser console errors were recorded during the timed comparison.

## Visual inspection

- City Hall (39.9519, -75.1652). A large open grass area separates the street from City Hall. A distant horizontal dark strip appears above the roofline. The nearest bicycle rack crowds the parked pickup. Check the plaza, roof alignment and physical sidewalk clearance.
- South 11th (39.9270, -75.1640). A pole and projecting handrails narrow the apparent path. The innermost rail appears unsupported. Verify stoop placement and pedestrian clearance.
- North Broad (39.98165, -75.1570). The opposite block repeats the same window pattern across several buildings. Near-side curb boxes sit very close to parked cars. Check prop setbacks and add facade variation.

These are screenshot observations. Physical contact and passability require separate collision checks.
