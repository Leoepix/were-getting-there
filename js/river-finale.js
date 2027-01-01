/* The result is committed before the first shot. Each ending can be
   skipped or replayed without awarding cash or altering the save again. */
'use strict';
const RiverFinale = (() => {
  const duration = win => win ? 19 : 15;
  function shot(eye, at, fov, shake = 0, time = 0) {
    const c = W.cam;
    c.position.copy(eye);
    c.position.x += Math.sin(time*39)*shake;
    c.position.y += Math.sin(time*53)*shake*.65;
    c.lookAt(at); c.fov = fov;
    c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  function rocket() {
    const g = new GB(), group = new T3.Group();
    const slate = '#213044', body = '#d4dbd5', red = '#cd4234';
    g.cyl(0,-5,0,.76,9,body,{hi:1});
    g.cone(0,4,0,.77,3,slate);
    for (const [y,h,c] of [[-5,.82,slate],[-3.5,.18,red],[-1.5,.13,slate],[2.5,1.34,'#1974a1'],[3,.35,'#ffbd35'],[3.94,.08,red]])
      g.cyl(0,y,0,y === 3 ? .799 : .782,h,c,{hi:1});
    for (let i=0;i<4;i++) {
      g.base = new T3.Matrix4().makeRotationY(i*Math.PI/2);
      g.box(0,-1,.77,.1,6,.08,slate);
      g.box(0,-4,1,.1,1.76,.94,slate,{rx:-.38});
      g.box(0,-4.54,1.36,.11,.32,.66,red);
    }
    g.base = null;
    g.cyl(0,-5.61,0,.57,.62,slate);
    group.add(g.mesh(MAT.shiny,false));
    const engine = new GB();
    for (const [r,len,c] of [[.48,9,'#ff682b'],[.58,4.8,'#fff9be']])
      engine.add('cone',0,-len/2,0,r,len,r,c,{rx:Math.PI,glow:4});
    const flame = engine.mesh(MAT.vc,false); flame.position.y=-5.6; group.add(flame);
    const trail = new GB();
    for (let i=0;i<50;i++) {
      const k = i/49, r=.63+k*1.21;
      trail.add('ico',Math.sin(i*5)*k*.4,-10-i*1.32,0,r,1.6,r,i<4?'#ffa54b':'#c5c8ca',{glow: .25, jit:.2});
    }
    group.add(trail.mesh(MAT.vc,false));
    return { group, flame };
  }
  function boom(volume) {
    Snd.nz(2.4, 245, {to:42,v:.93*volume});
    Snd.nz(1.18, 1760, {to:180,v:.33*volume});
    Snd.tone(103, 2.8, {to:23,v:.54*volume});
  }
  function flash(S, t) {
    if (t < 0) return;
    if (!S.boom) { boom(1); S.boom = true; }
    S.flash = .92*Math.exp(-t*3.9);
    S.glare = (1-smooth(.55,6,t))*.36;
  }
  /* On this map the stadiums are kilometres from the battle and hundreds of metres
     across: RiverQuest loads them behind a black screen and hides each as it is hit. */
  function attack(S, lots, rubble, t, dt) {
    const p = lots[0], elapsed = t - 4.6;
    if (!S.impact) {
      for (const m of S.g.children) m.visible = m === S.particles;
      S.g.position.set(0,0,0); S.g.rotation.y=0;
      S.puffs.length = 0;
      rubble.visible = false;
      S.impact = [lots[1],lots[2],p].map((q,i) => {
        const rocketModel = rocket();
        S.g.add(rocketModel.group);
        const end = V3(q.x, q.y+7, q.z), start = end.clone().add(V3(190,330,150));
        rocketModel.group.quaternion.setFromUnitVectors(V3(0,1,0),end.clone().sub(start).normalize());
        return { q, end, start, missile:rocketModel.group, at:3.08+i*.76 };
      });
      S.cloud = RiverCloud.make(S.g,V3(p.x,p.y,p.z),2.1);
      Snd.nz(1.6, 360, {to:2100,v:.53});
    }
    for (const r of S.impact) {
      if (r.hit) continue;
      r.missile.position.copy(r.start).lerp(r.end,Math.min(1,1+(t-r.at)/1.58));
      if (t<r.at) continue;
      r.hit = true; r.missile.visible=false; r.q.hide();
      RiverBattle.spark(S,r.end,160,22);
      if (r.q !== p) boom(.57);
    }
    RiverBattle.clouds(S,dt); S.cloud.update(elapsed);
    flash(S,elapsed);
    if (t<12.2) {
      const move = smooth(2.9,9,t);
      const eye = V3(p.x+lerp(260,40,move),lerp(215,150,move),p.z+lerp(400,640,move));
      const at = V3(p.x-150*(1-move),lerp(4,190,move),p.z+60*(1-move));
      const kick = S.impact.reduce((v,r) => v+(r.hit ? 5*Math.exp(-(t-r.at)*3) : 0),0);
      shot(eye, at, 51, kick, t); updateShadow(at);
      S.caption = ['SOUTH PHILADELPHIA', elapsed < 0 ? 'INCOMING   /   BROAD & PATTISON' : 'THE SPORTS COMPLEX'];
    } else {
      S.cloud.root.visible = false; rubble.visible = true;
      const x = t-12.2;
      shot(V3(p.x+21-x*3.4,p.y+15,p.z+41),V3(p.x,p.y+14,p.z),55);
      updateShadow(W.cam.position);
      S.caption = ['THE FOLLOWING MORNING','THE PRETZEL MARSHAL'];
    }
  }
  function launch(S, t) {
    const from = p => RiverBattle.origin(S,p);
    if (!S.launch) {
      S.launch = rocket(); S.g.add(S.launch.group);
      Snd.nz(3.41,270,{v:.74,to:880}); Snd.tone(41,3.1,{to:133,v:.21});
    }
    const m = S.launch.group, u = Math.max(0,t-1.62);
    S.launch.flame.scale.y = 1+.15*Math.sin(t*54);
    if (t<5.85) {
      const p = S.ship.root.position.clone();
      p.z += 15; p.y = -5 + 10*u + 5.1*u*u;
      p.x -= .58*u*u; p.z += .8*u*u;
      m.position.copy(p); m.rotation.set(.025*u,0,.04*u);
      const eye = p.clone().add(V3(17+u*2,10-p.y*.14,-24-u*2));
      shot(from(eye),from(p.clone().add(V3(0,Math.max(0,7-u*4),0))),48,.18*Math.sin(u*.68),t);
      updateShadow(from(p));
      S.caption = ['PHILADELPHIA   /   SCHUYLKILL RIVER','PENNSPORT   •   NUCLEAR LAUNCH'];
    } else {
      if (!S.stage) {
        const stage = S.stage = W.miniScene = RiverSkyline.stage();
        S.sky = RiverSkyline.sky(stage,true); stage.add(m);
        Snd.nz(1.9,1800,{to:180,v:.46});
      }
      const a = t-5.85;
      S.sky.time.value = a; m.rotation.set(.08,0,-1.43); m.position.set(a*3,2+a,0);
      shot(V3(2+a*5,3,21+3*a),V3(a*2,2,0),45);
      S.caption = ['ABOVE THE ATLANTIC','DESTINATION   /   MOSCOW'];
    }
  }
  function skyline(S,t) {
    if (!S.city) {
      const scene = S.city = W.miniScene = RiverSkyline.stage();
      S.sky = RiverSkyline.sky(scene,false); S.cityLights = RiverSkyline.city(scene);
      S.cloud = RiverCloud.make(scene,V3(0,1,0),1.34);
      scene.add(S.launch.group);
      Snd.nz(1.75,560,{to:2100,v:.45});
    }
    const u = t-10.84, m = S.launch.group;
    m.visible = u<0;
    m.position.set(u*72,6-u*129, -u*17); m.rotation.set(.12,0,-2.63);
    m.scale.setScalar(1.75);
    S.cloud.update(u); flash(S,u);
    const light = u < 0 ? 0 : 3.6*Math.exp(-u*.54)+.22;
    S.sky.time.value = S.cityLights.water.time.value = t;
    S.sky.burst.value = S.cityLights.water.burst.value = light;
    S.cityLights.flash.intensity = light*9600;
    S.cityLights.blackout(u);
    const zoom = smooth(10.4,15.7,t), kick = u<0 ? 0 : 7.3*Math.exp(-u*1.95);
    shot(V3(-23+(t-9)*5.4,lerp(21,66,zoom),lerp(359,537,zoom)),V3(0,lerp(47,148,zoom),0),lerp(46,53,zoom),kick,t);
    S.caption = ['MOSCOW', u < 0 ? 'LOCAL TIME   /   DUSK' : 'COMMUNICATIONS LOST'];
  }
  function tick(S, dt, lots, rubble) {
    const t = duration(S.win) - S.over;
    if (Inp.t.has('enter') || S.skip) { S.over = 0; return; }
    if (!S.film) {
      S.film = true;
      $('mq').textContent = 'Skip';
      S.g.updateMatrixWorld();
      for (const r of S.rounds) r.mesh.visible = false;
      S.buttons.clear(); S.fingers.clear();
      Snd.play(S.win ? 'chime' : 'alarm');
    }
    if (t<1.35) {
      RiverBattle.animate(S,dt);
      const p = S.ship.root.position;
      if (!S.win) {
        S.ship.root.rotation.z = t*.37;
        p.y = -t*2.4;
      }
      shot(RiverBattle.origin(S,p.clone().add(V3(30,11,-26+t*10))), RiverBattle.origin(S,p),54);
      S.caption = ['SCHUYLKILL RIVER', S.win ? 'RUSSIAN FLEET DEFEATED' : 'PENNSPORT LOST'];
    } else if (!S.win) attack(S,lots,rubble,t,dt);
    else if (t<8.75) launch(S,t);
    else skyline(S,t);
    const cuts = S.win ? [1.35,5.85,8.75] : [1.35,12.2];
    S.fade = Math.max(1-smooth(0,.6,S.over),...cuts.map(q => 1-smooth(.01,.23,Math.abs(t-q))));
  }
  function draw(S,g) {
    if (!S.film) return;
    const fill = (color,alpha,y,h) => { g.globalAlpha=alpha; g.fillStyle=color; g.fillRect(-1400,y,4080,h); };
    if (S.glare) {
      const glow=g.createRadialGradient(640,388,8,640,388,710);
      glow.addColorStop(0,'#ffb249'); glow.addColorStop(1,'#ae321400');
      fill(glow,S.glare,-1400,3500);
    }
    if (S.flash) fill('#fff3d7',S.flash,-1400,3500);
    const shade = g.createLinearGradient(0,510,0,690);
    shade.addColorStop(0,'#04081100'); shade.addColorStop(1,'#040811d9');
    fill(shade,1,510,180);
    fill('#03060b',1,-1400,1439); fill('#03060b',1,681,1400);
    g.fillStyle='#ffb559'; g.fillRect(137,586,4,67);
    tx(g,S.caption[0],158,600,19,'#ffce90','left',700);
    tx(g,S.caption[1],158,635,32,'#fff','left',800);
    if (!Inp.touch) tx(g,'ENTER    SKIP',1220,646,15,'#f8f3e4','right',600);
    fill('#03060b',S.fade,-1400,3500);
    g.globalAlpha=1;
  }
  function end(S,rubble) {
    if (S.impact) {
      rubble.visible=true;
    }
    S.cloud?.release();
    if (S.stage) disposeTree(S.stage);
    if (S.city) disposeTree(S.city);
    W.miniScene=null;
    W.cam.fov=70; W.cam.updateProjectionMatrix();
  }
  return { duration, tick, draw, end };
})();
