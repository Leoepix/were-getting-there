#!/bin/bash
# heights second stage + lots, in the normal game
cd "$(dirname "$0")"; ./j -r '' >/dev/null
./j 'const L=f=>fetch("/raw/gen/"+f).then(r=>r.text()).then(t=>(0,eval)(t));Game.hold=true;await L("gradeA.js");await L("gradeB.js");return JSON.stringify(await BAKEB())' | sed 's#"tight".*"eased"#"eased"#' | cut -c1-600
./j -r '' >/dev/null
./j 'const L=f=>fetch("/raw/gen/"+f).then(r=>r.text()).then(t=>(0,eval)(t));await L("lotsC.js");return JSON.stringify(await BAKELOTS())' | cut -c1-800
./j -r '' | tail -5
