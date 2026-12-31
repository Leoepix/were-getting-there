# Cloud test rig (Linux, headless Chrome, no graphics card needed)
    node srv.js &            # serves the game on :8123, /save/x.js writes into js/, anything else into shots/
    node drv.js &            # one page kept open, takes code on :9000 (needs playwright; CH=path to Chrome)
    ./j -r '?query'          # reload (each reload starts with empty storage)
    ./j 'return Game.mode'   # run code in the page.  ./j -f st.js runs a file
    curl --data-binary @ui-dev.pw localhost:9000/pw   # the same with the Playwright page as `p` (real keys and mouse)
Use a fresh disposable browser profile for each check. The save test writes to the game's local storage. Run `./j -f hud-perf.js` for the HUD and minimap. Load `./j -f ../t2.js` after each reload before running any of the following.

- `curl --data-binary @climb.js localhost:9000/pw` plays the climbing wall with real keys and clicks: start, fall, pause, restart, bell, time out.
- `./j -f gameplay-check.js` checks saves, rail lookups, resize and switching between 2D and 3D play.
- `./j -f gameplay-perf.js` times 600 simulation steps per location after warmup. With a virtual clock, use wall times between the console markers. The benchmark excludes drawing.
- `./j -f pulse-arcade.js` checks mode selection, controls, pause, restart, records and returning to the arcade.

From the repository root, run `node --test raw/rig/*.test.cjs` for the Node regressions.

Bakes: `./bake.sh` everything, `./bake.sh a` from the heights, `./bake.sh b` from the ramps.
- st steep streets, cu dead ends at highways, cl tight street crossings, rt tight rail crossings, wk height lips and drops, ob solids in roads or tracks
- ov traffic against parked cars, bu buses and trolleys against parked cars, rd live rides in third person, sw 45 driver's-eye highway views
- re walking access to every stop and stamp place (load t2.js and bot2.js first). ui-dev and ui-map: dev mode and map with real input
- inngeo walks a body through each landmark and counts drawn things it passes through (`IDS`, `TOPN`), innppl follows the people who walk about indoors for two minutes, alone pictures each outdoor landmark by itself (`window.AL=[from,to,'file']`)
- holes.sh rebuilds js/holes9.js, the pieces of wall and kerb left out where something drives (three pages up, two minutes; `KEEP=1 ./holes.sh .85` adds a second pass)
- innwalk every landmark's floor flood-filled on foot, innsig enter from the street, do its task and leave, inn pictures of the inside, jobbot plays the jobs, dgrun the last act in one run, devms every dev-menu mission, scanall.sh + clus.py the clip scan and where the hits bunch up
- Transit (version 8.6): railscan.sh the clip scan for trains and trolleys only (tuncl.py after it counts hits in tunnels), versus.py old.json compares two scans, near.py x z r lists hits round a point, ride.js rides every line (set PART 0 to 2), tunpics.js pictures from the front of trains in the tunnels (set TP and TN), slope.js steep track, tight.js sharp track, heights.js and roadx.js heights round a point and along a line, shelters.js bus stops in the way of buses
