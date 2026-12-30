# Road grades at 1:2

The shared road surface index used by `surfY` is keyed by fixed 16-unit cells. Changing the geographic scale made the old keys invalid. After converting coordinates and rebuilding the street index, `rebuildGradeSeams` finds overlapping profiled stretches again. An unraised street keeps its terrain height. The profiled approach meets that height. Where both roads have profiles, the original priority rules apply. Barriers, road meshes and deck contact use the resulting surface. Grade-separated crossings remain subject to the existing `Knit.joins` rules.

Run `node raw/rig/grade-clearance.cjs http://localhost:8152/` with Playwright and Chrome installed, against the local game. The probe temporarily replaces the seam index with an empty map in its private browser page, measures disagreement, restores the same index and measures again. It samples profiled centerlines every four game units where another road overlaps by at least 0.25 units and the profiles differ by 0.01–2.2 units. It skips grade-separated pairs and duplicate profiled pairs by road ID.

| Samples exceeding 0.15 game units | Empty index | Rebuilt index |
| --- | ---: | ---: |
| All 4,080 tested joins | 886 | 81 |
| Involving a highway or ramp | 93 | 4 |
| Within 100 units of LOVE Park | 6 | 0 |
| Walking surface versus road surface near LOVE Park | 3 | 0 |

Results from the development build at 1:2. Counts are samples, so several may represent one intersection. The largest remaining road disagreement is 0.951 units. This checks discrepancies between game surfaces. It cannot establish surveyed bridge elevations, detect every visual overlap between polygons, or certify every lane or rail clearance.

Remaining highway samples occur at Plymouth Road, Walnut Street (two samples) and Old York Road. These need individual review of the approach profiles before further leveling.
