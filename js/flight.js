/* Shared fixed-wing controller. Coordinates follow the city (+y up, nose -z).
   Units are world units, seconds and radians. A positive bank turns right.
   The caller owns the aircraft, terrain clearance, camera and airspace. */
'use strict';
const Flight = {
  fighter: { idle: 19, cruise: 51, boost: 74, bank: 1.16, pitch: .87, turn: 1.36, rudder: .69, response: 4.9 },
  create(x, y, z, yaw = 0, spec = this.fighter) {
    return { x, y, z, yaw, spec, pitch: 0, bank: 0, throttle: .48, speed: lerp(spec.idle, spec.cruise, .48),
      yawRate: 0, burner: 0, rudder: 0 };
  },
  axes(key) {
    const axis = (a, b) => Number(!!key(a)) - Number(!!key(b));
    return { throttle: axis('w', 's'), bank: axis('d', 'a') || axis('arrowright', 'arrowleft'),
      pitch: axis('arrowup', 'arrowdown'), rudder: axis('e', 'q'), boost: key('shift'), brake: key('b') };
  },
  // Normalized pointer or thumbstick deflection, with a soft centre.
  stick(x, y) {
    const r = Math.hypot(x,y), k = Math.pow(clamp((r-.085)/.915), 1.36) / (r || 1);
    return { bank: x*k, pitch: -y*k };
  },
  // Follow a point using the same control surfaces as the pilot. Damping
  // by turn rate brings the wings level as the heading converges.
  steer(p, target) {
    const dx = target.x - p.x, dz = target.z - p.z;
    const yaw = angDiff(p.yaw, Math.atan2(-dx,-dz));
    const pitch = Math.atan2(target.y - p.y, Math.hypot(dx,dz));
    return { bank: clamp((-yaw + p.yawRate*.18)*1.84,-1,1),
      rudder: clamp(-yaw * 1.43,-1,1), pitch: clamp(pitch / p.spec.pitch,-1,1) };
  },
  step(p, input, dt) {
    // Subdivide turns so the same stick motion traces the same curve at
    // mobile and desktop frame rates.
    const n = Math.ceil(dt * 120);
    for (let i = 0; i < n; i++) this.integrate(p,input,dt/n);
  },
  integrate(p,input,dt) {
    const k = p.spec;
    p.throttle = clamp(p.throttle + (input.throttle || 0) * dt * .66);
    p.bank = damp(p.bank, clamp(input.bank || 0, -1, 1) * k.bank, k.response, dt);
    p.pitch = damp(p.pitch, clamp(input.pitch || 0, -1, 1) * k.pitch, k.response, dt);
    p.rudder = damp(p.rudder,clamp(input.rudder || 0,-1,1),7,dt);
    p.burner = damp(p.burner,input.boost && !input.brake ? 1 : 0,9,dt);
    const thrust = lerp(k.idle,k.cruise,p.throttle);
    const target = input.brake ? k.idle*.78 : lerp(thrust,k.boost,p.burner);
    const drag = 1 - .18*Math.sin(p.pitch) - .095*Math.sin(p.bank)**2;
    p.speed = damp(p.speed,target*drag,input.brake ? 3.8 : 1.68,dt);
    p.yawRate = -(Math.sin(p.bank) * k.turn * Math.sqrt(k.cruise / p.speed) + p.rudder*k.rudder);
    p.yaw += p.yawRate*dt;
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
