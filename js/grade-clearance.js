/* Resampling during the coordinate change invalidates Knit.P, the common
   surface of joining roadways. Scan only profiled stretches and test both
   directions where both approaches are profiled.
   Use the same join/priority tests as Knit.meet without regrading the terrain. */
'use strict';
function rebuildGradeSeams() {
  Knit.P.clear();
  Knit.n = 0;
  if (!Knit.on) return;
  const p = V3();
  for (const r of ROADS) {
    if (r.gone || !r.K) continue;
    const steps = Math.ceil(r.len / 3);
    for (let i = 0; i <= steps; i++) {
      const s = i * r.len / (steps || 1);
      if (!r.lifted(s)) continue;
      r.pos(s, 0, p);
      const a = r.ang(s), y = r.hs(s);
      Knit.near(r.i, p.x, p.z, r.w + 10, (q, d, u, b) => {
        if (q.gone || d > r.w + q.w - .3) return;
        // The welded bridge ends share an exact profile endpoint. Blending
        // with a capped highway beyond it bends the deck across the lanes.
        const span = r.bfb ? r : q.bfb ? q : null;
        if (span?.lk?.some(link => link?.[0] === (span === r ? q : r))) return;
        const dy = Math.abs(q.hs(u) - y);
        if (!Knit.joins(r, s, q, u, dy, d, Math.abs(Math.cos(a - b)) > .87)) return;
        // Unraised streets use terr() for contact and have no deck collider.
        // Bend the profiled approach to that street, never the reverse.
        if (!q.lifted(u) || Knit.yields(r, s, q, u)) Knit.mark(p.x, p.z, r, q);
        else Knit.mark(p.x, p.z, q, r);
      });
    }
  }
}
