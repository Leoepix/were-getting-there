/* Fitted trim for the near car meshes. The same surface samples give a
   pedestrian the height of the actual hood, windscreen and roof. */
'use strict';
const Coachwork = (() => {
  const shapes = new Map();
  // Cast along a local axis through the indexed mesh, once at load time.
  function outer(m, axis, u, v, sign = 1) {
    const { p, i } = m, a = (axis + 1) % 3, b = (axis + 2) % 3;
    let best = -Infinity;
    for (let j = 0; j < i.length; j += 3) {
      const A = i[j]*3, B = i[j+1]*3, C = i[j+2]*3;
      const x = u - p[A+a], y = v - p[A+b];
      const bx = p[B+a] - p[A+a], by = p[B+b] - p[A+b], cx = p[C+a] - p[A+a], cy = p[C+b] - p[A+b];
      const det = bx*cy - by*cx;
      if (Math.abs(det) < 1e-8) continue;
      const s = (x*cy - y*cx)/det, t = (bx*y - by*x)/det;
      if (s < 0 || t < 0 || s + t > 1) continue;
      best = Math.max(best, sign*((1-s-t)*p[A+axis] + s*p[B+axis] + t*p[C+axis]));
    }
    return Number.isFinite(best) ? best*sign : null;
  }
  function measure(k, m, M) {
    let w = 0, L = 0, H = 0;
    for (let j = 0; j < m.p.length; j += 3) {
      const x = Math.abs(m.p[j]), y = m.p[j+1];
      if (y < .81 || M?.ride) w = Math.max(w, x);
      L = Math.max(L, Math.abs(m.p[j+2]));
      H = Math.max(H, y);
    }
    const shape = { k, w, L, H, ride: !!M?.ride };
    if (!shape.ride) {
      const sample = [];
      for (let j = 0; j <= 48; j++) {
        const z = L * .93 * (j/24 - 1);
        sample.push(outer(m, 1, z, .13) ?? outer(m, 1, z, .33) ?? sample[j-1] ?? H*.55);
      }
      shape.top = z => {
        const u = clamp(z/(L*.93) + 1, 0, 2)*24, j = Math.min(47, Math.floor(u));
        return sample[j] + (sample[j+1] - sample[j])*(u-j);
      };
    }
    shapes.set(k, shape);
    return shape;
  }
  function dress(m, shape, M) {
    const { w, L, k } = shape, g = new GB();
    const tall = M?.eye > 1.55, vintage = /classic|wagon/.test(k), sport = M?.t === 'l' && !vintage;
    const y = clamp(shape.top(-L*.72), .64, 1.45);
    // Store palette slots until fuse/parkedMesh applies the individual paint.
    const box = (slot,x,y,z,a,b,c) => g.box(x,y,z,a,b,c,'#fff',{glow:slot});
    if (M?.offroad) {
      for (const side of [-1,1]) for (let j=0; j<5; j++)
        box(8, side*.36, .318, (j-2)*.085, .23, .024, .022);
    } else {
      const bumper = clamp(y*.61,.38,.73), nose = outer(m,2,0,bumper,-1);
      if (nose != null && nose < -L*.76) {
        box(1,0,bumper,nose,.64,.155,.032);
        for(let j=-2;j<=2;j++) {
          if (sport) box(11,j*.105,bumper,nose-.019,.014,.138,.016);
          else box(vintage?11:4,0,bumper+j*.029,nose-.018,.61,.009,.012);
        }
      }
      const plate = outer(m,2,0,bumper);
      if (plate != null && plate > L*.68) {
        box(1,0,bumper,plate,.36,.175,.045);
        box(4,0,bumper,plate+.025,.33,.15,.01);
        box(8,0,bumper-.056,plate+.032,.33,.024,.008);
        for (let j=-2;j<=2;j++) box(1,j*.048,bumper+.01,plate+.032,.021,.057,.008);
      }
      for (const side of [-1,1]) {
        const corner = w*.71*side, z = outer(m,2,corner,bumper,-1);
        if (z != null && z < -L*.72) {
          box(1,corner,bumper,z,.20,.068,.04);
          box(6,corner,bumper,z-.022,.138,.033,.012);
          box(8,corner+.085*side,bumper,z-.022,.027,.05,.012);
        }
        for (const u of tall ? [-.58] : sport || M?.open ? [.12] : [.02,.43]) {
          const a = outer(m,0,y*.84,u*L,side);
          if (a == null || Math.abs(a) < w*.68) continue;
          box(1,a,y*.84,u*L,.022,.048,.173);
          box(11,a+side*.014,y*.85,u*L,.028,.025,.139);
        }
        // A running board on vans and trucks, a pinstripe on classic cars.
        const sill = vintage ? y*.72 : tall ? .39 : .29;
        const x = outer(m,0,sill,0,side);
        if (x != null && Math.abs(x) > w*.73)
          box(vintage?11:1,x,sill,0,tall?.13:.045,vintage?.022:.066,L*.78);
      }
    }
    const trim = { p: new Float32Array(g.p), n: new Float32Array(g.n), s: new Uint8Array(g.g), i: new Uint16Array(g.i), nv: g.g.length };
    const append = (a,b) => { const out = new a.constructor(a.length + b.length); out.set(a); out.set(b,a.length); return out; };
    const full = { p: append(m.p,trim.p), n: append(m.n,trim.n), s: append(m.s,trim.s), i: append(m.i,trim.i.map(j=>j+m.nv)), nv: m.nv+trim.nv };
    // Traffic and parked bodies keep their single draw call. Special driver
    // rigs replace the stock body, so retain just their trim for that case.
    if (RealFleet.D[k] || k === F80.id) shape.trim = fuse([{ m: trim, col: carCol }]);
    KIT.m['car_'+k] = full;
    CGEO[k][0].dispose();
    CGEO[k][0] = fuse([{ m: full, col: carCol }]);
  }
  function install() {
    shapes.clear();
    for (const M of Object.values(MOTORS)) {
      const k = M.k, m = KIT.m[(M.ride?'ride_':'car_')+k];
      if (!m || shapes.has(k)) continue;
      const shape = measure(k,m,M);
      if (!M.ride) dress(m,shape,M);
    }
  }
  function cabin(M,col) {
    const { k, eye } = M, vintage = /classic|wagon/.test(k), luxury = k === 'lux';
    const truck = eye > 1.55, sporty = !vintage && M.t === 'l';
    const hood = eye + clamp(shapes.get(k).top(-M.L*.70)-eye,-.32,-.21);
    const c = RealFleet.roadCabin(k,{...M,hood,soft:vintage?'#693d29':luxury?'#b49b7c':truck?'#35404a':'#292c32',
      dark: vintage?'#392623':'#151a20', trim:vintage?'#d8cdbc':luxury?'#6e4435':sporty?'#994632':'#797e85'},col);
    c.userData.kitDash = true;
    return c;
  }
  // Sill switches, padded side bolsters, belt catches and a pair of cup
  // wells behind the gear selector. Keep the radio's picking surface clear.
  function finish(c,M) {
    const g = new GB(), trim = M.t === 'l' ? '#be6445' : '#838d93';
    for (const side of [-1,1]) {
      for(const seat of [0,.76]) {
        g.box(seat+side*.192,-.459,.458,.064,.36,.075,'#23272e',{rx:-.18});
        g.box(seat+side*.175,-.455,.415,.007,.32,.009,trim,{rx:-.18});
      }
      g.box(.38+side*.135,-.545,.217,.055,.115,.044,'#251f23');
      g.box(.38+side*.135,-.484,.217,.045,.014,.032,'#bf3c34');
      g.cyl(.38+side*.061,-.515,.029,.056,.024,'#555c66');
      g.cyl(.38+side*.061,-.496,.029,.046,.006,'#0d1015');
      g.box(.38+side*.785,-.375,-.196,.084,.022,.198,'#191b21');
      for(let i=0;i<3;i++) g.box(.38+side*.785,-.358,-.25+i*.054,.047,.011,.032,trim);
    }
    c.add(g.mesh(MAT.vc,false));
  }
  return { shapes, install, cabin, finish };
})();
{
  const build = buildKit;
  buildKit = function(){ build(); Coachwork.install(); };
  const cab = cockpit;
  cockpit = function(type,col,M) {
    if(type !== 'car' || M?.offroad) return cab(type,col,M);
    M ||= MOTORS.commuter;
    const c = RealFleet.D[M.k] || M.k === F80.id ? cab(type,col,M) : Coachwork.cabin(M,col);
    Coachwork.finish(c,M);
    return c;
  };
  const on = Drive.on;
  Drive.on = function(...a) {
    on.apply(this,a);
    const v = Game.veh, trim = Coachwork.shapes.get(v?.K?.k)?.trim;
    if (trim) v.m.add(new T3.Mesh(trim,MAT.car));
  };
  const update = Drive.update;
  Drive.update = function(dt) {
    update.call(this,dt);
    const v = Game.veh, dash = v?.c.userData;
    if (!dash?.kitDash) return;
    dash.fleetWheel.rotation.z = -(v.st||0)*.95;
    dash.needles[0].rotation.z = -2.3+clamp(Math.abs(v.v)/v.rd.p.max)*4.6;
    dash.needles[1].rotation.z = -2.3+clamp(v.rpm/v.rd.p.red)*4.6;
  };
}
