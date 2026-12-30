# Metric preview saves

The legacy game continues to use `wgt` and `wgt-dev`. The 1:1 preview uses `wgt-metric-preview` and `wgt-dev-metric-preview` on the same browser origin. No import code writes to storage. Keep a copy of browser data when testing, and use a disposable profile for automated playthroughs.

1. `ScaleSave.read(localStorage, CityScale)` reads the selected ride. Existing preview data takes precedence, including unversioned preview data. With no preview ride, metric mode reads and converts the legacy ride in memory. Use the optional third argument `'wgt-dev'` for dev pins.
2. On Continue, `ScaleSave.prepareResume(save)` streams the destination and loads station and nearby geometry before checking a street position. A blocked position triggers a search in one-meter rings out to 32 meters. With no safe candidate, the normal station resume path takes over. Terrain bounds and static, live and water collisions are checked on the loaded world.
3. The normal game save path records progress in the selected preview key. The original ride remains available by launching the legacy game. Preview progress does not flow back into the legacy game. Use the same hostname and port to access both.

The ride schema remains `v:1`. The projection maps legacy x/z pairs to metric coordinates using `CityScale.fromLegacy`. Imported records carry `coordinateVersion:2` and repeated conversion is idempotent. Unsupported versions and malformed positions fail without writing anything. The converter projects street resume points, waypoints, SEPTA+ route points, placed sandbox props and developer pins. Stored station references, stop flags, garage IDs, home IDs, local furniture offsets, orientation, inventory, rewards and mission progression remain unchanged. Developer screenshots and reports describe the build in which they were recorded.

Historical `stats.dist` is converted from 300 units/km to 1,000 units/km to preserve displayed mileage. `six.km` already tracks gameplay progress in km. The import does not validate the feasibility of custom transit routes or placed props against newly reconstructed infrastructure.

Run `node --test raw/rig/scale-save.test.cjs` to check coordinate conversion, metadata preservation, preview isolation, idempotence, malformed saves, and collision fallback with synthetic fixtures.

The compressed Pennsylvania trip west of the legacy grid is an exception. The preview translates that scene and its saved points west by the grid edge displacement, retaining local distances. Pittsburgh is still a fictional short trip. The editor bills ordinary distance using the active units per kilometer and retains the flat Pittsburgh add-on.

Run `node raw/rig/scale-resume.cjs` with Playwright and Chrome installed to exercise a synthetic legacy import in an isolated profile, including an obstructed street position, a custom Skytrain, the Pittsburgh extension and scene loading.
