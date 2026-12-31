/* What people built in the Wissahickon: the footbridges and stone bridges of the
   trails, Thomas Mill Covered Bridge, and the statues. js/wild.js asks for each
   tile's share. Where a bridge is, how long and how wide, is OpenStreetMap's;
   how it is made is judged from photos (SOURCES.md) or, for the small ones, a
   plain timber span. */
'use strict';
const WildPlaces=(()=>{
 const ground=(x,z)=>Rebuild.surface(x,z),S=FINISH,STONE=0x7d786c,CAP=0x9a9486,PLANK=0x6f6252,TIMBER=0x5a4b3a,RED=0x8e2f2b,DARK=0x33302b,MARBLE=0xd9d5c9,STEEL=0x59605c;
 let D,spans=[],cells=new Map();
 const key=(x,z)=>Math.floor(x/64)+'_'+Math.floor(z/64);
 const style=(n,k,L)=>n==='Thomas Mill Drive'?'covered':n==='Forbidden Drive'||n==='Rex Avenue'||n==="Kitchen's Lane Bridge"?'stone':n==='Lida Way Pedestrian Bridge'?'steel':'timber';
 function load(d){
  D=d;spans=[];cells=new Map();
  for(const [w,k,p,n] of D.bridges){
   let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
   const kind=style(n,k,L),b={w:kind==='covered'?4.4:kind==='stone'?Math.max(w,5.2):kind==='steel'?2.6:Math.max(w,1.5),p,n,L,kind};spans.push(b);
   // Listed wherever it can be stood on, its run-ups included.
   const seen=new Set();for(let i=1;i<p.length;i++)for(let f=0;f<=1;f+=.1){const x=p[i-1][0]+(p[i][0]-p[i-1][0])*f,z=p[i-1][1]+(p[i][1]-p[i-1][1])*f;for(const u of [-14,0,14])for(const v of [-14,0,14])seen.add(key(x+u,z+v))}
   for(const q of seen){if(!cells.has(q))cells.set(q,[]);cells.get(q).push(b)}
  }
 }
 /* The deck runs from firm ground to firm ground. The mapped end can lie on the
    slope of the bank, so each end is carried on, a few metres at most, to where
    the bank stops rising. */
 function lay(b){
  if(b.q)return b;
  const p=b.p.map(q=>q.slice()),end=p.length-1,low=b.kind==='covered'&&(ground(...p[0])<ground(...p[end])?p[0]:p[end]),out=(a,c)=>{
   const l=Math.hypot(a[0]-c[0],a[1]-c[1])||1,u=[(a[0]-c[0])/l,(a[1]-c[1])/l];let best=0,top=ground(...a);
   for(let d=1;d<=(b.kind==='stone'?8:3);d+=.5){const h=ground(a[0]+u[0]*d,a[1]+u[1]*d);if(h>top+.12){top=h;best=d}}
   return [a[0]+u[0]*best,a[1]+u[1]*best]
  };
  if(low){
   // its ramps run along the trail, which bends as soon as it leaves the bridge
   const along=(a,want)=>{
    const t=D.trails.find(t=>t[3]===b.n&&[t[2][0],t[2].at(-1)].some(q=>Math.hypot(q[0]-a[0],q[1]-a[1])<1));if(!t)return [];
    const l=Math.hypot(t[2][0][0]-a[0],t[2][0][1]-a[1])<1?t[2]:t[2].slice().reverse(),r=[];let left=want;
    for(let k=1;k<l.length&&left>0;k++){const d=Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]),f=Math.min(1,left/d);r.push([l[k-1][0]+(l[k][0]-l[k-1][0])*f,l[k-1][1]+(l[k][1]-l[k-1][1])*f]);left-=d}
    return r
   },A=along(p[0],p[0]===low?11:4),B=along(p[end],p[end]===low?11:4);
   b.i0=A.length;b.i1=B.length;p.unshift(...A.reverse());p.push(...B)
  }else{p[0]=out(p[0],p[1]);p[end]=out(p[end],p[end-1])}
  const m=p.length-1,A=p[0],B=p[m];
  const s=[0];for(let i=1;i<=m;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  b.len=s[m];b.s=s;b.ya=ground(...A)+.07;b.yb=ground(...B)+.07;
  // Over the middle it must stay clear of what it crosses.
  let rise=Math.min(.35,b.len*.012);for(let f=.1;f<.95;f+=.1){const [x,z]=(b.q=p,at(b,f*b.len));rise=Math.max(rise,Math.min(2.2,(ground(x,z)+.25-lerp(b.ya,b.yb,f))/Math.sin(f*Math.PI)))}
  b.rise=rise;b.q=p;return b
 }
 const at=(b,d)=>{let i=1;while(i<b.s.length-1&&b.s[i]<d)i++;const [a,c]=[b.q[i-1],b.q[i]],l=b.s[i]-b.s[i-1]||1,f=(d-b.s[i-1])/l;return [a[0]+(c[0]-a[0])*f,a[1]+(c[1]-a[1])*f,(c[0]-a[0])/l,(c[1]-a[1])/l]};
 // The covered bridge is level between its walls and slopes only on the way in.
 const walls=b=>{
  if(b.w0)return b.w0;const i=b.s[b.i0],e=b.s[b.s.length-1-b.i1];
  let y=-1e9;for(const d of [i,i+1,e-1,e])y=Math.max(y,ground(...at(b,d)));b.y0=y+.06;return b.w0=[i,e]
 };
 const high=(b,d)=>{
  if(b.kind!=='covered'){
   // a steep bank rises through the first metres of a deck: there the deck follows it
   const y=lerp(b.ya,b.yb,d/b.len)+b.rise*Math.sin(clamp(d/b.len)*Math.PI),o=Math.min(d,b.len-d);if(o>6||b.kind==='stone')return y;
   const [x,z]=at(b,clamp(d,0,b.len));return Math.max(y,ground(x,z)+.05)
  }
  const [i,e]=walls(b),m=b.y0;if(d>=i&&d<=e)return m;
  const [x,z]=at(b,d);return Math.max(d<i?lerp(b.ya,m,d/i):lerp(m,b.yb,(d-e)/(b.len-e)),ground(x,z)+.05)
 };
 function locate(b,x,z){
  let best=null;for(let i=1;i<b.q.length;i++){const [a,c]=[b.q[i-1],b.q[i]],u=c[0]-a[0],v=c[1]-a[1],l=u*u+v*v||1,f=clamp(((x-a[0])*u+(z-a[1])*v)/l),o=Math.hypot(x-a[0]-u*f,z-a[1]-v*f);if(!best||o<best[1])best=[b.s[i-1]+f*Math.sqrt(l),o]}
  return best
 }
 /* Walking takes a bump of the boards in small steps. exact: their real height, for somebody in the air. */
 function floor(x,z,y,exact){
  const L=cells.get(key(x,z));if(!L)return null;
  // where the bank stands higher than the boards you walk on the bank
  const gy=ground(x,z);let best=null;for(const b of L){lay(b);const [d,o]=locate(b,x,z);if(o>b.w/2+.05)continue;let h=high(b,d);if(Math.abs(h-y)>=1.3)continue; // nobody fits under a deck this low
   if(gy>h+.06&&Math.abs(gy-y)<.42)h=gy;else if(!exact&&Math.abs(h-y)>.45)h=y+Math.sign(h-y)*.44;if(best===null||h>best)best=h}
  return best
 }
 const over=(x,z,r=1)=>(cells.get(key(x,z))||[]).some(b=>{lay(b);return locate(b,x,z)[1]<b.w/2+r});

 /* ---------- bridges ---------- */
 function deck(g,b,col,thick,kind=0,board){
  const n=Math.max(2,Math.ceil(b.len/(board||2))),h=b.w/2,P=(d,o)=>{const [x,z,u,v]=at(b,d);return [x-v*o,high(b,d),z+u*o]};
  g.world();
  for(let i=0;i<n;i++){
   const a=b.len*i/n,c=b.len*(i+1)/n,t=C(col).clone().multiplyScalar(board?.9+.2*Parks.rnd(i,b.len|0,4):1),L=[P(a,-h),P(c,-h)],R=[P(a,h),P(c,h)],dn=q=>[q[0],q[1]-thick,q[2]];
   g.poly([L[0],L[1],R[1],R[0]],[0,1,0],t,kind);g.poly([dn(L[0]),dn(L[1]),dn(R[1]),dn(R[0])],[0,-1,0],C(col).clone().multiplyScalar(.6),kind);
   const [,,u,v]=at(b,(a+c)/2);g.poly([L[0],L[1],dn(L[1]),dn(L[0])],[v,0,-u],t,kind);g.poly([R[0],R[1],dn(R[1]),dn(R[0])],[-v,0,u],t,kind)
  }
 }
 // Rails stand on the mapped bridge only: a trail may bend as soon as it is off it.
 const ends=b=>{const [p,q]=[b.p[0],b.p.at(-1)];return b.kind==='covered'?walls(b):[Math.hypot(b.q[0][0]-p[0],b.q[0][1]-p[1]),b.len-Math.hypot(b.q.at(-1)[0]-q[0],b.q.at(-1)[1]-q[1])]};
 function sides(c,b,o,thick){ // what stops you walking off
  const [f,t]=ends(b),L=t-f,n=Math.max(1,Math.round(L/4));for(let i=0;i<n;i++)for(const s of [-1,1]){const [x,z,u,v]=at(b,f+L*(i+.5)/n);c.solid.push([x-v*o*s,z+u*o*s,L/n/2,thick,Math.atan2(-v,u),1.1,Math.min(high(b,f+L*i/n),high(b,f+L*(i+1)/n))])}
 }

 function timber(c,g,b){
  const steel=b.kind==='steel',col=steel?STEEL:TIMBER,h=b.w/2;deck(g,b,PLANK,.1,0,.3);
  const P=(d,o,y)=>{const [x,z,u,v]=at(b,d);return [x-v*o,high(b,d)+y,z+u*o]},m=Math.max(2,Math.round(b.len/(steel?2.4:2)));
  for(const s of [-1,1])for(let i=0;i<m;i++){const a=b.len*i/m,e=b.len*(i+1)/m;g.bar(P(a,s*(h-.2),-.24),P(e,s*(h-.2),-.24),.14,col)}
  if(b.len<4.5)return;
  const [f0,f1]=ends(b);
  for(const s of [-1,1]){
   for(let i=0;i<=m;i++){const a=f0+(f1-f0)*i/m;g.bar(P(a,s*h,-.35),P(a,s*h,1.1),steel?.045:.06,col);if(i<m){const e=f0+(f1-f0)*(i+1)/m;for(const y of steel?[.15,1.1]:[.55,1.05])g.bar(P(a,s*h,y),P(e,s*h,y),steel?.05:.045,col);if(steel)g.bar(P(a,s*h,i%2?.15:1.1),P(e,s*h,i%2?1.1:.15),.035,col)}}
  }
  sides(c,b,h,.06);
  // trestles where it is long or high
  if(b.len>16)for(let i=1,q=Math.floor(b.len/9);i<q;i++){const d=b.len*i/q,[x,z]=at(b,d),y=ground(x,z);if(high(b,d)-y>.8)for(const s of [-1,1]){const t=P(d,s*(h-.15),-.2);g.box(t[0]-.12,t[0]+.12,y-.8,t[1],t[2]-.12,t[2]+.12,steel?STONE:col,0,'ut')}}
 }
 function stone(c,g,b){
  const h=b.w/2,n=Math.max(1,Math.round(b.len/19)),[x0,z0]=b.q[0],[x1,z1]=b.q.at(-1),u=[(x1-x0)/b.len,(z1-z0)/b.len];
  deck(g,b,0x86837b,.02,S.stone);g.frame(x0,z0,u[0],u[1],-u[1],u[0]);
  const Y=d=>high(b,d),low=d=>ground(x0+u[0]*d,z0+u[1]*d),pier=1.1,gap=(b.len-pier*(n-1)-3)/n;
  for(let a=0;a<n;a++){
   const l=1.5+a*(gap+pier),r=l+gap,mid=(l+r)/2,crown=Y(mid)-.55;let foot=Math.min(low(l),low(r),low(mid))-.1;foot=Math.max(foot,crown-gap*.55);
   const k=14,X=t=>mid-gap/2*Math.cos(t*Math.PI),V=t=>foot+(crown-foot)*Math.sin(t*Math.PI);
   for(let i=0;i<k;i++){
    const p=i/k,q=(i+1)/k;
    for(const s of [-1,1]){const d=s*(h+.32);g.poly([[X(p),V(p),d],[X(q),V(q),d],[X(q),Y(X(q)),d],[X(p),Y(X(p)),d]],[0,0,s],STONE,S.rubble);
     const o=t=>[mid+(X(t)-mid)*1.05,V(t)+.42*Math.sin(t*Math.PI)+.02,d+s*.04];g.poly([[X(p),V(p),d+s*.04],[X(q),V(q),d+s*.04],o(q),o(p)],[0,0,s],CAP,S.stone)}
    g.poly([[X(p),V(p),-h-.32],[X(q),V(q),-h-.32],[X(q),V(q),h+.32],[X(p),V(p),h+.32]],[mid-(X(p)+X(q))/2,-1,0],0x67635a,S.rubble)
   }
   // piers and abutments, down to the bed
   for(const [p,q] of a?[[l-pier,l]]:[[0,l]])pillar(p,q);if(a===n-1)pillar(r,b.len);
   for(const [d,s] of [[l,1],[r,-1]])g.poly([[d,foot-2.5,-h-.32],[d,foot-2.5,h+.32],[d,foot,h+.32],[d,foot,-h-.32]],[s,0,0],0x67635a,S.rubble);
   function pillar(p,q){const f=Math.min(foot,low(p),low(q))-1.5;for(const s of [-1,1])g.poly([[p,f,s*(h+.32)],[q,f,s*(h+.32)],[q,Y(q),s*(h+.32)],[p,Y(p),s*(h+.32)]],[0,0,s],STONE,S.rubble)}
  }
  // parapets, with a block at each end as on the Blue Stone Bridge
  const [f0,f1]=ends(b),m=Math.ceil((f1-f0)/3);
  for(const s of [-1,1]){
   const d0=s>0?h-.08:-h-.36,d1=s>0?h+.36:-h+.08;
   for(let i=0;i<m;i++){const p=f0+(f1-f0)*i/m,q=f0+(f1-f0)*(i+1)/m,a=Y(p),e=Y(q);for(const [d,f] of [[d0,-1],[d1,1]])g.poly([[p,a-.1,d],[q,e-.1,d],[q,e+.82,d],[p,a+.82,d]],[0,0,f],STONE,S.rubble);g.poly([[p,a+.94,d0-.05],[q,e+.94,d0-.05],[q,e+.94,d1+.05],[p,a+.94,d1+.05]],[0,1,0],CAP,S.stone);for(const [d,f] of [[d0-.05,-1],[d1+.05,1]])g.poly([[p,a+.8,d],[q,e+.8,d],[q,e+.94,d],[p,a+.94,d]],[0,0,f],CAP,S.stone)}
   for(const p of [f0,(f0+f1)/2,f1])g.box(p-.45,p+.45,Y(p)-.5,Y(p)+1.12,d0-.12,d1+.12,CAP,S.stone,'u')
  }
  g.world();sides(c,b,h+.14,.26)
 }
 /* Thomas Mill Covered Bridge, 1855, rebuilt 1939 and 2000: red upright boards
    up to an open strip under a low dark roof, heavy crossed timbers inside,
    stone abutments and wing walls. Heights are estimates from a photo. */
 function covered(c,g,b){
  const h=b.w/2,[x0,z0]=b.p[0],[x1,z1]=b.p.at(-1),L=Math.hypot(x1-x0,z1-z0),u=[(x1-x0)/L,(z1-z0)/L];
  deck(g,b,PLANK,.25,0,.35);g.frame(x0,z0,u[0],u[1],-u[1],u[0]);
  const [w0,w1]=walls(b),i0=0,i1=L,y=b.y0,W=h+.22,wall=y+3.25,eave=y+3.85,ridge=y+4.95;
  for(const s of [-1,1]){
   g.poly([[i0,y-1,s*W],[i1,y-1,s*W],[i1,wall,s*W],[i0,wall,s*W]],[0,0,s],RED);g.poly([[i0,y-1,s*(W-.06)],[i1,y-1,s*(W-.06)],[i1,wall,s*(W-.06)],[i0,wall,s*(W-.06)]],[0,0,-s],0x5a2a24);g.box(i0,i1,wall,wall+.07,s*W-.09,s*W+.09,0x7a2824,0,'');
   if(!g.lod)for(let d=i0+.15;d<i1;d+=.3)g.box(d-.025,d+.025,y-1,wall,s>0?W:-W-.035,s>0?W+.035:-W,0x7d2925,0,s>0?'butr':'futr');
   for(let d=i0+.1;d<=i1;d+=(i1-i0-.2)/12)g.box(d-.1,d+.1,y,eave,s*(h-.02)-.09,s*(h-.02)+.09,TIMBER,0,'ut');
   const m=12,q=(i1-i0-.2)/m,V=(d,Y)=>{const o=s*(h-.02);return [x0+u[0]*d-u[1]*o,Y,z0+u[1]*d+u[0]*o]};
   g.world();for(let i=0;i<m;i++){const a=i0+.1+i*q;g.bar(V(a,i<m/2?y+.2:eave-.15),V(a+q,i<m/2?eave-.15:y+.2),.1,TIMBER)}
   for(const k of [.55,1.05])g.bar(V(i0,y+k),V(i1,y+k),.055,TIMBER);g.frame(x0,z0,u[0],u[1],-u[1],u[0]);
   g.box(i0-.1,i1+.1,eave-.12,eave+.1,s*W-.14,s*W+.14,TIMBER,0,'');
   g.poly([[i0-1.1,eave-.1,s*(W+.55)],[i1+1.1,eave-.1,s*(W+.55)],[i1+1.1,ridge,0],[i0-1.1,ridge,0]],[0,1,s*.35],DARK);g.poly([[i0-1.1,eave-.18,s*(W+.55)],[i1+1.1,eave-.18,s*(W+.55)],[i1+1.1,ridge-.08,0],[i0-1.1,ridge-.08,0]],[0,-1,-s*.35],0x4a4036)
  }
  for(let d=i0+1;d<i1;d+=2.4)g.box(d-.07,d+.07,eave-.1,eave+.08,-W,W,TIMBER,0,'');
  // red fronts with a scalloped lower edge
  for(const [d,s] of [[i0-1.1,-1],[i1+1.1,1]]){
   for(const f of [s,-s])g.poly([[d,eave-.55,-W-.5],[d,eave-.55,W+.5],[d,eave-.1,W+.55],[d,ridge,0],[d,eave-.1,-W-.55]],[f,0,0],RED);
   if(!g.lod)for(let o=-W-.4;o<W+.4;o+=.3)for(const f of [s,-s])g.poly([[d,eave-.55,o],[d,eave-.55,o+.28],[d,eave-.72,o+.14]],[f,0,0],RED);
   const e=s<0?i0:i1;for(const o of [-1,1])g.box(e-.08,e+.08,y-.2,eave,o>0?h-.3:-W,o>0?W:-h+.3,RED,0,'ut')
  }
  // abutments under both ends, wing walls beside the way in
  // the way in is a stone causeway where the deck starts before the walls do
  g.world();
  for(const [a,e] of [[0,w0],[w1,b.len]])for(let d=a;d<e-.05;d+=1.5){
   const q=Math.min(e,d+1.5),o=h+.02;for(const s of [-1,1]){const P=(d,y)=>{const [x,z,u,v]=at(b,d);return [x-v*o*s,y??high(b,d)-.05,z+u*o*s]},A=P(d),B=P(q),[,,u,v]=at(b,(d+q)/2);g.poly([P(d,ground(A[0],A[2])-.6),P(q,ground(B[0],B[2])-.6),B,A],[-v*s,0,u*s],STONE,S.rubble)}
  }
  g.frame(x0,z0,u[0],u[1],-u[1],u[0]);
  for(const [a,e,s] of [[i0-.6,i0+1.6,-1],[i1-1.6,i1+.6,1]]){
   const f=Math.min(ground(x0+u[0]*a,z0+u[1]*a),ground(x0+u[0]*e,z0+u[1]*e))-3;g.box(a,e,f,y-.26,-W-.3,W+.3,STONE,S.rubble,'u');
   for(const o of [-1,1])for(let i=0;i<4;i++){const p=s<0?a-i*.9:e+i*.9,r=o*(W+.2+i*i*.16);const X=p-s*-.45;g.box(Math.min(p,p+s*.95),Math.max(p,p+s*.95),Math.min(ground(x0+u[0]*p-u[1]*r,z0+u[1]*p+u[0]*r),y)-2,high(b,clamp(w0+p,0,b.len))+.95-.1*i,r-.24,r+.24,STONE,S.rubble,'u')}
  }
  g.world();sides(c,b,h,.12)
 }

 /* ---------- statues and rocks ---------- */
 const own=(c,x,z)=>Math.floor(x/128)===c.i&&Math.floor(z/128)===c.j;
 const MARKS={};
 function build(c,g){
  for(const b of spans){const m=b.p[b.p.length>>1],a=b.p[0];if(!own(c,(a[0]+b.p.at(-1)[0])/2,(a[1]+b.p.at(-1)[1])/2))continue;lay(b);(b.kind==='covered'?covered:b.kind==='stone'?stone:timber)(c,g,b)}
  for(const [n,x,z] of D.marks)if(MARKS[n]&&own(c,x,z))MARKS[n](c,g,x,z)
 }
 return {load,floor,over,build,lay,MARKS,get spans(){return spans}}
})();
