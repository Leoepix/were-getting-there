/* sights-city.js: four things the first game's camera looked for that this city didn't have yet.

   ship      Battleship New Jersey, on her real outline in the Delaware. She takes the place of the
             plain grey block the building survey has there (OuterLandmarks.place)
   love      the Love Letter murals: the first game's own designs (they aren't copies of the real
             ones) on real side walls that face the El. Found by measuring walls near the track
   balloon   over the zoo, where the first game has it
   grove     trees in fall color by the M at Roberts Road
   dome      the glass dome on the aquarium

   What the camera knows about them is in SIGHT in phone-city.js. All but the ship are built when
   you come near and taken away again. See docs/collectibles.md. */
'use strict';
const SightsCity=(()=>{
 const P=Game.P,T=T3;
 /* ---- the ship. Her outline from the building survey, bow to the north ---- */
 const HULL=[[2565.7,1319.3],[2570.3,1342.9],[2573.7,1365.8],[2577,1393.5],[2581,1414.1],[2601.2,1489.3],[2609.4,1513.5],[2619,1536.4],[2633.5,1561.4],[2639.9,1565.5],[2646.7,1563.3],[2648.4,1557.1],[2646.3,1530.4],[2642.8,1507.8],[2636,1482.6],[2612.6,1405.6],[2604.1,1386.1],[2582.1,1340.1],[2569.8,1307.9],[2567,1305.9],[2564.3,1309.1]];
 const SHIP=[2603.3,1435.2],AX=[-.2841,-.9588];
 const moor=()=>{
  const X=HULL.map(p=>p[0]),Z=HULL.map(p=>p[1]),o={fid:'ship',model:'battleship',h:8,rings:[HULL],f:[...SHIP,...AX],x0:Math.min(...X),x1:Math.max(...X),z0:Math.min(...Z),z1:Math.max(...Z)};
  o.x=(o.x0+o.x1)/2;o.z=(o.z0+o.z1)/2;OuterLandmarks.list.push(o);OuterLandmarks.SPEC.ship=o;Landmarks.BY_ID.ship='battleship'
 };
 if(typeof OuterLandmarks!=='undefined'){
  // u runs to the bow, d to starboard. Sizes of the Iowa class: 270 m long, three turrets, two funnels.
  OuterLandmarks.kit.M('battleship',function*(g,b,t,y){
   const G=0x78828b,D=0x6a747d,L=0x8a949c,K=0x3a4148,W=0x8f7d62,n=g.lod?8:18;
   const ring=HULL.map(([x,z])=>[(x-SHIP[0])*AX[0]+(z-SHIP[1])*AX[1],-(x-SHIP[0])*AX[1]+(z-SHIP[1])*AX[0]]);
   // The deck climbs towards the bow.
   const top=u=>y(6.2+Math.max(0,u-20)/115*4.2);
   for(let i=0;i<ring.length;i++){const a=ring[i],c=ring[(i+1)%ring.length],m=[(a[0]+c[0])/2,(a[1]+c[1])/2];let N=[c[1]-a[1],0,-(c[0]-a[0])];if(N[0]*(m[0]*.05)+N[2]*m[1]<0)N=N.map(v=>-v);
    g.poly([[a[0],y(1.1),a[1]],[c[0],y(1.1),c[1]],[c[0],top(c[0]),c[1]],[a[0],top(a[0]),a[1]]],N,G);g.poly([[a[0],b.bottom-3,a[1]],[c[0],b.bottom-3,c[1]],[c[0],y(1.1),c[1]],[a[0],y(1.1),a[1]]],N,K)}
   for(const q of T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]))g.poly(q.map(i=>[ring[i][0],top(ring[i][0]),ring[i][1]]),[0,1,0],W);
   yield;
   const box=(u0,u1,a,c,w,col=G,d=0)=>g.box(u0,u1,y(a),y(c),d-w/2,d+w/2,col,0,'u'),can=(u,d,prof,col,m=n)=>g.turn(u,d,prof.map(([r,h])=>[r,y(h)]),m,col);
   // Three turrets with three 16-inch guns each. [middle, deck, the way they point]
   for(const [u,h,s] of [[62,7.6,1],[40,10.4,1],[-62,6.2,-1]]){
    can(u,0,[[6,h-2],[6,h+.5],[0,h+.5]],D);box(u-7.5,u+7.5,h+.5,h+3.7,11);g.box(u+s*7.5-1.2,u+s*7.5+1.2,y(h+.8),y(h+3),-5,5,D,0,'u');
    for(const d of [-3,0,3]){const p=u+s*8,q=u+s*25;for(const [a,c,r] of [[p,(p+q)/2,.62],[(p+q)/2,q,.42]])g.box(Math.min(a,c),Math.max(a,c),y(h+1.9-r),y(h+1.9+r),d-r,d+r,L,0,'')}
   }
   yield;
   // The castle amidships.
   box(-46,30,6,9.6,20);box(-38,26,9.6,12.6,15);box(8,25,12.6,17.5,10.5);box(10,22,17.5,22,8);box(-34,-22,12.6,17.5,8);
   can(15,0,[[3.4,22],[3,33],[4,33.2],[4,35.4],[0,35.4]],G);g.box(9.5,20.5,y(35.4),y(37.4),-1.4,1.4,D,0,'u');g.box(14,16,y(36),y(38),-7,7,L,0,'');
   can(-28,0,[[2.4,17.5],[2.2,25],[3,25.2],[3,27],[0,27]],G);g.box(-29,-27,y(27),y(28.6),-6,6,L,0,'');
   for(const u of [0,-16]){can(u,0,[[4,12.6],[3.6,25],[0,25]],G);can(u,0,[[3.9,23.6],[3.9,26],[3.1,26]],K)}
   can(8,0,[[.5,22],[.3,46],[0,46]],L,6);can(-20,0,[[.5,17],[.3,39],[0,39]],L,6);g.box(7.8,8.2,y(40),y(40.3),-5,5,L,0,'');
   if(!g.lod){
    // Five-inch mounts, windows of the bridge and the rail.
    for(const s of [-1,1])for(const u of [18,2,-14,-30]){g.box(u-2.6,u+2.6,y(9.6),y(12.2),s*9-2,s*9+2,L,0,'u');for(const e of [-.6,.6])g.box(u+e-.12,u+e+.12,y(10.9),y(11.15),s*11-(s>0?0:5),s*11+(s>0?5:0),D,0,'')}
    yield;for(const h of [14.6,19.4])g.box(h>18?22:25,h>18?22.1:25.1,y(h),y(h+.9),-3.8,3.8,0x22303c,0,'');
    for(let i=0;i<ring.length;i++){const a=ring[i],c=ring[(i+1)%ring.length];g.bar([a[0],top(a[0])+1.1,a[1]*.985],[c[0],top(c[0])+1.1,c[1]*.985],.04,L)}
   }
  });
  // Ahead of the first page of the map, which waits for the same list.
  OuterLandmarks.load().then(moor)
 }
 /* ---- what comes and goes ---- */
 const loaded=(x,z)=>Rebuild.tiles.has(tkey(Math.floor(x/128),Math.floor(z/128)));
 /* Middle of the wall, the way it faces, its height and length, and which design. */
 const WALLS=[[-6948.2,-1094.57,1.5648,9.14,21.6,0],[-6766.18,-1066.18,1.4129,11.28,20,3],[-6610.6,-1093.92,1.4143,10.67,24.6,1],[-6403.77,-1005.59,1.4148,10.97,22.5,4],[-5862.9,-968.35,1.4135,10.06,14.2,2],[-5234.82,-879.8,1.4221,10.06,22.2,3],[-5070.34,-845.16,-1.7369,11.28,24.1,5]];
 const WORDS=[[['SEE ME','LIKE I SEE YOU'],'#e23b2e','#1a2b57','#ffc72c'],[['HOME IS WHERE','THE EL IS'],'#1677b8','#0c1f3d','#7fd0f0'],[['MISS YOU TOO','OFTEN','NOT TO RIDE'],'#f3b229','#7a1f1f','#fff3b8'],[['MEET ME ON','52ND STREET'],'#18936b','#0b2c23','#b7f0b5'],[['HOLD TIGHT'],'#d94f91','#3b0f33','#ffd0e2'],[['FOREVER','BEGINS WHEN','YOU SAY GO'],'#3d3a8c','#0d0b2c','#f59f3a']];
 const paint=([lines,bg,ink,acc])=>canvasTex(768,384,(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=acc;g.globalAlpha=.28;for(let i=0;i<9;i++){g.save();g.translate(w/2,h/2);g.rotate(i/9*TAU);g.fillRect(0,-28,w,56);g.restore()}
  g.globalAlpha=1;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';lines.forEach((s,i)=>{fitText(g,s,w-60,lines.length>2?112:140,800);const v=h/2+(i-(lines.length-1)/2)*(lines.length>2?112:140);g.lineWidth=16;g.strokeStyle=ink;g.strokeText(s,w/2,v);g.fillStyle='#fff';g.fillText(s,w/2,v)})});
 const mural=([x,z,a,h,l,n])=>()=>{
  // A board a hand deep, so that the windows it covers don't poke through.
  const k=Math.min(l*.86,(h-1.6)*2*.86),y=(h-k/2)*.55+k/4,G=new T.Group(),m=panel(paint(WORDS[n]),k,k/2,.12),g=new GB();g.box(0,y,.16,k+.2,k/2+.2,.3,'#4a463f');m.position.set(0,y,.325);G.add(g.mesh(MAT.vc),m);G.rotation.y=a;return G
 };
 const ZOO=[-2660,-2085],DOME=[2766,712],GROVE=[-14221,-7657];
 function balloon(){
  const g=new GB();g.cyl(0,0,0,4.5,1,'#8a8f94');g.sph(0,58,0,11,'#e9682c');
  for(let i=0;i<8;i++){const a=i/8*TAU;g.add('sph',Math.cos(a)*.6,58,Math.sin(a)*.6,10.7,11.06,10.7,i%2?'#f7b733':'#e9682c');g.rod(V3(Math.cos(a)*7.4,50,Math.sin(a)*7.4),V3(Math.cos(a)*2.2,40,Math.sin(a)*2.2),.06,'#444444')}
  g.cyl(0,38,0,2.6,1.6,'#6b4a2f');g.rod(V3(0,38,0),V3(0,1,0),.07,'#666666');return g.mesh(MAT.vc)
 }
 function dome(){
  const g=new GB();g.cyl(0,0,0,13,2.2,'#d6dbe0');g.sph(0,2,0,12.4,'#8fc4de',{glow:-.6});for(let i=0;i<8;i++){const a=i*TAU/16;for(let j=0;j<10;j++){const p=t=>V3(Math.cos(a)*Math.cos(t)*12.5,2+Math.sin(t)*12.5,Math.sin(a)*Math.cos(t)*12.5);g.rod(p(j*Math.PI/10),p((j+1)*Math.PI/10),.14,'#f2f5f7')}}
  return g.mesh(MAT.vc)
 }
 function grove(y0){
  const g=new GB(),R=new RNG(2480),got=[],C=['#d9731f','#c8401f','#e0a526','#b8321f','#e28a2c','#a8641e'];
  for(let i=0;i<260&&got.length<26;i++){
   const a=R.r(0,TAU),d=R.r(13,75),x=Math.cos(a)*d,z=Math.sin(a)*d,X=GROVE[0]+x,Z=GROVE[1]+z,y=Rebuild.surface(X,Z),h=R.r(7,12),c=R.pick(C);
   if(!Number.isFinite(y)||got.some(q=>Math.hypot(q[0]-x,q[1]-z)<5)||!/^(lawn|garden|turf|wood|soil|grass|yard|park)$/.test(GroundCover.at(X,Z)||'')||Walkways.road(X,Z)||collide({x:X,y:y+.6,z:Z},1.6)||Rebuild.indoors(X,Z,y))continue;
   got.push([x,z]);const b=y-y0;g.cyl(x,b-.3,z,.22,h*.55,'#5a4332');for(let k=0;k<14;k++){const e=R.r(0,TAU),u=R.r(.2,1),r=h*.2*Math.sqrt(1-Math.pow(u*2-1,2)*.8);g.sph(x+Math.cos(e)*r,b+h*(.45+u*.45),z+Math.sin(e)*r,R.r(.8,1.35)*h/9,shade(c,R.r(.9,1.25)),{jit:.3,glow:.12})}
  }
  return got.length?g.mesh(MAT.vc):null
 }
 const things=[...WALLS.map(w=>({x:w[0],z:w[1],far:420,make:mural(w)})),{x:ZOO[0],z:ZOO[1],far:900,make:balloon},{x:DOME[0],z:DOME[1],up:9.9,far:800,make:dome},{x:GROVE[0],z:GROVE[1],far:420,make:grove}];
 let wait=0;
 function update(dt){
  if((wait-=dt)>0)return;wait=.5;
  for(const o of things){
   const d=Math.hypot(o.x-P.x,o.z-P.z);
   if(!o.m&&d<o.far&&loaded(o.x,o.z)){const y=Rebuild.surface(o.x,o.z);if(!Number.isFinite(y))continue;const m=o.make(y);if(!m)continue;o.m=new T.Group();o.m.name='Sight';o.m.add(m);o.m.position.set(o.x,y+(o.up||0),o.z);Gfx.adopt(o.m);W.scene.add(o.m);return}
   if(o.m&&d>o.far+60){disposeTree(o.m);o.m=null}
  }
 }
 return{update,WALLS,things,ZOO,GROVE,SHIP}
})();
