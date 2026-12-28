/* Install before guestSet wraps the move with its healing reward. */
'use strict';
Game.doBoo = function() {
  if (this.boo < 100 || !(Combat.on || Final.on)) return;
  this.boo = 0; UI.booBar(); this.shake(.8);
  // Restart without a synchronous layout read. Use one composited text layer.
  this.booFx?.cancel();
  this.booFx = $('booo').animate([
    { opacity:0, transform:'scale(.3)' },
    { offset:.15, opacity:1, transform:'scale(1.05) rotate(-2deg)' },
    { offset:.45, opacity:1, transform:'scale(1.04) rotate(1deg)' },
    { opacity:0, transform:'scale(1.4)' }
  ],1500);
  for (let i = 0; i < 5; i++)
    Snd.tone(rnd(105,165),1.7,{v:.2,type:'sawtooth',to:rnd(80,105),a:.15,del:i*.03});
  Snd.nz(1.9,420,{v:.5,a:.2,q:.7});
  Combat.crowdHit();
  Combat.foe.forEach(f => f.dead = 1);
  if (Final.on) {
    Final.ice();
    for (const e of [...Final.eye,Final.core]) if (e.hp > 0 && e.m.visible) e.hp -= 25;
  }
};
