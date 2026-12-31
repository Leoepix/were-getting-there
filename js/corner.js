/* corner.js: how cars take a corner. Instead of driving to the middle of a crossing and swinging round there, a car follows one curve
   from its lane into the lane it is turning into, slows to what the curve allows and points where it is going.
   Roads, lights and right of way still go by c.r and c.s: those move along with the car, and change road halfway round. */
'use strict';
const Corner = {
  GRIP: 3.4, TIGHT: 2.6, WIDE: 9,
  /* the middle of the lane car i uses, s along road r going d, and the way it points there */
  lane(r, s, d, i) {
    const t = clamp(s, 0, r.len), n = laneOf(r, i), p = r.pos(t, oneWay(r) ? n : d * n), m = r.pos(t), a = r.ang(t) + (d < 0 ? Math.PI : 0);
    return { x: p.x, z: p.z, a, mx: m.x, mz: m.z };
  },
  /* The curve from one lane to the next, or null where there is no real corner or no room for one. */
  find(c, p) {
    const A = c.r, B = p.r, end = c.d > 0 ? A.len : 0;
    if (!A.c || !B.c || A.ramp || B.ramp || A.lk && A.lk[c.d > 0 ? 1 : 0] || shutEnd(A, c.d > 0 ? 1 : 0)) return null;
    const q = this.lane(A, end, c.d, c.i), w = this.lane(B, p.s, p.d, c.i), turn = angDiff(q.a, w.a), T = Math.abs(turn);
    if (T < .4 || T > 2.5) return null;
    /* where the two lanes would meet, measured along each */
    const fx = Math.sin(q.a), fz = Math.cos(q.a), gx = Math.sin(w.a), gz = Math.cos(w.a), D = fx * gz - fz * gx, X = w.x - q.x, Z = w.z - q.z;
    const t1 = (X * gz - Z * gx) / D, t2 = (X * fz - Z * fx) / D;
    if (Math.abs(t1) > 12 || Math.abs(t2) > 12) return null;
    /* the inside of the bend stays off the kerb of both streets */
    const side = Math.sign(turn), room = (o, r) => r.w - ((o.x - o.mx) * Math.cos(o.a) - (o.z - o.mz) * Math.sin(o.a)) * side;
    const spare = (room(q, A) + room(w, B)) / 2 * Math.min(1.4, 1 / Math.max(.3, Math.cos(T / 2))) - 1, bow = 1 / Math.cos(T / 2) - 1, tan = Math.tan(T / 2);
    let k = clamp(spare / bow, this.TIGHT, this.WIDE) * tan;
    /* not before the line where it waits for the light, and no further than the next street goes */
    k = Math.min(k, 9, t1 + B.w + 3.6, (p.d > 0 ? B.len - p.s : p.s) - t2 - 1.5);
    if (k < 1.4) return null;
    const R = k / tan;
    return { at: end + c.d * (t1 - k), to: p.s + p.d * (t2 + k), R, v: clamp(Math.sqrt(this.GRIP * R), 2.8, 6), turn, k };
  },
  /* the curve still ahead of this car, if its next street is known and near */
  ahead(c) {
    const left = c.d > 0 ? c.r.len - c.s : c.s; if (left > 26 || c.r.c === 0) return null;
    const p = RightOfWay.plan(c); if (!p.go) return null;
    if (p.bend === undefined) p.bend = this.find(c, p); return p.bend;
  },
  begin(c, b) {
    const p = c.plan, e = this.lane(p.r, b.to, p.d, c.i), h = Math.hypot(e.x - c.x, e.z - c.z), turn = Math.abs(angDiff(c.a, e.a));
    if (h < 1.5 || turn < .3 || turn > 2.7) return false;
    /* handles that make the curve as near to a circle as one piece can be */
    const n = h / (3 * Math.cos(turn / 4) ** 2), P = [c.x, c.z, c.x + Math.sin(c.a) * n, c.z + Math.cos(c.a) * n, e.x - Math.sin(e.a) * n, e.z - Math.cos(e.a) * n, e.x, e.z];
    const m = [0]; let x = P[0], z = P[1]; for (let i = 1; i <= 16; i++) { const q = this.point(P, i / 16); m.push(m[i - 1] + Math.hypot(q.x - x, q.z - z)); x = q.x; z = q.z; }
    c.bend = { P, m, len: m[16], g: 0, v: b.v, from: c.r, to: p.r, s0: c.s, s1: c.d > 0 ? c.r.len - .1 : .1, e0: p.s, e1: b.to, a1: e.a };
    return true;
  },
  point(P, u) { const w = 1 - u, a = w * w * w, b = 3 * w * w * u, c = 3 * w * u * u, d = u * u * u; return { x: a * P[0] + b * P[2] + c * P[4] + d * P[6], z: a * P[1] + b * P[3] + c * P[5] + d * P[7] }; },
  /* g along the curve: place and heading */
  along(b, g) {
    let i = 1; while (i < 16 && b.m[i] < g) i++; const u = clamp((i - 1 + clamp((g - b.m[i - 1]) / Math.max(1e-6, b.m[i] - b.m[i - 1]))) / 16), P = b.P, w = 1 - u, q = this.point(P, u);
    q.a = Math.atan2(w * w * (P[2] - P[0]) + 2 * w * u * (P[4] - P[2]) + u * u * (P[6] - P[4]), w * w * (P[3] - P[1]) + 2 * w * u * (P[5] - P[3]) + u * u * (P[7] - P[5])); return q;
  },
  /* Before the car's own checks: start the curve, change road halfway, leave it at the end. */
  tick(c) {
    const b = c.bend;
    if (b) {
      if (c.nw || c.r !== b.from && c.r !== b.to) { c.bend = null; return; }
      if (c.r === b.from && b.g >= b.len / 2) { if (RightOfWay.turned(c)) c.vm = carPace(c.r); else c.bend = null; }
      else if (b.g >= b.len) { c.bend = null; c.s = b.e1; }
      return;
    }
    if (c.nw || c.a === undefined || c.ghost > 0 || c.back > 0) return;
    const p = this.ahead(c); if (p && !p.off && (c.s - p.at) * c.d >= -.05) { if ((c.s - p.at) * c.d > p.k || !this.begin(c, p)) p.off = 1; }
  },
  /* the speed for the bend it is in or coming up to */
  speed(c, go) {
    if (c.bend) return Math.min(go, c.bend.v);
    /* a bend in the street itself */
    if (c.r.c && c.v > 2) { if ((c.look = (c.look || 0) - 1) < 0) { c.look = 4; c.slow = this.crook(c); } go = Math.min(go, c.slow || 99); } else c.slow = 0;
    const b = c.a === undefined ? null : this.ahead(c); if (!b || b.off) return go;
    const d = (b.at - c.s) * c.d; return d < 0 ? go : Math.min(go, Math.sqrt(b.v * b.v + 4 * d));
  },
  /* how fast the street ahead can be driven, by how much it turns within a car's length or two */
  crook(c) {
    const r = c.r, a = s => r.ang(clamp(s, 0, r.len)); let v = 99;
    for (const u of [0, 5, 10]) { const A = c.s + c.d * (u - 3), B = c.s + c.d * (u + 3), w = Math.abs(angDiff(a(A), a(B))); if (w > .3) v = Math.min(v, Math.sqrt(Math.max(2.8, Math.sqrt(this.GRIP * 6 / w)) ** 2 + 4 * Math.max(0, u - 3))); }
    return v;
  },
  /* a car only turns while it rolls */
  yaw: c => Math.min(2.4, .1 + Math.abs(c.v) / 2.6),
  /* one step along the curve. c.s follows, so everybody else sees the car at the right place on its road */
  move(c, dt) {
    const b = c.bend, h = b.len / 2; b.g = clamp(b.g + c.v * dt, 0, b.len);
    c.s = c.r === b.from ? lerp(b.s0, b.s1, clamp(b.g / h)) : lerp(b.e0, b.e1, clamp((b.g - h) / h));
    return this.along(b, b.g);
  },
  /* Away from corners: both axles on the lane, so a kink in the street is driven as a bend. Past the end the road goes on straight. */
  AXLE: 3,
  on(r, s, side) { const t = clamp(s, 0, r.len), p = r.pos(t, side), o = s - t; if (o) { /* by the last few metres: the very tip of a street often has a crook in it */ const x = p.x, z = p.z, q = r.pos(clamp(t - Math.sign(o) * 4, 0, r.len), side), n = o / (Math.hypot(x - q.x, z - q.z) || 1) * Math.sign(o); return { x: x + (x - q.x) * n, z: z + (z - q.z) * n }; } return p; },
  follow(r, s, side, d) {
    const f = this.on(r, s + d * this.AXLE, side), fx = f.x, fz = f.z, b = this.on(r, s - d * this.AXLE, side);
    return { x: (fx + b.x) / 2, z: (fz + b.z) / 2, a: Math.atan2(fx - b.x, fz - b.z) };
  },
  /* One step towards p, its place in the lane: along the road at once, across it only as fast as steering would. Returns the heading. */
  ease(c, p, dt) {
    const fx = Math.sin(p.a), fz = Math.cos(p.a), X = p.x - c.x, Z = p.z - c.z, v = Math.abs(c.v), u = X * fx + Z * fz, w = X * fz - Z * fx;
    /* In reverse it moves back even where its body trails behind its place on the road. Otherwise it would stand still, or creep on. */
    const m = Math.max(v * 1.35, 1.6) * dt, go = c.v < 0 ? clamp(u, -m, c.v * dt) : clamp(u, -m, m), q = v * dt * clamp(Math.abs(w) * .45, .04, .3), over = clamp(w, -q, q);
    c.x += fx * go + fz * over; c.z += fz * go - fx * over;
    return p.a + (v > .3 ? Math.atan2(over, Math.max(v * dt, 1e-6)) * Math.sign(c.v) : 0);
  },
  /* a pole or a wall in the bend: finish the corner the plain way */
  leave(c) { if (c.plan?.bend) c.plan.bend.off = 1; c.bend = null; }
};
