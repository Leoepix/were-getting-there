# Cloud test rig (Linux, headless Chrome, no graphics card needed)
    node srv.js &            # serves the game on :8123, /save/x.js writes into js/, anything else into shots/
    node drv.js &            # one page kept open, takes code on :9000 (needs playwright; CH=path to Chrome)
    ./j -r '?query'          # reload (each reload starts with empty storage)
    ./j 'return Game.mode'   # run code in the page.  ./j -f st.js runs a file
    curl --data-binary @ui-dev.pw localhost:9000/pw   # the same with the Playwright page as `p` (real keys and mouse)
Bakes: `./bake.sh` everything, `./bake.sh a` from the heights, `./bake.sh b` from the ramps.
- st steep streets, cu dead ends at highways, cl tight street crossings, rt tight rail crossings, wk height lips and drops, ob solids in roads or tracks
- ov traffic against parked cars, bu buses and trolleys against parked cars, rd live rides in third person, sw 45 driver's-eye highway views
- re walking access to every stop and stamp place (load t2.js and bot2.js first). ui-dev and ui-map: dev mode and map with real input
- innwalk every landmark's floor flood-filled on foot, innsig enter from the street, do its task and leave, inn pictures of the inside, jobbot plays the jobs, dgrun the last act in one run, devms every dev-menu mission, scanall.sh + clus.py the clip scan and where the hits bunch up
