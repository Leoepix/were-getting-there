/* gun-parts.js: attachments. Sights, muzzles, magazines, grips and lasers for the
   guns in guns.js. A part is bought once for one gun, at the counter of a gun
   shop (store-kinds.js), and can go on and off anywhere after that (P).

   PARTS says what each does, FITS which guns take which and where they go: `bore`
   is the height of the barrel, `eye` where a sight sits along the gun, `mag` the
   foot of the magazine [height, along the gun, lean], `hand` the left hand's place.
   Heights the table leaves out are measured on the gun's own model.

   Numbers go through Guns.bonus with 'part', beside what skills and gifts change,
   except spread, which the gun skills set anew every frame (H.before).
   What is owned and fitted is Game.save.gunparts = {gun: {own: [], on: []}}. */
'use strict';
const GunParts=(()=>{
 const H=Guns.hook,P=Game.P;
 /* slot, name, price, what it says, and the numbers: times the gun's own. hip: spread unless aiming. aim: how fast the gun comes up. */
 const PARTS={
  dot:{slot:'sight',n:'Red dot',p:90,t:'A clear dot in place of the iron sights. Aims 25% faster.',aim:1.25},
  holo:{slot:'sight',n:'Holo sight',p:140,t:'A ring and dot in a wide window, a little closer in. Aims 10% faster.',aim:1.1,zoom:.84},
  scope:{slot:'sight',n:'4x scope',p:190,t:'Brings far things close. Aims 25% slower.',aim:.75,far:18},
  quiet:{slot:'muzzle',n:'Suppressor',p:240,t:'Nobody hears the shot and there is no flash. 8% less damage.',damage:.92,quiet:1},
  brake:{slot:'muzzle',n:'Muzzle brake',p:95,t:'35% less kick.',recoil:.65},
  choke:{slot:'muzzle',n:'Choke',p:70,t:'Pellets stay 30% closer together.',spread:.7},
  mag:{slot:'mag',n:'Extended magazine',p:85,t:'Half again as many rounds. Reloads 12% slower.',magazine:1.5,reload:1.12},
  tube:{slot:'mag',n:'Longer shell tube',p:75,t:'Two more shells.',magazine:8/6},
  grip:{slot:'grip',n:'Foregrip',p:65,t:'20% less kick, 15% tighter.',recoil:.8,spread:.85},
  laser:{slot:'laser',n:'Laser',p:80,t:'A red point where the gun looks. 40% tighter without aiming.',hip:.6}
 };
 const SLOTS={sight:'Sight',muzzle:'Muzzle',mag:'Magazine',grip:'Grip',laser:'Laser'};
 const LONG=['dot','holo','quiet','brake','mag','grip','laser'],FAR=['dot','holo','scope','quiet','brake','mag','grip','laser'];
 const FITS={
  pistol:{l:['dot','quiet','brake','mag','laser'],bore:.044,eye:0,mag:[-.106,.03,.22],rail:-.11},
  revolver:{l:['dot','laser'],bore:.043,eye:-.03,rail:-.16},
  shotgun:{l:['dot','holo','choke','tube','laser'],bore:.05,eye:-.02,rail:-.5},
  twin:{l:['dot','choke','laser'],bore:.053,eye:-.06,rail:-.4},
  smg:{l:LONG,bore:.04,eye:-.08,mag:[-.165,-.082,.12],hand:-.2,rail:-.19},
  mp5:{l:LONG,bore:.043,eye:-.08,mag:[-.145,-.15,-.42],hand:-.24,rail:-.22},
  custom:{l:LONG,bore:.048,eye:-.06,mag:[-.226,-.12,0],hand:-.2,rail:-.19},
  thompson:{l:LONG,bore:.045,eye:-.1,mag:[-.15,-.085,0],hand:-.27,rail:-.3},
  nailer:{l:['mag','laser'],mag:[-.138,-.145,0],rail:-.13},
  rifle:{l:['quiet','brake','mag','grip','laser'],bore:.045,mag:[-.142,-.045,.2],hand:-.3,rail:-.36},
  ak47:{l:FAR,bore:.043,eye:-.1,mag:[-.17,-.185,-.68],hand:-.27,rail:-.3},
  m4:{l:['quiet','brake','mag','grip','laser'],bore:.052,mag:[-.16,-.093,-.26],hand:-.27,rail:-.3},
  sar:{l:FAR,bore:.043,eye:-.1,mag:[-.088,-.145,-.2],hand:-.25,rail:-.32},
  lr300:{l:FAR,bore:.053,eye:-.08,mag:[-.17,-.16,-.42],hand:-.27,rail:-.3},
  hmlmg:{l:['dot','holo','scope','brake','laser'],bore:.045,eye:-.1,rail:-.36},
  barrett:{l:['quiet','mag'],bore:.055,mag:[-.13,-.05,-.06]}
 };
 const MUZ={...MUZZLE},LEN={quiet:.15,brake:.045,choke:.03},ids=w=>FITS[w]?.l||[],looks=[],shape={};
 /* ---- what is owned and fitted ---- */
 /* A saved record, with whatever doesn't fit its gun left out. */
 function clean(v){
  const o={};if(v&&typeof v==='object')for(const w in FITS){const r=v[w];if(!r||!Array.isArray(r.own))continue;
   const own=[...new Set(r.own)].filter(k=>ids(w).includes(k)),taken={},on=(Array.isArray(r.on)?[...new Set(r.on)]:[]).filter(k=>own.includes(k)&&!taken[PARTS[k].slot]&&(taken[PARTS[k].slot]=1));if(own.length)o[w]={own,on}}
  return o
 }
 const all=()=>Game.save.gunparts??={},rec=w=>all()[w],on=w=>rec(w)?.on||[],has=(w,k)=>on(w).includes(k),owned=(w,k)=>!!rec(w)?.own.includes(k),times=(w,f)=>on(w).reduce((a,k)=>a*(PARTS[k][f]||1),1);
 const at=(w,s)=>on(w).find(k=>PARTS[k].slot===s);
 /* All the numbers again, after anything changed. */
 function fit(){
  for(const w in FITS){
   for(const f of['damage','recoil','magazine','reload'])Guns.bonus(f,times(w,f),[w],'part');
   const s=PARTS[at(w,'sight')],b=Guns.BASE[w];GUN[w].zoom=s?.far||b.zoom*(s?.zoom||1);if(s?.far)GUN[w].scope=1;else if(!b.scope)delete GUN[w].scope;
   const m=at(w,'muzzle');MUZZLE[w]=m?end(w)-LEN[m]:MUZ[w]
  }
  for(const q of looks)dress(q)
 }
 const refit=()=>{fit();GunPerks.apply()};
 function own(w,k){if(!ids(w).includes(k))return false;const r=all()[w]??={own:[],on:[]};if(!r.own.includes(k))r.own.push(k);return true}
 function put(w,k,yes=true){
  const r=rec(w);if(!r?.own.includes(k))return false;r.on=r.on.filter(o=>o!==k&&!(yes&&PARTS[o].slot===PARTS[k].slot));if(yes)r.on.push(k);
  // Nothing halfway: a magazine change under way starts over.
  if(Arms.rw===w)Arms.rl=0;refit();return true
 }
 /* ---- while shooting ---- */
 const before=H.before,after=H.after,silent=H.silent,set={};
 H.silent=w=>!!silent?.(w)||has(w,'quiet');
 H.before=(w,o)=>{
  before?.(w,o);if(!FITS[w])return;
  // If nobody else touched the spread since last time, it is still ours: start from what it was.
  const G=GUN[w],q=set[w]??={};if(G.sp!==q.out)q.base=G.sp;
  q.out=G.sp=q.base*times(w,'spread')*(Inp.rdown&&o.on?1:times(w,'hip'))
 };
 H.after=(w,s)=>{if(has(w,'quiet'))Arms.fl=0;after?.(w,s)};
 H.aim=w=>times(w,'aim');
 /* ---- what it looks like ---- */
 /* How far the gun's model reaches between two places along it: triangles are cut there, since a long box has no corners in between. */
 function span(w,z,d=.02){
  let s=shape[w];if(!s){const g=new GB();GUNM[w](g);s=shape[w]={p:g.p,i:g.i}}
  const o={x:0,lo:1e9,hi:-1e9},put=(x,y)=>{o.x=Math.max(o.x,Math.abs(x));o.lo=Math.min(o.lo,y);o.hi=Math.max(o.hi,y)},{p,i}=s;
  for(let t=0;t<i.length;t+=3)for(let a=0;a<3;a++){
   const u=i[t+a]*3,v=i[t+(a+1)%3]*3,zu=p[u+2],zv=p[v+2];if(Math.abs(zu-z)<=d)put(p[u],p[u+1]);
   for(const e of[z-d,z+d])if(zu<e!==zv<e){const k=(e-zu)/(zv-zu);put(p[u]+(p[v]-p[u])*k,p[u+1]+(p[v+1]-p[u+1])*k)}
  }
  return o.hi<o.lo?{x:.02,lo:0,hi:.06}:o
 }
 const top=w=>{span(w,0);const p=shape[w].p;let y=0;for(let i=1;i<p.length;i+=3)y=Math.max(y,p[i]);return y};
 /* where the metal of the barrel really stops. MUZZLE is a little in front of it, for the flash. */
 const end=w=>{const f=FITS[w];if(f.end===undefined){span(w,0);const p=shape[w].p;f.end=0;for(let i=2;i<p.length;i+=3)f.end=Math.min(f.end,p[i])}return f.end};
 const K='#17191c',D='#24272b',L='#3a3e43',flat={rx:Math.PI/2};
 /* The height the eye looks along: over the gun's own sights. */
 const line=w=>{const f=FITS[w];return f.line??=Math.max(span(w,f.eye,.03).hi+.03,top(w)+.014)};
 H.sight=w=>{const k=at(w,'sight');return k&&!PARTS[k].far?line(w):0};
 const ring=(g,y,z,r,d,t,c,o)=>{for(let i=0;i<20;i++){const a=i*Math.PI/10;g.box(Math.cos(a)*r,y+Math.sin(a)*r,z,t,r*.34,d,c,{rz:a,...o})}};
 const MAKE={
  dot(g,w,f){const y=line(w),z=f.eye,b=span(w,z,.03).hi;ring(g,y,z,.021,.05,.004,K);ring(g,y,z-.026,.022,.006,.005,D);g.box(0,(b+y-.021)/2,z,.022,y-.021-b+.006,.046,D);g.box(.026,y,z+.004,.01,.014,.014,L);return[y,z,.0205]},
  holo(g,w,f){const y=line(w),z=f.eye,b=span(w,z,.03).hi;for(const e of[-1,1])g.box(e*.027,y+.001,z,.005,.05,.05,K);g.box(0,y+.028,z,.059,.006,.054,K);g.box(0,y-.025,z+.006,.05,.007,.075,D);g.box(0,(b+y-.028)/2,z+.006,.03,y-.028-b+.006,.07,D);g.box(.03,y-.02,z+.03,.006,.01,.012,L);return[y,z,.0248,1]},
  scope(g,w,f){const b=span(w,f.eye,.04).hi,y=Math.max(b+.034,top(w)+.008),z=f.eye,c=(z,r,l,q=K,o={})=>g.add('cyl24',0,y,z,r,l,r,q,{...flat,...o});c(z,.0155,.2);c(z-.11,.0235,.06);c(z+.1,.02,.05);c(z-.141,.021,.003,'#4a6a9a',{glow:.35});c(z+.126,.017,.003,'#22303f');g.box(0,y+.02,z,.018,.014,.02,D);g.box(.02,y,z,.014,.018,.02,D);for(const e of[-.045,.045])g.box(0,(b+y)/2,z+e,.024,y-b+.006,.018,D)},
  quiet(g,w,f){const z=end(w),r=w==='barrett'?.027:w==='pistol'?.0165:.019;g.add('cyl24',0,f.bore,z-LEN.quiet/2+.01,r,LEN.quiet+.02,r,K,flat);for(let i=0;i<4;i++)g.add('cyl24',0,f.bore,z-.02-i*.032,r+.0012,.004,r+.0012,L,flat);g.add('cyl24',0,f.bore,z-LEN.quiet-.0005,.006,.002,.006,'#050506',flat)},
  brake(g,w,f){const z=end(w),r=.0165;g.add('cyl24',0,f.bore,z-.012,r,.065,r,D,flat);for(let i=0;i<3;i++)g.box(0,f.bore,z-.003-i*.014,r*2+.003,.012,.006,'#060607')},
  choke(g,w,f){const z=end(w);if(w==='twin'){const x=span(w,z+.03).x;g.box(0,f.bore,z-.008,x*2+.01,.05,.05,L);for(const e of[-1,1])g.add('cyl24',e*x*.5,f.bore,z-.0335,x*.4,.002,x*.4,'#050506',flat)}else{g.add('cyl24',0,f.bore,z-.004,.0265,.06,.0265,L,flat);g.add('cyl24',0,f.bore,z-.035,.017,.002,.017,'#050506',flat)}},
  mag(g,w,f){const [y,z,a]=f.mag,s=w==='barrett'?[.038,.09,.1]:w==='pistol'?[.03,.05,.048]:w==='nailer'?[.034,.06,.06]:[.027,.07,.047],l=s[1];
   // Carries on the way the magazine leans.
   const d=(k,c,x,h,t)=>g.box(0,y-Math.cos(a)*k,z+Math.sin(a)*k,x,h,t,c,{rx:-a});d(l/2-.01,K,s[0],l+.02,s[2]);d(l,L,s[0]+.005,.01,s[2]+.006)},
  tube(g){g.rod(V3(0,.012,-.55),V3(0,.012,-.675),.018,'#3a3e44',{t:'cyl'});g.add('cyl24',0,.012,-.68,.0205,.022,.0205,L,flat)},
  grip(g,w,f){const z=f.hand-.005,b=span(w,z).lo;g.box(0,b-.004,z,.03,.012,.06,D);g.box(0,b-.055,z,.026,.095,.032,K,{rx:-.1});g.box(0,b-.102,z-.005,.03,.008,.036,L,{rx:-.1})},
  laser(g,w,f){const z=f.rail,q=span(w,z),pistol=ids(w).includes('grip')?0:['pistol','revolver','nailer'].includes(w),x=pistol?0:-q.x-.011,y=pistol?q.lo-.013:clamp(f.bore??.04,q.lo+.008,q.hi-.008);g.box(x,y,z,.022,.024,.06,K);g.box(pistol?0:x+.012,pistol?y+.013:y,z,.012,.01,.04,L);g.add('cyl24',x,y,z-.031,.006,.004,.006,'#ff2a1a',{...flat,glow:5})}
 };
 let glass,beam;
 function build(w){
  const G=new T3.Group(),g=new GB();let eye=null;G.name='Gun parts';
  for(const k of on(w)){const e=MAKE[k](g,w,FITS[w]);if(e)eye=e}
  if(!g.p.length)return null;const m=g.mesh(MAT.vc,false);m.frustumCulled=false;G.add(m);
  if(eye){
   const [y,z,r,holo]=eye,q=new GB();glass??=new T3.MeshBasicMaterial({color:'#3f5c6c',transparent:true,opacity:.06,depthWrite:false,side:T3.DoubleSide});
   const pane=new T3.Mesh(holo?new T3.PlaneGeometry(r*2,r*2):new T3.CircleGeometry(r,20),glass);pane.position.set(0,y,z-.015);
   if(holo){ring(q,y,z-.016,.0085,.0004,.0007,'#ff2a1a',{glow:2});for(let i=0;i<4;i++){const a=i*Math.PI/2;q.box(Math.cos(a)*.0098,y+Math.sin(a)*.0098,z-.016,i%2?.0007:.0026,i%2?.0026:.0007,.0004,'#ff2a1a',{glow:2})}}
   q.sph(0,y,z-.016,holo?.0008:.0011,'#ff2a1a',{glow:5});const red=q.mesh(MAT.vc,false);for(const o of[pane,red])o.frustumCulled=false;G.add(pane,red)
  }
  return G
 }
 function dress(q){const k=on(q.w).join();if(q.k===k)return;q.k=k;if(q.m){q.m.removeFromParent();q.m.traverse(o=>o.geometry?.dispose())}q.m=build(q.w);if(q.m)q.to.add(q.m)}
 /* Another copy of a gun that should wear its parts. */
 H.made=(w,to)=>{if(!FITS[w])return;const q={w,to,k:''};looks.push(q);dress(q)};
 function shown(){
  const w=Guns.gun,go=!!w&&has(w,'laser')&&!Arms.sc&&!Rebuild.flight&&Rebuild.mode()==='on foot'&&!(Arms.rl>0&&Arms.rw===w);
  // A reticle of its own: the crosshair would lie over it.
  const red=!!w&&!!Game.ads&&Hero.first&&Arms.ax>.8&&!!H.sight(w);if(red!==shown.red){shown.red=red;$('guns').classList.toggle('reticle',red)}
  if(!go){if(beam)beam.visible=false;return}
  if(!beam){beam=new T3.Mesh(new T3.SphereGeometry(1,8,6),new T3.MeshBasicMaterial({color:'#ff2a1a',fog:false,toneMapped:false}));beam.name='Laser point';W.scene.add(beam)}
  const c=W.cam,d=V3(0,0,-1).applyEuler(c.rotation),o=c.position.clone();if(!Hero.first)o.addScaledVector(d,Hero.back+.4);
  const h=Guns.trace(o,d,70);beam.visible=!!h.what;if(!h.what)return;beam.position.copy(o).addScaledVector(d,h.t-.015);beam.scale.setScalar(.007+h.t*.0016)
 }
 const show=Guns.show;Guns.show=function(dt){show(dt);if(Game.hands)shown()};
 /* ---- the bench: P anywhere, or the counter of a gun shop ---- */
 let box,gun,pic,shop=false;
 const guns=()=>Arms.mine().filter(w=>FITS[w]),selling=()=>shop||typeof Stores!=='undefined'&&Stores.inside?.k==='g'&&!(Stores.inside.fear>0);
 function open(at=false){
  if(box.open||Hero.down||document.querySelector('dialog[open]'))return;
  const l=guns();if(!l.length){Snd.play('bad');return UI.toast('Nothing takes parts','Bows, rockets, flares and flames stay as they are.',2.6)}
  dispatchEvent(new Event('blur'));shop=at;gun=l.includes(Guns.gun)?Guns.gun:l.includes(gun)?gun:l[0];box.showModal();draw();Snd.play('ui');box.querySelector('[aria-selected=true]')?.focus({preventScroll:true})
 }
 function buy(w,k){
  if(owned(w,k)||!ids(w).includes(k)||!Arms.mine().includes(w)||!selling()||!Ride.pay(Hustle.part(PARTS[k].p),PARTS[k].n))return false;
  own(w,k);put(w,k);Ride.store();return true
 }
 function draw(){
  const sell=selling(),esc_=esc,l=guns(),f=box.contains(document.activeElement)?{...document.activeElement.dataset}:null;
  box.querySelector('.money').textContent=sell&&Bank.debit()?Bank.paymentLabel():$n(Ride.cash);
  box.querySelector('nav').innerHTML=l.map(w=>`<button type="button" role="tab" data-gun="${w}" aria-selected="${w===gun}">${Loadout.icon(w)}<span>${esc_(GUN[w].n)}</span><small>${on(w).length||''}</small></button>`).join('');
  const G=GUN[gun],b=Guns.BASE[gun];
  box.querySelector('.about').innerHTML=`<h3>${esc_(G.n)}</h3><p>${G.mag} rounds · ${G.rl.toFixed(1)} s to reload · kick ${Math.round(G.kick/b.kick*100)}% · ${has(gun,'quiet')?'quiet':'loud'}</p>`;
  box.querySelector('.slots').innerHTML=Object.keys(SLOTS).map(s=>{const a=ids(gun).filter(k=>PARTS[k].slot===s);if(!a.length)return'';
   return `<section><h4>${SLOTS[s]}</h4><ul>${a.map(k=>{const q=PARTS[k],own=owned(gun,k),yes=has(gun,k);
    return `<li class="${yes?'on':''}"><div><b>${q.n}</b><small>${q.t}</small></div>${own?`<button type="button" data-do="put" data-k="${k}" aria-pressed="${yes}">${yes?'Take off':'Put on'}</button>`:sell?`<button type="button" class="buy" data-do="buy" data-k="${k}" ${Bank.available()<Hustle.part(q.p)?'disabled':''}>Buy · ${$n(Hustle.part(q.p))}</button>`:`<em>${$n(Hustle.part(q.p))}</em>`}</li>`}).join('')}</ul></section>`}).join('');
  box.querySelector('.foot').textContent=sell?'A part is yours for good, for this gun. Put it on or take it off anywhere with P.':'Gun shops sell parts at the counter. Quests, Shops shows where they are.';
  GunSkin.load(gun);photo();if(f)(box.querySelector(f.gun?`[data-gun="${f.gun}"]`:`[data-k="${f.k}"]`)||box.querySelector('.shut')).focus({preventScroll:true})
 }
 /* A picture of the gun from the side, drawn by the game's own renderer. */
 function photo(){
  const c=box.querySelector('canvas'),w=c.width,h=c.height,g=gun;pic??={scene:new T3.Scene(),cam:new T3.OrthographicCamera(),rt:new T3.WebGLRenderTarget(w,h,{samples:4}),guns:{}};
  if(!pic.lit){pic.lit=1;const a=new T3.DirectionalLight('#fff',3.2),b=new T3.DirectionalLight('#bcd4ff',1.4);a.position.set(-2,3,-1);b.position.set(-2,-.5,2);pic.scene.add(a,b,new T3.HemisphereLight('#fff','#556',2))}
  let m=pic.guns[g];if(!m){m=pic.guns[g]=new T3.Group();if(GunSkin.has(g))m.add(GunSkin.mesh(g));else{const q=new GB();GUNM[g](q);m.add(q.mesh(MAT.vc,false))}pic.scene.add(m);H.made(g,m)}
  for(const k in pic.guns)pic.guns[k].visible=k===g;
  const b=new T3.Box3().setFromObject(m),s=b.getSize(V3()),o=b.getCenter(V3()),k=Math.max(s.z/w,s.y/h)*1.12/2,C=pic.cam;
  Object.assign(C,{left:-w*k,right:w*k,top:h*k,bottom:-h*k,near:.1,far:10});C.position.set(o.x-3,o.y+.55,o.z);C.lookAt(o);C.updateProjectionMatrix();
  const R=W.r,was=R.getRenderTarget(),col=R.getClearColor(new T3.Color()),al=R.getClearAlpha(),sh=R.shadowMap.autoUpdate,px=new Uint8Array(w*h*4);
  R.shadowMap.autoUpdate=false;R.setRenderTarget(pic.rt);R.setClearColor(0,0);R.clear();R.render(pic.scene,C);R.readRenderTargetPixels(pic.rt,0,0,w,h,px);R.setRenderTarget(was);R.setClearColor(col,al);R.shadowMap.autoUpdate=sh;
  const x=c.getContext('2d'),im=x.createImageData(w,h);for(let y=0;y<h;y++)for(let i=0;i<w*4;i++){const v=px[(h-1-y)*w*4+i];im.data[y*w*4+i]=i%4===3?v:255*Math.pow(v/255,1/2.2)}x.putImageData(im,0,0)
 }
 function init(section){
  for(const w in FITS)H.made(w,Game.hands[w]);
  box=document.createElement('dialog');box.id='gun-parts';box.setAttribute('aria-label','Weapon attachments');
  box.innerHTML='<header><h2>Attachments</h2><span class="money"></span><button type="button" class="shut">Close</button></header><div class="bench"><nav role="tablist" aria-label="Your guns"></nav><div class="work"><canvas width="960" height="330" aria-hidden="true"></canvas><div class="about"></div><div class="slots"></div><p class="foot"></p></div></div>';
  document.body.append(box);
  box.onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;if(b.classList.contains('shut'))return box.close();
   if(b.dataset.gun){gun=b.dataset.gun;Guns.equip(gun);Snd.play('ui')}
   else if(b.dataset.do==='buy'){if(buy(gun,b.dataset.k))Snd.play('win')}
   else{put(gun,b.dataset.k,!has(gun,b.dataset.k));Snd.nz(.05,1600,{v:.25});Snd.nz(.05,900,{v:.25,del:.1});Ride.store()}
   draw()
  };
  box.addEventListener('close',()=>{shop=false});
  box.addEventListener('keydown',e=>{if(e.code==='KeyP'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){e.preventDefault();box.close()}e.stopPropagation()});
  addEventListener('keydown',e=>{
   if(e.code!=='KeyP'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel')||UI.open||Rebuild.mode()!=='on foot')return;
   e.preventDefault();open()
  });
  const b=document.createElement('button');b.textContent='Attachments · P';b.onclick=()=>{b.blur();open()};section?.append(b);
  DevUI.add('you',function(){return this.h('Attachments')+this.seg([this.b('Own them all',()=>{for(const w in FITS)for(const k of ids(w))own(w,k);open()}),this.b('None',()=>{Game.save.gunparts={};refit()})])});
  fit()
 }
 return {PARTS,SLOTS,FITS,clean,fit,refit,own,put,buy,has,owned,on,init,open,line,span}
})();
