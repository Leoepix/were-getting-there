/* Shared fixed-wing controller. Coordinates follow the city (+y up, nose -z).
   Units are world units, seconds and radians. A positive bank turns right.
   The caller owns the aircraft, terrain clearance, camera and airspace. */
'use strict';
const Flight = {
  fighter: { idle: 19, cruise: 49, boost: 71, bank: 1.08, pitch: .76, turn: 1.26, rudder: .65, response: 3.8 },
  create(x, y, z, yaw = 0, spec = this.fighter) {
    return { x, y, z, yaw, spec, pitch: 0, bank: 0, throttle: .48, speed: lerp(spec.idle, spec.cruise, .48) };
  },
  axes(key) {
    const axis = (a, b) => Number(!!key(a)) - Number(!!key(b));
    return { throttle: axis('w', 's'), bank: axis('d', 'a') || axis('arrowright', 'arrowleft'),
      pitch: axis('arrowup', 'arrowdown'), rudder: axis('e', 'q'), boost: key('shift') };
  },
  step(p, input, dt) {
    const k = p.spec;
    p.throttle = clamp(p.throttle + (input.throttle || 0) * dt * .66);
    p.bank = damp(p.bank, clamp(input.bank || 0, -1, 1) * k.bank, k.response, dt);
    p.pitch = damp(p.pitch, clamp(input.pitch || 0, -1, 1) * k.pitch, k.response, dt);
    const target = input.boost ? k.boost : lerp(k.idle, k.cruise, p.throttle);
    p.speed = damp(p.speed, target * (1 - .18 * Math.sin(p.pitch)), 1.45, dt);
    p.yaw -= (Math.sin(p.bank) * k.turn * Math.sqrt(k.cruise / p.speed) + (input.rudder || 0) * k.rudder) * dt;
    const travel = dt * p.speed * Math.cos(p.pitch);
    p.x -= Math.sin(p.yaw) * travel;
    p.z -= Math.cos(p.yaw) * travel;
    p.y += Math.sin(p.pitch) * p.speed * dt;
  },
  pose(p, model) {
    model.position.set(p.x, p.y, p.z);
    model.rotation.set(p.pitch, p.yaw, -p.bank, 'YXZ');
  }
};
