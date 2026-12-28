/* perf.js — fixed-spot performance readings. Load after t2.js:  await PERF()  -> table, also saved to shots/<name>.txt
   Uses only things that exist in both version 3 and version 4 so the two can be compared on the same spots.
   GPU cost is measured by forcing the GPU to finish (readPixels) after each frame, at quality 1 and a fixed 1280x720 buffer. */
window.PERF = async function (name = 'perf') {
  const gl = W.r.getContext(), px = new Uint8Array(4), out = [];
  { const geo = TT.geo; TT.geo = (la, lo, yaw, day) => { const [x, z] = geoXZ(la, lo); let q = null; for (let r = 30; r < 400 && !q; r += 30) q = roadAt(x, z, r); const a = q.r.pos(q.s, q.r.w + 1.2); TT.at(a.x, a.z, q.r.ang(q.s) + Math.PI + (yaw || 0), day, 0); return q.r.n; }; }
  const spots = {
    'Center City (City Hall)': () => TT.geo(39.9519, -75.1652, .3, .45),
    'Rowhouses (South Philly)': () => TT.geo(39.9270, -75.1640, 0, .45),
    'Suburb (Havertown)': () => TT.geo(39.9805, -75.3010, 0, .45),
    'Highway (I-95, Port Richmond)': () => TT.geo(39.9750, -75.1190, .8, .45),
    'Manayunk': () => TT.geo(40.0257, -75.2238, 0, .45),
    'Moving El train (Kensington)': () => TT.ride('L', LN.L.S('Berks') + 40, 1, 0, 0, -6, .45)
  };
  W.quality = 1; const o = [innerWidth, innerHeight, devicePixelRatio];
  W.r.setPixelRatio(1); W.r.setSize(1280, 720, false); Post.main.samples = 4; Post.main.dispose(); Post.main.setSize(1280, 720); for (const [t, k] of [[Post.a, 3], [Post.b, 3], [Post.c, 9], [Post.d, 9], ...(Post.e ? [[Post.e, 4]] : [])]) t.setSize(1280 / k | 0, 720 / k | 0); W.cam.aspect = 16 / 9; W.cam.updateProjectionMatrix();
  for (const k in spots) {
    const t0 = performance.now(); spots[k](); const load = performance.now() - t0; W.quality = 1;
    let g = 0; while (g++ < 60) Game.step(.016); // let streaming settle
    const riding = Game.mode === 'train', cpu = [], all = []; W.r.info.autoReset = false; let calls = 0, tris = 0;
    for (let i = 0; i < 70; i++) { if (riding) { Game.T.state = 'run'; } const a = performance.now(); Game.step(.016); const b = performance.now(); W.r.info.reset(); renderFrame(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = performance.now(); if (i > 9) { cpu.push(b - a); all.push(c - a); } calls = W.r.info.render.calls; tris = W.r.info.render.triangles; if (i % 10 === 0) await new Promise(r => setTimeout(r, 0)); }
    W.r.info.autoReset = true; const s = a => a.slice().sort((x, y) => x - y), q = (a, f) => +s(a)[Math.floor(a.length * f)].toFixed(1);
    out.push({ spot: k, frame_ms: q(all, .5), p95_ms: q(all, .95), logic_ms: q(cpu, .5), calls, tris, arrive_ms: Math.round(load), geos: W.r.info.memory.geometries, tex: W.r.info.memory.textures });
  }
  const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null; const R = { when: new Date().toISOString(), gpu: (e => e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?')(gl.getExtension('WEBGL_debug_renderer_info')), heapMB: mem, out };
  resize(); await fetch('/save/' + name + '.txt', { method: 'POST', body: JSON.stringify(R, null, 1) }); return R;
};
