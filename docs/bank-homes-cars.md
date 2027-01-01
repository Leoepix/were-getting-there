# The bank, car dealers, body shops and homes on the 1:1 map

Prices, stock, rooms, furniture, perks and words are the original's. New here: where everything stands, and how you get in.

| File | What |
| --- | --- |
| `js/bank-city.js` | Seven ATMs and the Broad Street Exchange. The account itself is `banking.js`, unchanged |
| `js/motor-city.js` | Seven dealers, three body shops, your garage (`cars.js`, `rides6.js`) |
| `js/home-city.js` | 18 homes and Charlie's guest wing (`homes.js`, `homes6.js`, `crew.js`) |
| `raw/rig/lots.cjs` | Finds a free lot for a dealer, or a real building a floor plan fits into |
| `raw/rig/money.cjs` | The check |

All of them are in the quest list (L) and on both maps.

## Bank

- ATMs stand near the five bank branches, at 69th Street and by the Exchange. Press E to move cash, trade the three made-up stocks or run the 401(k). Counters in walk-in banks do the same.
- The Bank app in the phone (Y) shows the account anywhere. Cash only moves at an ATM or counter.
- With the debit card on, food, clothes and guns come out of checking. Cars and homes want cash.
- Jobs, shifts and deliveries pay into the 401(k) if you set that up.

## Cars

- At a dealer, press E at a car for its price, colors, trade-in and a 75 second test drive, or at the entrance for the whole lot.
- C brings the car you drove last. Garage in the phone brings any of them. Two spots, more with homes that have parking.
- At a body shop, drive up to the bay and press E: respray (loses the police if they can't see you), repairs, new papers for a taken car, or sell it for parts. On foot you can sell your own.
- `v.gid` ties a car on the street to `Game.save.garage`; `v.hot` is somebody else's; `v.test` is on loan.

## Homes

- A For Sale sign stands by the door. Press E to buy or tour for free.
- The room stands inside the real building at its real height, so the windows look at the living city. While you are in there, the pieces of the building in the way are taken out of its mesh (`carve`) and put back when you leave (`mend`). Windows that would face a neighbor's wall get curtains.
- Only the player's own step and camera use the room's floor and walls (`within`). Traffic and people outside carry on.
- Sleep, locker, cooking, view, pool, cabs, rent, people over, paint and 21 things to buy work as in the original. The trophy and pinball machine from the neighborhood games turn up here too.
- The building outside keeps its own look, so some don't match their description. The Chestnut Hill "stone manor" is a plain brick apartment block.

Saved in `homes`, `six`, `hday`, `rentD`, `garage`, `mycar`, `scrapT` and `bank`, each checked on load (`Ride.FIELDS`).

## Checked

`node raw/rig/money.cjs PORT bank,cars,homes,walk [PICTURE FOLDER]`, headless Chromium, 2027-01-01: every ATM opens; all ten lots stand where they should; buying, test drive, repair, respray, papers and selling; all 19 homes entered, every E in them reachable on foot, and left again; the building whole again afterwards. Not checked: Safari, touch, sound, a real graphics card, how it feels to play.

Saving while inside a home puts you at its door. The five banks you can rob are in [heists.md](heists.md).
