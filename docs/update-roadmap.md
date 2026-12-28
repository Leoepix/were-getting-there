# Update roadmap

Keep each update reviewable and independently testable. Use a separate branch from main, avoid generated assets, and preserve existing saves. The checklist below is scope, not a claim that every item is complete.

## Stability (PR #24)
- [ ] Validate takeover crowds and cars remain visible when approaching.
- [ ] Validate rail alignment at 69th Street and bus routing at 30th Street.
- [ ] Check floor/map, vehicle/building and vehicle/vehicle clipping, minigame triggers, and entrance/exit visibility.
- [ ] Check UI on different monitor sizes.

## Atmosphere (PR #25, merged; repair PR #29 open)
- [ ] Review birds, city bustle, wind and rain.
- [ ] Verify intermittent soundtrack, quiet periods and appropriate spatial audio.

## Progression and friend quests (PR #26, merged)
- [x] Unique stamps from varied activities, rather than compulsory completion of every hub.
- [x] Require all friend quests and 11 boss keys for Gridlock.
- [x] Expand Gabe's fictional tribunal journey and Dox's gray sphynx search.
- [ ] Playtest the entire progression path, choice outcomes, interrupted quests and old saves.

## Next: movement and activities
- [ ] Delivery questline with escalating objectives, routes and rewards (PR #28 ready for review).
- [ ] Original momentum-based bunny-hop system with activation after three consecutive jumps; cap speed and test collisions (PR #28 ready for review).
- [ ] Enterable house parties with spatial audio and safe entry/exit transitions.
- [ ] First-person karambit and butterfly knife draw, idle, inspect, and attack animations (PR #27 ready for review).
- [ ] Original timed kitchen management minigame with order preparation, cooking and serving.

## Housing and world detail
- [ ] Audit all enterable houses and furniture; overhaul purchase flow, layout, furniture placement, collision and interior navigation.
- [ ] Procedural trees, forests and footpaths on eligible green patches; exclude roads, tracks, buildings, intersections and existing layouts.

## Cinematic and audio polish
- [ ] Extend the opening after Gridlock appears: existing soundtrack gradually unmuffles, scenic Philadelphia shots, then fade into Dolores's briefing and gameplay.
- [ ] Verify soundtrack timing and transition, without adding or reconstructing unprovided music.

## Airport and library
- [x] Add Terminal B to Airport Line, four terminal interiors, ambient aircraft and original Friends stories.
- [ ] Verify placement, train boarding, airport visibility and all library entrances in a live game.

See [update audit](update-audit.md) for remaining work and regression priorities.
