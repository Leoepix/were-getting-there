# Update audit — 2026-12-28

Status verified on main after merges PR #27–35; merged source is not proof of a successful playtest.

| Requested work | Repository status | Follow-up |
|---|---|---|
| Car overhaul / radio / drifting | Earlier branches merged | Re-test all dealer/spawn entries and radio controls after current merges. |
| Takeovers | Stability PR #24 merged | Reproduce disappearing cars at near range during actual event; check pedestrian crowd density. |
| 69th Street trains, 30th Street buses, floor/map clipping, overlapping traffic, minigame triggers, doors, responsive UI | PR #24 merged | Regression walk/ride at named stations; verify all triggers and all entrances individually on multiple resolutions. |
| Intermittent music, soundscape | PR #25 merged, user reports audio defect | PR #29 merged; repairs city beds, rail cues and suburb falloff; test listening in downtown/suburbs with SFX settings. |
| Stamps, mandatory friend journeys, Gabe and Dox | PR #26 merged | Full new/old-save playthrough of Gridlock gate and dialogue branches. |
| Karambit and butterfly animations | PR #27 merged | Review and first-person animation playtest. |
| Courier quest and bunny-hop movement | PR #28 merged | Review, deliver multiple jobs and test keyboard jumps/collision. |
| Outdoor party/rave encounters and world music | PR #31 merged | Enterable rooms, retained playlist and marked exits added; playtest entry, audio, expiry and return. |
| Airport and readable Friends stories | PR #30 merged | Four terminal rail connections, stylized airport scenery, two library branches, bookstore locations and ten stories; visual/transit playtest needed. |
| Home purchase + furniture overhaul | PR #35 merged | Actual mesh bounds and placement solver, tour and purchase review; manual visual remodeling and walk-through of each home remain. |
| Forests and footpaths | PR #33 merged | Seeded woodlands and terrain-following loops on mapped park land; inspect live clipping and streaming. |
| Extended Gridlock intro | PR #32 merged | Three scenic shots and existing soundtrack unmuffling/fade; verify camera composition and briefing in-game. |
| Kitchen management minigame | PR #34 merged | Original Market Shift timed orders, preparation, two burners, cooking, serving and scoring; balance and playtest. |

Do not close the remaining manual verification items without an actual regression pass. Keep audio fixes separate from airport/library and later housing/party changes.
