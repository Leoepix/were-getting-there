# Collectibles and the corkboard

`js/finds.js` (`Finds`) and `js/sights-city.js` (`SightsCity`) on the 1:1 map. Names, words and numbers come from the original game unless a line says otherwise.

| What | How many | How it works |
| --- | --- | --- |
| Photos | 22 | Phone camera. All 16 of the original, plus 6 more. The list is `SIGHT` in phone-city.js |
| Plaques | 16 | A blue and gold marker on the sidewalk. E reads it. The words are `PLAQUE` in sights6.js and must stay true |
| Garden gnomes | 40 | Two in each of twenty neighborhoods, just behind the sidewalk. E pockets one |
| Lost SEPTA tokens | 118 | Near stations and trolley stops. Walk through one |
| Keepsakes | 18 | One can be worn at a time, from the phone's Finds app or the bag |

## Pay
- Token: $5 and 5 XP. All 118: $1,000 and 300 XP (new, the original gave nothing).
- Gnome: $8 and 15 XP. At 10, 20, 30 and 40: $150, $400, $900, and $2,000 with the Golden Gnome for your home.
- Plaque: $20 and 20 XP. At 8: $250. At 16: $1,200 and the family wagon.

## Where things lie
Tokens and gnomes are points in lists at the top of finds.js. `Quests.settle` finds the free bit of sidewalk nearest to the point once its block is loaded, so a changed street doesn't bury one. The save holds their place in the list: only add at the end.

Lyle's gift, `items.finder`, puts every token not yet found on both maps as a gold dot.

## Keepsakes
The effects are more health, food that heals more, better pay from jobs, or 3 more of each food in the bag for each point of the original's "ice" (this map has no water ice).

Fourteen come from the friends and the musicians' missions, also for quests finished before this was added. Friends' Central School's (`friendscentral`) comes from sorting its library returns ([museums-libraries.md](museums-libraries.md)). **Two wait for rooms that aren't built yet**: the Switchback Apartments in Manayunk (`manayunk`) and the Velvet Room (`velvet`). The Pulse arcade's (`pulse`) comes from clearing its three cabinets ([side-games.md](side-games.md)). When the room's task is done, call `Finds.earn('velvet')`, or set `s85().inn.velvet.sig` as the original does. Nothing else is needed.

## The corkboard
It hangs in every home that has a board in its plan. E opens what you know: the eleven bosses and their keys, Gridlock, the door under City Hall, the banks (once Dot has called about them) and the tapes. "Follow" marks a place. Up to four of the player's own pictures are pinned on the board itself.

## New things to photograph
- Battleship New Jersey, on its mapped outline at the Camden waterfront.
- Love Letter murals on seven real walls that face the El. The lettering is ours, not a copy of the real murals.
- The zoo balloon, the aquarium's dome, and fall trees at Roberts Road on the M.

## Dev mode
Dev panel, You, "Finds": nearest token, nearest gnome, the token finder, all keepsakes, forget everything, and a button for each plaque.

## Checked and not checked
By script in headless Chromium on January 1, 2027: every token and gnome finds a spot; one token, one gnome and one plaque picked up by walking or with E; the board's card and pinned pictures; every keepsake's effect; the save; token dots on the map; the camera on the eight sights added here.

Not checked: Safari, a phone, sound, a real graphics card, finding everything in one game, the end prizes. Sixteen tokens and three gnomes lie 60 to 95 m from their point, on the nearest sidewalk.
