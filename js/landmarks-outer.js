/* The original game's landmarks past the city line, on their real outlines
   (map/suburb/landmarks.bin, raw/rebuild/suburb/landmarks.py) through the same
   Landmarks mechanism as City Hall. Looks follow the original game's models in
   js/sights.js, sights6.js and sets.js; heights not listed in
   docs/suburb-atlas.md as known are estimates. */
'use strict';
const OuterLandmarks=(()=>{
 const S=FINISH,{glass,arch,square,pediment,column,belt}=Landmarks.parts,T=T3;
 const list=[],SPEC={};let ready;
 const load=()=>ready??=fetch('map/suburb/landmarks.bin').then(r=>r.ok?new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json():[]).then(async L=>L.concat(typeof WillowGrove==='undefined'?[]:await WillowGrove.load().catch(e=>(console.warn('No Willow Grove detail',e),[])))).then(L=>L.forEach(([model,h,rings,f,box,name],i)=>{
  const fid='o'+i,X=rings[0].map(p=>p[0]),Z=rings[0].map(p=>p[1]),o={fid,model,h,rings,f,box,name,x0:Math.min(...X),x1:Math.max(...X),z0:Math.min(...Z),z1:Math.max(...Z)};
  o.x=(o.x0+o.x1)/2;o.z=(o.z0+o.z1)/2;list.push(o);SPEC[fid]=o;Landmarks.BY_ID[fid]=model
 })).catch(e=>console.warn('No landmarks past the city line',e));
 const inside=(ring,x,z)=>{let hit=false;for(let n=0,m=ring.length-1;n<ring.length;m=n++){const [a,b]=ring[n],[c,d]=ring[m];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}return hit};
 /** Height of the way through under a building that spans a street, or 0. */
 const lift=fid=>SPEC[fid]?.model==='mallbridge'?5.2:0;
 /* Put them into a freshly read page, in place of the ordinary buildings there. */
 async function place(p){
  await load();if(typeof WillowGrove!=='undefined')WillowGrove.lay(p);const X=p.u*1024,Z=p.v*1024;
  for(const o of list){
   if(o.x1<X||o.x0>X+1024||o.z1<Z||o.z0>Z+1024)continue;
   for(let i=Math.floor(o.x0/128)-1;i<=Math.floor(o.x1/128)+1;i++)for(let j=Math.floor(o.z0/128)-1;j<=Math.floor(o.z1/128)+1;j++){
    const t=p.tiles[tkey(i,j)];if(!t)continue;
    t.b=t.b.filter(b=>{if(SPEC[b[3]])return true;let x=0,z=0;for(const [a,c] of b[1][0]){x+=a/b[1][0].length;z+=c/b[1][0].length}return !inside(o.rings[0],x,z)&&!inside(b[1][0],o.x,o.z)})
   }
   const t=p.tiles[tkey(Math.floor(o.x/128),Math.floor(o.z/128))];if(!t)continue;
   t.b.push([o.h,o.rings,o.rings[0].map(()=>1),o.fid]);p.uses.push(o.fid,['civic','','landmark',0])
  }
 }
 /* ---- kit. Local frame: u to the right of someone facing the front, d toward them, d=0 the front wall ---- */
 const at=(g,o)=>{const [x,z,a,c]=o.f;return g.frame(x,z,a,c,-c,a)};
 /* fn once per side of a box, in that side's own wall frame: 0 front, 1 back, 2 right, 3 left */
 function sides(g,[u0,u1,d0,d1],fn){
  const f=g.f;
  for(const [i,[u,d,a,c,e,k,w]] of [[u0,d1,1,0,0,1,u1-u0],[u1,d0,-1,0,0,-1,u1-u0],[u1,d1,0,-1,1,0,d1-d0],[u0,d0,0,1,-1,0,d1-d0]].entries()){
   g.frame(f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5],a*f[2]+c*f[4],a*f[3]+c*f[5],e*f[2]+k*f[4],e*f[3]+k*f[5]);fn(w,i);g.frame(...f)
  }
 }
 /* windows of one wall. rows: [bottom, top, width, 'arch' | 'flat' | 'shop' | 'plain'] */
 function panes(g,w,y,o,seed){
  const n=Math.floor((w-(o.edge??1))/(o.bay??3.6));if(n<1)return;const p=w/n;
  for(let i=0;i<n;i++)for(const [k,[a,b,ww,kind]] of (o.rows||[]).entries()){
   const m=(i+.5)*p,s=hash2(i*5+k*31,seed),q=Math.min(ww,p*.8);
   if(kind==='arch')arch(g,m,q,y+a,y+b,.04,{col:o.trim,seed:s,k:.16,t:.1});
   else if(kind==='flat')square(g,m,q,y+a,y+b,.04,{col:o.trim,seed:s});
   else{glass(g,m-q/2,m+q/2,y+a,y+b,.05,s);if(!g.lod){g.box(m-q/2-.1,m+q/2+.1,y+a-.15,y+a,0,.16,o.trim);if(kind==='shop')g.box(m-q/2-.2,m+q/2+.2,y+b,y+b+.35,0,.7,o.awn?o.awn[i%o.awn.length]:o.trim);else g.box(m-.03,m+.03,y+a,y+b,.05,.1,o.trim)}}
  }
 }
 function wall(g,w,b,h,o,seed,bare){
  const y=b.base;g.face(0,w,b.bottom,y+h,0,o.col,o.kind??S.brick);if(o.foot)g.box(0,w,b.bottom,y+o.foot,0,.12,o.footCol??o.trim,S.stone,g.lod?'blr':'b');
  if(!bare&&w>2.6)panes(g,w,y,o,seed);
  for(const v of o.bands||[])g.box(0,w,y+v,y+v+.3,0,.16,o.trim,0,g.lod?'blr':'b');
  if(o.cornice)belt(g,w,y+h-o.cornice,o.cornice,o.cornice*.75,o.top??o.trim,0)
 }
 /* the whole real outline as walls and a flat roof */
 function* shell(g,b,o){
  const sp=SPEC[b.fid],[X,Z,a,c]=sp.f;g.world();let k=0;
  for(const [ri,ring] of b.rings.entries())for(const e of Rowhomes.edges(ring,ring.map(()=>1),[])){
   const n=ri?[-e.n[0],-e.n[1]]:e.n,x=(e.a[0]+e.b[0])/2-X,z=(e.a[1]+e.b[1])/2-Z;
   // windows go left to right in every frame, so turn the edge if it runs the other way
   g.frame(e.a[0],e.a[1],e.u[0],e.u[1],n[0],n[1]);wall(g,e.w,b,sp.h,o,k++,o.bare?.(x*a+z*c,-x*c+z*a,-n[0]*c+n[1]*a));if(k%6===0)yield
  }
  g.world();if(o.roof!==null)roof(g,b.rings,b.base+sp.h-(o.sink??0),o.roof??0x77787a);at(g,sp)
 }
 function roof(g,rings,y,col){const v=rings.map(r=>r.map(p=>new T.Vector2(...p))),f=v.flat();for(const q of T.ShapeUtils.triangulateShape(v[0],v.slice(1)))g.poly(q.map(i=>[f[i].x,y,f[i].y]),[0,1,0],col)}
 /* a box with its own windows, from y0 (null: the ground) to y1 */
 function block(g,b,r,y0,y1,o){
  const q=y0===null?b:{base:b.base+y0,bottom:b.base+y0};sides(g,r,(w,i)=>wall(g,w,q,y1-(y0??0),o,i+40,o.hide?.includes(i)));
  if(o.roof!==null)g.poly([[r[0],b.base+y1,r[2]],[r[1],b.base+y1,r[2]],[r[1],b.base+y1,r[3]],[r[0],b.base+y1,r[3]]],[0,1,0],o.roof??0x77787a)
 }
 /* pitched roof; ridge along 'u' or 'd', with its gable walls */
 function gable(g,[u0,u1,d0,d1],y,rise,axis,col,wallCol,k=S.slate,over=.35,wk=S.brick){
  const P=(a,t,h)=>axis==='u'?[a,h,t]:[t,h,a],[a0,a1,t0,t1]=axis==='u'?[u0,u1,d0,d1]:[d0,d1,u0,u1],m=(t0+t1)/2,s=rise/(m-t0),lo=y-over*s;
  for(const [t,e] of [[t0,-1],[t1,1]]){const q=t+e*over;g.poly([P(a0-over,q,lo),P(a1+over,q,lo),P(a1+over,m,y+rise),P(a0-over,m,y+rise)],axis==='u'?[0,m-t0,e*rise]:[e*rise,m-t0,0],col,k);
   g.poly([P(a0-over,q,lo),P(a1+over,q,lo),P(a1+over,q,lo-.22),P(a0-over,q,lo-.22)],axis==='u'?[0,0,e]:[e,0,0],col)}
  for(const [a,e] of [[a0,-1],[a1,1]])g.poly([P(a,t0,y),P(a,t1,y),P(a,m,y+rise)],axis==='u'?[e,0,0]:[0,0,e],wallCol,wk)
 }
 const hip=(g,r,y,rise,col=0x5a5f63,k=S.slate)=>{const m=Math.min(r[1]-r[0],r[3]-r[2])/2;g.hip(r[0]-.4,r[1]+.4,r[2]-.4,r[3]+.4,[[0,y],[m,y+rise]],col,k)};
 const mansard=(g,r,y,h,col,trim)=>{g.hip(r[0],r[1],r[2],r[3],[[.2,y],[.7,y+h*.4],[1.1,y+h*.75],[1.3,y+h]],col,S.slate,0x6b6e70);g.box(r[0]+.9,r[1]-.9,y+h-.1,y+h+.25,r[2]+.9,r[3]-.9,trim,0,'bu')};
 /* a line of columns with a flat or pointed top, standing on d0..d1 */
 function portico(g,b,m,w,d0,d1,y0,y1,n,r,col,peak){
  const y=b.base;g.box(m-w/2,m+w/2,b.bottom,y+y0,d0,d1,col,S.stone,'bu');
  for(let i=0;i<n;i++)column(g,m-w/2+r*1.6+(w-r*3.2)*i/(n-1),d1-r*1.6,y+y0,y+y1,r,col);
  g.box(m-w/2-.2,m+w/2+.2,y+y1,y+y1+(y1-y0)*.13,d0,d1+.15,col,0,'b');const t=y+y1+(y1-y0)*.13;
  if(peak)gable(g,[m-w/2-.2,m+w/2+.2,d0,d1],t,peak,'d',col,col,0,.3,S.stone);
  for(let i=0;i<Math.round(y0/.17);i++)g.box(m-w/2+.5,m+w/2-.5,b.bottom,y+y0-(i+1)*.17,d1+i*.32,d1+(i+1)*.32,col,0,'bu')
 }
 const dome=(g,u,d,y,r,h,col,n=16)=>g.turn(u,d,[0,.2,.4,.6,.8,.93,1].map(t=>[r*Math.cos(t*Math.PI/2),y+h*Math.sin(t*Math.PI/2)]),g.lod?8:n,col);
 const spire=(g,u,d,y,r,h,col,n=4)=>g.turn(u,d,[[r,y],[r*.94,y+h*.05],[0,y+h]],n,col,S.slate);
 function dial(g,u,y,d,r){
  const disc=(q,z,c)=>{const n=g.lod?10:24,p=[];for(let i=0;i<n;i++)p.push([u+Math.cos(i*TAU/n)*q,y+Math.sin(i*TAU/n)*q,z]);g.poly(p,[0,0,1],c)};
  disc(r*1.14,d+.05,0x3a3d40);disc(r,d+.09,0xf3ecd2);if(g.lod)return;
  for(let i=0;i<12;i++){const a=i*TAU/12;g.bar([u+Math.sin(a)*r*.78,y+Math.cos(a)*r*.78,d+.1],[u+Math.sin(a)*r*.93,y+Math.cos(a)*r*.93,d+.1],r*.025,0x22252a)}
  for(const [a,l] of [[TAU*(10+1/6)/12,.5],[TAU/6,.75]])g.bar([u,y,d+.12],[u+Math.sin(a)*r*l,y+Math.cos(a)*r*l,d+.12],r*.035,0x22252a)
 }
 const chimney=(g,u,d,y0,y1,w,e,col)=>{g.box(u-w/2,u+w/2,y0,y1,d-e/2,d+e/2,col,S.brick,'bu');g.box(u-w/2,u+w/2,y0,y1,d-e/2,d+e/2,col,S.brick,'futlr');g.box(u-w/2-.1,u+w/2+.1,y1-.35,y1-.1,d-e/2-.1,d+e/2+.1,col,0,'')};
 /* lettering: one small picture, part of the tile, never rebuilt up close */
 function sign(t,g,text,u,y,d,w,h,bg,ink,lit){
  if(!t?.group||typeof document==='undefined')return;
  const c=document.createElement('canvas'),x=c.getContext('2d');c.height=64;c.width=Math.min(1024,Math.round(64*w/h));
  if(bg){x.fillStyle=bg;x.fillRect(0,0,c.width,64)}
  x.fillStyle=ink;x.textAlign='center';x.textBaseline='middle';let z=46;do x.font='700 '+z+'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';while(x.measureText(text).width>c.width*.94&&--z>14);x.fillText(text,c.width/2,34);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const m=new T[lit?'MeshBasicMaterial':'MeshLambertMaterial']({map,transparent:!bg,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.userData.own=true;
  const o=new T.Mesh(new T.PlaneGeometry(w,h),m),[X,Z]=g.at(u,d+.06);o.position.set(X,y,Z);o.rotation.y=Math.atan2(g.f[4],g.f[5]);o.name='Sign';t.group.add(o)
 }
 function marquee(g,b,t,m,w,out,y0,h,o,text){
  const y=b.base+y0;g.box(m-w/2,m+w/2,y,y+h,0,out,o.body??0xd9d6cc,0,'b');g.box(m-w/2-.1,m+w/2+.1,y+h,y+h+.15,0,out+.1,o.trim??0x8a3428,0,'b');g.box(m-w/2-.1,m+w/2+.1,y-.12,y,0,out+.1,o.trim??0x8a3428,0,'b');
  sign(t,g,text,m,y+h/2,out,w-.3,h-.2,'#f7f2e2','#1a1a1e',true);
  if(!g.lod)for(let i=0;i<w*2;i++)g.box(m-w/2+i*.5+.18,m-w/2+i*.5+.3,y-.2,y-.1,out-.1,out+.02,0xffe2a0,S.glass);
  if(!g.lod){const n=4,z=o.wall??.06;for(let i=0;i<n;i++){const u=m-w*.36+i*w*.24;g.box(u-w*.115,u+w*.115,b.base,b.base+2.65,z,z+.06,o.trim??0x8a3428);glass(g,u-w*.1,u+w*.1,b.base+.1,b.base+2.5,z+.1,.55)}}
 }
 const M=(name,fn)=>{Landmarks[name]=function*(g,b,t){at(g,SPEC[b.fid]);yield* fn(g,b,t,v=>b.base+v,SPEC[b.fid])}};

 /* ---------- Delaware County ---------- */
 M('terminal69',function*(g,b,t,y){ /* 1907 hall, brick with a broad gable; a cream arcade runs west along Market Street */
  const B=0x7a4a3c,C=0xd8ccb2,TILE=0xa4503c,H=[5.4,36.7,-57,-20.3];
  block(g,b,[-18.6,13.9,-57.2,-6.9],null,7,{col:B,trim:C,rows:[[1,4.6,2,'arch']],bay:4,cornice:.7,hide:[0]});block(g,b,[13.8,36.7,-80.6,-57],null,8,{col:B,trim:C,rows:[[1,3.4,1.6],[4.8,6.8,1.4]],bay:4,cornice:.7});yield;
  block(g,b,[-47.8,5.4,-6.9,0],null,6.4,{col:C,kind:S.stone,trim:0x8a857b,rows:[[.8,4.7,2.7,'arch']],bay:4.4,cornice:.8,foot:.9,footCol:0x767c84,hide:[2]});
  for(const u of [-46.4,-20.5,3.8]){g.box(u-1.7,u+1.7,b.bottom,y(7.4),-.2,.35,0x8a4c3c,S.brick);g.poly([[u-1.8,y(7.4),.35],[u+1.8,y(7.4),.35],[u,y(9.2),.35]],[0,0,1],0x8a4c3c,S.brick)}
  block(g,b,H,null,11,{col:B,trim:C,rows:[[1.4,5,2,'arch'],[7,9.2,1.4,'arch']],bay:5.2,foot:1,roof:null,hide:[0]});yield;
  gable(g,H,y(11),7.6,'d',TILE,B,S.slate,.6);
  sides(g,H,(w,i)=>{if(i)return;const m=w/2;
   for(const s of [-1,1]){g.box(m+s*13-2.6,m+s*13+2.6,b.bottom,y(11.6),0,.7,B,S.brick);g.box(m+s*13-2.8,m+s*13+2.8,y(11.6),y(12.1),-.3,1,C);arch(g,m+s*13,1.8,y(1.4),y(5),.74,{col:C,seed:.4,k:.2});square(g,m+s*13,1.6,y(7),y(9.4),.74,{col:C,seed:.7})}
   for(const u of [-6.4,0,6.4])arch(g,m+u,4.4,y(.2),y(6.4),.06,{col:C,seed:.15+u*.01,k:.35,t:.3});
   for(let k=0;k<5;k++)arch(g,m-6.8+k*3.4,1.7,y(8),y(11.2),.06,{col:C,seed:hash2(k,4),k:.2});
   g.box(m-9.4,m+9.4,y(7.2),y(7.6),0,.4,C);g.box(m-9.4,m+9.4,y(12),y(13.3),0,.2,0x5d372d);sign(t,g,'69TH STREET TERMINAL',m,y(12.65),.2,17,1.1,null,'#d3cab6');
   dial(g,m,y(15.6),.05,1);for(let k=0;k<5&&!g.lod;k++)g.box(m-10.5,m+10.5,b.bottom,y(.17-k*.17),k*.35,(k+1)*.35,0xb9b2a4,0,'bu')})
 });
 M('tower69',function*(g,b,t,y){ /* Tower Theater, 1927: a long brick hall behind a slim cream front on 69th Street, with a spire on top */
  const C=0xe0d6bd,B=0xa88f6e,F=[-31.5,-22,-57,0],a=[-31.5,31.5,-57.5,-23.3];
  block(g,b,a,null,19,{col:B,trim:C,rows:[[13,15.4,1.2]],bay:9,cornice:1.1});block(g,b,[-20,20,-52,-29],19,23,{col:B,trim:C,rows:[],cornice:.8});yield;
  block(g,b,[-31.5,-22,-23.4,-1],null,13,{col:C,kind:S.stone,trim:0xf1ead6,rows:[[5.2,8.4,1.7,'arch'],[9.6,11.4,1.4]],bay:3.4,cornice:1});
  sides(g,[-31.5,-22,-23.4,-.6],(w,i)=>{if(i)return;const m=w/2;g.box(0,w,b.bottom,y(16),-3,.3,C,S.stone,'');for(const u of [.6,3.2,w-3.2,w-.6])g.box(u-.45,u+.45,y(5.4),y(16.4),.3,.75,0xf1ead6);arch(g,m,2.4,y(6.4),y(13.6),.34,{col:0xf1ead6,seed:.3,k:.3,t:.2});g.box(-.3,w+.3,y(15.6),y(16.4),-3.2,.9,0xf1ead6,0,'');
   sign(t,g,'TOWER',m,y(14.7),.8,5,1.2,'#7a1f2a','#ffe2a0',true);marquee(g,{base:b.bottom+.5},t,m,w-.6,3.4,3.4,1.5,{wall:.3},'TOWER THEATER')});
  /* an open steel spire with a ball that was once lit */
  const X=-26.7,Z=-4,n=4;for(let i=0;i<4;i++){const c=[[-1,-1],[1,-1],[1,1],[-1,1]],[p,q]=c[i],[r,s]=c[(i+1)%4];g.bar([X+p*2,y(16.2),Z+q*2],[X+p*.5,y(29),Z+q*.5],.16,0xd9dcdb);if(!g.lod)for(let k=0;k<n;k++){const e=v=>2-1.5*v/n,h=v=>y(16.2+12.8*v/n);g.bar([X+p*e(k),h(k),Z+q*e(k)],[X+r*e(k+1),h(k+1),Z+s*e(k+1)],.07,0xd9dcdb);g.bar([X+p*e(k),h(k),Z+q*e(k)],[X+r*e(k),h(k),Z+s*e(k)],.07,0xd9dcdb)}}
  g.turn(X,Z,[0,1,2,3,4,5,6].map(i=>[1.25*Math.sin(i*Math.PI/6),y(30.2-1.25*Math.cos(i*Math.PI/6))]),10,0xf0e6c4,S.glass)
 });
 M('mcclatchy',function*(g,b,t,y,o){ /* McClatchy Building, 69th and Market: Art Deco terra cotta in bright bands */
  const C=0xe4d9bd;yield* shell(g,b,{col:C,kind:S.stone,trim:0xf0e8d2,rows:[[.5,3.6,2.8,'shop'],[5.4,8,1.7],[9.6,12,1.7]],bay:3.9,awn:[0x2f6d5a,0x7a2f3a],bands:[4.4],cornice:.6,roof:0x6f7072});
  for(const e of Rowhomes.edges(b.rings[0],b.rings[0].map(()=>1),[])){if(e.w<6)continue;Rowhomes.put(g,e);const n=Math.max(1,Math.round(e.w/3.9)),p=e.w/n;for(let i=0;i<=n;i++){const u=clamp(i*p,.35,e.w-.35);g.box(u-.3,u+.3,y(4.7),y(14.9),0,.3,0xf0e8d2,0,g.lod?'btu':'bu');g.box(u-.34,u+.34,y(12.4),y(14),.3,.36,i%2?0x2f8f86:0xc8622a)}
   g.box(0,e.w,y(12.5),y(13.2),0,.12,0x2f8f86,0,'blr');for(let i=0;i<n;i++)g.box((i+.5)*p-.5,(i+.5)*p+.5,y(8.4),y(9.1),0,.14,i%2?0xc8622a:0xd8b04a)}
  at(g,o)
 });
 M('delco',function*(g,b,t,y,o){ /* Delaware County Courthouse, Media: 1851, with later marble wings */
  const C=0xe6e2d6,W=0xf4f1e8;yield* shell(g,b,{col:C,kind:S.stone,trim:W,rows:[[1.2,3.8,1.3,'flat'],[5.4,8.8,1.4,'flat'],[10.2,12,1.2]],bay:3.9,foot:.8,cornice:1.3,bands:[4.6],bare:(u,d,n)=>n>.9&&d>-3&&u>-8&&u<8});
  yield;const P=[-9.5,10,-6,-.1];portico(g,b,.25,19,-1.7,2.6,1.4,11.4,6,.62,W,3.6);for(const u of [-5,.25,5.5]){g.box(u-1,u+1,y(1.4),y(5.2),-1.8,-1.5,0x3a2c20,0,'b');glass(g,u-.8,u+.8,y(7),y(10.2),-1.6,.3)}
  sign(t,g,'DELAWARE COUNTY COURTHOUSE',.25,y(12.1),2.8,15,.9,null,'#4a4438');
  /* clock tower over the middle */
  const D=-11,q=(h)=>[.25-h,.25+h,D-h,D+h],e={col:W,kind:S.stone,trim:W,rows:[]};yield;
  block(g,b,q(4.6),13.5,17.5,{...e,cornice:.8});block(g,b,q(3.4),17.5,22.6,{...e,cornice:.6});sides(g,q(3.4),w=>dial(g,w/2,y(19.9),.05,1.5));
  block(g,b,q(2.9),22.6,27.4,{...e,rows:[[.6,3.7,1.5,'arch']],bay:2.4,cornice:.6});dome(g,.25,D,y(27.4),2.9,3,0x8fa39a);g.turn(.25,D,[[.5,y(30.2)],[.4,y(31.6)],[0,y(33.4)]],8,0xd8b04a)
 });
 M('mediatheatre',function*(g,b,t,y){ /* Media Theatre, 1927 */
  const B=0x8a4436,W=0xcfc7b4;yield* shell(g,b,{col:B,trim:W,rows:[],cornice:.5});
  sides(g,[-10.1,10.2,-3,0],(w,i)=>{if(i)return;const m=w/2;for(let k=0;k<12;k++)for(const s of [0,1])g.box(s?w-(k%2?.9:.6):0,s?w:(k%2?.9:.6),y(.3+k*.8),y(.95+k*.8),0,.16,W);
   for(let k=0;k<5;k++){const u=m-7.2+k*3.6;arch(g,u,1.9,y(5.6),y(8.6),.05,{col:W,seed:hash2(k,2),k:.22});if(k<4&&!g.lod)g.box(u+1.45,u+2.15,y(7.2),y(7.9),0,.14,W)}
   g.box(-.1,w+.1,y(9.7),y(10.3),-.6,.45,W,0,'');g.box(m-2.8,m+2.8,y(10.3),y(11.5),-.5,.2,B,S.brick);g.box(m-3,m+3,y(11.5),y(11.8),-.6,.35,W,0,'');g.turn(m,-.1,[[.5,y(11.8)],[.2,y(12.6)],[0,y(13)]],8,W);
   for(const s of [-1,1]){glass(g,m+s*7.6-1.9,m+s*7.6+1.9,y(.5),y(3.1),.06,.5);g.box(m+s*7.6-2.2,m+s*7.6+2.2,y(3.2),y(4.4),0,.7,0xd9d6cc);}
   sign(t,g,'MEDIA',m,y(5.35),2.6,4,1,null,'#ff5a4a',true);marquee(g,b,t,m,9.4,3.6,3.2,1.6,{},'MEDIA THEATRE')})
 });
 M('parrish',function*(g,b,t,y,o){ /* Parrish Hall, Swarthmore College, 1869: grey stone, mansard roofs, a dome over the middle */
  const C=0x98948c,W=0xd6d0c2,R=0x4c545e,w={col:C,kind:S.rubble,trim:W,rows:[[1,3.4,1.2,'flat'],[4.8,7.4,1.2,'flat'],[8.6,11,1.2,'flat']],bay:3.5,foot:.7,cornice:.9,roof:null};
  yield* shell(g,b,{...w,bare:(u,d,n)=>n>.9&&d>-2});
  for(const r of [[-51.3,-35.4,-36,-4.8],[36.8,51.4,-40.4,-7.6],[-37,-9,-29.6,-8.6],[8.8,37,-29,-8.2],[-7.2,9.4,-55.2,-26]])mansard(g,r,y(13),4,R,W);yield;
  const q=[-10.7,8.9,-28.5,-.3];block(g,b,q,13,17,{...w,rows:[[.9,3.2,1.5,'arch']],foot:0});mansard(g,q,y(17),5.4,R,W);
  sides(g,q,(n,i)=>{if(i)return;for(let k=0;k<5;k++)for(const [a,c] of [[1.2,3.8],[6,9.2],[10.2,12.4]])if(a>2||k!==2)arch(g,n*(k+.5)/5,1.4,y(a),y(c),.05,{col:W,seed:hash2(k,a|0),k:.16});for(const s of [2.4,n-2.4]){g.box(s-1,s+1,y(18),y(20.6),-1.4,-.3,W,0,'bu');arch(g,s,1.2,y(18.2),y(20.3),-.28,{col:W,seed:.4,k:.1})}});
  const X=-.9,Z=-14.4;g.turn(X,Z,[[3.4,y(22.2)],[3.4,y(23)],[2.9,y(23)],[2.9,y(26.4)],[3.3,y(26.6)],[3.3,y(27)]],12,W);if(!g.lod)for(let i=0;i<8;i++){const a=i*TAU/8;g.box(X+Math.cos(a)*2.95-.25,X+Math.cos(a)*2.95+.25,y(23.6),y(25.8),Z+Math.sin(a)*2.95-.25,Z+Math.sin(a)*2.95+.25,0x33414b,S.glass,'')}
  dome(g,X,Z,y(27),3.1,3.4,R);g.turn(X,Z,[[.4,y(30.2)],[.3,y(31.6)],[0,y(33)]],6,0xd8b04a);
  portico(g,b,X,14,-.4,3,.9,5,6,.3,W,0);for(let i=0;i<8;i++)for(const r of [[-51.3,-35.4,-4.8],[36.8,51.4,-7.6]]){if(i>3)break;const u=lerp(r[0]+2.5,r[1]-2.5,i/3);g.box(u-.8,u+.8,y(13.6),y(15.8),r[2]-1.6,r[2]-.35,W,0,'bu');glass(g,u-.5,u+.5,y(13.9),y(15.5),r[2]-.33,hash2(i,9))}
 });
 M('cabin',function*(g,b,t,y){ /* Lower Swedish Cabin, Drexel Hill: squared logs, one room and a lean-to */
  const L=[0x6a4c32,0x5c412b,0x745539],r=[-5.9,3.1,-5.6,0],q=[3.1,5.8,-5,-1.05];
  for(const [k,s] of [[r,2.8],[q,2.1]])sides(g,k,w=>{g.face(0,w,b.bottom,y(.25),.02,0x8d877b,S.rubble);g.face(0,w,y(.2),y(s),-.02,0xcfc6b0);const n=Math.round((s-.25)/.27);for(let i=0;i<n;i++)g.box(-.18,w+.18,y(.27+i*.27),y(.49+i*.27),-.08,.08,L[i%3],0,g.lod?'btu':'b')});
  sides(g,r,(w,i)=>{if(i)return;g.box(3.6,4.7,y(.2),y(2),0,.12,0x4a3322);for(const u of [1.7,7]){g.box(u-.5,u+.5,y(1.1),y(1.95),0,.1,0xd8ccb0);glass(g,u-.36,u+.36,y(1.2),y(1.85),.12,.6)}});
  gable(g,r,y(2.8),2.3,'u',0x5a5348,L[1],0,.4,S.siding);gable(g,q,y(2.1),1.2,'u',0x5a5348,L[1],0,.3,S.siding);chimney(g,-6.3,-2.8,b.bottom,y(6),1,1.9,0x8a8478)
 });
 M('lansdowne',function*(g,b,t,y){ /* Lansdowne Theater, 1927: a Spanish front, tile roof and a long plain hall */
  const C=0xd9b98c,W=0xf0e4c8,R=0xa8503a;yield* shell(g,b,{col:0xb59a74,trim:W,rows:[],cornice:.5,bare:()=>true});
  sides(g,[-14,14,-4,0],(w,i)=>{if(i)return;const m=w/2;g.face(0,w,b.bottom,y(12),.04,C);g.box(m-5.2,m+5.2,b.bottom,y(15),-4,.5,C,0,'');gable(g,[m-5.4,m+5.4,-4.2,.7],y(15),1.9,'u',R,C,S.slate,.4,0);
   for(const u of [-3,0,3])arch(g,m+u,1.9,y(8),y(13.6),.54,{col:W,seed:.3+u*.05,k:.25,t:.2});for(const u of [-1.5,1.5])g.turn(m+u,.75,[[.22,y(8)],[.18,y(12)],[.3,y(12.4)]],8,W);
   for(const s of [-1,1]){const c=m+s*9.6;g.poly([[c-4.3,y(11.4),1.1],[c+4.3,y(11.4),1.1],[c+4.3,y(12.8),-.8],[c-4.3,y(12.8),-.8]],[0,1,.7],R,S.slate);for(const u of [-2,2])arch(g,c+u,1.7,y(6.2),y(10),.08,{col:W,seed:hash2(u+3,s+2),k:.2});glass(g,c-3.4,c+3.4,y(.5),y(3.2),.08,.55);g.box(c-3.7,c+3.7,y(3.3),y(3.7),0,1.3,s>0?0x2f6d5a:0x7a2f3a)}
   sign(t,g,'LANSDOWNE',m,y(7.2),3,9,1.5,null,'#4ab8ff',true);marquee(g,b,t,m,10,4.4,4,1.7,{wall:.5},'LANSDOWNE THEATER')})
 });
 M('waynetheatre',function*(g,b,t,y){ /* Anthony Wayne Theater, 1928: gold and green terra cotta */
  const C=0xd2ad6c,D=0xb38b4e,N=0x6fae96;yield* shell(g,b,{col:0xa88058,trim:D,rows:[],cornice:.4});
  sides(g,[-10,10,-3,-.3],(w,i)=>{if(i)return;const m=w/2;g.box(0,w,b.bottom,y(9),-.3,.35,C,0,'');for(let k=0;k<14;k++)g.box(.3+k*1.42,.9+k*1.42,y(8),y(10.1),.35,.5,k%2?C:D,0,'b');
   for(const s of [-1,1]){const u=m+s*3.6;g.box(u-.8,u+.8,b.bottom,y(15),-1,.9,C,0,'');if(!g.lod)for(const e of [-.45,0,.45])g.box(u+e-.12,u+e+.12,y(6),y(14.6),.9,1.05,0xe0c084);g.box(u-.9,u+.9,y(15),y(15.4),-1.1,1,N,0,'');g.turn(u,0,[[.55,y(15.4)],[.55,y(17)]],10,0xf4f0dc,S.glass);g.turn(u,0,[[.8,y(17)],[0,y(17.8)]],10,N);
    for(const e of [5.4,7.2,9])square(g,m+s*e,1.3,y(4.8),y(7.2),.38,{col:0xeee6d0,seed:hash2(e|0,s+2)});glass(g,m+s*7-1.9,m+s*7+1.9,y(.5),y(3),.42,.5);g.box(m+s*7-2.1,m+s*7+2.1,y(3.1),y(3.5),.35,1.5,0x1f5a44)}
   g.box(m-2.9,m+2.9,y(5),y(13.4),0,.55,C,0,'bu');g.turn(m,.2,[[1.9,y(13.4)],[1.7,y(14.3)],[0,y(15.2)]],12,C,0,{sd:.25});arch(g,m,2.6,y(9),y(13),.6,{col:N,seed:.62,k:.25});for(const u of [-1.5,0,1.5])glass(g,m+u-.55,m+u+.55,y(6.4),y(8.2),.6,.55);
   marquee(g,b,t,m,9,3.8,3.4,1.7,{trim:0x3f7a68,wall:.55},'ANTHONY WAYNE')})
 });
 M('nitre',function*(g,b,t,y){ /* Nitre Hall, about 1810, on Cobbs Creek: rubble stone with a porch */
  const C=0xa39a88,W=0xefe9da,r=[-7.2,7.1,-8.6,0];block(g,b,r,null,6.4,{col:C,kind:S.rubble,trim:W,rows:[[1,2.6,1,'flat'],[4,5.7,1,'flat']],bay:3.3,roof:null});gable(g,r,y(6.4),3.2,'u',0x5a5048,C,S.slate,.35,S.rubble);
  for(const u of [-6,5.9])chimney(g,u,-4.3,y(8),y(11.2),1.1,1.3,0x8a7a68);g.box(-1.1,.1,y(.1),y(2.4),0,.14,0x5a2a20);g.poly([[-7.3,y(3.7),0],[7.2,y(3.7),0],[7.2,y(3.1),2.4],[-7.3,y(3.1),2.4]],[0,1,.25],0x5a5048,S.slate);g.poly([[-7.3,y(3.6),0],[7.2,y(3.6),0],[7.2,y(3),2.4],[-7.3,y(3),2.4]],[0,-1,0],W);
  for(let i=0;i<6;i++)g.box(-7+i*2.78,-6.84+i*2.78,b.bottom,y(3.1),2.1,2.26,W,0,'')
 });

 /* ---------- Main Line ---------- */
 M('merion',function*(g,b,t,y){ /* Merion Friends Meeting, 1695: a stuccoed stone T under steep roofs */
  const C=0xded8c8,W=0xf4f0e4,R=0x5a5650,o={col:C,trim:W,kind:S.plain,rows:[[1.3,3.1,1.1,'flat']],bay:3.2,roof:null},A=[-7.4,7.3,-14,-5.6],B=[-4.3,1.95,-5.8,0];
  block(g,b,A,null,4.6,o);block(g,b,B,null,4.4,{...o,rows:[],hide:[0]});gable(g,A,y(4.6),4.9,'u',R,C,S.slate,.4,0);gable(g,B,y(4.4),4.4,'d',R,C,S.slate,.4,0);gable(g,[-4.2,1.85,-9.8,-5.6],y(4.4),4.4,'d',R,C,S.slate,0,0);
  sides(g,B,(w,i)=>{if(i)return;g.box(w/2-.6,w/2+.6,b.bottom,y(2.4),0,.14,0x4a5a4a);g.box(w/2-1.1,w/2+1.1,y(2.7),y(2.85),0,1.2,R);for(const s of [-1,1])square(g,w/2+s*2,1,y(1.3),y(3),.04,{col:W,seed:.5+s*.2});square(g,w/2,.8,y(5.4),y(6.6),.04,{col:W,seed:.3})});chimney(g,-6.7,-9.8,y(5),y(11.4),.9,.9,0x8a5140)
 });
 M('founders',function*(g,b,t,y){ /* Founders Hall, Haverford College, 1833, with its long porch */
  const C=0xb7a98c,W=0xf1ece0,R=0x4f5458,o={col:C,kind:S.rubble,trim:W,rows:[[.9,2.9,1.1,'flat'],[4.2,6.1,1.1,'flat'],[7.3,9,1.1,'flat']],bay:3.4,roof:null},P=[[-24.5,-8.3,-9,0],[-20.9,-11.8,-42,-9],[-24.6,-8.3,-52.2,-42],[-11.9,7.6,-33.3,-18.2],[7.5,23.4,-37.4,-14.4],[7.7,14.9,-42.8,-37.4]];
  for(const [i,r] of P.entries()){block(g,b,r,null,10,o);i%2?gable(g,r,y(10),3,'d',R,C,S.slate,.3,S.rubble):gable(g,r,y(10),3,'u',R,C,S.slate,.3,S.rubble);yield}
  portico(g,b,-2,20,-18.2,-14.6,.5,3.6,9,.16,W,0);portico(g,b,-16.4,13,0,2.8,.5,3.6,6,.16,W,0);block(g,b,[-3.9,-.3,-27.6,-24],12,15.4,{col:W,kind:0,trim:W,rows:[[1,2.6,1.2,'arch']],bay:2.6});g.turn(-2.1,-25.8,[[1.4,y(15.4)],[1.4,y(17.8)],[1.7,y(18)]],8,W);dome(g,-2.1,-25.8,y(18),1.6,1.6,0x8fa89a)
 });
 M('film',function*(g,b,t,y){ /* Bryn Mawr Film Institute, 1926 */
  const C=0xe2d4b4,W=0xf3ead2,R=0xa8553a;yield* shell(g,b,{col:0xb9a07c,trim:W,rows:[],cornice:.4});
  sides(g,[-15,15,-4,-.05],(w,i)=>{if(i)return;const m=w/2;g.face(0,w,b.bottom,y(8.4),.06,C);gable(g,[-.1,w+.1,-5,.3],y(8.4),2.1,'u',R,C,S.slate,.4,0);
   for(let k=0;k<9;k++)if(k!==4)arch(g,m+(k-4)*3.2,1.8,y(5.2),y(7.8),.08,{col:W,seed:hash2(k,8),k:.2});g.box(m-5.6,m+5.6,b.bottom,y(10.4),-1,.4,C,0,'bu');gable(g,[m-5.6,m+5.6,-3,.4],y(10.4),2.4,'d',R,C,S.slate,.35,0);arch(g,m,3.2,y(6.4),y(10.8),.44,{col:W,seed:.61,k:.3});
   for(const s of [-1,1])for(const e of [8,12.2]){glass(g,m+s*e-1.7,m+s*e+1.7,y(.5),y(3),.1,.5);g.box(m+s*e-1.9,m+s*e+1.9,y(3.1),y(3.5),0,1.1,0x1f5a4a)}
   sign(t,g,'BRYN MAWR FILM INSTITUTE',m,y(6.15),.55,8,.7,'#1f5a4a','#ffb347',true);marquee(g,b,t,m,10.4,3.8,3.4,1.6,{trim:0x1f5a4a,wall:.4},'BRYN MAWR')})
 });
 M('hospital',function*(g,b,t,y,o){ /* Bryn Mawr Hospital */
  yield* shell(g,b,{col:0xa8654c,trim:0xe2dacb,rows:[[1,3,1.7],[5,6.9,1.7],[8.9,10.8,1.7],[12.8,14.7,1.7],[16.6,18.4,1.7]],bay:4.4,bands:[4,11.8],cornice:.8});
  for(const e of Rowhomes.edges(b.rings[0],b.rings[0].map(()=>1),[]).filter(e=>e.w>34).slice(0,3)){Rowhomes.put(g,e);const turn=e.u[0]*e.n[1]-e.u[1]*e.n[0];if(turn>0)sign(t,g,'BRYN MAWR HOSPITAL',e.w/2,y(18.9),.2,17,1.6,'#1f5a8a','#ffffff');else{g.frame(e.b[0],e.b[1],-e.u[0],-e.u[1],...e.n);sign(t,g,'BRYN MAWR HOSPITAL',e.w/2,y(18.9),.2,17,1.6,'#1f5a8a','#ffffff')}g.box(e.w/2-5,e.w/2+5,y(3.8),y(4.2),0,4.5,0xe2dacb)}at(g,o)
 });
 const GOTHIC={col:0x8f897c,kind:S.rubble,trim:0xc4bdae,rows:[[1,3,1.5],[4.3,6.3,1.5],[7.6,9.4,1.5]],bay:3.4,bands:[3.6],roof:0x4f5458};
 const crenel=(g,r,y)=>{if(!g.lod)sides(g,r,w=>{const n=Math.round(w/1.4);for(let i=0;i<n;i++)g.box((i+.2)*w/n,(i+.75)*w/n,y,y+.8,-.4,.06,0xc4bdae,0,'u')})};
 M('pembroke',function*(g,b,t,y,o){ /* Pembroke Hall, Bryn Mawr College, 1894: Collegiate Gothic, two wings joined by a gate tower */
  yield* shell(g,b,GOTHIC);const ring=b.rings[0],[X,Z,a,c]=o.f,L=ring.map(p=>[(p[0]-X)*a+(p[1]-Z)*c,-(p[0]-X)*c+(p[1]-Z)*a]);
  // battlements all round, then the towers where the plan is widest, near the middle
  for(const e of Rowhomes.edges(ring,ring.map(()=>1),[])){if(e.w<1.2||g.lod)continue;Rowhomes.put(g,e);const n=Math.max(1,Math.round(e.w/1.5));for(let i=0;i<n;i++)g.box((i+.2)*e.w/n,(i+.75)*e.w/n,y(10.5),y(11.3),-.4,.06,0xc4bdae,0,'u')}
  yield;at(g,o);const span=u=>{const v=[];L.forEach((p,i)=>{const q=L[(i+1)%L.length];if((p[0]-u)*(q[0]-u)<0)v.push(lerp(p[1],q[1],(u-p[0])/(q[0]-p[0])))});return v.sort((a,b)=>b-a)},mid=span(24);
  if(mid.length>1){const d1=mid[0]+.4,d0=mid[1]-.4,r=[18,30,d0,d1];block(g,b,r,10.4,17,{...GOTHIC,rows:[[1.4,4.6,1.4,'arch']],bay:3.2,bands:[]});crenel(g,r,y(17));sides(g,r,(w,i)=>{if(i<2)arch(g,w/2,4,b.bottom,y(5.6),.08,{col:0xc4bdae,seed:.12,k:.5,t:.35})});for(const u of [18,30])for(const d of [d0,d1])g.turn(u,d,[[1.3,b.bottom],[1.3,y(18.6)],[1.5,y(18.8)],[1.5,y(19.4)]],8,0x8f897c,S.rubble)}
 });
 M('taylor',function*(g,b,t,y,o){ /* Taylor Hall, Bryn Mawr College, 1884, with its clock tower */
  const C=0x8a8272;yield* shell(g,b,{...GOTHIC,col:C,rows:[[1.2,3.8,1.3,'arch'],[5.8,8.8,1.3,'arch']],roof:null});for(const r of [[-19.6,-9.4,-26.4,-3.3],[-9.4,10,-17.2,-3],[10,16.6,-21.8,-.1]])gable(g,r,y(11),r[1]-r[0]>r[3]-r[2]?6:5,r[1]-r[0]>r[3]-r[2]?'u':'d',0x4f5458,C,S.slate,.35,S.rubble);
  yield;const q=[9.4,15.6,-6.4,0];block(g,b,q,10.9,23,{...GOTHIC,col:C,rows:[[7.6,11,1.3,'arch']],bay:2.8,bands:[6.8],cornice:.7,edge:.4});sides(g,q,w=>dial(g,w/2,y(16),.05,1.1));spire(g,12.5,-3.2,y(23),4.6,11,0x4f5458)
 });
 M('villanova',function*(g,b,t,y){ /* St. Thomas of Villanova, 1883: twin slate spires, 138 feet (42 m) */
  const C=0x8d8578,W=0xc8bfae,R=0x454d58,o={col:C,kind:S.rubble,trim:W,rows:[[1.8,6.4,1.4,'arch']],bay:4.1,roof:null,foot:.8};
  yield* shell(g,b,{...o,rows:[[2.2,9.4,1.5,'arch']],cornice:.6,bare:(u,d,n)=>n>.9&&d>-2});gable(g,[-10.4,7.7,-36,-2],y(13),9.4,'d',R,C,S.slate,.4,S.rubble);gable(g,[-14.8,14.4,-35,-25],y(13),6.8,'u',R,C,S.slate,.35,S.rubble);
  g.turn(-.9,-36,[[9.6,y(13)],[0,y(20)]],10,R,S.slate,{phase:0});yield;
  const q={...o,rows:[],bands:[]};
  for(const m of [-9,6.5]){const r=[m-3.4,m+3.4,-8,-.55];block(g,b,r,null,26,{...q,bands:[8.4,17,24.8],cornice:.8});sides(g,r,(w,i)=>{for(const s of [-1,1])arch(g,w/2+s*1.35,1.5,y(18.4),y(24),.05,{col:W,seed:.1,k:.2,t:.15});if(i!==1)arch(g,w/2,1.7,y(10),y(15.6),.05,{col:W,seed:hash2(i,m|0),k:.24})});spire(g,m,-4.3,y(26),5,16,R);
   for(const a of [-1,1])for(const c of [-1,1])spire(g,m+a*2.9,-4.3+c*3.2,y(26),.7,3.4,W);g.bar([m,y(41.6),-4.3],[m,y(43.6),-4.3],.07,0xd8b04a);g.bar([m-.55,y(42.9),-4.3],[m+.55,y(42.9),-4.3],.07,0xd8b04a)}
  yield;const F=[-5.6,3.1,-3,0];block(g,b,F,null,16,{...q,bands:[7.4]});gable(g,F,y(16),6.6,'d',R,C,S.slate,.2,S.rubble);
  sides(g,F,(w,i)=>{if(i)return;const m=w/2,n=g.lod?10:24,ring=(r,z,c,k,v)=>{const p=[];for(let i=0;i<n;i++)p.push([m+Math.cos(i*TAU/n)*r,y(12)+Math.sin(i*TAU/n)*r,z]);g.poly(p,[0,0,1],c,k,p.map(()=>[.55,.3]))};ring(2.9,.06,W,0);ring(2.4,.1,0x4a5a9a,S.glass);if(!g.lod)for(let k=0;k<8;k++){const a=k*TAU/8;g.bar([m,y(12),.14],[m+Math.cos(a)*2.4,y(12)+Math.sin(a)*2.4,.14],.09,W)}
   for(const u of [-2.9,0,2.9]){arch(g,m+u,1.9,y(.8),y(5.8),.06,{col:W,seed:.13,k:.26,t:.2});g.box(m+u-.9,m+u+.9,y(.8),y(4),.06,.16,0x5a2a20)}for(let k=0;k<5;k++)g.box(m-5.4,m+5.4,b.bottom,y(.8-k*.17),k*.35,(k+1)*.35,W,0,'bu')})
 });
 M('brynmawrstation',function*(g,b,t,y){ /* Bryn Mawr station house */
  const C=0x8d8474,W=0xe8e0cc,r=[-7.7,7.7,-9.9,0];block(g,b,r,null,4.4,{col:C,kind:S.rubble,trim:W,rows:[[.9,3.2,1.3,'flat']],bay:3.4,roof:null});hip(g,[-9.4,9.4,-11.6,1.7],y(4.2),4.2,0x55504a);for(const u of [-9,9])for(const d of [-11.2,1.3])g.box(u-.1,u+.1,b.bottom,y(4.2),d-.1,d+.1,W,0,'');chimney(g,3,-6,y(6),y(9.6),1,1,0x8a5140);sign(t,g,'BRYN MAWR',0,y(3.9),.1,4,.6,'#1b2a44','#ffffff')
 });

 /* ---------- Suburban Square, Ardmore ---------- */
 M('times',function*(g,b,t,y){ /* the tower at Suburban Square, 1928, Art Deco brick in steps, over low shops */
  const C=0xb98a68,W=0xe9dfc8,low={col:0xa5644c,trim:W,rows:[[.5,3.6,3,'shop'],[5,7,1.4]],bay:4.4,awn:[0x1f5a4a,0x7a2f3a],cornice:.7};
  block(g,b,[-40.3,40.3,-19.2,0],null,8,low);yield;const r=[-14,14,-19,-1.4],o={col:C,trim:W,rows:[2,5.6,9.2,12.8,16.4].map(v=>[v,v+2,1.5]),bay:3.1,cornice:.6};block(g,b,r,8,28,o);yield;const q=[-10,10,-17,-3.4];block(g,b,q,28,33,{...o,rows:[[1.4,3.6,1.5]]});block(g,b,[-6,6,-15,-5.4],33,36,{...o,rows:[[.6,2,1.1]]});
  sides(g,r,w=>{const n=Math.round(w/3.1);for(let i=0;i<=n;i+=1)g.box(clamp(i*w/n,.3,w-.3)-.28,clamp(i*w/n,.3,w-.3)+.28,y(8),y(28.8),0,.3,W,0,g.lod?'btu':'bu')});sides(g,q,(w,i)=>dial(g,w/2,y(30.6),.4,1.6));hip(g,[-6,6,-15,-5.4],y(36),3,0x5f8a7c);sides(g,[-40.3,40.3,-19.2,0],(w,i)=>{if(!i)sign(t,g,'SUBURBAN SQUARE',w/2,y(7.6),.5,14,1.1,'#1f5a4a','#ffffff')})
 });
 M('dept',function*(g,b){ /* the former Strawbridge & Clothier store, about 1930 */
  yield* shell(g,b,{col:0xc9b593,kind:S.stone,trim:0xe9dfc8,rows:[[.5,3.8,2.9,'shop'],[5.6,9.4,1.5]],bay:4,awn:[0x1f5a4a],bands:[4.6],cornice:.9})
 });
 M('shops',function*(g,b){yield* shell(g,b,{col:0xa5644c,trim:0xf1ece0,rows:[[.5,3.6,3.2,'shop'],[5,6.6,1.4]],bay:4.4,awn:[0x1f5a4a,0xf1ece0,0x7a2f3a],bands:[4.3],cornice:.8})});

 /* ---------- Norristown and King of Prussia ---------- */
 M('montco',function*(g,b,t,y,o){ /* Montgomery County Courthouse: white marble, six Ionic columns to Swede Street, a dome */
  const C=0xe2dfd4;yield* shell(g,b,{col:C,kind:S.stone,trim:0xf0ede3,rows:[[1,3.6,1.4,'flat'],[5.4,8.8,1.4,'flat'],[10.2,12,1.3]],bay:4,foot:.9,cornice:1.4,bare:(u,d,n)=>n>.9&&d>-1});
  yield;portico(g,b,-.55,17,-.2,4.6,1.7,12,6,.7,C,4);for(const u of [-5.4,-.55,4.3]){g.box(u-1,u+1,y(1.7),y(5.6),-.1,.15,0x3a2c20);glass(g,u-.9,u+.9,y(7.4),y(10.8),.08,.3)}sign(t,g,'COURT HOUSE',-.55,y(12.7),4.8,8,.9,null,'#4a4438');
  const D=-20,X=-.7;block(g,b,[X-8,X+8,D-8,D+8],13.8,18.4,{col:C,kind:S.stone,trim:C,rows:[],cornice:.9});g.turn(X,D,[[6.6,y(18.4)],[6.6,y(19.4)],[5.5,y(19.4)],[5.5,y(25.4)],[6.5,y(25.8)],[6.5,y(26.6)]],g.lod?12:20,C);
  for(let i=0;i<12&&!g.lod;i++){const a=i*TAU/12,c=Math.cos(a),s=Math.sin(a);g.turn(X+c*6.05,D+s*6.05,[[.4,y(19.4)],[.34,y(25)],[.5,y(25.4)]],8,C)}
  dome(g,X,D,y(26.6),6,8,0x7f9a8a,20);g.turn(X,D,[[1.6,y(34.2)],[1.4,y(37.4)],[1.8,y(37.6)],[0,y(39.6)]],10,C);g.turn(X,D,[[.18,y(39.4)],[0,y(43)]],6,0xd8b04a)
 });
 M('norristown',function*(g,b,t,y,o){ /* Norristown Transit Center: brick, green roofs and a clock tower */
  yield* shell(g,{...b,top:0},{col:0xa1604a,trim:0xe2dacb,rows:[[.6,3.8,2.2,'shop'],[5.4,7.6,1.8]],bay:4,cornice:.7,sink:0,roof:0x5b7f70});const q=[-16,-10.6,-9.4,-3.8];block(g,b,q,13,19,{col:0xa1604a,trim:0xe2dacb,rows:[],cornice:.7});sides(g,q,w=>dial(g,w/2,y(16),.05,1.5));hip(g,q,y(19),3.4,0x5b7f70,S.metal);sign(t,g,'NORRISTOWN TRANSIT CENTER',0,y(9.4),-1.5,13,1.1,'#1b2a44','#ffffff')
 });
 M('rand',function*(g,b,t,y,o){ /* Walter Rand Transportation Center, Camden */
  yield* shell(g,b,{col:0xa87a5e,trim:0xd8d2c4,rows:[[.8,3.6,3,'shop'],[5.4,7.4,2.6],[9,11,2.6],[12.6,14.6,2.6],[16.2,18,2.6]],bay:4.2,bands:[4.4,8.1,11.8],cornice:.7});if(o.f[1]<1040)sign(t,g,'WALTER RAND TRANSPORTATION CENTER',6,y(4.5),.3,16,1,'#1b2a44','#ffffff')
 });
 M('randlow',function*(g,b,t,y){yield* shell(g,b,{col:0xb58a6c,trim:0xd8d2c4,rows:[[.8,4,3.4,'shop'],[5.4,7,2.6]],bay:4.6,cornice:.7});sign(t,g,'PATCO · RIVER LINE',0,y(4.7),.4,11,.9,'#1b2a44','#ffffff')});
 const STORE=[0xd6cfc0,0xc9bfae,0xe0dbcf,0xb9aa96,0xcfc8ba];
 M('mall',function*(g,b,t,y,o){ /* King of Prussia: long blank walls, stone bands and glass entrances */
  const n=+b.fid.slice(1),h=o.h,C=STORE[n%5],E=0xeeece4;yield* shell(g,b,{col:C,kind:S.stone,trim:E,rows:[],bands:[4.6,h-3],cornice:.8,roof:0x8d8f90});
  g.world();let k=0;for(const e of Rowhomes.edges(b.rings[0],b.rings[0].map(()=>1),[])){
   if(e.w<9)continue;Rowhomes.put(g,e);const m=Math.round(e.w/9);if(!g.lod)for(let i=0;i<=m;i++){const u=clamp(i*e.w/m,.4,e.w-.4);g.box(u-.35,u+.35,b.bottom,y(h-3),0,.22,E,S.stone,'bu')}
   if(e.w<24||list.some(l=>l.model==='mallbridge'&&inside(l.rings[0],(e.a[0]+e.b[0])/2+e.n[0]*3,(e.a[1]+e.b[1])/2+e.n[1]*3)))continue;const c=e.w/2,q=Math.min(9,e.w*.2);g.box(c-q-1,c+q+1,b.bottom,y(Math.min(h+1.4,13.4)),0,1.6,E,S.stone,'bu');glass(g,c-q,c+q,y(.1),y(4.4),1.64,.55);g.face(c-q,c+q,y(5.4),y(Math.min(h-.6,11)),1.64,0xffffff,S.ribbon,[[0,0],[q*1.2,0],[q*1.2,2],[0,2]]);g.box(c-q-1.4,c+q+1.4,y(4.5),y(5),1.6,5.4,0x8d9296,0,'');if(!g.lod)for(const s of [-1,1])g.turn(c+s*(q+.6),4.9,[[.22,b.bottom],[.22,y(4.5)]],8,0x8d9296)
   if(k++%2===0){g.box(c-q*.6,c+q*.6,y(h-2.4),y(h-.9),0,1.7,0x3a4a56);if(e.u[0]*e.n[1]-e.u[1]*e.n[0]<0)g.frame(e.b[0],e.b[1],-e.u[0],-e.u[1],...e.n);sign(t,g,o.name||'KING OF PRUSSIA',e.w/2,y(h-1.65),1.72,q*1.15,1.3,null,'#ffffff');Rowhomes.put(g,e)}
   if(!(k%8))yield
  }
  at(g,o);
  // long skylights over the halls of the two big wings
  if((o.box[1]-o.box[0])>250){const [u0,u1,d0,d1]=o.box,L=[];for(let i=0;i<7;i++){const u=lerp(u0,u1,(i+.5)/7);for(let j=0;j<5;j++){const d=lerp(d0,d1,(j+.5)/5),p=g.at(u,d);if([[-16,-5],[16,-5],[16,5],[-16,5]].every(([a,c])=>inside(b.rings[0],...g.at(u+a,d+c))))L.push([u,d])}}for(const [u,d] of L)gable(g,[u-13,u+13,d-3,d+3],y(h),2.4,'u',0x9fb8c4,0xcfd6da,S.glazed,0,0)}
  const e=Rowhomes.edges(b.rings[0],b.rings[0].map(()=>1),[]).sort((a,b)=>b.w-a.w)[0];if(b.area>9e3){Rowhomes.put(g,e);if(e.u[0]*e.n[1]-e.u[1]*e.n[0]<0)g.frame(e.b[0],e.b[1],-e.u[0],-e.u[1],...e.n);sign(t,g,'KING OF PRUSSIA',e.w/2,y(h-1.4),1.8,16,1.8,'#2c3c5a','#ffffff');at(g,o)}
 });
 M('mallbridge',function*(g,b,t,y,o){ /* where Mall Boulevard runs under the halls that join the Plaza and the Court */
  const E=0xeeece4,h=o.h,z=lift(b.fid);g.world();for(const e of Rowhomes.edges(b.rings[0],b.rings[0].map(()=>1),[])){if(e.w<.5)continue;Rowhomes.put(g,e);g.box(0,e.w,y(z),y(h),-.3,0,0xd6cfc0,S.stone,'blrtu');g.box(0,e.w,y(z),y(z+.5),0,.2,E,0,'blr');g.box(0,e.w,y(h-.8),y(h),0,.5,E,0,'blr');if(e.w>9)g.face(e.w*.12,e.w*.88,y(z+1.6),y(h-2),.03,0xffffff,S.ribbon,[[0,0],[e.w/9,0],[e.w/9,2],[0,2]])}
  g.world();roof(g,b.rings,y(h),0x8d8f90);const v=b.rings.map(r=>r.map(p=>new T.Vector2(...p))),f=v.flat();for(const q of T.ShapeUtils.triangulateShape(v[0],v.slice(1)))g.poly(q.map(i=>[f[i].x,y(z),f[i].y]),[0,-1,0],0xc9c5ba);at(g,o)
 });
 M('garage',function*(g,b,t,y,o){ /* its parking garage: open decks */
  yield* shell(g,b,{col:0x4a4c4e,kind:0,trim:0xc9c5ba,rows:[],roof:0xa7a59e});g.world();for(const e of Rowhomes.edges(b.rings[0],b.rings[0].map(()=>1),[])){Rowhomes.put(g,e);for(let v=0;v<o.h+1;v+=3.2)g.box(0,e.w,v?y(v-.5):b.bottom,y(v+.9),0,.25,0xc9c5ba,S.stone,g.lod?'blr':'b');const n=Math.round(e.w/8);if(!g.lod)for(let i=0;i<=n;i++)g.box(clamp(i*e.w/n,.3,e.w-.3)-.3,clamp(i*e.w/n,.3,e.w-.3)+.3,b.bottom,y(o.h),0,.3,0xc9c5ba,0,'bu')}at(g,o)
 });

 /* ---------- New Jersey ---------- */
 M('camden',function*(g,b,t,y){ /* Camden City Hall, 1931: 371 feet (113 m) */
  const C=0xc9c4b6,W=0xdcd8cc,B=[-54,54,-44,-1.5],r=v=>v.map(a=>[a,a+2.2,1.5]);yield* shell(g,b,{col:C,kind:S.stone,trim:W,rows:r([1.2,4.8,8.4,12,15.6,18.8]),bay:4,foot:1,bands:[4.1],cornice:1.2});
  const D=-20,q=(h,e=h)=>[-h,h,D-e,D+e];yield;const tall=(h,a,c)=>{block(g,b,q(h),a,c,{col:C,kind:S.stone,trim:W,rows:[],cornice:1});sides(g,q(h),w=>{const n=Math.round(w/3.4);for(let i=0;i<n;i++){const m=(i+.5)*w/n;if(g.lod)g.face(m-.7,m+.7,y(a+1),y(c-2),.05,0xffffff,S.ribbon,[[0,0],[1,0],[1,(c-a)/3.6],[0,(c-a)/3.6]]);else for(let v=a+1.4;v<c-3;v+=3.6)glass(g,m-.7,m+.7,y(v),y(v+2.2),.05,hash2(i,v|0));}for(let i=0;i<=n;i++)g.box(clamp(i*w/n,.4,w-.4)-.38,clamp(i*w/n,.4,w-.4)+.38,y(a),y(c-.6),0,.35,W,0,g.lod?'btu':'bu')})};
  tall(13.5,22,30);tall(11,30,74);yield;tall(9.6,74,86);yield;const Q=q(8.4);block(g,b,Q,86,98,{col:C,kind:S.stone,trim:W,rows:[],cornice:1.2});sides(g,Q,w=>dial(g,w/2,y(92),.06,3.6));block(g,b,q(6.6),98,103,{col:C,kind:S.stone,trim:W,rows:[[.8,3.6,1.6,'arch']],bay:3,cornice:.8});g.turn(0,D,[[8.6,y(103)],[2.4,y(108)],[1.6,y(108.4)],[1.2,y(110.4)],[0,y(111)]],4,W);g.turn(0,D,[[.3,y(110.8)],[0,y(113)]],6,0xffd23f);sign(t,g,'CITY HALL',0,y(20.5),.3,12,1.2,null,'#4a4438')
 });
 M('indianking',function*(g,b,t,y){ /* Indian King Tavern, 1750, Haddonfield */
  const C=0xe3d592,W=0xefe9da,G=0x2f4438,r=[-7.7,7.8,-14.9,0];block(g,b,r,null,8.6,{col:C,kind:0,trim:W,rows:[[1,2.8,1.05,'flat'],[4,5.8,1.05,'flat'],[6.9,8,1.05,'flat']],bay:2.9,roof:null,cornice:.35});gable(g,[r[0],r[1],-10.6,0],y(8.6),3.1,'u',0x6a6a68,C,S.slate,.35,0);gable(g,[r[0],r[1],-14.9,-10.6],y(8.4),.2,'u',0x6a6a68,C,0,.1,0);
  sides(g,r,(w,i)=>{if(i)return;const n=5;if(!g.lod)for(let k=0;k<n;k++)for(const [a,c] of [[1,2.8],[4,5.8]])for(const s of [-1,1])g.box((k+.5)*w/n+s*.95-.22,(k+.5)*w/n+s*.95+.22,y(a),y(c),0,.08,G);for(const u of [w*.3,w*.9])g.box(u-.6,u+.6,y(0),y(2.5),0,.1,G);
   g.poly([[0,y(3.5),0],[w,y(3.5),0],[w,y(3),2],[0,y(3),2]],[0,1,.25],0x6a6a68,S.slate);g.poly([[0,y(3.4),0],[w,y(3.4),0],[w,y(2.9),2],[0,y(2.9),2]],[0,-1,0],W);for(let k=0;k<7;k++)g.box(k*(w-.16)/6,k*(w-.16)/6+.16,b.bottom,y(3),1.8,1.96,W,0,'')
   sign(t,g,'INDIAN KING',w*.5,y(3.75),.7,3,.6,'#2c3c5a','#f0c860')});for(const u of [-6.6,6.7])chimney(g,u,-5.3,y(9.4),y(13.2),1.1,1.6,0x9a5a44)
 });
 M('haddy',function*(g,b,t,y){ /* Haddy, a Hadrosaurus foulkii in bronze, 18 feet long */
  const C=0x6f5a3a,E=0x8a7148,Z=-1.15;g.box(-3.2,3.2,b.bottom,y(.55),-2.3,0,0x8d877b,S.stone,'u');sign(t,g,'HADROSAURUS FOULKII',0,y(.3),.02,3,.36,'#3a3428','#e8c878');
  const P=[[-2.75,1.35,.07],[-2.1,1.25,.13],[-1.4,1.15,.24],[-.6,1.25,.42],[.1,1.45,.46],[.7,1.75,.32],[1.15,2.1,.2],[1.45,2.35,.16]],tube=(A,B,r,R,c)=>{const v=[0,1,2].map(i=>B[i]-A[i]),l=Math.hypot(...v)||1,q=v.map(e=>e/l),s=[0,0,1],k=[q[1],-q[0],0],n=g.lod?5:9;for(let i=0;i<n;i++){const o=(j,p,r)=>{const a=j*TAU/n;return p.map((e,m)=>e+r*(Math.cos(a)*k[m]+Math.sin(a)*s[m]))},a=(i+.5)*TAU/n;g.poly([o(i,A,r),o(i+1,A,r),o(i+1,B,R),o(i,B,R)],[0,1,2].map(m=>Math.cos(a)*k[m]+Math.sin(a)*s[m]),c)}},H=v=>y(.55+v);
  for(let i=1;i<P.length;i++)tube([P[i-1][0],H(P[i-1][1]),Z],[P[i][0],H(P[i][1]),Z],P[i-1][2],P[i][2],i%2?C:E);g.box(1.4,1.95,H(2.25),H(2.58),Z-.17,Z+.17,C,0,'');g.box(1.9,2.25,H(2.24),H(2.36),Z-.2,Z+.2,E,0,'');
  for(const s of [-1,1]){tube([-.5,H(1.25),Z+s*.26],[-.15,H(.62),Z+s*.34],.24,.16,C);tube([-.15,H(.62),Z+s*.34],[-.45,H(.1),Z+s*.34],.14,.08,C);g.box(-.6,0,H(0),H(.12),Z+s*.34-.14,Z+s*.34+.14,E,0,'');tube([.6,H(1.55),Z+s*.2],[.85,H(1.05),Z+s*.28],.1,.07,C);tube([.85,H(1.05),Z+s*.28],[1.15,H(.95),Z+s*.26],.06,.04,C)}
 });
 M('scottishrite',function*(g,b,t,y,o){ /* Scottish Rite, Collingswood: a white mansion of about 1855 in front, the 1931 auditorium behind */
  const C=0xc9b48e,W=0xf8f5ec,H=0xece7da,F=[-23.4,5.2,-18.4,-3.5];
  block(g,b,[-19.7,9.1,-71,-26.4],null,12,{col:C,kind:S.stone,trim:W,rows:[[2,5.4,1.6,'flat'],[7,10,1.6,'flat']],bay:4.6,cornice:1});block(g,b,[9,23.3,-59.6,-50.8],null,8,{col:C,kind:S.stone,trim:W,rows:[[2,5,1.5,'flat']],bay:4.4,cornice:.7});block(g,b,[-12,3,-84.7,-70.9],null,14,{col:C,kind:S.stone,trim:W,rows:[],cornice:.7});block(g,b,[-11.6,-4,-27,-18],null,6,{col:H,kind:0,trim:W,rows:[[1,3,1.2]],bay:3});yield;
  block(g,b,F,null,8.4,{col:H,kind:0,trim:W,rows:[[1.1,3.6,1.3,'flat'],[5,7.4,1.3,'flat']],bay:3.5,cornice:.7,roof:null,foot:.6});hip(g,F,y(8.4),3.4,0x4c5258);portico(g,b,-4.4,10,-3.5,0,.7,7,4,.42,W,2);g.box(-5.2,-3.6,y(.7),y(3.6),-3.5,-3.3,0x2c3c5a);for(const u of [-20,2])chimney(g,u,-11,y(9),y(13),1,1.4,0xa5644c);sign(t,g,'SCOTTISH RITE',-4.4,y(7.45),.2,6,.7,null,'#4a4438')
 });
 return {load,place,list,SPEC,lift,kit:{M,shell,sign,gable,roof,inside}}
})();
