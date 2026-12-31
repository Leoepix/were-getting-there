/* Every railway track in the city but the El: position, height, bridges, cuts
   and tunnels, all from map/rails.bin (raw/rebuild/railpack.py). Tracks in the
   open belong to a map tile. Tunnels are streamed apart from the streets, like
   the El's. Heights are the top of the ballast; the rails stand .17 above. */
const Rails=(()=>{
 const T=T3,GROUND=0,BRIDGE=1,STREET=2,SHELL=3,CUT=4,WALL=1.95,CEIL={S:4.35,T:4.35,R:4.9};
 let D,ready=false,root,lit,bed,tubeBed,omit,trim;
 const open=new Map(),tubes=new Map(),piers=new Map(),poles=new Map(),cuts=new Map(),caps=new Map(),low=new Map(),built=new Map(),beyond=new Map();
 // Streets that pass under a railway's bank: the line of the street and how far
 // the track is a bridge on either side of it. The street's cut is in map/under.
 const SPANS=[[-2395,4500.6,-2325,4526.2,14]];
 const spanned=(a,b)=>{
  for(const [x,z,X,Z,r] of SPANS){
   const u=X-x,v=Z-z,l=Math.hypot(u,v),off=p=>((p[0]-x)*v-(p[2]-z)*u)/l,d=off(a),e=off(b);if(Math.abs(d-e)<.01)continue;
   const [f,F]=[(-r-d)/(e-d),(r-d)/(e-d)].sort((a,b)=>a-b).map(v=>clamp(v)),m=(f+F)/2,k=((lerp(a[0],b[0],m)-x)*u+(lerp(a[2],b[2],m)-z)*v)/(l*l);
   if((F-f)*Math.hypot(b[0]-a[0],b[2]-a[2])>.05&&k>0&&k<1)return[[0,f,GROUND],[f,F,BRIDGE],[F,1,GROUND]].filter(q=>q[1]-q[0]>1e-4)
  }
 };
 const key=(x,z)=>tkey(Math.floor(x/128),Math.floor(z/128));
 const put=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 // Over a street that passes under the railway (Cuts.passes) a track is a bridge.
 const over=q=>{
  if(q.kind!==GROUND&&q.kind!==CUT)return[q];
  for(const [x,z,ux,uz,w] of Cuts.passes(q.a[0],q.a[2])){
   const A=p=>(p[2]-z)*ux-(p[0]-x)*uz,L=p=>(p[0]-x)*ux+(p[2]-z)*uz,a=A(q.a),b=A(q.b),r=w+4;
   if(Math.min(Math.abs(L(q.a)),Math.abs(L(q.b)))>25||Math.abs(b-a)<.01)continue;
   const [f,g]=[(-r-a)/(b-a),(r-a)/(b-a)].sort((m,n)=>m-n).map(v=>clamp(v));if(g-f<.001)continue;
   const mix=(p,o,f)=>p.map((v,i)=>lerp(v,o[i],f)),cut=(m,n,k)=>({...q,kind:k,a:mix(q.a,q.b,m),b:mix(q.a,q.b,n),na:mix(q.na,q.nb,m),nb:mix(q.na,q.nb,n),l:q.l*(n-m),s:q.s+q.l*m,first:q.first&&!m,last:q.last&&n===1});
   return[f>.001&&cut(0,f,q.kind),cut(f,g,BRIDGE),g<.999&&cut(g,1,q.kind)].filter(Boolean)
  }
  return[q]
 };
 async function load(){
  const [r,f]=await Promise.all([fetch('map/rails.bin'),fetch('map/station-fix.json')]);if(!r.ok)throw Error('Railways missing');
  D=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();if(f.ok)StationFix.apply(D,await f.json());
  if(typeof SuburbRail!=='undefined')await SuburbRail.load(D);
  omit=new Set(D.omit);trim=D.trim;
  for(const c of D.tracks){
   const [m,kind,d,lr0,live]=c,lr=lr0?.length?lr0:null,n=d.length/3,P=[];let x=0,y=0,z=0;
   for(let i=0;i<n;i++){x+=d[i*3];y+=d[i*3+1];z+=d[i*3+2];P.push([x/100,y/100,z/100])}
   // Mitred side vectors, so neighbouring pieces share an edge.
   const N=P.map((p,i)=>{
    const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],u=b[0]-a[0],v=b[2]-a[2],l=Math.hypot(u,v)||1;return [-v/l,u/l]
   });
   let s=0;
   for(let i=1;i<n;i++){
    const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<.01)continue;
    const split=kind===GROUND&&spanned(a,b);
    if(split){
     const mix=(p,q,f)=>p.map((v,k)=>lerp(v,q[k],f));
     for(const [f,F,kind] of split){const q={m,kind,a:mix(a,b,f),b:mix(a,b,F),na:mix(N[i-1],N[i],f),nb:mix(N[i-1],N[i],F),l:l*(F-f),s:s+l*f,live,L:WALL,R:WALL,pl:null,pr:null,first:i===1&&!f,last:i===n-1&&F===1};put(open,key((q.a[0]+q.b[0])/2,(q.a[2]+q.b[2])/2),q)}
     s+=l;continue
    }
    const whole={m,kind,a,b,na:N[i-1],nb:N[i],l,s,live,L:lr?lr[2*i-2]/10:WALL,R:lr?lr[2*i-1]/10:WALL,
     pl:lr&&i>1?lr[2*i-4]/10:null,pr:lr&&i>1?lr[2*i-3]/10:null,first:i===1,last:i===n-1};
    for(const seg of over(whole)){
    const {a,b,kind}=seg,k=key((a[0]+b[0])/2,(a[2]+b[2])/2);put(kind===SHELL?tubes:open,k,seg);
    if(kind===CUT)for(const k2 of new Set([k,key(a[0],a[2]),key(b[0],b[2]),...[-3,3].flatMap(o=>[key(a[0]+o,a[2]+o),key(a[0]+o,a[2]-o)])]))put(cuts,k2,seg);
    if(kind===SHELL)put(caps,k,seg);
    }
    s+=l
   }
  }
  for(const p of D.piers)put(piers,key(p[0],p[2]),p);
  for(const p of D.poles||[])put(poles,key(p[0],p[2]),p);
  Stations.load(D);ready=true
 }
 /* ---- materials: ballast and ties in one picture, four ties a repeat ---- */
 function materials(){
  const tex=(ballast,tie)=>{
   const t=canvasTex(256,256,c=>{
    c.fillStyle=ballast[0];c.fillRect(0,0,256,256);
    const rnd=k=>hash2(k,7);
    for(let i=0;i<5200;i++){c.fillStyle=ballast[1+Math.floor(rnd(i)*(ballast.length-1))];const r=1+rnd(i+9e3)*2.6;c.fillRect(rnd(i+1e4)*256,rnd(i+2e4)*256,r,r*.8)}
    for(let k=0;k<4;k++){
     const y=k*64+18;c.fillStyle='rgba(20,18,16,.35)';c.fillRect(38,y+2,180,27);
     c.fillStyle=tie[k%tie.length];c.fillRect(38,y,180,25);
     for(let j=0;j<26;j++){c.fillStyle=`rgba(${j%2?20:210},${j%2?18:200},${j%2?14:185},.13)`;c.fillRect(38+rnd(j+k*50)*150,y+rnd(j+k*70)*24,30,1.2)}
     c.fillStyle='#5b4a3e';for(const x of[66,82,166,182])c.fillRect(x,y+7,8,9)
    }
   },{});
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t
  };
  const stone=['#7a736a','#8f887d','#655f57','#a39b8f','#544f49','#857b6c'],slab=['#6d6a64','#75726c','#625f59','#7b7871'];
  bed=new T.MeshLambertMaterial({map:tex(stone,['#4e453d','#564c42','#463e37','#5b5148']),vertexColors:true,side:T.DoubleSide});
  tubeBed=new T.MeshBasicMaterial({map:tex(slab,['#8d8980','#96928a']),vertexColors:true,fog:false,side:T.DoubleSide});
  lit=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})
 }
 class Bed{
  constructor(){this.p=[];this.u=[];this.c=[];this.i=[]}
  // Across is 0..1 over 3.5 m, along repeats every 2.72 m.
  strip(a,b,c,d,s0,s1,k0=1,k1=k0,w=1){const n=this.p.length/3;this.p.push(...a,...b,...c,...d);const e=(1-w)/2;this.u.push(e,s0/2.72,1-e,s0/2.72,1-e,s1/2.72,e,s1/2.72);for(const k of[k0,k0,k1,k1])this.c.push(k,k,k);const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0;this.i.push(...up?[n,n+1,n+2,n,n+2,n+3]:[n,n+2,n+1,n,n+3,n+2])}
  mesh(mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();
   const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(N.getY(i)<0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));
   const m=new T.Mesh(g,mat);m.receiveShadow=true;return m}
 }
 const at=(q,f,o,h)=>[lerp(q.a[0]+q.na[0]*o,q.b[0]+q.nb[0]*o,f),lerp(q.a[1],q.b[1],f)+h,lerp(q.a[2]+q.na[1]*o,q.b[2]+q.nb[1]*o,f)];
 const dim=(g,k0,k1)=>{if(k0===1&&k1===1)return;const c=g.c,n=c.length;[k0,k0,k1,k1].forEach((k,i)=>{for(let j=0;j<3;j++)c[n-12+i*3+j]*=k})};
 function ribbon(g,q,f0,f1,o0,h0,o1,h1,col,k0=1,k1=k0){g.quad(at(q,f0,o0,h0),at(q,f0,o1,h1),at(q,f1,o1,h1),at(q,f1,o0,h0),col);dim(g,k0,k1)}
 function steel(g,q,f0,f1,k0=1,k1=k0){
  for(const o of[-.7175,.7175]){
   ribbon(g,q,f0,f1,o-.036,.17,o+.036,.17,'#cfccc2',k0,k1);
   ribbon(g,q,f0,f1,o-.036,.03,o-.036,.17,'#6a5548',k0,k1);ribbon(g,q,f0,f1,o+.036,.03,o+.036,.17,'#6a5548',k0,k1)
  }
 }
 const yaw=q=>Math.atan2(-(q.b[2]-q.a[2]),q.b[0]-q.a[0]);
 // The pavement a street rail lies in: the deck nearest its mapped height, else the street. Land
 // more than 2.5 m off is what a bridge crosses, not what the rail lies in: it stays level then.
 const deckAt=(x,z,y)=>{const h=HighwayPhase.floor(x,z,y,1.4)??HighwayPhase.planned(x,z,y,1.4);if(h!==null&&h!==undefined)return h;const s=Rebuild.surface(x,z);return s!==null&&s!==undefined&&Math.abs(s-y)<2.5?s:y};
 /* ---- open air, once per map tile ---- */
 function build(t){
  if(!ready)return;
  const k0=tkey(t.i,t.j),S=open.get(k0),g=new GB(),rail=new GB(),pave=new GB(),b=new Bed(),P=piers.get(k0)||[],
   // A tunnel has its wire on the ceiling: a pole over one would stand in the street.
   W=(poles.get(k0)||[]).filter(([x,y,z])=>!nearest(tubes.get(k0),x,z,y));
  for(const o of S||[])for(const q of parts(o,t)){
   if(q.kind===STREET||q.kind===BRIDGE&&q.m==='T'&&!(q.live&4)){tram(rail,pave,q);continue}
   const w=1.75;
   if(q.kind===BRIDGE){
    b.strip(at(q,0,-w,.05),at(q,0,w,.05),at(q,1,w,.05),at(q,1,-w,.05),q.s,q.s+q.l,.9);steel(g,q,0,1);
    for(const e of[-1,1]){
     ribbon(g,q,0,1,e*1.9,-.28,e*1.9,.3,'#8a857b');ribbon(g,q,0,1,e*1.74,.02,e*1.74,.3,'#8a857b');ribbon(g,q,0,1,e*1.74,.3,e*1.9,.3,'#a5a094');
     ribbon(g,q,0,1,e*1.15,-1.5,e*1.15,-.28,'#4d5a60');ribbon(g,q,0,1,e*1.0,-1.5,e*1.3,-1.5,'#4d5a60')
    }
    ribbon(g,q,0,1,-1.9,-.28,1.9,-.28,'#55585a');continue
   }
   steel(g,q,0,1);
   if(q.kind===GROUND){
    b.strip(at(q,0,-w,.05),at(q,0,w,.05),at(q,1,w,.05),at(q,1,-w,.05),q.s,q.s+q.l);
    // Shoulders reach down to the real ground.
    const n=Math.max(1,Math.ceil(q.l/12));
    // On the slab over the river approach there is no ground to reach.
    const slab=q.a[0]>-1512&&q.a[0]<-1224&&q.a[2]>-490&&q.a[2]<-333&&q.a[1]>10;
    if(!slab)for(const e of[-1,1])for(let i=0;i<n;i++){
     const f=[i/n,(i+1)/n],h=f.map(v=>{const p=at(q,v,e*2.7,0),y=Rebuild.surface(p[0],p[2]);return clamp((y??p[1])-p[1],-2.6,.05)}),o=h.map(v=>1.75+Math.max(.5,-v*1.2));
     g.quad(at(q,f[0],e*1.75,.05),at(q,f[0],e*o[0],h[0]-.06),at(q,f[1],e*o[1],h[1]-.06),at(q,f[1],e*1.75,.05),'#7b746a')
    }
    continue
   }
   // Below the land: a bed between retaining walls.
   for(const [e,v] of[[-1,q.L],[1,q.R]]){
    const r=half(q,v);
    b.strip(at(q,0,0,.05),at(q,0,e*r,.05),at(q,1,e*r,.05),at(q,1,0,.05),q.s,q.s+q.l,1,1,1);
    if(v>0){
     const n=Math.max(1,Math.ceil(q.l/4)),y=[];
     for(let i=0;i<=n;i++){const p=at(q,i/n,e*(r+.3),0),h=Rebuild.surface(p[0],p[2]);let v=Cuts.front(p[0],p[2])?.05:Math.max(.05,(h??p[1])-p[1]+.03);
      // Under a street bridge the wall stops below the deck, or its coping lies across the road.
      const deck=v>1&&HighwayPhase.planned(p[0],p[2],h,1.2);if(deck)v=Math.max(.05,Math.min(v,deck-p[1]-1));y.push(v)}
     const tall=Math.max(...y)>.8;
     // Under a street bridge the wall stops below the deck, not on the road.
     const deck=v=>{const p=at(q,v,e*(r+.2),0),h=Rebuild.surface(p[0],p[2]),d=h===null||h===undefined?null:HighwayPhase.planned(p[0],p[2],h,1.4);return d===null||d===undefined?99:d-p[1]-.7},roof=y.map((_,i)=>deck(i/n));
     for(let i=0;i<n;i++){
      const f=i/n,f1=(i+1)/n,lid=tall?Math.min(roof[i],roof[i+1],deck((i+.5)/n)):99,h=y.slice(i,i+2).map(v=>Math.max(.05,Math.min(Math.min(v,9)+(tall?.35:0),lid)));
      const c=tall?'#a49f93':'#7b746a',m=tall&&at(q,(f+f1)/2,e*r,3);
      // Where two lines join, one's wall would stand in the other's trains.
      if(m&&below(m[0],m[1],m[2],1.66,0))continue;
      g.quad(at(q,f,e*r,-.1),at(q,f,e*r,h[0]),at(q,f1,e*r,h[1]),at(q,f1,e*r,-.1),c);
      g.quad(at(q,f,e*r,h[0]),at(q,f,e*(r+.34),h[0]),at(q,f1,e*(r+.34),h[1]),at(q,f1,e*r,h[1]),tall?'#bdb8ac':c);
      if(tall)g.quad(at(q,f,e*(r+.34),h[0]),at(q,f,e*(r+.34),h[0]-1),at(q,f1,e*(r+.34),h[1]-1),at(q,f1,e*(r+.34),h[1]),c)
     }
    }
   }
  }
  for(const [x,y,z,gr,a] of P){
   g.box(x,y-1.75,z,.9,.55,3.7,'#918c80',{ry:a});
   for(const e of[-1.15,1.15]){const X=x+Math.sin(a)*e,Z=z+Math.cos(a)*e;g.bx(X,gr-.5,Z,.62,y-2-gr+.5,.62,'#9a9589',{ry:a});const o=addCol(X,Z,.34,.34,a,'rail pier');o.y0=gr-1;o.y1=y-1.4;t.colO.push(o)}
  }
  wires(g,S||[],W,t);
  if(b.p.length){const m=b.mesh(bed);m.name='Railway · beds';t.group.add(m)}
  if(g.p.length){const m=g.mesh();m.name='Railway · track';t.group.add(m)}
  for(const [q,n,name] of[[pave,3,'Railway · track bed'],[rail,16,'Railway · street rail']])if(q.p.length){const m=q.mesh(flat(n));m.castShadow=false;m.name=name;t.group.add(m)}
 }
 // Grooved rail, flush with whatever the street really does.
 // Both layers win over the pavement at any distance, as the lane lines do; the
 // concrete the rails are set in is what still shows from far off.
 const FLUSH=[];
 const flat=n=>FLUSH[n]??=(()=>{const m=makeVC({polygonOffset:true,polygonOffsetFactor:-1-n*.5,polygonOffsetUnits:-4-n*6,side:T.DoubleSide});m.userData.shared=true;return m})();
 function tram(g,pave,q){
  const n=Math.max(1,Math.ceil(q.l/2)),pt=(i,o,h)=>{const p=at(q,i/n,o,0);p[1]=(deckAt(p[0],p[2],p[1])??p[1])+h;return p};
  for(let i=0;i<n;i++)pave.quad(pt(i,-1.22,.042),pt(i,1.22,.042),pt(i+1,1.22,.042),pt(i+1,-1.22,.042),'#5d5b58');
  for(let i=0;i<n;i++)for(const o of[-.7175,.7175]){
   g.quad(pt(i,o-.1,.045),pt(i,o+.1,.045),pt(i+1,o+.1,.045),pt(i+1,o-.1,.045),'#38383a');
   g.quad(pt(i,o-.045,.056),pt(i,o+.035,.056),pt(i+1,o+.035,.056),pt(i+1,o-.045,.056),'#c9c7be')
  }
 }
 // Overhead wire: catenary on the railroad, a single trolley wire in the street.
 function wires(g,S,W,t){
  for(const q of S)if(q.live&1&&q.m!=='S'){
   const tr=q.m==='T',h=tr?5.55:6.0,w=.014,n=Math.max(1,Math.round(q.l/12));
   ribbon(g,q,0,1,-w,h,w,h,'#2a2b2c');ribbon(g,q,0,1,0,h-w,0,h+w,'#2a2b2c');
   if(!tr)for(let i=0;i<n;i++){
    const f=i/n,f1=(i+1)/n,sag=v=>1.25-.75*Math.sin(Math.PI*(((q.s+v*q.l)%48)/48));
    g.quad(at(q,f,-w,h+sag(f)),at(q,f,w,h+sag(f)),at(q,f1,w,h+sag(f1)),at(q,f1,-w,h+sag(f1)),'#2a2b2c');
    g.quad(at(q,f,0,h),at(q,f,0,h+sag(f)),at(q,f+.02/n,0,h+sag(f)),at(q,f+.02/n,0,h),'#2a2b2c')
   }
  }
  for(const [x,y,z,a,e1,e2,g1,g2,lo,hi,kind] of W){
   // Steel poles beside the track with an arm over it, or a pair with a beam or span wire between.
   const c=kind?'#4d5a52':'#6b5b4b',sx=Math.sin(a),sz=Math.cos(a),top=y+(kind?6.9:8.1),at=(o,h)=>V3(x+sx*o,y+h,z+sz*o);
   for(const [e,gr] of[[e1,g1],[e2,g2]])if(e!==null){
    const X=x+sx*e,Z=z+sz*e;if(kind)g.cyl(X,gr-.3,Z,.12,top-gr+.3,c);else{g.bx(X,gr-.4,Z,.24,top-gr+.4,.24,c,{ry:a});g.bx(X,gr-.3,Z,.62,.5,.62,'#9c978b',{ry:a})}
    const o=addCol(X,Z,.14,.14,a,'wire pole');o.y0=gr-1;o.y1=top;t.colO.push(o)
   }
   if(kind){if(e1!==null&&e2!==null)g.rod(at(e1,6.5),at(e2,6.5),.012,'#2a2b2c');else{const e=e1??e2,f=e<0?hi:lo;g.rod(at(e,6.1),at(f,5.75),.035,c);g.rod(at(e,6.8),at((e+f)/2,5.95),.016,c)}continue}
   const hang=f=>{g.rod(at(f,7.2),at(f,6.02),.022,c);g.cyl(x+sx*f,y+7.15,z+sz*f,.07,.2,'#7c4a35')};
   if(e1!==null&&e2!==null){for(const h of[7.35,7.85])g.rod(at(e1,h),at(e2,h),.05,c);const n=Math.max(2,Math.round((e2-e1)/1.6));for(let i=0;i<n;i++)g.rod(at(lerp(e1,e2,i/n),i%2?7.35:7.85),at(lerp(e1,e2,(i+1)/n),i%2?7.85:7.35),.025,c);hang(lo);if(hi-lo>2)hang(hi)}
   else{const e=e1??e2,f=e<0?hi:lo,n=e<0?lo:hi;g.rod(at(e,7.3),at(f,7.4),.05,c);g.rod(at(e,8),at((e+f)/2,7.4),.028,c);hang(n);if(Math.abs(f-n)>2)hang(f)}
  }
 }
 /* ---- tunnels ---- */
 const lamp=s=>{const d=Math.abs((s%16+16)%16-8);return .22+.6*Math.max(0,1-d/8)};
 function tube(k){
  const g=new GB(),b=new Bed(),c={grp:new T.Group(),col:[]};
  for(const q of tubes.get(k)){
   const n=Math.max(1,Math.ceil(q.l/4.1)),H=CEIL[q.m],flat=q.L===0||q.R===0,wall='#837d73';
   for(let i=0;i<n;i++){
    const f=i/n,f1=(i+1)/n,k0=flat?.9:lamp(q.s+f*q.l),k1=flat?.9:lamp(q.s+f1*q.l);
    steel(g,q,f,f1,k0,k1);
    b.strip(at(q,f,-1.52,.04),at(q,f,1.52,.04),at(q,f1,1.52,.04),at(q,f1,-1.52,.04),q.s+f*q.l,q.s+f1*q.l,k0,k1,.87);
    for(const [e,v] of[[-1,q.L],[1,q.R]]){
     const r=v===0?EDGE[q.m]:Math.abs(v);
     ribbon(g,q,f,f1,e*1.5,.035,e*Math.max(1.52,r),.035,'#5f5b54',k0,k1);
     ribbon(g,q,f,f1,0,H,e*r,H,'#5e5a53',.65*k0,.65*k1);
     if(v>0){
      const w=at(q,(f+f1)/2,e*r,0),st=Stations.wallAt(w[0],w[2],w[1],q.m);
      if(st){
       // Across the track from a platform the wall wears the station's own tile and name.
       if(st.skin){c.skin??=new Tilework.Skin();const h=H-.02,a=at(q,f,e*r,0),b=at(q,f1,e*r,0);Tilework.strip(c.skin,st.skin,a,b,h,q.s+f*q.l,q.s+f1*q.l,.92);continue}
       const z=e*(r-.03),t=st.tile;ribbon(g,q,f,f1,e*r,0,e*r,1.0,wall,k0,k1);ribbon(g,q,f,f1,e*(r-.42),.9,e*r,.9,'#918b80',.9,.9);ribbon(g,q,f,f1,e*(r-.42),0,e*(r-.42),.9,'#6c675e',.8,.8);
       ribbon(g,q,f,f1,z,.9,z,3.15,t,.9,.9);ribbon(g,q,f,f1,z,3.15,z,3.49,st.band,.9,.9);ribbon(g,q,f,f1,z,3.49,z,H,st.upper,.78,.78);
       if(st.stripe)for(let j=0;j<3;j++){const u=lerp(f,f1,(j+.35)/3),v=lerp(f,f1,(j+.55)/3);ribbon(g,q,u,v,e*(r-.036),.9,e*(r-.036),3.15,st.stripe,.9,.9)}
       for(let y=1.52;y<3.1;y+=.62)ribbon(g,q,f,f1,e*(r-.034),y,e*(r-.034),y+.012,'#8f8a7f',.75,.75);
       const s0=q.s+f*q.l,s1=q.s+f1*q.l;if(Math.floor(s0/14)!==Math.floor(s1/14)){const v=at(q,(f+f1)/2,e*(r-.06),2.3),ix=at(q,(f+f1)/2,0,2.3);Stations.plate(c.grp,st.st,v,Math.atan2(ix[0]-v[0],ix[2]-v[2]))}
       continue
      }
      ribbon(g,q,f,f1,e*r,0,e*r,H,wall,k0,k1);
      ribbon(g,q,f,f1,e*(r-.42),.9,e*r,.9,'#918b80',k0,k1);ribbon(g,q,f,f1,e*(r-.42),0,e*(r-.42),.9,'#6c675e',k0,k1);
      ribbon(g,q,f,f1,e*(r-.05),2.7,e*(r-.05),2.82,'#2f3033',k0,k1);ribbon(g,q,f,f1,e*(r-.05),3.0,e*(r-.05),3.06,'#4b3a2c',k0,k1)
     }
    }
    if(q.m!=='T')for(const o of[1.32])ribbon(g,q,f,f1,-o-.07,.34,-o+.07,.34,'#bfae7c',k0,k1);
    if(q.m!=='S')ribbon(g,q,f,f1,-.02,H-.16,.02,H-.16,'#2a2b2c')
   }
   const a=yaw(q);
   // Columns stand between open neighbours, lamps on the walls.
   if(q.R<0)for(let s=Math.ceil(q.s/6)*6;s<q.s+q.l;s+=6){const p=at(q,(s-q.s)/q.l,-q.R,0);g.bx(p[0],p[1],p[2],.34,H,.2,'#6f6d64',{ry:a})}
   for(let s=Math.floor(q.s/16)*16+8;s<q.s+q.l;s+=16)if(s>=q.s)for(const [e,v] of[[-1,q.L],[1,q.R]])if(v>0){const p=at(q,(s-q.s)/q.l,e*(v-.08),3.3);g.box(p[0],p[1],p[2],1.1,.14,.1,'#fff1cf',{ry:a})}
   // Where a wall steps aside a cross wall closes the gap.
   for(const [e,v,p] of[[-1,q.L,q.pl],[1,q.R,q.pr]])if(p!==null){
    const u=v===0?EDGE[q.m]:Math.abs(v),w=p===0?EDGE[q.m]:Math.abs(p);
    if(Math.abs(u-w)>.12&&(v>0||p>0)){g.quad(at(q,0,e*u,0),at(q,0,e*w,0),at(q,0,e*w,H),at(q,0,e*u,H),wall);dim(g,.5,.5)}
   }
  }
  c.skin?.add(c.grp);if(g.p.length)c.grp.add(new T.Mesh(g.geo(),lit));if(b.p.length)c.grp.add(b.mesh(tubeBed));
  return c
 }
 const EDGE={S:1.55,R:1.66,T:1.42};
 // How far a cut reaches to each side. With another track there it has no wall, but a
 // railroad car is 1.6 m to its side already and swings out on curves.
 const half=(q,v)=>Math.abs(v)||(q.m==='R'?1.9:1.6);
 /* ---- openings in the drawn ground ---- */
 const quadHole=(p,y0,y1)=>({p,y0,y1,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))});
 // Where a road's bank crosses the line, land too high for grade() still slopes down into open
 // track: there the piece is a cut too. Asks only about tile t and the land past the city
 // limit, which nobody grades: the next city tile may not be graded yet.
 const banked=(q,t)=>[0,.5,1].some(f=>[-1.7,0,1.7].some(o=>{
  const p=at(q,f,o,0);if(Survey.at(p[0],p[2])&&(Math.floor(p[0]/128)!==t.i||Math.floor(p[2]/128)!==t.j))return false;
  const h=Rebuild.sample(p[0],p[2])??Outer.height(p[0],p[2]);return h!==null&&h>p[1]+.8
 }));
 function parts(q,t){
  if(q.live!==undefined||q.kind!==GROUND&&(q.kind!==BRIDGE&&q.kind!==STREET||q.m==='T'))return [q];
  const n=Math.ceil(q.l/3),mix=(a,b,f)=>a.map((v,i)=>lerp(v,b[i],f)),P=Array.from({length:n},(_,i)=>{const f=i/n,g=(i+1)/n;return {...q,a:mix(q.a,q.b,f),b:mix(q.a,q.b,g),na:mix(q.na,q.nb,f),nb:mix(q.na,q.nb,g),l:q.l/n,s:q.s+q.l*f}});
  let any=false;for(const p of P)if(banked(p,t)){p.kind=CUT;any=true}
  return any?P:[q]
 }
 function holes(t){
  const x=t.i*128,z=t.j*128,out=[],seen=new Set();
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const L of [cuts,open])for(const o of L.get(tkey(t.i+i,t.j+j))||[])for(const q of L===cuts?[o]:parts(o,t)){
   if(seen.has(q)||q.kind!==CUT)continue;seen.add(q);
   const l=half(q,q.L),r=half(q,q.R),f=[[0,-l],[1,-l],[1,r],[0,r]].map(([f,o])=>{const p=at(q,f,o,0);return [p[0],p[2]]});
   const h=quadHole(f,Math.min(q.a[1],q.b[1])-1.5,Math.max(q.a[1],q.b[1])+5);
   if(h.x1>x&&h.x0<x+128&&h.z1>z&&h.z0<z+128)out.push(h)
  }
  return out.concat(typeof Stations==='undefined'?[]:Stations.holes(t),Cuts.holes(t))
 }
 // Tunnels near the surface: where the land dips under their roof it must not run on inside them.
 const land=(x,z)=>{const h=Survey.at(x,z)?.h;if(!h)return Outer.height(x,z)??1e3;const u=(x/128-Math.floor(x/128))*32,v=(z/128-Math.floor(z/128))*32,k=Math.floor(u)+33*Math.floor(v);return Math.min(h[k],h[k+1],h[k+33],h[k+34])/100};
 const shallow=(i,j)=>{
  const k=tkey(i,j);if(low.has(k))return low.get(k);
  const r=(caps.get(k)||[]).filter(q=>Math.min(land(q.a[0],q.a[2]),land(q.b[0],q.b[2]),land((q.a[0]+q.b[0])/2,(q.a[2]+q.b[2])/2))<Math.max(q.a[1],q.b[1])+CEIL[q.m]+(q.m==='T'?10:4));
  low.set(k,r);return r
 };
 /** The highest tunnel roof under a building's walls, so its cellar can stop there. */
 function lid(ring,bottom,ground){
  let y=-1e3,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of ring){x0=Math.min(x0,x-3);x1=Math.max(x1,x+3);z0=Math.min(z0,z-3);z1=Math.max(z1,z+3)}
  const L=[];for(let a=Math.floor(x0/128);a<=Math.floor(x1/128);a++)for(let b=Math.floor(z0/128);b<=Math.floor(z1/128);b++)for(const q of caps.get(tkey(a,b))||[]){
   const top=Math.max(q.a[1],q.b[1])+CEIL[q.m]+.15;if(top>bottom&&top<ground+1&&Math.max(q.a[0],q.b[0])>x0&&Math.min(q.a[0],q.b[0])<x1&&Math.max(q.a[2],q.b[2])>z0&&Math.min(q.a[2],q.b[2])<z1)L.push(q)
  }
  const halls=typeof Stations!=='undefined'&&Stations.roof;
  if(halls)for(let n=0;n<ring.length;n++){const [a,b]=ring[n],[c,d]=ring[(n+1)%ring.length],m=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/2));for(let k=0;k<m;k++){const top=halls(lerp(a,c,k/m),lerp(b,d,k/m))+.15;if(top>y&&top>bottom&&top<ground+1)y=top}}
  if(!L.length)return y;
  for(let n=0;n<ring.length;n++){
   const [a,b]=ring[n],[c,d]=ring[(n+1)%ring.length],m=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/2));
   for(const q of L){
    if(Math.max(q.a[0],q.b[0])<Math.min(a,c)-3||Math.min(q.a[0],q.b[0])>Math.max(a,c)+3||Math.max(q.a[2],q.b[2])<Math.min(b,d)-3||Math.min(q.a[2],q.b[2])>Math.max(b,d)+3)continue;
    const u=q.b[0]-q.a[0],v=q.b[2]-q.a[2],top=Math.max(q.a[1],q.b[1])+CEIL[q.m]+.15;if(top<y)continue;
    for(let k=0;k<=m;k++){const x=lerp(a,c,k/m),z=lerp(b,d,k/m),f=clamp(((x-q.a[0])*u+(z-q.a[2])*v)/(u*u+v*v));if(Math.hypot(q.a[0]+u*f-x,q.a[2]+v*f-z)<2.4){y=top;break}}
   }
  }
  return y
 }
 function sinks(t){
  const out=[];
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of shallow(t.i+i,t.j+j)){
   const l=(Math.abs(q.L)||1.7)+.03,r=(Math.abs(q.R)||1.7)+.03,e=.15/q.l;
   out.push(quadHole([[-e,-l],[1+e,-l],[1+e,r],[-e,r]].map(([f,o])=>{const p=at(q,f,o,0);return [p[0],p[2]]}),Math.min(q.a[1],q.b[1])-.4,Math.max(q.a[1],q.b[1])+CEIL[q.m]-.1));out.at(-1).all=true
  }
  return out
 }
 const LAND=/^(Street|Street surface|Curbs|Beyond|Road bridges|30th Street)/;
 function clip(t,cells){
  if(!ready)return;
  const S=cells?cells.flatMap(([i,j])=>sinks({i,j})):sinks(t);
  if(S.length)t.group.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&LAND.test(m.name)&&m.geometry.attributes.position){m.updateWorldMatrix(true,false);Metro.punch(m,S)}});
  const C=cells?cells.flatMap(([i,j])=>Stations.cutLand({i,j})):Stations.cutLand(t);
  if(C.length)t.group.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&/^(Street|Curbs|Beyond)/.test(m.name)&&m.geometry.attributes.position){m.updateWorldMatrix(true,false);Metro.punch(m,C)}});
  const H=cells?cells.flatMap(([i,j])=>holes({i,j})):holes(t);if(!H.length)return;
  const list=[];t.group.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.geometry.attributes.position&&!m.name.startsWith('Railway')&&!m.name.startsWith('Station'))list.push(m)});
  // Curbs and the skirts of the outer land go with their upright faces, or those hang over the cut.
  const A=H.map(h=>({...h,all:true}));
  for(const m of list){m.updateWorldMatrix(true,false);Metro.punch(m,/^(Curbs|Beyond)/.test(m.name)?A:H)}
 }
 // The 4 m land grid cannot follow a ballast bed: seat it just below the track.
 function grade(t,D){
  if(!ready)return;if(typeof SuburbRail!=='undefined')SuburbRail.grade(t,D,open);const h=D.h;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of open.get(tkey(t.i+a,t.j+b))||[]){
   if(q.kind!==GROUND&&q.kind!==STREET)continue;const n=Math.max(1,Math.ceil(q.l/1.5)),most=q.m==='T'?2000:900;
   for(let i=0;i<=n;i++){
    const f=i/n,y=Math.round(lerp(q.a[1],q.b[1],f)*100)-7;
    // Every square of land the train passes over goes down with all its corners.
    for(const o of[-1.95,0,1.95]){
     const p=at(q,f,o,0),x=p[0]/4-t.i*32,z=p[2]/4-t.j*32,u0=Math.floor(x),v0=Math.floor(z);
     for(const u of[u0,u0+1])for(const v of[v0,v0+1]){if(u<0||v<0||u>32||v>32||Cuts.hold((t.i*32+u)*4,(t.j*32+v)*4))continue;const k=v*33+u;if(q.kind===STREET?h[k]>y+75&&h[k]<y+2000:h[k]>y&&h[k]<y+most)h[k]=y}
    }
   }
  }
 }
 // Walls that are left keep the front they had. A wall beside the track is TRACKSIDE:
 // it has windows, but a shop there would hang its sign and awning into the trains.
 const TRACKSIDE=3;
 function fronts(rings,[,old,front]){
  const E=[];let n=0;for(const r of old)r.forEach((p,i)=>{const q=r[(i+1)%r.length];E.push([p,q,Math.hypot(q[0]-p[0],q[1]-p[1]),front[n++]||0])});
  const on=([p,q,l],[x,z])=>{const u=(q[0]-p[0])/l,v=(q[1]-p[1])/l,s=(x-p[0])*u+(z-p[1])*v;return s>-.05&&s<l+.05&&Math.abs((x-p[0])*v-(z-p[1])*u)<.05};
  return rings.flatMap(r=>r.map((a,i)=>{
   const b=r[(i+1)%r.length],e=E.find(e=>e[2]>.01&&on(e,a)&&on(e,b));
   if([.25,.5,.75].some(f=>below(lerp(a[0],b[0],f),1e3,lerp(a[1],b[1],f),3,0)))return TRACKSIDE;if(!e)return 0;
   return (b[0]-a[0])*(e[1][0]-e[0][0])+(b[1]-a[1])*(e[1][1]-e[0][1])<0?-e[3]:e[3]
  }))
 }
 const footprints=(D,t)=>{
  if(ready&&t&&typeof SuburbRail!=='undefined')SuburbRail.footprints(t,D,open);
  if(!ready||!D.b.some(b=>omit.has(b[3])||trim[b[3]]))return;
  D.b=D.b.filter(b=>!omit.has(b[3])).flatMap(b=>trim[b[3]]?trim[b[3]].map(r=>[b[0],r,fronts(r,b),b[3]]):[b])
 };
 /** Walking height inside a cut, where the ground above has been opened. */
 function floor(x,z,y){
  let best=null,d=.46;
  for(const q of cuts.get(key(x,z))||[]){
   const u=q.b[0]-q.a[0],v=q.b[2]-q.a[2],f=((x-q.a[0])*u+(z-q.a[2])*v)/(u*u+v*v);if(f<-.02||f>1.02)continue;
   const o=((x-q.a[0])*-v+(z-q.a[2])*u)/q.l;if(o<-half(q,q.L)+.3||o>half(q,q.R)-.3)continue;
   const h=lerp(q.a[1],q.b[1],clamp(f))+.05,e=Math.abs(h-y);if(e<d){d=e;best=h}
  }
  return best
 }
 function stream(view,all){
  if(!ready)return;
  const i=Math.floor(view.x/128),j=Math.floor(view.z/128),todo=[];
  for(let a=-3;a<4;a++)for(let b=-3;b<4;b++){const k=tkey(i+a,j+b),d=Math.hypot(a,b);if(d<3.2&&tubes.has(k)&&!built.has(k))todo.push([d,k])}
  todo.sort((a,b)=>a[0]-b[0]);
  for(const [,k] of all?todo:todo.slice(0,1)){const c=tube(k);c.grp.traverse(m=>{m.matrixAutoUpdate=false;m.updateMatrix()});c.i=Math.floor((k+2048)/4096);c.j=k-c.i*4096;root.add(c.grp);built.set(k,c)}
  // Across the river there are no city tiles for the tracks to belong to.
  for(let a=-4;a<5;a++)for(let b=-4;b<5;b++){const k=tkey(i+a,j+b);if(Math.hypot(a,b)<4.4&&open.has(k)&&!beyond.has(k)&&Outer.has(i+a,j+b)&&!Survey.at((i+a+.5)*128,(j+b+.5)*128)){const t={i:i+a,j:j+b,colO:[],group:new T.Group()};build(t);W.city.add(t.group);beyond.set(k,t);if(!all)break}}
  for(const [k,t] of beyond)if(Math.hypot(t.i-i,t.j-j)>5.3){disposeTree(t.group);t.colO.forEach(rmCol);beyond.delete(k)}
  for(const [k,c] of built)if(Math.hypot(c.i-i,c.j-j)>4.6){disposeTree(c.grp);built.delete(k)}
 }
 /** Is a point inside a tunnel tube? Used to decide whether the city can be hidden. */
 function inside(x,y,z,m=9){
  for(const k of new Set([key(x,z),key(x-m,z-m),key(x+m,z+m),key(x-m,z+m),key(x+m,z-m)]))for(const q of tubes.get(k)||[]){
   if(y<q.a[1]-1||y>q.a[1]+CEIL[q.m]+.3)continue;
   const u=q.b[0]-q.a[0],v=q.b[2]-q.a[2],f=clamp(((x-q.a[0])*u+(z-q.a[2])*v)/(u*u+v*v)),d=Math.hypot(q.a[0]+u*f-x,q.a[2]+v*f-z);if(d<m)return true
  }
  return false
 }
 /** Does open track pass within r metres of a point, at least `rise` metres below it? */
 function below(x,y,z,r,rise){
  const i=Math.floor(x/128),j=Math.floor(z/128);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of open.get(tkey(i+a,j+b))||[]){
   const u=q.b[0]-q.a[0],v=q.b[2]-q.a[2],f=clamp(((x-q.a[0])*u+(z-q.a[2])*v)/(u*u+v*v));
   if(q.kind!==STREET&&Math.hypot(q.a[0]+u*f-x,q.a[2]+v*f-z)<r&&y-lerp(q.a[1],q.b[1],f)>rise)return true
  }
  return false
 }
 const nearest=(L,x,z,y)=>{
  let best=null,d=1.1;for(const q of L||[]){const u=q.b[0]-q.a[0],v=q.b[2]-q.a[2],f=clamp(((x-q.a[0])*u+(z-q.a[2])*v)/(u*u+v*v)),e=Math.hypot(q.a[0]+u*f-x,q.a[2]+v*f-z)+Math.max(0,Math.abs(lerp(q.a[1],q.b[1],f)-y)-.6);if(e<d){d=e;best=q}}return best
 };
 const seek=(x,z,y)=>{let q=null;for(const k of new Set([key(x,z),...[-2,2].flatMap(o=>[key(x+o,z),key(x,z+o)])]))if(q=nearest(open.get(k),x,z,y)||nearest(tubes.get(k),x,z,y))break;return q};
 /** What the track at a point runs on. */
 const kindAt=(x,z,y)=>seek(x,z,y)?.kind??GROUND;
 /** Height the car stands on: ballast level, or as if there were ballast under a street rail. */
 // No answer until the street here and the decks beside it are drawn. Trains keep
 // the first one they get, and one read too early left cars metres under a bridge.
 const coming=(x,z)=>{const p=Math.floor(x/1024)+'_'+Math.floor(z/1024);return Geography.available.has(p)&&!Geography.resident.has(p)}; // the city's own page is not here yet
 const drawn=(x,z)=>!Survey.at(x,z)?!coming(x,z)&&Outer.height(x,z)!==null:[-16,16].every(a=>[-16,16].every(b=>!Survey.at(x+a,z+b)||Rebuild.tiles.has(key(x+a,z+b))));
 const flush=(x,z,y)=>{const q=seek(x,z,y);if(!q||q.kind!==STREET)return y;return drawn(x,z)?deckAt(x,z,y)+.056-.17:undefined};
 function init(){root=new T.Group();root.name='Railway tunnels';W.scene.add(root);materials()}
 return {load,init,lid,seek,below,grade,kindAt,flush,build,clip,footprints,floor,stream,inside,holes,quadHole,EDGE,CEIL,get data(){return D},get root(){return root},get lit(){return lit},get beds(){return [bed,tubeBed]},open,tubes}
})();
