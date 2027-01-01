# Skills, levels and perks

All twelve skills of the approved skill tree. `js/skills.js` holds the rules and all perk texts, `js/skill-map.js` the screen (K), `css/skills.css` its look. What the perks do:

| Skill | File | How it is trained |
|---|---|---|
| The five gun skills | `js/gun-perks.js` | Hits and kills |
| Knives, Blunt, Throwing | `js/melee.js` | Hits and kills. Bows count as throwing |
| Movement | `js/moves.js` | Sprinting over new ground, jumping, climbing, dodging something that was about to hit |
| Toughness | `js/grit.js` | Taking hits, blocking, parrying |
| Sneak | `js/sneak.js` | Walking past a crew unseen, attacks nobody saw coming, losing the police |
| Hustle | `js/hustle.js` | Money earned, new shops, things bought, picked pockets |

- **Skills** go from 10 to 100. A step costs twice 8 + 1.1n + 0.03n² XP (`PACE` in skills.js). Each skill level adds 0.5% damage.
- **An enemy** is worth 10 XP plus its level, split by the damage each weapon did, then multiplied: headshot 1.25, rifle from 20 m or shotgun within 5 m 1.25, unseen 1.5, 10% per level above you, 2.5 at most. Ten or more levels below you pays a tenth.
- **Who pays**: people who attack others on the street (trouble.js), and enemies once they exist. Practice targets pay a quarter and stop teaching at skill 20 (`PRACTICE`, `DRILL`). Police, bystanders, helicopters and the tank pay nothing, they only bring heat.
- **Each skill level** pays its own number as character XP. A character level gives one perk point and one pick.
- **Saved** in `localStorage`, `wgt-rebuild-skills`, not while `Game.noSave` is set.

## Different from the first game

- Shooting or reloading brings a sprint down to a walk, because some perks lift that.
- Being hit by flame or a flare sets people alight for 2 seconds.
- Practice targets have an enemy's health at the player's level (62 at level 1) and headshots do 1.8 times the damage, as in the design. One stands, one holds a gun, one runs.

- Resting only brings back half the health. Walk It Off (Toughness) brings back the rest, as the perk always said. Food heals in full.
- Sprinting, jumping, dodging and blocking take stamina (100, more with Movement and the level pick). Out of breath there is no sprint until a fifth is back. Sprinting away from a fight costs half.
- Ammo is free here, so By the Case halves the price of gun attachments instead.
- Suppressors are for sale from the start. Without Muffler a crew within 14 m still hears the click.
- There is no boo meter, so Snowballs at Santa does triple damage and stuns everybody near.
- The pretzel is thrown, as in the first game.

## Crouching, close weapons and blocking

- **Q** crouches and stands up. With the Slide perk, Q while sprinting slides.
- Click hits or throws. Right click holds up the manhole lid, with any of these in hand or with empty hands: a fifth of a hit gets through. Up less than a quarter second before the hit, it is a parry: no damage, and everybody close is stunned.
- **N** throws the knife (Sidewalk Toss), or slashes with it while a handgun is out (Close Quarters). **R** shows the knife off.
- The pretzel and the hoagie are there from the start. Gun shops and pawn shops sell the karambit, gun shops, pawn shops and hardware stores the butterfly knife, hardware stores the Whiz Blaster, hardware, sports and furniture stores the lawn chair (`Melee.GOODS`). The Slugger and the Cannon still come from James and Theo.

## Being seen

Every goon in a crew on a corner (docs/events.md) has a meter, `aw`, filled by seeing the player (19 m standing, 8 m crouched, less at night and in rain) and by hearing steps (sprint 12 m, walk 5.5 m, crouch 1.6 m). The small bar over their heads shows it. Muggers busy with somebody else and officers who aren't after you can be surprised too.

## Not there

- Bullets don't go through car doors yet, and the half pay for a crew already beaten isn't used (`q.worth`).
- Bigger pockets only shows in the ammo count while spare ammo never runs out.

## For new enemies

Put them in `Guns.marks` with `level`, `hp`, `max` and `head: 1.8`. `Skills.foe(level)` gives the health and damage growth. Perks set `duck`, `blind`, `seen`, `burn`, `flat` and call `Guns.disarm`; `run` marks a runner. Anything that can be knocked down takes `toss(seconds, direction, force, up)`. `Goons.foes(r)` lists everybody after the player. `Hustle.rumors.push(f)` lets shop owners tell about something hidden.

Dev mode, You tab: skill levels, perk points, XP. Test: `node raw/rig/skills.cjs [PORT] [rules|perks|map|dev]`. The other seven skills and the goons: `node raw/rig/street-skills.cjs [PORT] [PICTURE FOLDER]`.
