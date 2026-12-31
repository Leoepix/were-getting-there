/* A three-station defence on the tidal Schuylkill. Battle coordinates face
   downriver, so the model convention (nose -z) holds for the entire fleet. */
'use strict';
const RiverBattle = (() => {
  const center = V3(-1328, 0, 1550), heading = Math.PI;
  const calls = [
    ['West Philly & Southwest', 'Shore battery', 'Got the big gun off the flatbed. Give us a mark.'],
    ['North, Northwest & Northeast', 'Two escort ships', 'Every row club in town just came through the lock.'],
    ['South, Center City & the river wards', 'PHL air wing', 'The whole city’s here. Even the guy who saves his spot with a chair.']
  ];
  const pos = u => u.root.position;
  const aim = u => pos(u).clone().add(V3(0, u.air ? 0 : 2, 0));
  const station = S => [S.ship, S.shore, S.jet][S.seat];
  const alive = S => S.enemies.filter(u => u.hp > 0);
  const origin = (S, p) => p.clone().applyMatrix4(S.g.matrixWorld);
  const muzzle = (S, gun, x = 0) => S.g.worldToLocal(gun.gun.localToWorld(V3(x, 0, -4.8)));
  const speed = (u, target) => u.air || target.air ? 285 : u.land ? 54 : u.foe ? 65 : 115;
  const incoming = S => S.rounds.some(r => r.foe && r.guided && !r.spoof);
  function signal(S, text, seconds = 1.4) {
    S.feedback = text; S.feedbackEnd = S.t + seconds;
  }
  function unit(S, model, name, x, y, z, hp, extra = {}) {
    const u = { ...model, name, hp, max: hp, cool: 0, reload: 0, salvo: 0, v: V3(), ...extra };
    pos(u).set(x, y, z);
    S.g.add(u.root);
    return u;
  }
  function formation(S) {
    S.wave++;
    S.break = 0;
    const group = S.wave === 1 ? [[0,-68],[-15,-107]] : S.wave === 2 ? [[9,-83],[-17,-105]] : [[-13,-61],[9,-91],[-20,-124]];
    group.forEach(([x,z], i) => {
      const heavy = S.wave === 3 && i === 0;
      const u = unit(S, RiverModels.ship(true, !heavy), heavy ? 'FLAGSHIP' : 'FRIGATE ' + (i + 1), x, 0, z, heavy ? 330 : 125,
        { foe: true, x, z, i, heavy, cool: 3 + i * 2.6, salvo: i });
      if (heavy) { S.boss = u; u.charge = 4.5; u.armor = 87; }
      u.root.scale.setScalar(heavy ? 1.04 : .76);
      u.root.rotation.y = Math.PI;
      S.enemies.push(u);
    });
    for (let i = 0; i < (S.wave === 1 ? 0 : S.wave - 1); i++) {
      S.enemies.push(unit(S, RiverModels.fighter(true), 'FIGHTER ' + (i + 1), 0, 46, -160, 55,
        { foe: true, air: true, i, cool: 4.8 + i * 4 }));
    }
    S.target = S.wave === 2 ? S.enemies.at(-1) : alive(S)[0];
    S.start = S.t;
    S.message = ['First contact   /   Move out of marked salvos', 'Air raid   /   Stop the fighter before it fires', 'Last line   /   Break the flagship’s charge'][S.wave - 1];
    S.until = S.t + 3;
    Snd.play('alarm');
  }
  function rally(S) {
    if (S.wave || S.t < S.nextCall) return;
    const i = S.called++;
    if (i === 0) S.shore.root.visible = true;
    if (i === 1) for (const u of S.escorts) u.root.visible = true;
    if (i === 2) S.jet.root.visible = true;
    S.nextCall = S.t + 1.2;
    Snd.play('crowd');
    if (i === 2) S.go = S.t + 2.6;
  }
  function loop(S, u, dt) {
    const t = S.t - S.start, old = pos(u).clone();
    if (u.air) {
      // Alternating diving passes. Pull up on the far side of the escorts.
      const a = t * .42 + u.i * 2.9, sign = u.i ? -1 : 1;
      pos(u).set(Math.sin(a*2) * 62 * sign, 48 + Math.cos(a*2)*18, -30 - Math.cos(a) * 139);
      const vx = 124 * Math.cos(2*a)*sign, vz = 139*Math.sin(a);
      u.root.rotation.set(Math.atan2(-36*Math.sin(2*a),Math.hypot(vx,vz)),
        Math.atan2(-vx,-vz), .87 * sign * Math.cos(a), 'YXZ');
      u.flame.scale.z = 1.4 + .5*Math.cos(a*2);
    } else {
      pos(u).x = u.x + Math.sin(t * .18 + u.i) * 2;
      pos(u).z = u.z + Math.min(31, t * 1.3);
      u.root.rotation.y = Math.PI + Math.cos(t * .18 + u.i) * .08;
    }
    if (u.moving) u.v.subVectors(pos(u), old).divideScalar(dt || 1);
    u.moving = true;
  }
  function helm(S, dt, input) {
    const u = S.ship, p = pos(u), h = S.seat === 0;
    u.thrust = damp(u.thrust, h ? input.throttle * 9 : 0, 2.25, dt);
    u.root.rotation.y = damp(u.root.rotation.y, h ? -input.bank * .39 : 0, 1.8, dt);
    const x = clamp(p.x - Math.sin(u.root.rotation.y) * u.thrust * dt, -10, 10);
    const z = clamp(p.z - Math.cos(u.root.rotation.y) * u.thrust * dt, 30, 82);
    u.v.set(x - p.x, 0, z - p.z).divideScalar(dt || 1);
    p.set(x, 0, z);
  }
  function fly(S, dt, input) {
    const f = S.pilot, u = S.jet, radius = Math.hypot(f.x, f.z);
    const floor = Math.max(16 + 10 * smooth(9, 28, Math.abs(f.x)), groundY(center.x - f.x, center.z - f.z) + 12);
    S.following = false;
    if (!input.pursue || S.pass !== S.target) S.pass = null;
    if (S.seat !== 2) {
      // Continue from the last pilot position, even when the player goes
      // straight from a boosted dive to operating the shore guns.
      const angle = Math.atan2(f.z,f.x) + .66;
      input = Flight.steer(f, {x: Math.cos(angle)*118, z: Math.sin(angle)*118, y: 49});
    } else {
      if (radius > 184) { S.returning = true; S.pass = null; }
      if (S.returning && radius < 158) S.returning = false;
      if (S.returning) {
        input = Flight.steer(f, {x:0, y:50, z:0});
      } else {
        const manual = input.bank || input.pitch || input.rudder;
        if (manual) S.assist = 0;
        if (S.target && (input.pursue || S.assist > S.t)) {
          const point = aim(S.target);
          const range = Math.hypot(point.x-f.x,point.z-f.z);
          // On a close pass the ship can be directly below the nose. Fly
          // out and climb before banking back for another firing window.
          if (input.pursue && !S.target.air && range < Math.max(34,f.speed*.8)) S.pass = S.target;
          if (range > 86) S.pass = null;
          if (S.pass) {
            input.bank = input.rudder = 0;
            input.pitch = clamp((45-f.y)/44,-.2,.5);
          } else {
            point.addScaledVector(S.target.v,Math.min(.66,point.distanceTo(pos(u))/175));
            if (!S.target.air) point.y += 3;
            Object.assign(input, Flight.steer(f,point));
          }
          S.following = true;
        }
      }
    }
    // Ease out of a dive ahead of the floor, with a hard safety net at the limit.
    const ceiling = 137;
    input.pitch *= input.pitch < 0 ? smooth(0,16,f.y-floor) : smooth(0,14,ceiling-f.y);
    Flight.step(f, input, dt);
    if (f.y < floor || f.y > ceiling) { f.y = clamp(f.y, floor, ceiling); f.pitch = 0; }
    Flight.pose(f, u.root);
    u.flame.scale.z = 1 + f.burner*2.7 + .14 * Math.cos(S.t * 43);
    if (S.seat === 2 && (f.burner>.4 || Math.abs(f.bank)>.72)) for (const side of [-1,1]) {
      const p = V3(side*4.8,0,2.7).applyQuaternion(u.root.quaternion).add(pos(u));
      spark(S,p,1,.21,true);
    }
  }
  function select(S, i) {
    if (S.seat === i) return;
    S.seat = i; S.returning = false; S.assist = S.t + 2.2;
    S.stick = null; S.mouse = false;
    Snd.play('sel');
  }
  function lock(S, u) {
    if (u !== S.jet) return 1;
    if (!S.target) return 0;
    const dest = aim(S.target);
    dest.addScaledVector(S.target.v,dest.distanceTo(pos(u))/285);
    return dest.sub(pos(u)).normalize().dot(V3(0, 0, -1).applyQuaternion(u.root.quaternion));
  }
  function track(u, target, dt) {
    if (!u.guns) return;
    let ready = false;
    for (const m of u.guns) {
      const offset = m.ring.position.clone().multiply(u.root.scale).applyQuaternion(u.root.quaternion);
      const v = aim(target).sub(pos(u)).sub(offset);
      v.y -= .9;
      const time = travelTime(u,target,v.length());
      if (!u.foe) v.addScaledVector(target.v, time);
      const yaw = Math.atan2(-v.x, -v.z) - u.root.rotation.y;
      const d = Math.hypot(v.x, v.z), pitch = Math.atan2(v.y + Phys.g * time * time / 2, d);
      const stern = m.ring.position.z > 0;
      // Aft mount stays clear of the bridge on a bow chase.
      m.clear = u.land || (stern ? -1 : 1) * Math.cos(yaw) > -.22;
      const error = angDiff(m.ring.rotation.y, m.clear ? yaw : stern ? Math.PI : 0);
      m.ring.rotation.y += clamp(error, -2.6 * dt, 2.6 * dt);
      m.gun.rotation.x = damp(m.gun.rotation.x, m.clear ? pitch : .08, 7, dt);
      m.ready = m.clear && Math.abs(error) < .15;
      ready ||= m.ready;
    }
    return ready;
  }
  function travelTime(u,target,distance) {
    const t = distance / speed(u,target);
    return u.foe && !u.air ? Math.max(2.25,t) : t;
  }
  function spark(S, p, n, force, cold = false) {
    for (let i = 0; i < n && S.puffs.length < 290; i++) {
      const size = (.15 + Math.random() * .85) * force;
      S.puffs.push({ p: p.clone(), v: V3(rnd(-4,4), rnd(1,8), rnd(-4,4)).multiplyScalar(force),
        size, cold, life: rnd(.4, 1.14), t: 0, smoke: !cold && i % 3 === 1 });
    }
  }
  function clouds(S, dt) {
    const M = S.particles, m = new T3.Matrix4(), c = new T3.Color();
    M.count = 0;
    for (let i = S.puffs.length - 1; i >= 0; i--) {
      const f = S.puffs[i], q = (f.t += dt) / f.life;
      if (q > 1) { S.puffs.splice(i, 1); continue; }
      f.p.addScaledVector(f.v, dt);
      if (!f.smoke) f.v.y -= Phys.g * dt;
      const k = f.size * (f.smoke ? .5 + q * 1.6 : 1 - q);
      m.makeScale(k, k * (f.cold ? 1.8 : 1), k).setPosition(f.p);
      M.setMatrixAt(M.count, m);
      M.setColorAt(M.count++, c.set(f.cold ? '#c8eafa' : f.smoke ? '#363947' : q < .28 ? '#fff09d' : '#ff681e').multiplyScalar(f.smoke ? .72 : 2.8));
    }
    M.instanceMatrix.needsUpdate = true;
    if (M.instanceColor) M.instanceColor.needsUpdate = true;
  }
  function fire(S, u, target, guided, damage, player = false) {
    const jet = u.air, battery = u.land && !guided, big = !guided && !jet && !target.air;
    const mounts = guided || jet ? [null] : u.guns.filter(m => m.ready);
    if (!mounts.length) return false;
    let count = 0;
    for (const m of mounts) count += m ? m.count : 1;
    for (const m of mounts) {
      const n = m ? m.count : 1;
      for (let i = 0; i < n; i++) {
        const start = m ? muzzle(S, m, (i - (n - 1) / 2) * .79) :
          pos(u).clone().add(V3(jet ? 2 : 0, jet ? -.3 : 4, jet ? -2 : 4).applyQuaternion(u.root.quaternion));
        const end = aim(target), d = start.distanceTo(end);
        const t = guided ? Math.max(u.foe ? 1.85 : .24,d / (u.foe ? 58 : 108)) : travelTime(u,target,d);
        if (!guided && !u.foe) end.addScaledVector(target.v, t);
        const mesh = (guided ? S.missile : S.tracer).clone();
        mesh.position.copy(start); S.g.add(mesh);
        S.rounds.push({ start, end, mesh, time: Math.max(.08, t), age: 0, target, guided,
          foe: u.foe, damage: damage / count, big, g: Phys.g, battery, player, first: i === 0 && m === mounts[0] });
        spark(S, start, big ? 7 : 2, big ? .75 : .32);
      }
      if (m) m.gun.position.z = -.42;
    }
    if (player || u.foe) {
      const level = player ? 1 : .35;
      Snd.nz(guided ? .64 : big ? .53 : .11, guided ? 2400 : big ? 220 : 1150, { v: .44 * level, to: 100 });
      if (big) {
        Snd.tone(108, .72, { to: 26, v: .33 * level });
        Snd.nz(.59,320,{v:.28*level,to:76,del:.18});
      }
      if (player) S.kick = big ? .54 : .09;
    }
    if (guided && u.foe) Snd.play('alarm');
    return true;
  }
  function hit(S, u, n) {
    if (u.hp <= 0 || S.over) return;
    u.hp = Math.max(0, u.hp - n);
    if (u.hp < .01) u.hp = 0;
    if (u.heavy && u.armor > 0 && u.hp) {
      u.armor = Math.max(0,u.armor-n);
      if (!u.armor) {
        signal(S,'Barrage interrupted',2.3); Snd.play('good');
        u.cool = 3.5; u.charge = 14; S.intercepts++;
        spark(S,aim(u),44,1.8);
      }
    }
    if (u === S.ship) { S.hurt = .6; S.kick = .6; }
    if (!u.hp) {
      spark(S, aim(u), 80, 3);
      Snd.nz(.99, 170, { v: .76, to: 40 });
      Snd.tone(82, 1.14, { v: .32, to: 20 });
      if (u.foe) {
        S.score++; u.sink = 0;
        signal(S,u.name + (u.air ? ' down' : ' sunk'));
      }
      else finish(S, false);
    }
  }
  function rounds(S, dt) {
    for (let i = S.rounds.length - 1; i >= 0; i--) {
      const r = S.rounds[i], m = r.mesh, t = Math.min(1, (r.age += dt) / r.time);
      if (r.guided && !r.spoof) r.end.copy(aim(r.target));
      const p = r.start.clone().lerp(r.end, t);
      p.y += (r.guided ? 45 : r.g * r.time * r.time * .5) * t * (1 - t);
      if (r.guided) {
        const steps = Math.min(7,Math.ceil(p.distanceTo(m.position)/1.2));
        for (let j=0;j<steps;j++) spark(S,m.position.clone().lerp(p,j/steps),1,.36,true);
      }
      m.lookAt(p); m.rotateY(Math.PI); m.position.copy(p);
      if (t < 1) continue;
      const goal = aim(r.target);
      const direct = !r.spoof && p.distanceTo(goal) < (r.target.air ? 7 : 6.5);
      if (direct) {
        hit(S, r.target, r.damage);
        if (r.player) S.confirm = S.t+.23;
      } else if (r.first && r.foe && !r.guided) {
        signal(S,'Salvo dodged'); S.evaded++;
      }
      if (r.battery) for (const u of alive(S)) if (u !== r.target && !u.air && pos(u).distanceTo(p) < 36) hit(S, u, r.damage * .52);
      spark(S, p, r.big || r.guided ? 14 : 3, direct ? 1 : 1.4, !direct);
      if (r.big && r.first) {
        spark(S,p,20,1.75,true); Snd.nz(.38,720,{v:.29,to:90});
      }
      m.removeFromParent(); S.rounds.splice(i, 1);
      if (S.over) return;
    }
  }
  function screen(S) {
    if (S.shield > 0) return;
    S.shield = 9; S.cover = 2.1;
    for (const u of [S.ship, S.jet]) for (const s of [-1,1]) spark(S, aim(u).add(V3(s * 4, 1)), 21, 1.45, true);
    Snd.nz(.46, 3600, { v: .34 });
  }
  function aimWeapons(S,u,dt,request) {
    if (S.tracked !== S.target || u !== S.operator) {
      S.tracked = S.target; S.operator = u; S.acquisition = 0; S.request = 0;
    }
    if (request) S.request = .85;
    else S.request -= dt;
    const prev = S.acquisition;
    const tracking = S.target && (!u.air || lock(S,u) > .67);
    S.acquisition = clamp(prev + (tracking ? u.air ? 1.85 : 2.55 : -4)*dt);
    if (S.acquisition === 1 && prev < 1 && u.air && u.reload <= 0) Snd.tone(1170,.085,{v:.085});
  }
  function broadside(S,dt) {
    const b = S.boss;
    if (!b?.hp) return;
    b.charge -= dt;
    if (b.charge <= 4.5 && !b.armor) {
      b.armor = 87; Snd.play('alarm');
    }
    if (b.charge <= 0) {
      b.armor = 0; b.charge = 14;
      fire(S,b,S.ship,true,Game.save.easy ? 19 : 30);
      b.cool = 1.7;
    }
  }
  function barrage(S, dt, I) {
    const target = S.target, u = station(S);
    const launch = I.key('r') || I.tap('r') || I.rhit || S.buttons.has('r') || S.action === 'r';
    const shoot = I.key(' ') || I.tap(' ') || S.buttons.has(' ') || S.action === ' ' ||
      (I.down || I.hit) && !S.uiHit && !Inp.touch;
    S.ready = false;
    aimWeapons(S,u,dt,launch);
    broadside(S,dt);
    for (const q of [S.ship, S.jet, S.shore, ...S.escorts, ...alive(S)]) {
      q.cool -= dt; q.reload -= dt;
      const enemy = q.foe ? S.ship : target;
      if (!enemy) continue;
      const ready = track(q, enemy, dt);
      if (q === u) {
        S.ready = q.air ? lock(S, q) > .963 : ready && !(q.land && target.air);
        if (q.reload <= 0 && S.acquisition === 1 && S.request > 0) {
          fire(S, q, target, true, 64, true);
          q.reload = q.air ? 2.2 : 6; S.request = 0; S.acquisition = 0;
        }
        if (q.cool <= 0 && S.ready && shoot) {
          fire(S, q, target, false, q.air ? 8 : q.land ? 85 : target.air ? 10 : 51, true);
          q.cool = q.air ? .11 : q.land ? 3.8 : target.air ? .36 : 2.15;
        }
      } else if (q.cool <= 0 && q.foe && !q.armor) {
        const guided = q.air || q.salvo % 2 === 1;
        if (guided || ready) {
          fire(S, q, S.ship, guided, (q.heavy ? 18 : guided ? 12 : 8) * (Game.save.easy ? .65 : 1));
          q.salvo++; q.cool = q.air ? 7.48 : q.heavy ? 5 : 7.5;
        }
      } else if (q.cool <= 0 && q.escort && ready) {
        fire(S, q, enemy, false, 6); q.cool = 5.7;
      }
    }
    if (S.cover > 0) for (const r of S.rounds) if (r.guided && r.foe && !r.spoof) {
      r.spoof = true; r.end.add(V3(19, -2, -14));
      S.diverted++; signal(S,'Missile diverted');
    }
  }
  function animate(S, dt) {
    for (const q of [S.ship, S.shore, ...S.escorts, ...S.enemies]) {
      if (q.hp <= 0 && q.foe) {
        q.sink += dt;
        q.root.rotation.z += dt * .29;
        if (q.sink < 1.45 && Math.random() < dt*6) sparkingWreck(S,q);
        pos(q).y -= q.air ? Phys.g * q.sink * dt : dt * 2.8;
        if (q.sink > 4.5 || pos(q).y < -12) q.root.visible = false;
        continue;
      }
      if (q.radar) {
        const a = S.t * 1.32 + pos(q).z * .15;
        q.radar.rotation.y += dt * 2.5;
        q.root.rotation.z = .023 * Math.sin(a);
        pos(q).y = Math.sin(a * 1.2) * .085;
        q.wake.position.z = S.t * 3 % 1.6;
        if (q.hp < q.max * .45 && Math.random() < dt * 7) spark(S, aim(q), 3, .77);
      }
      if (q.guns) for (const m of q.guns) m.gun.position.z = damp(m.gun.position.z, -.8, 6, dt);
    }
    clouds(S, dt);
  }
  function sparkingWreck(S,q) {
    const p = aim(q).add(V3(rnd(-2,2),1,q.air ? 0 : rnd(-12,12)));
    spark(S,p,9,1.43);
    if (!q.air) spark(S,p,5,2,true);
  }
  function camera(S, dt) {
    const u = station(S), p = pos(u), c = W.cam;
    let eye, at;
    if (!S.wave && S.called === 1) {
      eye = pos(S.shore).clone().add(V3(14, 6, -9 + (S.t - S.nextCall) * 2));
      at = aim(S.shore);
    } else if (!S.wave && S.called === 2) {
      eye = V3(29, 8, 52 - (S.t - S.nextCall) * 3);
      at = aim(S.escorts[1]);
    } else if (!S.wave && S.called === 3) {
      eye = V3(12, 3.4, 9).applyQuaternion(S.jet.root.quaternion).add(pos(S.jet));
      at = pos(S.jet);
    } else if (!S.wave) {
      const a = S.t * .14;
      eye = p.clone().add(V3(33 * Math.cos(a), 10, 34 * Math.sin(a)));
      at = aim(S.ship);
    } else if (u.air) {
      const f = S.pilot;
      // Give the chase camera less roll than the wings. The velocity
      // vector and gunsight stay in front of the player throughout turns.
      const chase = new T3.Quaternion().setFromEuler(new T3.Euler(f.pitch,f.yaw,-f.bank*.27,'YXZ'));
      eye = (S.cockpit ? V3(0,1,-5.7) : V3(0,5.9,16+f.burner*3.5)).applyQuaternion(chase).add(p);
      at = V3(0,0,-100).applyQuaternion(chase).add(p);
    } else {
      const dir = S.target ? aim(S.target).sub(p) : V3(0, 0, -1);
      const yaw = Math.atan2(-dir.x, -dir.z);
      S.bearing += angDiff(S.bearing, yaw) * (1 - Math.exp(-5 * dt));
      const forward = V3(-Math.sin(S.bearing), 0, -Math.cos(S.bearing));
      eye = p.clone().addScaledVector(forward, u.land ? -9 : -34);
      eye.add(V3(-forward.z, 0, forward.x).multiplyScalar(u.land ? 4 : 11));
      eye.y += u.land ? 5.6 : 14;
      at = p.clone().addScaledVector(forward, u.land ? 23 : 33);
      at.y += clamp(dir.y, 0, 27) * .56;
    }
    c.position.copy(origin(S, eye));
    if (S.kick > 0) c.position.y += Math.sin(S.t * 76) * S.kick;
    c.lookAt(origin(S, at));
    if (u.air) c.rotateZ(-S.pilot.bank * (S.cockpit ? .81 : .27));
    const fov = !u.air && S.zoom ? 33 : u.air ? (S.cockpit ? 77 : 69) + S.pilot.burner*10 : 65;
    c.fov = damp(c.fov,fov,7,dt);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    updateShadow(origin(S, p));
  }
  function finish(S, win) {
    if (S.over) return;
    S.over = RiverFinale.duration(win); S.win = win;
    RiverQuest.resolve(win);
  }
  function tick(S, dt, I) {
    S.kick = damp(S.kick, 0, 6, dt);
    S.hurt -= dt; S.shield -= dt; S.cover -= dt;
    if (!S.wave) {
      if (S.called < 3 && (I.tap('e') || S.action === 'call')) rally(S);
      if (S.go && S.t >= S.go) formation(S);
    }
    const held = k => I.key(k) || S.buttons.has(k);
    const axes = Flight.axes(held);
    if (S.wave) {
      for (let i = 0; i < 3; i++) if (I.tap(String(i + 1)) || S.action === String(i + 1)) select(S, i);
      const targets = alive(S);
      if (targets.length) {
        if (I.tap('tab') || S.action === 'target') S.target = targets[(targets.indexOf(S.target) + 1) % targets.length];
        if (!S.target?.hp) S.target = (S.seat === 2 && targets.find(t => t.air)) || targets[0];
      }
      if (I.tap('f') || S.action === 'screen') screen(S);
      if ((I.tap('g') || S.action === 'repair') && S.repair && S.ship.hp < 100) {
        S.ship.hp = Math.min(100,S.ship.hp+32);
        S.repair = false; Snd.play('good'); signal(S,'Damage control complete');
      }
      if (S.seat === 2) {
        if (I.tap('v') || S.action === 'view') S.cockpit = !S.cockpit;
        if (I.tap('m') && !Inp.touch) S.mouse = !S.mouse;
        if (S.mouse || S.stick) {
          const stick = S.stick || Flight.stick((I.x-640)/270,(I.y-360)/214);
          axes.bank ||= stick.bank; axes.pitch ||= stick.pitch;
        }
        axes.pursue = held('c');
        if (S.t > S.engine) {
          Snd.nz(.32,320+S.pilot.speed*8,{v:.064+S.pilot.burner*.1,a:.08});
          S.engine = S.t+.14;
        }
      }
      S.zoom = S.seat !== 2 && held('shift');
      for (const u of targets) loop(S, u, dt);
      helm(S, dt, axes);
    }
    fly(S, dt, axes);
    if (S.wave) {
      barrage(S, dt, I);
      rounds(S, dt);
      if (!S.over && !alive(S).length) {
        S.target = null;
        if (S.wave === 3) finish(S, true);
        else if (!S.break) {
          S.break = S.t + 4;
          S.ship.hp = Math.min(100, S.ship.hp + 18);
          S.until = S.break; S.message = 'Channel clear  /  Damage crews repairing hull';
        } else if (S.t >= S.break) formation(S);
      }
    }
    S.action = null;
    animate(S, dt);
    camera(S, dt);
  }
  function init(S) {
    Object.assign(S, { wave: 0, called: 0, nextCall: 0, seat: 0, enemies: [], rounds: [], puffs: [], buttons: new Set(),
      fingers: new Map(), kick: 0, hurt: 0, shield: 0, cover: 0, bearing: 0, start: 0, pilot: Flight.create(-103, 49, 0),
      acquisition: 0, engine: 0, repair: true, diverted: 0, evaded: 0, intercepts: 0 });
    S.g.position.copy(center); S.g.rotation.y = heading; S.g.updateMatrixWorld();
    W.group.visible = true;
    streamWorld(null, 0, center, true); streamNear(center);
    S.ship = unit(S, RiverModels.ship(false), 'PENNSPORT', 0, 0, 59, 100, { thrust: 0 });
    const bank = groundY(-1292, 1522);
    S.shore = unit(S, RiverModels.battery(), 'EAST BANK', -36, bank, 28, 1, { land: true });
    S.jet = unit(S, RiverModels.fighter(false), 'PHL 01', 0, 48, 0, 1, { air: true });
    S.escorts = [-1, 1].map((s, i) => {
      const u = unit(S, RiverModels.ship(false, true), i ? 'ROXBOROUGH' : 'TACONY', s * 20, 0, 14 + i * 17, 1, { escort: true, cool: i * 2 });
      u.root.scale.setScalar(.61); return u;
    });
    for (const u of [...S.escorts, S.shore, S.jet]) u.root.visible = false;
    const trail = new GB(), rocket = new GB(), puff = new GB();
    trail.add('sph', 0, 0, 0, .13, .13, 1.3, '#ffaf43', { glow: 4 });
    RiverModels.missile(rocket, 0, 0, 0, '#d84535');
    rocket.add('cone', 0, 0, 1.75, .18, 1.4, .18, '#ff9a25', { rx: Math.PI / 2, glow: 4 });
    S.missile = rocket.mesh(); S.tracer = trail.mesh(MAT.vc, false);
    puff.add('ico0', 0, 0, 0, 1, 1, 1, '#ffffff', { glow: .48 });
    S.particles = new T3.InstancedMesh(puff.geo(), MAT.vc, 290);
    S.particles.frustumCulled = false; S.particles.count = 0; S.g.add(S.particles);
    camera(S, .016);
  }
  function end(S) {
    S.missile.geometry.dispose(); S.tracer.geometry.dispose();
    streamWorld(null, 0, Game.P, true); streamNear(Game.P);
    updateShadow(V3(Game.P.x, Game.P.y, Game.P.z));
  }
  return { init, end, tick, animate, alive, calls, station, lock, incoming, origin, aim, spark, clouds };
})();
