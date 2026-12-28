/* Momentum-based outdoor jumping. No change to gravity, cars, trains,
   dash, touch controls or ordinary indoor walking. */
'use strict';
const BunnyHop = (() => {
  const GRACE = .20, BUFFER = .14, MAX = 1.75;
  const fresh = () => ({ chain: 0, groundedFor: 0, buffer: 0, air: false });
  function update(s, p, input) {
    const { dt, grounded, eligible, tap, vx, vz, speed } = input;
    if (!eligible) { Object.assign(s, fresh()); return { x: null, z: null, jump: tap }; }
    s.buffer = tap ? BUFFER : Math.max(0, s.buffer - dt);
    if (grounded) {
      s.groundedFor = s.air ? 0 : s.groundedFor + dt;
      s.air = false;
      if (s.groundedFor > GRACE) s.chain = 0;
    } else { s.air = true; s.groundedFor = 0; }
    const moving = Math.hypot(vx, vz) > speed * .15;
    const jump = grounded && s.buffer > 0;
    if (jump) {
      s.buffer = 0;
      s.chain = moving ? s.chain + 1 : 0;
      s.air = true; s.groundedFor = 0;
    }
    // The first three consecutive hops use ordinary movement. On the
    // fourth, keep momentum and gain a small amount on clean landings.
    if (s.chain < 4) return { x: null, z: null, jump };
    let x = p.kx, z = p.kz;
    const mag = Math.hypot(x, z), wish = Math.hypot(vx, vz);
    if (jump && moving) {
      const gain = Math.min(speed * MAX, Math.max(speed, mag) + speed * .12);
      if (mag > .01) { x *= gain / mag; z *= gain / mag; }
      else { x = vx / wish * gain; z = vz / wish * gain; }
    }
    // Limited air steering: only accelerate toward the intended direction.
    if (wish > .001) {
      const dx = vx / wish, dz = vz / wish;
      const acc = Math.min(speed * dt * 2.6, Math.max(0, speed - x * dx - z * dz));
      x += dx * acc; z += dz * acc;
    }
    if (grounded && !jump) { const d = Math.exp(-dt * 3.2); x *= d; z *= d; }
    const n = Math.hypot(x, z), cap = speed * MAX;
    if (n > cap && n > 0) { x *= cap / n; z *= cap / n; }
    return { x, z, jump };
  }
  function eligible(G) {
    return G.mode === 'street' && !G.veh && !G.cam && !(G.dash > 0) && !G.blk &&
      !(G.slow > 0) && !Inp.touch && !Dev.fly && !Under() && !Home.in;
  }
  function motion(G, dt, vx, vz, speed, grounded) {
    const state = G.hop || (G.hop = fresh());
    return update(state, G.P, { dt, vx, vz, speed, grounded, eligible: eligible(G), tap: Inp.t.has(' ') });
  }
  function collide(G, x, z, dt, active) {
    if (!active || !dt) return;
    const P = G.P, actualX = (P.x - x) / dt, actualZ = (P.z - z) / dt;
    // Discard speed lost to walls; collision itself still belongs to the normal player solver.
    if (Math.hypot(actualX - P.kx, actualZ - P.kz) > 1.2) {
      P.kx = actualX; P.kz = actualZ;
      G.hop.chain = 0;
    }
  }
  return { fresh, update, motion, collide };
})();
