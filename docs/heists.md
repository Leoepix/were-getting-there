# Bank heists, tow lots and traffic jams

Ported from `main` (heist8.js, arms.js, moto8.js) into the 1:1 map. The rooms, words, prizes and money are the first game's. Only the places are new. Code: `js/heist-city.js` and `js/street-work.js`. Everything is on the quest list (L) and the map.

## The five banks

| Bank | Where it stands now |
|---|---|
| Gridley Savings Fund | South Broad Street, Center City |
| Standstill Savings | South 12th Street |
| Third Federal Wait and Loan | Ruth Street, Kensington |
| Delay and Trust | West Evergreen Avenue, by Chestnut Hill |
| Bank of the Middle Lane | Charles Street, by Mayfair |

Each is a real building that the whole hall fits into, with the bank's columns built onto its own wall. The hall itself has no windows, so the city is put away while you are in it (`Depths.seal`).

- **Opens** at XP level 7 (`LEVEL`), or earlier if Dot has made her call about the money. Her call now comes here too.
- **Loud:** hold the hall while the drill runs, kick it when it jams, fill the bag, leave before the patrol cars come.
- **Quiet:** at night only. Keep out of the cameras and flashlights, then turn the dial by ear. A third more money. A shot without a silencer sets off the alarm.
- **The money** is yours once the police have stopped looking for you, or when you get home. Being knocked out or arrested loses the bag.
- The vault is empty for 15 minutes after a job, and the bank is shut for 5 after you are thrown out.
- 250 XP the first time at each bank, 40 after that. Each bank also adds 6 to the Health limit once.

## Tow Crew lots

Twelve lots and Rita's Impound (`TOW`), each in a real parking lot or yard near its first address. Walk in to start the fight. A lot pays 60 XP and its old prize, Rita 300. They fill up again after 15 minutes.

## Traffic jams

Ten (`JAM`). Walk up, or nearly stop the car, and the goons come out. Win and the cars drive off. Traffic does not enter a jammed crossing. 40 XP each, and they come back after 10 minutes.

Some jams moved to the next crossing that has room and no trolley track, and carry that crossing's real name:

| First game | Here |
|---|---|
| Broad & the Boulevard | Broad & Hunting Park |
| City Ave & Monument | Belmont & Ford |
| Front & Girard | Front & Wildey |
| 63rd & Market | 62nd & Market |
| Main & Ridge | Ridge & Osborn, Manayunk |
| Torresdale & Kensington | Castor & Erie |

## Checking

    python3 play.py 8172 &
    node raw/rig/heists.cjs 8172 [fronts,loud,quiet,lost,lots,jams] [folder for pictures]

`raw/rig/street-lots.cjs` is what found the places: `node raw/rig/street-lots.cjs 8172 banks|tow|jams [ids]`.
