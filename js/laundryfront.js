/* Last Load occupies the existing Frankford Avenue row shop (road 524, slot 255).
   The lot supplies the wall and collision. addPlace would clear that lot. */
'use strict';
VENUES.push({
  id: 'lastload', n: 'Last Load Laundromat', hood: 'Frankford Avenue · opposite Frankford Transit Center',
  who: 'Night dispatcher', line: 'Three bags for the van. If a machine starts walking, leave it here.',
  front() {
    const G = new T3.Group(), g = new GB(), teal = '#105258', dark = '#112831', mint = '#65ffdf', amber = '#ffb751';
    const P = { name: this.n, x: 2208.89155 * CityScale.factor, z: -2339.16081 * CityScale.factor, ry: 3.86659923, w: 5.32, d: .3,
      G, six: this, shop: 1, npcs: [], act: [], mark: [0, 1.2] };
    const kerb = L2W(P, 0, 1.2);
    P.y = groundY(kerb.x, kerb.z);
    G.position.set(P.x, P.y, P.z); G.rotation.y = P.ry;
    const circle = (c, x, y, r, color) => {
      c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    };

    // A backlit enamel sign with a wave inside a washer door.
    const sign = panel(canvasTex(1024, 208, c => {
      c.fillStyle = '#07393f'; c.fillRect(0, 0, 1024, 208);
      c.strokeStyle = mint; c.lineWidth = 6; c.strokeRect(11, 11, 1002, 186);
      circle(c, 115, 104, 75, '#fff5cf'); circle(c, 115, 104, 60, dark);
      c.fillStyle = '#2cdcca'; c.beginPath(); c.moveTo(64, 104);
      c.bezierCurveTo(99, 143, 132, 65, 166, 104); c.arc(115, 104, 51, 0, Math.PI); c.fill();
      for (const [x, y, r] of [[95, 90, 8], [118, 69, 11], [136, 81, 4]]) circle(c, x, y, r, mint);
      c.textAlign = 'center'; c.font = 'italic 900 129px Arial Black, Arial, sans-serif';
      c.fillStyle = '#007d79'; c.fillText('LAST LOAD', 598, 128, 755);
      c.fillStyle = '#fff5d4'; c.fillText('LAST LOAD', 598, 121, 755);
      c.fillStyle = amber; c.font = 'bold 42px Arial, sans-serif'; c.fillText('L A U N D R O M A T', 598, 174);
      for (const x of [224, 853]) for (const y of [150, 162]) c.fillRect(x, y, 119, 5);
    }), 5.23, 1.06, 1.05);
    sign.position.set(0, 2.68, .292); G.add(sign);
    g.box(0, 2.68, .14, 5.32, 1.15, .28, dark);
    g.box(0, 3.26, .17, 5.35, .06, .36, teal);
    g.box(0, 2.12, .23, 5.3, .075, .45, teal);
    g.box(0, 2.075, .35, 5.05, .03, .08, '#ffdb90', { glow: 2 });

    // Late shift seen through the windows. Only the door and mullions project onto the pavement.
    const glass = panel(canvasTex(1024, 420, c => {
      const light = c.createLinearGradient(0, 0, 0, 420);
      light.addColorStop(0, '#fda552'); light.addColorStop(.3, '#ffd69b'); light.addColorStop(1, '#3d6261');
      c.fillStyle = light; c.fillRect(0, 0, 1024, 420);
      c.fillStyle = '#4e37373d';
      for (let x = 0; x < 1024; x += 44) c.fillRect(x, 0, 2, 420);
      for (let y = 0; y < 420; y += 33) c.fillRect(0, y, 1024, 2);
      c.fillStyle = teal; c.fillRect(0, 77, 1024, 16); c.fillRect(0, 101, 1024, 5);
      for (const x of [100, 296, 728, 924]) {
        c.fillStyle = '#544736'; c.fillRect(x - 96, 128, 192, 270);
        const enamel = c.createLinearGradient(x - 93, 0, x + 93, 0);
        enamel.addColorStop(0, '#9fa999'); enamel.addColorStop(.2, '#dcddc8'); enamel.addColorStop(1, '#a8b8ac');
        c.fillStyle = enamel; c.fillRect(x - 93, 133, 186, 263);
        c.fillStyle = '#315961'; c.fillRect(x - 89, 142, 178, 36);
        c.fillStyle = '#152b35'; c.fillRect(x - 78, 148, 73, 24);
        c.fillStyle = mint; c.font = 'bold 18px monospace'; c.fillText('0:00', x - 66, 166);
        circle(c, x + 67, 160, 13, '#e8ddc6'); circle(c, x + 33, 160, 6, amber);
        for (const [r, color] of [[80, '#6e7f78'], [76, '#f8e5bc'], [68, '#43585d'], [61, '#132938']])
          circle(c, x, 268, r, color);
        c.lineWidth = 9; c.strokeStyle = '#71acc0'; c.beginPath(); c.arc(x, 268, 47, 3.35, 4.72); c.stroke();
        c.fillStyle = '#454e4e'; c.fillRect(x + 59, 248, 22, 48);
        c.fillStyle = '#f9eace'; c.fillRect(x + 61, 244, 18, 47);
        c.fillStyle = '#677979'; for (let i = 0; i < 4; i++) c.fillRect(x - 68, 356 + i * 7, 136, 4);
      }
      // A figure waiting in the back aisle.
      c.fillStyle = '#162d37'; c.fillRect(400, 0, 224, 420);
      c.fillStyle = '#416566'; c.fillRect(433, 137, 158, 228);
      c.fillStyle = '#101d26'; c.fillRect(475, 165, 74, 72); c.fillRect(480, 232, 64, 134);
      c.beginPath(); c.ellipse(512, 261, 50, 26, 0, 0, TAU); c.fill();
      for (const x of [456, 548]) c.fillRect(x, 257, 20, 108);
      c.fillStyle = '#8c7850'; c.fillRect(522, 261, 16, 7);
      circle(c, 512, 204, 26, '#c45536'); circle(c, 512, 204, 23, '#14131e');
      circle(c, 512, 204, 9, '#ee3c26'); c.fillStyle = amber; c.fillRect(510, 198, 4, 12);
      c.lineWidth = 34; c.strokeStyle = '#c3f6fc21';
      for (const x of [155, 214, 509, 837, 990]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 131, 420); c.stroke(); }
      c.strokeStyle = mint; c.lineWidth = 4; c.shadowColor = mint; c.shadowBlur = 13;
      c.beginPath(); c.ellipse(512, 81, 91, 46, 0, 0, TAU); c.stroke();
      c.font = 'bold 48px Arial, sans-serif'; c.fillStyle = '#ffd289'; c.shadowColor = '#ff7217'; c.textAlign = 'center';
      c.fillText('OPEN', 512, 98);
    }), 5.12, 2.1, .69);
    glass.position.set(0, 1.05, .08); G.add(glass);
    for (const s of [-1, 1]) {
      g.bx(2.57 * s, -.22, .08, .14, 2.35, .17, teal);
      g.bx(.55 * s, -.22, .11, .085, 2.35, .17, dark);
      g.bx(1.55 * s, -.22, .12, 1.96, .45, .23, teal);
      g.box(1.55 * s, .25, .18, 1.96, .05, .16, mint, { glow: .5 });
      g.box(1.55 * s, 1.98, .1, 1.55, .05, .03, '#fff9cf', { glow: 1.55 });
    }
    g.box(0, .105, .11, 1.04, .21, .06, dark);
    g.box(.41, 1.05, .2, .045, .46, .055, amber, { glow: .48 });
    for (const y of [.84, 1.26]) g.box(.41, y, .13, .04, .04, .1, amber);
    G.add(g.mesh()); Gfx.adopt(G); const own = typeof LivePlaces !== 'undefined' && LivePlaces.at('six:lastload', {}); if (own) { Object.assign(P, own); P.y = groundY(P.x, P.z); LivePlaces.put(P); } else W.city.add(G); PLACES.push(P);
    return P;
  }
});

// This row shop now hosts a permanent game. Give it the same protection as
// a purpose-built venue when the sandbox streams the block back in.
{
  const plan = planTile;
  planTile = Object.assign(function (i, j) {
    const t = plan(i, j);
    const slot = t.lots.findIndex(l => l.r === 524 && l.i4 === 255);
    if (slot >= 0) t.colO[slot].tag = 'place';
    return t;
  }, plan);
}
