# Skills, levels and perks

The first step of the approved skill tree: XP, levels, the skill map (K) and the five gun skills. `js/skills.js` holds the rules and all perk texts, `js/gun-perks.js` what the gun perks do, `js/skill-map.js` the screen, `css/skills.css` its look.

- **Skills** go from 10 to 100. A step costs twice 8 + 1.1n + 0.03n² XP (`PACE` in skills.js). Each skill level adds 0.5% damage.
- **An enemy** is worth 10 XP plus its level, split by the damage each weapon did, then multiplied: headshot 1.25, rifle from 20 m or shotgun within 5 m 1.25, unseen 1.5, 10% per level above you, 2.5 at most. Ten or more levels below you pays a tenth.
- **Who pays**: people who attack others on the street (trouble.js), and enemies once they exist. Practice targets pay a quarter and stop teaching at skill 20 (`PRACTICE`, `DRILL`). Police, bystanders, helicopters and the tank pay nothing, they only bring heat.
- **Each skill level** pays its own number as character XP. A character level gives one perk point and one pick.
- **Saved** in `localStorage`, `wgt-rebuild-skills`, not while `Game.noSave` is set.

## Different from the first game

- Shooting or reloading brings a sprint down to a walk, because some perks lift that.
- Being hit by flame or a flare sets people alight for 2 seconds.
- Practice targets have an enemy's health at the player's level (62 at level 1) and headshots do 1.8 times the damage, as in the design. One stands, one holds a gun, one runs.

## Waiting for other parts

- Seven skills can be read but not trained: they need enemies, stamina, crouching or shops. Five of the six transfers wait with them.
- The stamina pick is closed. Deep Breath uses its own 2 seconds of breath. Bigger pockets only shows in the ammo count while spare ammo never runs out.
- Bullets don't go through car doors yet, and the half pay for a crew already beaten needs crews (`q.worth`).

## For enemies later

Put them in `Guns.marks` with `level`, `hp`, `max` and `head: 1.8`. `Skills.foe(level)` gives the health and damage growth. Perks set `duck`, `blind`, `seen`, `burn`, `flat` and call `Guns.disarm`; `run` marks a runner. Open another skill with `on`, and call `Skills.gain(id, xp)`.

Dev mode, You tab: skill levels, perk points, XP. Test: `node raw/rig/skills.cjs [PORT] [rules|perks|map|dev]`.
