/* dev-rebuild.js: the original game's dev mode on the 1:1 map. The side panel,
   its search and its buttons are js/devmenu.js; this file replaces what they
   act on, because the old world, missions and cars don't exist here.
   ` or F2 turns it on and off, T opens the panel, I shows details, U hides it.
   F (freecam) is in Rebuild and only flies while this is on. R or B (report) is Report's.
   Other systems add a section with DevUI.add('you', () => html). */
'use strict';
(()=>{
 const P=Game.P,T=T3,view=()=>Rebuild.flight||P,typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&e.target.type!=='range',dialog=()=>document.querySelector('dialog[open]');
 const KIND={EXPY:['highway','#ff9a2a'],RAMP:['ramp','#ff9a2a']},CARD=['N','NE','E','SE','S','SW','W','NW'];
 const title=s=>s.toLowerCase().replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
 const lineNames=l=>l.map(v=>v==='L'?'the El':v).join(', ');

 /* ---- streets near a point, from the same graph the map uses ---- */
 const CELL=128;let grid;
 function streets(){
  if(grid)return grid;grid=new Map();
  for(const [,name,,,,kind,p] of Geography.graph.street)for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/CELL)),row=[name,kind,a,b];let was;
   for(let k=0;k<=n;k++){const id=tkey(Math.floor((a[0]+(b[0]-a[0])*k/n)/CELL),Math.floor((a[1]+(b[1]-a[1])*k/n)/CELL));if(id===was)continue;was=id;const l=grid.get(id);if(!l)grid.set(id,[row]);else if(l.at(-1)!==row)l.push(row)}
  }
  return grid
 }
 function* around(x,z,r){const g=streets(),i=Math.floor(x/CELL),j=Math.floor(z/CELL),n=Math.ceil(r/CELL);for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++)yield*g.get(tkey(a,b))||[]}
 function road(x,z){
  let d=80,best=null;
  for(const [name,kind,a,b] of around(x,z,80)){const u=b[0]-a[0],v=b[1]-a[1],t=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)),q=Math.hypot(a[0]+u*t-x,a[1]+v*t-z);if(q<d){d=q;best={n:name?title(name):KIND[kind]?.[0]||'unnamed street',k:KIND[kind]?.[0]||'street',d:q}}}
  if(best)return best;const o=OuterMap.street(x,z);return o&&o[0]<80?{n:o[1],k:'street',d:o[0]}:null
 }
 const town=(x,z)=>Suburbs.covers(Math.floor(x/128),Math.floor(z/128))&&OuterMap.ready?OuterMap.town(x,z):hoodAt(x,z).n;

 Object.assign(Dev,{
  sp:22,rate:1,past:[],layers:{},
  load(){if(this.data)return;try{this.data=JSON.parse(localStorage.getItem(DEVKEY))}catch(e){}this.data={r:[],pins:[],...this.data}},
  toggle(){
   if(!this.on){
    if(Rebuild.loading||Game.mode!=='street')return;
    this.load();OuterMap.load();if(typeof OuterLandmarks!=='undefined')OuterLandmarks.load();this.snap=JSON.stringify(Game.save);this.sky={day:W.day,dayRate:W.dayRate,weather:W.weather};this.folk=[typeof Crowd!=='undefined'&&Crowd.amount,typeof Police!=='undefined'&&Police.on,typeof Trouble!=='undefined'&&Trouble.on];this.was=Game.noSave;Game.noSave=1;
    this.on=1;this.rate=1;this.sp=22;this.god=1;this.past=[];this.hid=this.clean=0;this.home=this.here('Where you turned it on');this.lock=null;Hero.god=1;
    this.panel(true);UI.toast('Dev mode on','T opens the menu: places, trains, time, weather. F flies, U hides all this.',5)
   }else{
    DevUI.off();this.rate=1;this.full=0;this.outline(0);this.boxes(0);for(const k in this.layers)this.layer(k,1);
    Hero.god=0;for(const k in Hero.boost)delete Hero.boost[k];
    if(!this.data.keep){for(const k in Game.save)delete Game.save[k];const s=JSON.parse(this.snap);Object.assign(Game.save,s);if(!Game.arms()[Game.wpn])Game.wpn=0;UI.health(Game.save.hp,Hero.stat('health'));Hero.dress(s.look);Object.assign(W,this.sky);this.crew();if(typeof Guns!=='undefined'){GunParts.refit();UI.weapons()}}
    Game.noSave=this.was;this.on=0;this.hid=this.clean=0;this.panel(false);if(Rebuild.flight&&!Film.on)this.setFly(0);
    UI.toast('Dev mode off',this.data.keep?'You stay right here, and what you changed stays as it is.':'You stay right here. Everything else is back to how it was.',3.5)
   }
   Rebuild.controls()
  },
  // The crowd and the police as they were. Whoever dev mode sent goes too.
  crew(){
   const [n,p,t]=this.folk;if(typeof Crowd!=='undefined'&&Crowd.amount!==n)Crowd.amount=n;
   if(typeof Police!=='undefined'){Police.clear();if(Police.on!==p)Police.on=p}
   if(typeof Heavy!=='undefined')Heavy.clear();if(typeof Trouble!=='undefined'){Trouble.clear();Trouble.on=t}if(typeof Events!=='undefined')Events.clear()
  },
  // Standing still at P.y, but a platform deep down is only found again with its height.
  here(n){const v=view();return {n,x:v.x,y:Rebuild.flight?undefined:Hero.floor,z:v.z,a:v.yaw}},
  mark(){if(Hero.riding())return;this.past.push(this.here('Last spot'));if(this.past.length>20)this.past.shift()},
  near:(x,z)=>({r:road(x,z),h:town(x,z)}),
  hide(v,clean){this.hid=v?1:0;this.clean=v&&clean?1:0;if(v&&DevUI.on)DevUI.close();this.panel(true);if(v&&!clean)UI.toast('Dev mode hidden','It’s still on. U brings it back.',2.5)},
  setFly(v){if(!!Rebuild.flight!==!!v)return Rebuild.toggleFlight()},
  where(){
   const v=view(),[la,lo]=CityScale.inverse(v.x,v.z),g=Rebuild.surface(v.x,v.z);let st=null,sd=400;
   for(const s of CityMap.stations){const d=Math.hypot(s.x-v.x,s.z-v.z);if(d<sd){sd=d;st=s}}
   return {la,lo,x:v.x,y:v.y,z:v.z,g,hd:((-v.yaw*180/Math.PI)%360+360)%360,pt:v.pitch*180/Math.PI,r:road(v.x,v.z),h:town(v.x,v.z),st,sd}
  },
  text(w=this.where()){
   const up=w.y-w.g,l=[`${w.la.toFixed(5)}, ${w.lo.toFixed(5)}`,`x ${w.x.toFixed(1)}  z ${w.z.toFixed(1)}  y ${w.y.toFixed(1)} (${Math.abs(up).toFixed(1)} m ${up<-.05?'below':'above'} the street)`,`looking ${CARD[Math.round(w.hd/45)%8]} ${w.hd|0}°, tilt ${w.pt|0}°, tile ${Math.floor(w.x/128)}, ${Math.floor(w.z/128)}`,w.r?`${w.r.n}, ${w.r.k}, ${w.r.d.toFixed(0)} m from its centre`:'no street close by'];
   l.push(w.h+(w.st?`, ${w.sd.toFixed(0)} m from ${w.st.name} (${lineNames(w.st.lines)})`:''));return l
  },
  panel(v){
   let e=$('dev');
   if(!e){
    e=document.createElement('div');e.id='dev';e.innerHTML='<div id="devt"></div><div id="devb"></div>';document.body.append(e);
    for(const [k,l,f] of [['t','Menu',()=>DevUI.toggle()],['f','Fly',()=>this.setFly(!Rebuild.flight)],['r','Report',()=>Report.open()],['i','Details',()=>this.details()],['u','Hide',()=>this.hide(1)],['`','Leave',()=>this.toggle()]]){
     const b=document.createElement('button');b.dataset.k=k;b.innerHTML=`${l} <kbd>${(k==='r'&&typeof Guns!=='undefined'?'b':k).toUpperCase()}</kbd>`;b.onclick=()=>{b.blur();f()};$('devb').append(b)
    }
    const c=document.createElement('button');c.id='devh';c.textContent='Dev';c.onclick=()=>{c.blur();this.hide(0)};document.body.append(c)
   }
   const see=v&&!this.hid,B=document.body.classList;e.style.display=see?'block':'none';B.toggle('devon',!!see);B.toggle('devhid',!!(v&&this.hid));B.toggle('devclean',!!(v&&this.clean));if(see)this.draw(1)
  },
  details(){this.data.full=!this.data.full;this.store();this.draw(1)},
  fps:0,
  draw(f){
   const n=performance.now();if(this.hid||!f&&n-(this.dt||0)<250)return;this.dt=n;
   const w=this.where(),full=this.data.full;
   $('devt').innerHTML=(full?this.text(w).map(esc).join('<br>'):`<b>${esc(w.r&&w.r.d<40?w.r.n:w.h)}</b>  ${w.la.toFixed(5)}, ${w.lo.toFixed(5)}`)+`<br>${this.fps?this.fps.toFixed(0)+' fps  ·  ':''}${Rebuild.flight?`flying ${this.sp.toFixed(0)} m/s (wheel), E up, Q down, Shift faster`:'F to fly'}  ·  ${DevUI.clock()}${this.rate!==1?`  ·  speed ×${this.rate}`:''}`;
   $('dev').querySelector('[data-k=f]').classList.toggle('on',!!Rebuild.flight);$('dev').querySelector('[data-k=i]').classList.toggle('on',!!full)
  },
  // Every frame, after the picture is drawn.
  tick(){
   if(!this.on)return;const n=performance.now(),f=1000/Math.max(1,n-(this.at||n-16));this.at=n;this.fps=lerp(this.fps||f,f,.06);
   DevUI.step();this.draw();if(this.full&&Guns.gun)Game.save.mag[Guns.gun]=GUN[Guns.gun].mag;const v=view(),far=(o,d)=>o&&Math.hypot(v.x-o.at.x,v.z-o.at.z)>d;
   if(far(this.ov,150))this.outline(1);if(far(this.bx,12)||this.bx&&performance.now()-this.bx.t>1500)this.boxes(1)
  },
  /* ---- things drawn over the world ---- */
  lines(pos,col,o){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));const m=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,depthTest:false,transparent:true,opacity:.85,fog:false}));m.name='Dev lines';m.frustumCulled=false;m.renderOrder=9;W.scene.add(m);const v=view();return {m,at:{x:v.x,z:v.z},t:performance.now(),...o}},
  drop(o){if(o){W.scene.remove(o.m);o.m.geometry.dispose();o.m.material.dispose()}},
  /* White: the city's street centre lines, laid on the ground. Orange: highways,
     blue: other bridges, both at the height of their deck. */
  outline(on){
   this.drop(this.ov);this.ov=null;if(!on)return;const v=view(),A=[],K=[],R=420,add=(a,b,c)=>{A.push(...a,...b);K.push(c.r,c.g,c.b,c.r,c.g,c.b)},ink=['#ffffff','#ff9a2a','#4aa8ff'].map(c=>new T.Color(c)),done=new Set();
   for(const row of around(v.x,v.z,R)){
    const [,kind,a,b]=row;if(KIND[kind]||done.has(row))continue;done.add(row);const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8));let was;
    for(let k=0;k<=n;k++){const x=lerp(a[0],b[0],k/n),z=lerp(a[1],b[1],k/n),p=[x,Rebuild.surface(x,z)+.25,z];if(was&&Math.hypot(x-v.x,z-v.z)<R)add(was,p,ink[0]);was=p}
   }
   for(const [k,t] of Rebuild.tiles)for(const w of Survey.data.tiles[k]?.transit?.way||[]){const hw=/^(motorway|trunk)/.test(w[5]||''),up=q=>[q[0],q[1]+.25,q[2]];if((hw||w[7]!=='fill')&&w[0].length>2)add(up(w[0]),up(w[1]),ink[hw?1:2])}
   this.ov=this.lines(A,K)
  },
  /* What stops the player. Green is something they can step onto. */
  boxes(on){
   this.drop(this.bx);this.bx=null;if(!on)return;const v=view(),A=[],K=[],seen=new Set(),R=48,i=Math.floor(v.x/CC),j=Math.floor(v.z/CC),n=Math.ceil(R/CC),red=new T.Color('#ff5a4a'),green=new T.Color('#5cff8a'),foot=Rebuild.flight?Rebuild.surface(v.x,v.z):Hero.floor;
   for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++)for(const o of COL.get(ckey(a,b))||[]){
    if(seen.has(o))continue;seen.add(o);const y0=Math.max(o.y0,foot-6),y1=Math.min(o.y1,foot+14);if(y1<=foot-.1||y0>foot+2.4)continue;const c=o.y1<foot+.5?green:red,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,w])=>[o.x+u*o.w*o.c+w*o.d*o.s,o.z-u*o.w*o.s+w*o.d*o.c]);
    for(let e=0;e<4;e++){const [x,z]=q[e],[X,Z]=q[(e+1)%4];for(const s of [[x,y0,z,X,y0,Z],[x,y1,z,X,y1,Z],[x,y0,z,x,y1,z]]){A.push(...s);K.push(c.r,c.g,c.b,c.r,c.g,c.b)}}
   }
   this.bx=this.lines(A,K)
  },
  layer(k,on){this.layers[k]=on;for(const g of W.scene.children)if(g.name===k)g.visible=!!on},
  go(p){return Rebuild.go(p)},
  reports(){DevUI.open('rep')}
 });

 Object.assign(DevUI,{
  TABS:[['go','Go to'],['you','You'],['trains','Trains'],['sky','World'],['rep','Reports']],kind:'All',
  add(tab,f){const g=this[tab];this[tab]=function(){return g.call(this)+f.call(this)}},
  open(t){if(!Dev.on)return;if(Dev.hid)Dev.hide(0);if(t)this.tab=t;this.on=1;Inp.free=1;if(document.pointerLockElement)document.exitPointerLock();document.body.classList.add('devui');this.el().style.display='flex';this.draw();if(this.tab==='rep')this.fetch()},
  close(){if(!this.on)return;this.on=0;Inp.free=0;document.body.classList.remove('devui');const e=$('devp');if(e){e.style.display='none';$('dev-search').value=''}document.activeElement?.blur?.();if(Dev.on)Rebuild.grab()},
  step(){Inp.free=this.on?1:0},
  off(){this.close();Inp.free=0},
  busy(){if(Rebuild.loading){UI.toast('One second','Still loading the last place.',1.6);return true}return false},
  foot(){return `<div class="lv"><span>When I leave</span>${this.b('Undo changes',()=>{Dev.data.keep=0;Dev.store()},!Dev.data.keep)}${this.b('Keep them',()=>{Dev.data.keep=1;Dev.store()},Dev.data.keep)}</div>`+this.b('Report this spot',()=>{this.close();Report.open()})+this.b('Leave dev mode, stay here',()=>Dev.toggle(),0,'g')},

  /* ---- every place: c category, n name, s note, x z, a direction, y height, more buttons ---- */
  places(){
   const now=OuterMap.towns.length+'/'+(typeof OuterLandmarks==='undefined'?0:OuterLandmarks.list.length);if(this.pl&&this.plOf===now)return this.pl;this.plOf=now;
   const A=[],built=(x,z)=>{const id=Math.floor(x/1024)+'_'+Math.floor(z/1024);return Geography.available.has(id)||Suburbs.has(id)};
   const add=(c,n,s,x,z,o={})=>{if(built(x,z))A.push({c,n,s,x,z,...o,f:(n+' '+s).toLowerCase()})};
   // A start high in the air is a view, not a place to stand.
   for(const s of Rebuild.starts){if(s[5]>100)continue;const c=LAND.has(s[0])||/^(El|Broad St Line|PATCO|Regional Rail|Trolley) ·/.test(s[0])?null:/^Homes/.test(s[0])?'Homes':/^(Shops|Strip mall|Old mill|Apartment)/.test(s[0])?'Shops and blocks':/^(Port|Pier|Chemical|Parking)/.test(s[0])?'Work':/^Park ·/.test(s[0])?'Parks':'Spots';if(c)add(c,s[0].replace(/^(Homes|Port|Park) · /,''),'',s[1],s[2],{start:s})}
   if(typeof Airport!=='undefined')for(const s of Object.values(Airport.STARTS))add('Work',s[0],'',s[1],s[2],{start:s});
   for(const s of DEVSPOTS){const [x,z]=geoXZ(s[1],s[2]);if(!A.some(p=>p.n===s[0]))add('Spots',s[0],'From the original game',x,z)}
   if(typeof OuterLandmarks!=='undefined')for(const l of OuterLandmarks.list)add('Landmarks',l.name||l.model,'Past the city line',l.x,l.z,{street:1,look:l});
   for(const s of Rebuild.starts)if(LAND.has(s[0]))add('Landmarks',s[0],'',s[1],s[2],{start:s});
   for(const h of HOODS)if(!Suburbs.covers(Math.floor(h.x/128),Math.floor(h.z/128)))add('Neighborhoods',h.n,'',h.x,h.z,{street:1});
   for(const t of OuterMap.towns)add('Towns',t.name,'',t.x,t.z,{street:1});
   for(const s of CityMap.stations)add('Stations',s.name,lineNames(s.lines),s.x,s.z,{street:1,more:[['Platform',()=>this.platform(s)]]});
   for(const s of CityMap.stops)add('Trolley stops',s.name,lineNames(s.lines),s.x,s.z);
   for(const [x,z,n,l] of BusStops.ready?BusStops.all():[])add('Bus stops',n,l.join(', '),x,z);
   for(const s of BikeShare.ready?BikeShare.list:[])add('Indego stations',s.name,'Bike share',s.x,s.z);
   const long=new Map(),len=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l};
   for(const [,name,,,,kind,p] of Geography.graph.street){if(!name||kind==='RAMP')continue;let q=long.get(name);if(!q)long.set(name,q={l:0,rows:[],kind});q.rows.push(p);q.l+=len(p)}
   // The middle one of a street's pieces, facing along it.
   for(const [n,q] of [...long].sort((a,b)=>a[0]<b[0]?-1:1)){const p=q.rows[q.rows.length>>1],i=Math.max(1,p.length>>1),a=p[i-1],b=p[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;add('Streets',title(n),(q.kind==='EXPY'?'Highway, ':'')+hoodAt(x,z).n,x,z,{a:Math.atan2(a[0]-b[0],a[1]-b[1])})}
   return this.pl=A
  },
  async jump(p){
   if(p.start&&!Rebuild.flight){await Rebuild.start(-1,p.start);return true}
   const ok=await Dev.go(p);if(ok&&p.look&&!Rebuild.flight)P.yaw=Math.atan2(P.x-p.look.x,P.z-p.look.z);return ok
  },
  async to(p,quiet){
   if(this.busy())return;Dev.mark();
   try{if(await this.jump(p)){if(!quiet)UI.toast(p.n,p.s||'',2)}else UI.toast('Nowhere to stand there',p.n,2.5)}catch(e){console.error(e);UI.toast('That place didn’t load',e.message,3)}
   if(this.on)this.draw()
  },
  async platform(s){if(this.busy())return;Dev.mark();if(Rebuild.flight)await Dev.setFly(0);await Rebuild.start(-1,CityMap.platform(s));UI.toast(s.name,lineNames(s.lines),2)},
  pins(){return (Dev.data.pins||[]).map(p=>({...p,c:'Saved',f:(p.n+' '+p.s).toLowerCase(),more:[['Delete',()=>{Dev.data.pins=Dev.data.pins.filter(q=>q!==p);Dev.store()}]]}))},
  pin(){
   if(Hero.riding()){UI.toast('Not on board','It won’t be here when you come back.',2);return}
   const w=Dev.where(),h=Dev.here();h.n=w.r&&w.r.d<40?w.r.n:w.h;h.s=`${w.h} · ${w.la.toFixed(4)}, ${w.lo.toFixed(4)}`;(Dev.data.pins??=[]).unshift(h);this.q='';this.cat='Saved';
   const ok=Dev.store();UI.toast(ok?'Spot saved':'Out of room',ok?'Find it under Saved.':'Delete some saved spots first.',2)
  },

  /* ---- you ---- */
  you(){
   const S=Game.save,B=Hero.boost,sw=(k,v)=>{if(B[k]===v)delete B[k];else B[k]=v;if(k==='walk')B.platform===v?delete B.platform:B.platform=v};
   return this.h('Always on')+this.seg([this.b('No damage',()=>{Hero.god=Hero.god?0:1},Hero.god),this.b('Fast feet',()=>sw('walk',3),B.walk),this.b('High jump',()=>sw('jump',2.2),B.jump),this.b(Rebuild.flight?'Stop flying':'Fly',()=>{if(!this.busy())Promise.resolve(Dev.setFly(!Rebuild.flight)).then(()=>this.on&&this.draw())},!!Rebuild.flight)])
    +this.h('Health',`${Math.round(S.hp)} of ${Math.round(Hero.stat('health'))}`)+this.seg([this.b('Full health',()=>Hero.heal()),this.b('Lose 25',()=>this.hit(25)),this.b('Knock me out',()=>this.hit(1e3))])
    +this.h('View')+this.seg([this.b('Third person',()=>{Hero.view();Rebuild.controls()},S.chase)])
    +this.h('Outfit')+this.seg(LOOKS.map((l,i)=>this.b(l.n,()=>{Hero.dress(i)},S.look===i)))
  },
  hit(n){if(Rebuild.flight){UI.toast('Land first','You can’t get hurt while flying.',2);return}const g=Hero.god;Hero.god=0;Hero.hurt(n);Hero.god=g},

  /* ---- trains ---- */
  trains(){
   const l=[['El','Frankford and 69th St'],...Trains.plans.map(q=>[q.id,q.sv.to.join(' and ')])],bus=Buses.ride?.b.R.id,on=Trains.ride?.q.id||(Metro.ride?'El':bus?'route '+bus:''),due=Dev.due();
   return this.h('Timetable',due===null?'':on?'riding '+on:'at a stop')+this.seg([this.b(on?'Skip to the next stop':'Skip to the next train or bus',()=>this.skip())])
    +`<p>${on||due!==null?'Moves the clock of all trains and buses forward together.':'Works on a platform, at a bus stop or on board.'}</p>`
    +this.h('Get on board')+l.map(([id,s])=>`<div class="r m ${on===id?'got':''}"><span>${esc(id)}<em>${esc(s)}</em></span>${this.b('Ride',()=>this.ride(id),on===id,'g')}</div>`).join('')
    +this.h('Buses',Buses.live.length+' near you')+Buses.lines().map(q=>`<div class="r m ${bus===q.id?'got':''}"><span>${esc(q.label)}<em>${esc([...new Set(q.to)].join(' and '))}</em></span>${this.b('Ride',()=>this.bus(q.id),bus===q.id,'g')}</div>`).join('')
  },
  skip(){
   const d=Dev.due();if(d===null){UI.toast('Not at a station','Go to a platform or a bus stop first.',2.5);return}
   if(d<4&&!Hero.riding()){UI.toast('It’s here or about to be','',2);return}
   const t=Hero.riding()?d+.5:d-3;Trains.advance(t);Metro.advance(t);Buses.skip(t);UI.toast('Skipped '+(t<60?Math.round(t)+' seconds':(t/60).toFixed(1)+' minutes'),'',2)
  },
  async ride(id){
   if(this.busy())return;const el=id==='El',p=el?Metro.pick():Trains.pick(id);if(!p){UI.toast('No train is running there now','',2);return}
   Dev.mark();if(Rebuild.flight)await Dev.setFly(0);
   const ok=await Rebuild.aboard(p,()=>el?Metro.aboard(p.k):Trains.aboard(id,p.k));UI.toast(ok?id:'That train is gone',ok?'Walk out at any stop.':'Try again.',2.5);if(this.on)this.draw()
  },

  async bus(id){
   if(this.busy())return;const p=Buses.pick(id);if(!p){UI.toast('No bus on this route now','Try another time of day.',2.5);return}
   Dev.mark();if(Rebuild.flight)await Dev.setFly(0);
   const ok=await Rebuild.aboard(p,()=>Buses.aboard(p));UI.toast(ok?'Route '+Buses.lines().find(q=>q.id===id).label:'That bus is gone',ok?'E rings for the next stop.':'Try again.',2.5);if(this.on)this.draw()
  },

  /* ---- the world ---- */
  sky(){
   const set=(d,l)=>this.b(l,()=>{W.day=d}),run=(r,l)=>this.b(l,()=>{W.dayRate=r},W.dayRate===r),lay=(k,l)=>this.b(l,()=>Dev.layer(k,Dev.layers[k]===0?1:0),Dev.layers[k]!==0);
   return this.h('Time of day')+`<label><input type="range" id="dd" aria-label="Time of day" min="0" max="1" step=".005" value="${W.day}"><b id="dn">${this.clock()}</b></label>`+this.seg([set(.27,'Dawn'),set(.5,'Noon'),set(.7,'Golden hour'),set(.8,'Dusk'),set(.98,'Midnight')])
    +this.h('Clock')+this.seg([run(0,'Hold it'),run(1/900,'15 minute day'),run(1/86400,'Real time')])
    +this.h('Weather')+this.seg(['clear','rain','snow'].map(w=>this.b(w[0].toUpperCase()+w.slice(1),()=>{W.weather=w},W.weather===w)))
    +this.h('Show')+this.seg([lay('Plants','Trees up close'),lay('Street details','Signals, signs and lights'),lay('Trains','Trains'),lay('Buses','Buses'),this.b('Street outlines',()=>Dev.outline(!Dev.ov),!!Dev.ov),this.b('Walls that stop you',()=>Dev.boxes(!Dev.bx),!!Dev.bx)])
    +this.h('Game speed')+this.seg([[.02,'Nearly frozen'],[.25,'Slow'],[.5,'Half'],[1,'Normal'],[2,'Double'],[10,'Trains and sky ×10']].map(([r,l])=>this.b(l,()=>{Dev.rate=r},Dev.rate===r)))
    +this.h('Screen')+this.seg([this.b('Hide dev mode (U)',()=>Dev.hide(1)),this.b('Hide everything, for pictures',()=>Dev.hide(1,1)),this.b('Position details (I)',()=>Dev.details(),Dev.data.full)])
  },

  /* ---- reports, read back from the folder play.py saves them in ---- */
  got:null,
  async fetch(){try{const r=await fetch('/reports');if(!r.ok)throw 0;this.got=await r.json()}catch(e){this.got=false}if(this.on&&(this.key==='rep'||this.key==='search'))this.draw()},
  rep(){
   const G=this.got;
   return this.seg([this.b(typeof Guns==='undefined'?'Report this spot (R)':'Report this spot (B)',()=>{this.close();Report.open()}),this.b('Load the list again',()=>{this.fetch()}),this.b('Copy a link to this view',()=>this.link())])
    +(G===null?'<p>Open this tab to load the reports.</p>':!G?'<p>The saved reports can’t be read here. Start the game with play.py to see them.</p>':G.length?G.map(r=>`<div class="r m"><span>${esc(r.id)} ${esc(r.note||'No note')}<em>${esc([r.street&&title(r.street),(r.saved||'').slice(0,16).replace('T',' ')].filter(Boolean).join(' · '))}</em></span>${this.b('Picture',()=>{this.pic=this.pic===r.id?0:r.id},this.pic===r.id)}${this.b('Go',()=>this.see(r),0,'g')}</div>${this.pic===r.id?`<img src="/reports/${esc(r.id)}.jpg" alt="Picture of report ${esc(r.id)}">`:''}`).join(''):'<p>Nothing reported yet.</p>')
  },
  async see(r){
   if(this.busy())return;const c=r.camera,[x,y,z]=String(c?.position).split(',').map(Number);if(![x,y,z,c.yaw,c.pitch].every(Number.isFinite)){UI.toast('This report has no position','',2);return}
   Dev.mark();const k=Math.cos(c.pitch);await Rebuild.eye([x,y,z],[x-Math.sin(c.yaw)*k*9,y+Math.sin(c.pitch)*9,z-Math.cos(c.yaw)*k*9]);UI.toast('Report '+r.id,r.note||'',3);if(this.on)this.draw()
  },
  link(){
   const c=W.cam.getWorldPosition(new T.Vector3()),e=new T.Euler().setFromRotationMatrix(W.cam.matrixWorld,'YXZ'),u=new URL(location.pathname,location.origin);u.search='?cam='+[c.x,c.y,c.z].map(v=>v.toFixed(2)).concat(e.y.toFixed(3),e.x.toFixed(3)).join(',');
   navigator.clipboard?.writeText(u.href).then(()=>UI.toast('Link copied','It opens the game with this same view.',2.5),()=>UI.toast('Couldn’t copy',u.href,8))
  }
 });
 const LAND=new Set(['City Hall','One Liberty','Art Museum','Comcast Center','Comcast Technology Center','BNY Mellon Center','Two Liberty Place','PSFS Building','Independence Hall','Christ Church','Cira Centre']);
 Dev.due=()=>{const m=Metro.on||Metro.ride?Metro.due():null;return m??Trains.due()??Buses.due()};
 Dev.menu=()=>DevUI.toggle();

 // The guns (js/guns.js). The player owns all of them, with spare rounds that never run out.
 DevUI.add('you',function(){return typeof Guns==='undefined'?'':this.h('Weapons',Guns.gun?GUN[Guns.gun].n:'empty hands')+this.seg([this.b('Never reload',()=>{Dev.full=!Dev.full},Dev.full),this.b(Guns.marks.length?'Clear the targets':'Practice targets',()=>{if(Rebuild.mode()==='on foot')Guns.targets();else UI.toast('Land first','Targets go up around you.',2)}),this.b('Empty hands',()=>Guns.equip('hands'),!Guns.gun)])+this.seg(Object.keys(GUN).map(k=>this.b(esc(GUN[k].n),()=>{if(!Game.save.items[k])Guns.give(k);Guns.equip(k)},Guns.gun===k)))});

 // The people on the streets (js/crowd.js), the police (js/police.js) and those who mean harm. What isn't loaded shows no buttons.
 const land=()=>{if(Rebuild.mode()==='on foot'||typeof Driver!=='undefined'&&Driver.on)return true;UI.toast('Land first','They come to where you stand.',2);return false};
 DevUI.add('sky',function(){
  if(typeof Crowd==='undefined')return '';const n=Crowd.a.length+(typeof Riders!=='undefined'?Riders.a.length:0);
  return this.h('People',n===1?'1 person nearby':n+' people nearby')+this.seg([[0,'None'],[.35,'Few'],[1,'Normal'],[2.5,'Packed']].map(([v,l])=>this.b(l,()=>{Crowd.amount=v},Crowd.amount===v)))
 });
 DevUI.add('sky',function(){
  if(typeof Traffic==='undefined')return '';const n=Traffic.a.length;
  return this.h('Car traffic',n+' cars nearby')+this.seg([[0,'None'],[.4,'Light'],[1,'Real'],[2,'Double']].map(([v,l])=>this.b(l,()=>{Traffic.amount=v},Traffic.amount===v)))
 });
 DevUI.add('sky',function(){
  if(typeof StreetParking==='undefined')return '';
  return this.h('Parked cars',StreetParking.list.length+' at the kerb nearby')+this.seg([[0,'None'],[.5,'Half'],[1,'Normal']].map(([v,l])=>this.b(l,()=>{StreetParking.amount=v},StreetParking.amount===v)))
 });
 DevUI.add('sky',function(){
  if(typeof Police==='undefined')return '';const c=Police.cars.length,m=Police.men.length;
  const heat=k=>{if(k&&!land())return;if(k)Police.on=true;Police.set(k)};
  return this.h('Police',!Police.on?'off':Police.n||c||m?`${Police.n} of 5, ${c} car${c===1?'':'s'}, ${m} officer${m===1?'':'s'}`:'not looking for you')
   +this.seg([0,1,2,3,4,5].map(k=>this.b(k?'Wanted '+k:'Not wanted',()=>heat(k),Police.n===k)))
   +this.seg([this.b('Police on',()=>{Police.on=!Police.on},Police.on),
    // A car needs somebody to look for, so without a wanted level this gives one.
    this.b('Send a patrol car',()=>{if(!land())return;if(!Police.n)heat(1);else if(!Police.spawn())UI.toast('No street for it here','Try again, or stand closer to a road.',2.5)}),this.b('Clear the police',()=>Police.clear())])
 });
 DevUI.add('sky',function(){
  const T=typeof Trouble==='undefined'?null:Trouble,H=typeof Heavy==='undefined'?null:Heavy;if(!T&&!H)return '';const go=f=>()=>{if(land())f()};
  return this.h('Trouble')+this.seg([...(T?[this.b('Somebody with a knife',go(()=>T.knife())),this.b('Knife attack on the crowd',go(()=>T.knife(true))),this.b('Shooter',go(()=>T.shooter())),this.b('Pickpocket',go(()=>T.pickpocket())),this.b('Trouble by itself',()=>{T.on=!T.on},T.on)]:[]),
   ...(H?[this.b('Police helicopter',go(()=>H.call('heli'))),this.b('Police tank',go(()=>H.call('tank')))]:[]),this.b('Clear the trouble',()=>{T?.clear();H?.clear()})])
 });

 DevUI.add('sky',function(){
  if(typeof Events==='undefined')return '';const E=Events,go=f=>()=>{if(land())f()},b=(n,f)=>this.b(n,go(f));
  return this.h('Random events')
   +this.seg(Object.entries(E.Neighbors.KIND).map(([k,d])=>b(d.n,()=>E.Neighbors.spawn(k,true))))
   +this.seg(Object.entries(E.Marks.KIND).map(([k,d])=>b(d.n,()=>E.Marks.spawn(k,true))))
   +this.seg([...Object.entries(E.Scenes.CRIMES).map(([k,d])=>b(d.n,()=>E.Scenes.spawn('crime',k,true))),b('Harassment',()=>E.Scenes.spawn('hate',undefined,true))])
   +this.seg([b('House party',()=>Parties.start('house',true)),b('Warehouse rave',()=>Parties.start('rave',true)),b('Car meet',()=>Meets.start(true)),b('Ambush',()=>E.Ambush.street()),this.b('Train fight',()=>{if(!E.Ambush.train())UI.toast('Get on a train first','',2)}),this.b('Every walker a daredevil',()=>{E.Fuss.chance=E.Fuss.chance>.5?.01:1},E.Fuss.chance>.5)])
   +this.seg([...Object.entries(Disasters.types).map(([k,d])=>b(d.name,()=>Disasters.start(k))),this.b('Clear all events',()=>E.clear())])
 });

 /* ---- keys. First in line, so a key for the panel doesn't also hand the mouse to the city ---- */
 addEventListener('keydown',e=>{
  if(Game.mode!=='street'||e.metaKey||e.ctrlKey||e.altKey||dialog())return;
  const own=f=>{e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)f()};
  if(e.code==='Backquote'||e.code==='F2')return own(()=>Dev.toggle());
  if(!Dev.on||typing(e))return;
  if(e.code==='KeyU')return own(()=>Dev.hide(!Dev.hid));
  if(e.code==='KeyT')return own(()=>DevUI.toggle());
  if(e.code==='Escape'&&DevUI.on)return own(()=>DevUI.close());
  if(e.code==='KeyI'&&!Dev.hid)return own(()=>Dev.details())
 },true);
 // The wheel sets how fast the camera flies.
 addEventListener('wheel',e=>{if(Dev.on&&Rebuild.flight&&!dialog()&&!e.target.closest?.('#devp'))Dev.sp=clamp(Dev.sp*Math.pow(1.18,-clamp(e.deltaY/60,-2,2)),1,600)},{passive:true});
 const el=DevUI.el;DevUI.el=function(){
  const old=$('devp'),e=el.call(this);if(old)return e;
  // Letters typed into a box must not walk the player, and a clicked button must not keep the space bar.
  e.addEventListener('keydown',v=>{if(typing(v))v.stopPropagation()});
  e.addEventListener('click',v=>{const b=v.target.closest('button');if(!b)return;if(v.detail)document.activeElement?.blur?.();if(b.dataset.t==='rep')this.fetch()});
  return e
 }
})();
