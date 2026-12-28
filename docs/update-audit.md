# Update audit — 2026-12-28

Status from main and the associated PRs; merged source is not proof of a successful playtest.

| Requested work | Repository status | Follow-up |
|---|---|---|
| Car overhaul / radio / drifting | Earlier branches merged | Re-test all dealer/spawn entries and radio controls after current merges. |
| Takeovers | Stability PR #24 merged | Reproduce disappearing cars at near range during actual event; check pedestrian crowd density. |
| 69th Street trains, 30th Street buses, floor/map clipping, overlapping traffic, minigame triggers, doors, responsive UI | PR #24 merged | Regression walk/ride at named stations; verify all triggers and all entrances individually on multiple resolutions. |
| Intermittent music, soundscape | PR #25 merged, user reports audio defect | PR #29 repairs city beds, rail cues and suburb falloff; test listening in downtown/suburbs with SFX settings. |
| Stamps, mandatory friend journeys, Gabe and Dox | PR #26 merged | Full new/old-save playthrough of Gridlock gate and dialogue branches. |
| Karambit and butterfly animations | PR #27 open | Review and first-person animation playtest. |
| Courier quest and bunny-hop movement | PR #28 open; now targets main | Review, deliver multiple jobs and test keyboard jumps/collision. |
| Outdoor party/rave encounters and world music | Earlier party code exists | Party events currently explicitly outdoor; enterable house and rave rooms are not implemented. |
| Airport and readable Friends stories | This update | Four terminal rail connections, stylized airport scenery, two library branches, bookstore locations and ten stories; visual/transit playtest needed. |
| Home purchase + furniture overhaul | Unfinished | Audit each existing house, create layouts with walkable circulation and preview purchase. |
| Forests and footpaths | Unfinished | Clearance-aware vegetation on empty green patches with deterministic seeds. |
| Extended Gridlock intro | Unfinished | Use only existing authorized cinematic soundtrack; test fade and Dolores briefing. |
| Kitchen management minigame | Unfinished | Original timed orders, preparation, cooking, serving, scoring. |

Do not close the open items without an actual regression pass. Keep audio fixes separate from airport/library and later housing/party changes.
