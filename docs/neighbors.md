# Neighbors, builds and mighty old x wise dox on the 1:1 map

- `js/neighbors.js` (`Folks`): eight made-up people on real streets, each in the quest list under Neighbors. The first talk gives something small. Meeting all eight sets off Denise's block party once. Their lines tell the jokes; they are never the joke. What Renée says about Dewey's is true (SOURCES.md).
- `js/builds.js` (`Build`): heavier bodies for everybody made from the Blender figures. `girth` is how heavy, `pear` is where it sits. `js/crowd.js` deals them out on the sidewalks, with a small trans pride pin on some. Two of the player's looks use it too.
- `js/wise-dox.js` (`Wise`): a fortune teller in twelve odd places, one at a time. The pin is about 100 m off and his riddle is the hint. A fortune costs $5 and really happens a minute or two later. Finding all twelve gives the third eye: his exact spot, and free fortunes.

Check: `node raw/rig/twentyone.cjs 8172` (it also meets the neighbors), `node raw/rig/wise-dox.cjs 8172 "" 0 12`, `node --test raw/rig/builds.test.cjs`.
