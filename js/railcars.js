/* Rolling stock at real size: Broad Street B-IV (the game's own art, to
   length), PATCO, Silverliner V, the Kawasaki city trolley and the PCC II of
   Girard Avenue. x is right, y up from the car floor, -z the way it faces. */
const RailCars=(()=>{
 const T=T3,made=new Map();
 // floor: height of the car floor above the ballast. doors: middles along the car.
 const SPEC={
  B:{L:20.6,W:3.05,floor:1.19,doors:[-6.9,0,6.9],dw:1.3,sides:'LR',truck:7.2,low:0},
  P:{L:20.68,W:3.09,floor:1.19,doors:[-6.1,6.1],dw:1.35,sides:'LR',truck:7.1,sill:.86,head:1.93,y1:2.22,top:2.62,skirt:-.42,shell:'#c9ced1',roof:'#a6abad',nose:.45,taper:.12,rake:.1,front:'#23262a',
   bands:[[.62,.1,'#c8202f']],wall:'#e6e3da',seat:'#2f4c77',floorC:'#53565c',under:'#3a3d40',seats:'pair',low:0},
  R:{L:25.9,W:3.2,floor:1.27,doors:[-7.4,7.4],dw:1.28,sides:'LR',truck:9.1,sill:.92,head:1.98,y1:2.3,top:2.74,skirt:-.5,shell:'#c3c8cb',roof:'#8f9698',nose:.9,taper:.2,rake:.34,front:'#1d2d52',
   bands:[[-.18,.16,'#1f4f9e'],[.0,.07,'#c8202f']],wall:'#e7e8e4',seat:'#27477f',floorC:'#4b5057',under:'#34383b',seats:'pair',panto:1,low:1},
  T:{L:15.24,W:2.59,floor:.98,doors:[-6.35,.75],dw:1.25,sides:'R',truck:4,sill:.82,head:1.86,y1:2.12,top:2.44,skirt:-.52,shell:'#eceee9',roof:'#c9ccc8',nose:.75,taper:.22,rake:.22,rear:.75,front:'#eceee9',
   bands:[[.44,.13,'#c8202f'],[.3,.1,'#1f4f9e']],wall:'#e9e8e0',seat:'#355f9a',floorC:'#4a4c50',under:'#2f3234',seats:'trolley',pole:1,low:1},
  G:{L:14.17,W:2.54,floor:.95,doors:[-5.95,.55],dw:1.2,sides:'R',truck:3.5,sill:.84,head:1.76,y1:2.08,top:2.42,skirt:-.55,shell:'#2c5a41',upper:'#ece2bf',roof:'#8b9190',nose:1.0,taper:.5,rake:.3,rear:1.15,front:'#2c5a41',
   bands:[[.7,.13,'#7c2a2a']],wall:'#ddd6bd',seat:'#2d6a4b',floorC:'#4b4038',under:'#26292a',seats:'trolley',pole:1,low:1,round:1},
  // Norristown High Speed Line N-5, and the double-ended Kawasaki of the Media and Sharon Hill lines.
  N:{L:19.96,W:3.0,floor:1.19,doors:[-6.6,6.6],dw:1.2,sides:'LR',truck:6.6,sill:.88,head:1.94,y1:2.24,top:2.62,skirt:-.44,shell:'#c9ced1',roof:'#a6abad',nose:.4,taper:.12,rake:.12,rear:.4,front:'#23262a',
   bands:[[.6,.1,'#84329b'],[.46,.06,'#c8202f']],wall:'#e6e3da',seat:'#5a3f78',floorC:'#53565c',under:'#3a3d40',seats:'pair',low:0},
  K:{L:16.15,W:2.72,floor:.98,doors:[-5.6,5.6],dw:1.25,sides:'LR',truck:4.4,sill:.82,head:1.86,y1:2.12,top:2.44,skirt:-.52,shell:'#eceee9',roof:'#c9ccc8',nose:.7,taper:.2,rake:.22,rear:.7,front:'#eceee9',
   bands:[[.44,.13,'#c8202f'],[.3,.1,'#1f4f9e']],wall:'#e9e8e0',seat:'#355f9a',floorC:'#4a4c50',under:'#2f3234',seats:'pair',panto:1,pz:3.4,low:1}
 };
 function body(k,cab){
  const s=SPEC[k],g=new GB(),gl=new GB(),hw=s.W/2,hl=s.L/2,n0=cab?s.nose:.0,n1=s.rear||0,zA=-hl+n0,zB=hl-n1,y0=s.sill,y1=s.head,yt=s.y1,yb=s.skirt,up=s.upper||s.shell,dark='#2b2f33';
  const arc=[];for(let i=0;i<=6;i++){const a=Math.PI*i/6;arc.push([hw*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.62),yt+(s.top-yt)*Math.pow(Math.sin(a),.72)])}
  // Floor, ceiling, light strips and the roof.
  g.box(0,-.05,0,s.W-.08,.1,s.L-.3,s.floorC);g.box(0,.004,0,.72,.008,s.L-1.2,'#6a6c70');
  g.box(0,yt+.02,(zA+zB)/2,s.W-.1,.04,zB-zA,'#efede6');for(const x of[-.42,.42])g.box(x,yt-.006,(zA+zB)/2,.17,.02,zB-zA-1,'#fff8e6',{glow:1.6});
  const ring=(z,f,d)=>arc.map(([x,y])=>[x*f,yt+(y-yt)*(1-d)-d*.12,z]);
  const loft=(A,B,c)=>{for(let i=1;i<A.length;i++)g.quad(A[i-1],A[i],B[i],B[i-1],c)};
  loft(ring(zA,1,0),ring(zB,1,0),s.roof);
  for(const sd of[-1,1]){
   const x=sd*hw,D=s.sides.includes(sd<0?'L':'R')?s.doors:[],E=[zA,...D.flatMap(d=>[d-s.dw/2,d+s.dw/2]),zB];
   const slab=(a,b,p,q,c)=>g.box(x-sd*.03,(p+q)/2,(a+b)/2,.06,q-p,b-a,c);
   for(let i=0;i<E.length;i+=2){
    const a=E[i],b=E[i+1],l=b-a;if(l<.03)continue;
    slab(a,b,yb,y0,s.shell);slab(a,b,y1,yt,up);g.box(x-sd*.075,y0/2,(a+b)/2,.03,y0,l,s.wall);g.box(x-sd*.075,(y1+yt)/2,(a+b)/2,.03,yt-y1,l,s.wall);
    const n=Math.max(1,Math.round(l/(k==='G'?1.05:k==='T'?1.35:1.62)));
    for(let j=0;j<=n;j++){const z=clamp(a+l*j/n,a+.07,b-.07);g.box(x-sd*.04,(y0+y1)/2,z,.08,y1-y0,.14,k==='G'?up:j%n?dark:s.shell)}
    gl.quad([x-sd*.03,y0,a],[x-sd*.03,y0,b],[x-sd*.03,y1,b],[x-sd*.03,y1,a],'#223038');
    if(k==='G')for(let j=0;j<n;j++)g.box(x-sd*.035,y1-.18,a+l*(j+.5)/n,.05,.05,l/n,up);
    for(const [y,h,c] of s.bands)g.box(x+sd*.004,y,(a+b)/2,.012,h,l,c)
   }
   for(const d of D){
    g.box(x-sd*.04,(2.04+yt)/2,d,.08,yt-2.04,s.dw,up);g.box(x-sd*.04,yb/2-.04,d,.08,-yb-.08,s.dw,s.shell);g.box(x-sd*.1,.012,d,.2,.024,s.dw,'#e2ba34');
    if(s.sides==='R')for(const h of[-.3,-.62])g.box(x-sd*.16,h+.04,d,.34,.05,s.dw-.1,'#5a5d60')
   }
   // The tapering ends.
   for(const [e,z0,n,use] of[[-1,zA,n0,cab],[1,zB,n1,!!s.rear]])if(use&&n>.02){
    const z1=z0+e*n,t=sd*(hw-s.taper),q=(y,f=0)=>[x+(t-x)*f,y,z0+(z1-z0)*f],r=y=>y>y0?s.rake*(y-y0)/(yt-y0)*e:0,P=(y,f)=>{const v=q(y,f);v[2]-=r(y)*f;return v};
    g.quad(P(yb,0),P(yb,1),P(y0,1),P(y0,0),s.shell);g.quad(P(y1,0),P(y1,1),P(yt,1),P(yt,0),up);g.quad(P(y0,0),P(y0,.22),P(y1,.22),P(y1,0),up);g.quad(P(y0,.86),P(y0,1),P(y1,1),P(y1,.86),up);
    gl.quad(P(y0,.22),P(y0,.86),P(y1,.86),P(y1,.22),'#223038');for(const [y,h,c] of s.bands)g.quad(P(y-h/2,0).map((v,i)=>i?v:v+sd*.006),P(y-h/2,1).map((v,i)=>i?v:v+sd*.006),P(y+h/2,1).map((v,i)=>i?v:v+sd*.006),P(y+h/2,0).map((v,i)=>i?v:v+sd*.006),c)
   }
   seats(g,k,s,sd,E,zA,zB,cab)
  }
  end(g,gl,k,s,-1,cab,zA,n0,arc,ring,loft);end(g,gl,k,s,1,!!s.rear,zB,n1,arc,ring,loft);
  if(s.glide)keel(g,s);else under(g,s,k);if(k!=='P'&&k!=='N')top(g,s,k);return [g,gl]
 }
 function end(g,gl,k,s,e,cab,z0,n,arc,ring,loft){
  const hw=s.W/2,y0=s.sill,y1=s.head,yt=s.y1,yb=s.skirt,w=cab?hw-s.taper:hw,z=z0+e*n,r=y=>cab&&y>y0?s.rake*(y-y0)/(yt-y0)*e:0,q=(x,y,o=0)=>[x,y,z-r(y)+e*o],up=s.upper||s.front;
  if(!cab){
   // Blind end with a gangway door.
   for(const x of[-1,1])g.box(x*(hw/2+.24),(yb+yt)/2,z0-e*.03,hw-.48,yt-yb,.06,s.shell);g.box(0,1,z0-e*.03,.96,2,.05,'#8d9498');g.box(0,yt-.1,z0-e*.03,.96,.3,.06,s.shell);g.box(0,1.35,z0+e*.005,.5,.8,.02,'#27343c');
   const A=ring(z0,1,0);for(let i=1;i<A.length;i++)g.quad([0,yt,z0],A[i-1],A[i],A[i],s.shell);return
  }
  const f=w/hw,A=ring(z0,1,0),B=ring(z-r(yt),f,.35);loft(A,B,s.roof);for(let i=1;i<B.length;i++)g.quad([0,yt-.04,z-r(yt)],B[i-1],B[i],B[i],up);
  g.quad(q(-w,yb),q(w,yb),q(w,y0-.1),q(-w,y0-.1),e<0?s.front:s.shell);g.quad(q(-w,y1),q(w,y1),q(w,yt),q(-w,yt),e<0&&k!=='G'?'#17191c':up);
  // Windscreen: two panes, or one in the middle of a gangway-less front.
  const lo=y0-.1,m=k==='P'?.42:.05;for(const x of[-1,1]){gl.quad(q(x*m,lo),q(x*(w-.1),lo),q(x*(w-.1),y1),q(x*m,y1),'#1a242b');g.quad(q(x*(w-.1),lo),q(x*w,lo),q(x*w,y1),q(x*(w-.1),y1),up)}
  g.quad(q(-m,lo),q(m,lo),q(m,y1),q(-m,y1),k==='P'?'#c9ced1':'#23262a');if(k==='P')gl.quad(q(-.26,1.02,.02),q(.26,1.02,.02),q(.26,1.8,.02),q(-.26,1.8,.02),'#1a242b');
  for(const [y,h,c] of s.bands)g.quad(q(-w,y-h/2,.006),q(w,y-h/2,.006),q(w,y+h/2,.006),q(-w,y+h/2,.006),c);
  const lamp=(x,y,c,gw,R=.1)=>{g.add('cyl',x,y,z-r(y)+e*.02,R,.06,R,c,{rx:Math.PI/2,glow:gw});g.add('cyl',x,y,z-r(y)+e*.008,R+.035,.05,R+.035,'#2a2d30',{rx:Math.PI/2})};
  if(e<0){if(k==='G')lamp(0,.35,'#fff4d6',4,.15);else for(const x of[-1,1])lamp(x*(w-.36),k==='R'?-.05:.2,'#fff4d6',4,.11);for(const x of[-1,1])lamp(x*(w-.2),k==='G'?-.05:-.22,'#ff3a24',.7,.06);g.box(w*.35,lo+.34,z-r(lo+.3)+e*.03,.04,.62,.02,'#111',{rz:.5});
   g.box(-.42*w,.5,z0-.1+.2,.7,.5,.35,'#30353a');g.box(-.42*w,.78,z0+.02+.2,.72,.05,.42,'#1d2125',{rx:-.3});g.box(-.42*w,.45,z0+1.05,.46,.09,.46,'#22262b');g.box(-.42*w,.8,z0+1.26,.46,.62,.08,'#22262b')}
  else for(const x of[-1,1])lamp(x*(w-.24),.12,'#ff3a24',2,.09);
  g.box(0,yb+.1,z+e*.09,w*1.55,.2,.2,'#24272a');g.box(0,yb-.02,z+e*.3,.22,.2,.5,'#1d2022')
 }
 function seats(g,k,s,sd,E,zA,zB,cab){
  const x=sd*s.W/2,c=s.seat;
  for(let i=0;i<E.length;i+=2){
   let a=E[i]+(i===0&&cab?1.9:.22),b=E[i+1]-.22;if(b-a<.7)continue;
   const w=s.seats==='pair'?.98:sd>0||k==='G'&&i===0?.5:.92,n=Math.floor((b-a)/.84),o=(b-a-n*.84)/2;
   for(let j=0;j<n;j++){const z=a+o+(j+.5)*.84;g.box(x-sd*(w/2+.1),.43,z,w,.1,.46,c);g.box(x-sd*(w/2+.1),.8,z+.24,w,.68,.08,c,{rx:.1});g.box(x-sd*(w/2+.1),.2,z,.12,.4,.36,'#4a4e52');g.box(x-sd*(w+.06),1.12,z+.27,.05,.09,.1,'#d5d9da')}
  }
  for(let i=1;i<E.length-1;i++)g.bx(x-sd*1.0,0,E[i]+(i%2?-.1:.1),.035,s.y1,.035,'#d9dcde');
  g.box(sd*.55,s.y1-.24,(zA+zB)/2,.03,.03,zB-zA-2,'#d9dcde');for(let z=zA+1.6;z<zB-1.4;z+=1.05){g.box(sd*.55,s.y1-.33,z,.02,.16,.03,'#3a3c40');g.box(sd*.55,s.y1-.44,z,.02,.04,.14,'#e9e6df')}
 }
 function under(g,s,k){
  const rail=-s.floor+.17,R=k==='T'||k==='G'?.33:.36,dw=s.W-.5;
  g.box(0,-.26,0,s.W-.24,.36,s.L-1.6,s.under);
  for(const t of[-s.truck,s.truck]){for(const x of[-.86,.86])g.box(x,rail+R+.08,t,.14,.26,2.7,'#2a2d2f');g.box(0,rail+R+.12,t,1.7,.2,.5,'#2a2d2f');
   for(const a of[-1,1]){g.add('cyl',0,rail+R,t+a*1.05,.06,1.55,.06,'#3b3e40',{rz:Math.PI/2});for(const x of[-.735,.735])g.add('cyl24',x,rail+R,t+a*1.05,R,.12,R,'#6b6e70',{rz:Math.PI/2})}}
  for(const [z,l,h] of[[-2.2,1.7,.5],[.3,2.2,.46],[2.7,1.3,.54]])for(const x of[-1,1])g.box(x*(dw/2-.24),-.5-h/8,z*s.L/20,.55,h,l*s.L/22,'#3f4346')
 }
 // Under a skytrain or a flying bullet: a smooth belly and two bands of light.
 function keel(g,s){
  g.box(0,s.skirt/2-.1,0,s.W-.2,-s.skirt,s.L-2*s.nose,s.shell);g.box(0,s.skirt-.08,0,1.9,.16,s.L-2*s.nose-.6,'#2b2d31');for(const x of[-.72,.72])g.box(x,s.skirt-.18,0,.22,.06,s.L-2*s.nose-1.4,s.seat,{glow:2.6})
 }
 function top(g,s,k){
  const y=s.top;
  if(k==='B'||k==='R')for(const z of[-6.5,3.4])g.box(0,y+.02,z,1.7,.26,3.6,'#757b7e');
  if(k==='R'){for(const x of[-.62,.62])for(const z of[7.1,8.7])g.bx(x,y-.06,z,.1,.2,.1,'#7c4a35')}
  if(k==='T'){g.box(0,y+.05,-2.4,1.5,.26,3.2,'#b9bdb9');g.box(0,y+.06,4.2,.9,.16,1.5,'#7b8180')}
  if(k==='G'){g.box(0,y+.03,-.6,.95,.16,6.8,'#7f8684');g.box(0,y+.08,3.7,.8,.14,1.3,'#565c5b')}
 }
 // One sliding leaf. s: which way it opens along the car.
 function leaf(k){
  const id='leaf'+k;if(made.has(id))return made.get(id);
  const s=SPEC[k],g=new GB(),w=s.dw/2,c=k==='G'?s.shell:k==='T'?'#dfe2dd':'#b7bdc0';
  g.box(0,.42,0,.05,.86,w-.015,c);g.box(0,1.95,0,.05,.18,w-.015,s.upper||c);for(const z of[-w/2+.05,w/2-.05])g.box(0,1.36,z,.05,1.04,.09,s.upper||c);g.box(0,1.36,0,.02,1.02,w-.18,'#27343c');
  const geo=g.geo();geo.userData.shared=true;made.set(id,geo);return geo
 }
 let glass;
 /** Merged meshes of one car: what is always drawn, its closed doors, and the leaves. */
 function proto(k,cab){
  const id=k+cab;if(made.has(id))return made.get(id);
  glass??=new T.MeshStandardMaterial({color:'#4c6470',transparent:true,opacity:.42,roughness:.12,metalness:.3,side:T.DoubleSide,depthWrite:false});
  const s=SPEC[k],[g,gl]=body(k,cab),a=g.geo(),b=gl.geo(),c=new GB();a.userData.shared=b.userData.shared=true;
  const L=[];for(const sd of[-1,1])if(s.sides.includes(sd<0?'L':'R'))for(const d of s.doors)for(const o of[-1,1])L.push({sx:sd,z0:d+o*s.dw/4,s:o,x:sd*(s.W/2-.02)});
  const src=leaf(k),P=src.attributes.position.array,C=src.attributes.color.array,N=src.attributes.normal.array;
  for(const q of L){const n=c.p.length/3;for(let i=0;i<P.length;i+=3){c.p.push(P[i]+q.x,P[i+1],P[i+2]+q.z0);c.n.push(N[i],N[i+1],N[i+2]);c.c.push(C[i],C[i+1],C[i+2]);c.g.push(0)}for(const i of src.index.array)c.i.push(i+n)}
  const doors=c.geo();doors.userData.shared=true;const out={s,body:a,glass:b,doors,L};made.set(id,out);return out
 }
 /** A new car: {grp, close(on), open(side, amount)} */
 function make(k,cab){
  const grp=new T.Group(),s=SPEC[k],car={grp,s,leaves:null};if(s.make)return s.make(car);
  if(k==='B')return artCar(car,cab);
  const p=proto(k,cab),m=new T.Mesh(p.body,MAT.vc);m.castShadow=true;m.receiveShadow=true;grp.add(m,new T.Mesh(p.glass,glass));const shut=new T.Mesh(p.doors,MAT.vc);grp.add(shut);
  car.near=on=>{
   if(on&&!car.leaves){car.leaves=new T.Group();for(const q of p.L){const l=new T.Mesh(leaf(k),MAT.vc);l.position.set(q.x,0,q.z0);l.userData=q;car.leaves.add(l)}grp.add(car.leaves)}
   if(car.leaves)car.leaves.visible=on;shut.visible=!on
  };
  car.open=(side,e)=>{for(const l of car.leaves.children){const q=l.userData,o=q.sx===side?e:0;l.position.z=q.z0+q.s*o*s.dw*.46;l.position.x=q.x+q.sx*Math.min(1,o*6)*.05}};
  if(s.panto)car.arm=arm(grp,s);if(s.pole)car.arm=pole(grp,s);return car
 }
 // Pantograph and trolley pole reach whatever height the wire hangs at.
 function arm(grp,s){
  const g=new GB(),y=s.top+.12,q=new T.Group(),r=(a,b,w=.03)=>g.rod(V3(...a),V3(...b),w,'#4a4f52');
  for(const x of[-.55,.55]){r([x,0,-.75],[x,.5,0]);r([x,0,.75],[x,.5,0]);r([x,.5,0],[x*.8,1,-.3]);}r([-.55,.5,0],[.55,.5,0]);r([-.85,1,-.3],[.85,1,-.3],.035);r([-.85,1,-.3],[-1.0,.93,-.3],.03);r([.85,1,-.3],[1.0,.93,-.3],.03);
  const m=new T.Mesh(g.geo(),MAT.vc);q.add(m);q.position.set(0,y,s.pz??7.9);grp.add(q);return h=>{q.scale.y=Math.max(.15,h-s.floor-y)}
 }
 function pole(grp,s){
  const q=new T.Group(),g=new GB(),l=5.4;g.rod(V3(0,0,0),V3(0,0,l),.03,'#3c4043');g.box(0,.05,l,.07,.14,.16,'#8a5a34');q.add(new T.Mesh(g.geo(),MAT.vc));q.position.set(0,s.top+.32,1.4);grp.add(q);
  return h=>{q.rotation.x=-Math.asin(clamp((h-s.floor-s.top-.36)/l,-.05,.8))}
 }
 function artCar(car,cab){
  const p=Metro.art('B',[-5.7,0,5.7])[cab?0:1],far=p.far.clone(),kz=SPEC.B.L/17,kx=SPEC.B.W/2.9;car.grp.scale.set(kx,1,kz);car.grp.add(far);let full=null,doors=[];
  car.near=on=>{if(on&&!full){full=p.full.root.clone();full.traverse(m=>{if(m.userData.sx)doors.push(m)});car.grp.add(full)}if(full)full.visible=on;far.visible=!on};
  car.open=(side,e)=>{for(const d of doors){const u=d.userData,t=u.sx===side?e:0;d.position.z=u.z0+u.s*t*.62;d.position.x=u.sx*(1.45+t*.07)}};return car
 }
 return {SPEC,make}
})();
