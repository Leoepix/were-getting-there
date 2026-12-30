/* Legacy route fixes, grades, joins and GTFS detours address indexed samples.
   Resolve them in their source space once. Convert at the boundary before
   creating stations, collision meshes, buildings and streamed tiles. */
'use strict';
function assembleMetricWorld(index) {
  const f = CityScale.factor;
  const done = new Set();
  function expand(array) {
    if (!array || done.has(array)) return;
    done.add(array);
    for (let i=0; i<array.length; i++) array[i]*=f;
  }
  // Stabilize timetable stop offsets before expanding the source network.
  // Physical pole/shelter placement still runs against the new curb widths.
  for (const st of STOPS) if (st.curb) {
    if (!st.twin) adjustCurbStation(st);
    st.sourceCurb=true;
  }
  TG*=f; WG*=f; TX0*=f; TZ0*=f;
  expand(TER.h); expand(TER.w);
  MK.x0*=f; MK.z0*=f; MK.size*=f;
  for (const ring of [...PHL.parks,...PHL.water]) expand(ring);
  for (const b of [...PHL.skyline,...PHL.mid]) {
    expand(b.g); b.h*=f;
    if (b.m) b.m*=f;
  }
  for (const path of [...parkTrails, ...bikeNetwork]) for (const p of path.at(-1)) expand(p);
  for (const q of JUNCTIONS.keys) for (let i=1;i<6;i++) q[i]*=f;
  for (const q of JUNCTIONS.links) { q[1]*=f; q[3]*=f; }
  RS*=f;
  for (const r of ROADS) {
    for (const p of r.p) expand(p);
    expand(r.cum); expand(r.Y); r.len*=f;
    if (r.off) r.off*=f;
    for(const exit of r.exits||[]) exit.s*=f;
  }
  DS*=f;
  for (const l of Object.values(LN)) {
    expand(l.X); expand(l.Z); expand(l.Y); expand(l.RT);
    l.len=(l.n-1)*DS;
    for (const s of l.st) {
      s.s*=f;
      const p=l.pos(s.s);
      s.x=p.x; s.z=p.z;
      for (const walk of s.walk||[]) walk[1]*=f;
    }
  }
  joinFranklinBridge();
  FH.clear(); TR.clear(); index();
  DECK.clear(); CUTS.length=0; CH2.clear(); BUSWAY.clear();
  Bus8.G=null; rebuildGradeSeams();
  liftRoads(); lineMaps(); lineCuts(); StopGrid.rebuild();
  Sub.scan(); Sub.touch(); Fix.scanRails(); Fix.tails();
}
