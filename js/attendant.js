/* Last Load's Attendant. Feet at the origin, looking down +Z. The caller
   steers root and owns the room's vertex-colour material. */
'use strict';
const LaundryAttendant = {
  build(parent, material) {
    const root = new T3.Group(), limbs = [];
    parent.add(root);
    const part = (p, b, x = 0, y = 0, z = 0) => {
      const m = b.mesh(material, false);
      p.add(m); m.position.set(x, y, z);
      return m;
    };
    const ink = '#11141a', iron = '#36464a', steel = '#859993', enamel = '#246864';
    const cloth = '#d9cc9e', trim = '#8cc5ad', rust = '#973529', brass = '#efa942';
    const hot = '#ff2416', lit = { glow: 2 }, sides = [-1, 1];

    // Uniform, crooked name tag, belt and two looped return hoses.
    const b = new GB();
    b.add('cyl', 0, .36, 0, .315, .69, .19, cloth, { jit: .14 });
    b.add('ico', 0, .65, 0, .425, .15, .218, cloth);
    b.cyl(0, .71, 0, .117, .24, iron);
    b.box(0, .39, .191, .032, .59, .014, '#a79877');
    for (let i = 0; i < 4; i++) b.sph(0, .24 + .11 * i, .209, .018, iron);
    b.box(.157, .537, .18, .153, .075, .022, rust, { rz: -.15 });
    b.box(.16, .548, .192, .112, .022, .005, '#fff5c2', { rz: -.15 });
    b.add('cyl', 0, .105, 0, .332, .107, .203, enamel);
    b.box(0, .105, .2, .122, .097, .026, brass);
    b.box(0, .105, .215, .08, .055, .01, iron);
    b.box(0, .41, -.196, .34, .44, .076, iron);
    for (const s of sides) {
      b.box(s * .103, .673, .19, .18, .121, .042, '#fff1bd', { rz: s * .45 });
      const hose = [[.09, .25, -.23], [.25, .17, -.34], [.39, .29, -.37],
        [.42, .67, -.32], [.31, .92, -.26], [.15, .98, -.17]].map(([x,y,z]) => V3(s*x,y,z));
      for (let i = 1; i < hose.length; i++) {
        b.rod(hose[i-1], hose[i], .046, ink);
        b.rod(hose[i-1], hose[i-1].clone().lerp(hose[i], .25), .05, i === 1 ? rust : steel);
      }
    }
    const body = part(root, b);

    // The outer housing and hot coin light stay fixed as the drum turns.
    const h = new GB(), d = new GB(), e = new GB();
    h.box(0, 0, 0, .86, .8, .585, enamel);
    h.box(0, 0, .297, .868, .806, .035, cloth);
    h.box(0, .408, 0, .894, .04, .63, '#f5e5b8');
    h.box(0, -.015, -.296, .62, .58, .045, iron);
    h.box(0, -.015, -.32, .38, .082, .012, hot, lit);
    for (const s of sides) {
      h.box(.431*s, 0, -.035, .018, .555, .36, iron);
      h.box(.443*s, .16, -.035, .013, .05, .26, hot, lit);
      for (let i = 0; i < 4; i++) h.box(.446*s, .03-i*.069, -.035, .04, .032, .268, steel, { rz: s*.42 });
      for (const t of sides) h.sph(s*.376, t*.338, .315, .023, iron);
    }
    h.box(.311, .33, .324, .084, .048, .022, hot, lit);
    h.box(-.32, .323, .325, .087, .018, .023, ink);
    h.add('cyl24', 0, 0, .33, .359, .036, .359, ink, { rx: Math.PI/2 });
    h.add('torus', 0, 0, .354, .327, .327, .38, steel);
    h.add('torusT', 0, 0, .381, .284, .284, .28, '#932119', { glow: .62 });
    for (let i = 0; i < 5; i++) {
      const a = TAU*i/5;
      d.box(.224*Math.sin(a), .224*Math.cos(a), 0, .088, .088, .044,
        i % 2 ? brass : trim, { rz: .46-a, glow: .26 });
    }
    e.add('ico', 0, 0, 0, .156, .16, .064, '#9d0008', lit);
    e.add('ico', 0, 0, .035, .113, .145, .059, hot, { glow: 3 });
    e.box(0, 0, .092, .053, .19, .024, '#ffce6f', lit);
    const head = part(body, h, 0, 1.19, .055);
    const drum = part(head, d, 0, 0, .365), eye = part(head, e, 0, 0, .36);

    for (const s of sides) {
      const sleeve = new GB(), hand = new GB();
      sleeve.sph(0, 0, 0, .149, cloth);
      sleeve.cyl(0, -.353, 0, .143, .355, cloth);
      sleeve.cyl(0, -.314, 0, .148, .051, trim);
      sleeve.cyl(0, -.51, 0, .086, .16, iron);
      hand.sph(0, 0, 0, .104, ink);
      hand.cyl(0, -.415, 0, .084, .395, steel);
      hand.cyl(0, -.432, 0, .103, .11, rust);
      hand.cyl(0, -.56, 0, .046, .13, iron);
      hand.box(0, -.599, 0, .174, .171, .119, ink);
      for (let i = -1; i <= 1; i++) {
        const a = V3(i*.062, -.66, 0), tip = V3(i*.093, -.878 + .03*Math.abs(i), .062);
        hand.rod(a, tip, .023, iron);
        hand.rod(tip, V3(tip.x - s*.06, tip.y-.088, -.065), .019, brass, { glow: .34 });
      }
      const arm = part(body, sleeve, .419*s, .644, 0);
      const forearm = part(arm, hand, 0, -.5, 0);
      const pants = new GB(), piston = new GB(), shoe = new GB();
      pants.cyl(0, -.404, 0, .139, .445, '#554941');
      pants.cyl(0, -.405, 0, .144, .068, s === -1 ? rust : enamel);
      piston.sph(0, 0, 0, .099, iron);
      piston.cyl(0, -.45, 0, .059, .45, steel);
      piston.cyl(0, -.401, 0, .083, .255, ink);
      shoe.box(0, -.075, .062, .215, .06, .365, ink);
      shoe.add('ico', 0, -.017, .065, .116, .08, .189, '#422c27');
      const thigh = part(root, pants, s*.169), shin = part(thigh, piston, 0, -.45);
      limbs.push({ s, arm, forearm, thigh, shin, boot: part(shin, shoe, 0, -.45) });
    }
    const rig = { root, body, head, eye, drum, limbs };
    this.pose(rig, 0, 0, 'sleep');
    return rig;
  },

  pose(rig, time, gait, state) {
    const { body, head, eye, drum, limbs } = rig;
    const asleep = state === 'sleep', still = asleep || state === 'freeze';
    const caught = state === 'catch', rush = caught || state === 'rush';
    const cycle = still || caught ? 0 : gait / 1.54;
    const sway = Math.sin(cycle*TAU), bob = sway*sway;
    const y = asleep ? .79 : caught ? .76 : .865 + .054*bob;
    body.position.y = y;
    body.rotation.set(asleep ? .36 : rush ? .31 : .143, .115*sway, .046*sway);
    head.rotation.set(asleep ? .58 : rush ? -.21 : -.103, state === 'lure' ? .24 : 0,
      caught ? -.36 : still ? .26 : .137*Math.sin(2.3*time) + .064*sway);
    drum.rotation.z = still ? 0 : gait*1.7 + time*(rush ? 6 : 1.1);
    eye.scale.setScalar(asleep ? .17 : rush ? 1.19 : still ? .72 : 1);

    for (const { s, arm, forearm, thigh, shin, boot } of limbs) {
      // A planted foot moves back exactly as far as root moves forward.
      // Lift the returning foot, then solve two equal links to the ankle.
      const f = (cycle + (s === 1 ? .5 : 0)) % 1;
      const z = still ? 0 : caught ? s*.212 : .385 - 1.54*Math.min(f, 1-f);
      const lift = f > .5 ? -.167*Math.sin(TAU*f) : 0;
      const drop = y - .105 - lift;
      const bend = Math.acos(clamp(Math.hypot(drop, z) / .9));
      thigh.position.y = y;
      thigh.rotation.x = -Math.atan2(z, drop) - bend;
      shin.rotation.x = 2*bend;
      boot.rotation.x = -thigh.rotation.x - shin.rotation.x;
      arm.rotation.z = s*(caught ? .33 : rush ? .23 : .109);
      arm.rotation.x = caught ? -2.135 : rush ? -1.29 + .52*z : -.27 - body.rotation.x + 1.1*z;
      forearm.rotation.x = caught ? .22 : rush ? -.54 : -.21 + .25*z;
      forearm.rotation.z = -s*(caught ? .53 : .108);
    }
  }
};
