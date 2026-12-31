# Saved game, cash, inventory and quest markers (1:1 map)

`js/ride.js`, `js/quests.js` and `js/bag.js`, with `css/bag.css`. Numbers, places, food and words come from the original game.

## Playing it

- **Saved game.** Saves every few seconds and when you leave. Opening the game puts you back where you stood, with your cash, bag, stamps, health, ammo in the guns, time and weather. An address that names a place (`?start=`, `?station=`, `?cam=`, `?view=`, `?aerial`) goes there instead. *Saved game > Start over* erases cash, bag, stamps, skills and levels; the outfit stays.
- **Cash.** You start with $15. Stopping an attacker or bringing back a stolen wallet pays $5 to $15. Pickpockets go for you once you carry $10: they take 1 to 20 percent, and you have a minute to get it back. A knockout costs 15 percent.
- **Inventory (Tab).** Food you carry, clothes and guns.
- **Quests (L).** All 30 food and game spots, the friends and two shops, nearest first. *Follow* puts a beam over one, its name and distance at the top, and a pin on both maps. Clicking a pin on the big map follows it too.
- **On the street.** A food cart, a clothes rack or the friend stands on the sidewalk nearest to the real address, and E uses it. The signature dish of a food spot gives its stamp with one star. The boardwalk's cart is at Lindenwold, where the train to the shore leaves.

The minigames and the stamp boost are in [minigames.md](minigames.md). The friends' quests are in [friend-quests.md](friend-quests.md). Jobs, deliveries and races are in [jobs.md](jobs.md).

## Adding to it

- Money: `Ride.earn(n, why)` and `Ride.pay(n)`, which is false when there isn't enough. `Ride.store()` saves now.
- A new saved field goes into `FIELDS` in ride.js with the check it has to pass. It lives in `Game.save` like everything else. The record is `wgt-rebuild-ride` in localStorage; skills and XP are in `wgt-rebuild-skills`.
- A quest or minigame: `Quests.by.clark.run = q => …` replaces what E does there. `Quests.add({id, kind, n, area, x, z, run})` adds a place. `Skills.award(xp)` pays XP.
- Clothes: `WEAR` in quests.js is what each one does, `ITEMS` its name, price and text.
- Dev mode never writes to the saved game, and has cash buttons under *You* and *Go* buttons in the quest list.

Test: `node raw/rig/ride.cjs PORT`, with `python3 play.py PORT` running.
