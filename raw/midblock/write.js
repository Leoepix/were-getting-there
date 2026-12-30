/* Step 3, in the page after pack.js: runs the whole thing and writes js/midblock-data.js */
const M = window.MidMap, P = window.MidPack, sp = P.spots(); M.build(sp); P.label(); P.yards(); const alleys = P.alleys(); P.run(); P.own(); const F = P.finish(sp), E = P.beds().map(b => b.map(v => Math.round(v * 100)));
const C = [], ci = c => { let i = C.indexOf(c); if (i < 0) i = C.push(c) - 1; return i; }, I = Math.round, rows = [], n = {};
for (const o of P.out) {
  let t = { mid: 0, ext: 4, gap: 5, back: 6, lane: 3 }[o.kind], r = 0, s = 0, sd = 1, f = 0;
  if (o.kind === 'street') { const [x, z] = P.local(o, 0, o.d / 2), q = roadAt(x, z, 14); if (q && q.r.c) { r = q.r.i; s = q.s; sd = q.sd; f = q.d; } t = r && o.w >= 4.2 && o.w <= 7.7 && o.h <= 19.5 ? 1 : o.w > 4.2 ? 2 : 0; }
  if (o.kind === 'lane' && (o.w > 9 || o.h > 19 || o.w < 2.6)) t = 0;
  n[t] = (n[t] || 0) + 1; rows.push([I(o.x * 100), I(o.z * 100), I(o.w * 100), I(o.d * 100), I(o.ry * 1000), I(o.h * 100), o.st, ci(o.col), I(o.k * 100), t, o.fl, I(o.lit * 100), I(r), I(s * 10), sd, I(f * 100)]);
}
// ends of the alleys, for what stands in them
const A = P.blocks.filter(b => b && b.alley).map(b => { const a = b.alley, e = a.c + 5.5, p = (q, c) => { const [u, v] = a.dir ? [M.U0 + q * M.Q, M.V0 + c * M.Q] : [M.U0 + c * M.Q, M.V0 + q * M.Q], [x, z] = M.xz(u, v); return [I(x * 100), I(z * 100)]; }; return [...p(a.from, e), ...p(a.to, e)]; });
rows.sort((a, b) => Math.floor(a[0] / 100 / TILE) - Math.floor(b[0] / 100 / TILE) || Math.floor(a[1] / 100 / TILE) - Math.floor(b[1] / 100 / TILE) || a[9] - b[9] || a[0] - b[0]);
const txt = `/* Made by raw/midblock/make.sh: buildings for the gaps and block middles of Center City. Don't edit by hand.\n   x z w d in cm, turn in thousandths, height in cm, style, color, bay size in hundredths, kind, floors, lights, road, along it, side, front line in cm.\n   beds: strips too thin to build on, both ends of the middle line and the depth */\nconst MID_DATA = {\ncolors: ${JSON.stringify(C)},\nalleys: ${JSON.stringify(A)},\nbeds: ${JSON.stringify(E)},\nrows: [\n${rows.map(r => r.join(',')).join(',\n')}\n] };\n`;
await fetch('/save/midblock-data.js', { method: 'POST', body: txt });
return JSON.stringify({ rows: rows.length, kinds: n, lost: F.lost, bytes: txt.length, alleys: A.length, beds: E.length });
