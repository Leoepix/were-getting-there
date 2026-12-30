#!/bin/bash
# js/midblock-data.js: the buildings that fill the gaps and block middles of Center City. Run it after streets, tracks, landmarks, doors or the other
# building layers change. Needs raw/rig/srv.js and raw/rig/drv.js running (see raw/rig/README.md); takes about half a minute.
cd "$(dirname "$0")"; export P=${P:-9000}
# without these buildings and without the trees of lawns.js: the map has to show what is there before either of them
bash ../rig/j -r '?nomid&nogrove' | head -1
T=$(mktemp) && cat map.js pack.js write.js > "$T" && bash ../rig/j -f "$T" | head -1; rm -f "$T"
