/* Historic RittenhouseTown and the Wissahickon Environmental Center, on their
   survey outlines. The 1707 homestead follows its measured drawings (HABS
   PA-16); the bake house follows photographs; the others follow the written
   description in the landmark nomination, and their heights are partly
   estimates. See SOURCES.md. Loaded after landmarks-real.js and rowhomes.js. */
'use strict';
if(typeof Landmarks!=='undefined')(()=>{
 const S=FINISH,{glass}=Landmarks.parts,FIELD=0x9b978d,OCHRE=0xcf9a34,SHINGLE=0x6d6a63,WHITE=0xe8e4d8,CREAM=0xf1eee4,TIN=0x74797a,BLACK=0x2c3330,BRICK=0x8a4a38,PLANK=0x83796a,FLAG=0x7d7b74;
 const G=(x,z)=>Rebuild.surface(x,z);
 /* A house block: front-left corner at (u,d) in the site's frame, L wide, W deep.
    Every wall is drawn in its own frame, u to the right as seen from outside. */
 class Site{
  constructor(g,o,u){this.g=g;this.o=o;this.u=u;this.n=[-u[1],u[0]];this.near=!g.lod}
  at(u,d){return [this.o[0]+u*this.u[0]+d*this.n[0],this.o[1]+u*this.u[1]+d*this.n[1]]}
  low(u0,u1,d0,d1){return Math.min(...[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(p=>G(...this.at(...p))))}
  frame(){this.g.frame(this.o[0],this.o[1],this.u[0],this.u[1],this.n[0],this.n[1])}
  side(k,b){
   const {u,n}=this,neg=v=>[-v[0],-v[1]],[o,a,c]=k==='f'?[this.at(b.u,b.d),u,n]:k==='b'?[this.at(b.u+b.L,b.d-b.W),neg(u),neg(n)]:k==='r'?[this.at(b.u+b.L,b.d),neg(n),u]:[this.at(b.u,b.d-b.W),n,neg(u)];
   this.g.frame(o[0],o[1],a[0],a[1],c[0],c[1])
  }
 }
 /* one opening: x is its middle; k: w window, d door, p closed board shutter, v cellar grille */
 function hole(g,near,y,o,T){
  const {x,b,w,h}=o,l=x-w/2,r=x+w/2,lo=y+b,hi=lo+h,t=o.t??.09,k=o.k||'w',col=o.col??T.trim;
  g.box(l-t,l,lo,hi+t,-.02,.05,T.trim);g.box(r,r+t,lo,hi+t,-.02,.05,T.trim);g.box(l,r,hi,hi+t,-.02,.05,T.trim,0,'blr');g.box(l-t-.04,r+t+.04,lo-.07,lo,-.02,.1,k==='d'?FLAG:T.trim);
  if(k==='w'){
   glass(g,l,r,lo,hi,.012,(x*.37+b*.61)%1);
   if(near){const m=o.m||[Math.max(2,Math.round(w/.27)),Math.max(2,Math.round(h/.32))];for(let i=1;i<m[0];i++){const q=l+w*i/m[0],e=m[2]&&i*2===m[0]?.035:.013;g.box(q-e,q+e,lo,hi,.012,.035,T.sash??T.trim,0,'btu')}for(let i=1;i<m[1];i++){const q=lo+h*i/m[1],e=!m[2]&&i*2===m[1]?.025:.013;g.box(l,r,q-e,q+e,.012,.032,T.sash??T.trim,0,'blr')}}
   if(o.s)for(const s of [-1,1]){const p=x+s*(w/2+t+w/4+.02);g.box(p-w/4,p+w/4,lo,hi,0,.05,T.shut);if(near)for(const [a,c] of [[.06,.46],[.54,.94]])g.box(p-w/4+.06,p+w/4-.06,lo+h*a,lo+h*c,.05,.062,T.panel??T.shut)}
  }else if(k==='v'){g.face(l,r,lo,hi,.01,0x25241f);if(near)for(let q=lo+.07;q<hi;q+=.1)g.box(l,r,q-.02,q+.02,.01,.04,T.trim,0,'blr')}
  else{
   g.face(l,r,lo,hi,.02,col);
   if(near){if(k==='p'){g.box(x-.012,x+.012,lo,hi,.02,.03,0x7d6126);for(const q of [.15,.85])g.box(l,r,lo+h*q-.035,lo+h*q+.035,.02,.04,0x3b3a36,0,'blr')}
    else if(o.batten)for(let q=l+.2;q<r-.05;q+=.2)g.box(q-.008,q+.008,lo,hi,.02,.028,0x6b5322);
    else for(const [a,c] of [[.05,.42],[.5,.72],[.77,.95]])for(const s of [-1,1])g.box(x+s*w/4-w*.17,x+s*w/4+w*.17,lo+h*a,lo+h*c,.02,.034,col);
    g.box(r-.13,r-.09,lo+h*.44,lo+h*.47,.02,.07,0x2b2a26)}
  }
 }
 /* four walls, their openings and a gable or shed roof. b: u,d,L,W,y,lo,eave,back,ridge,at */
 function block(X,b,T){
  const g=X.g,y=b.y,e=b.eave,q=b.back??e,at=b.at??b.W/2,wall=(k,w)=>{X.side(k,b);g.poly([[0,b.lo,0],[w,b.lo,0],[w,y+(k==='f'?e:q),0],[0,y+(k==='f'?e:q),0]],[0,0,1],T.wall,T.kind)};
  for(const k of 'fb'){wall(k,b.L);for(const o of b[k]||[])hole(g,X.near,y,o,T)}
  // gable ends: the front of the house is at 0 on the right side and at W on the left
  for(const k of 'rl'){const f=k==='r',w=b.W,m=f?at:w-at,A=f?e:q,B=f?q:e;X.side(k,b);if(!b['no'+k])g.poly(b.shed?[[0,b.lo,0],[w,b.lo,0],[w,y+B,0],[0,y+A,0]]:[[0,b.lo,0],[w,b.lo,0],[w,y+B,0],[m,y+b.ridge,0],[0,y+A,0]],[0,0,1],T.wall,T.kind);for(const o of b[k]||[])hole(g,X.near,y,o,T)}
  roof(X,b,T);X.frame()
 }
 function roof(X,b,T){
  const g=X.g,y=b.y,o=b.over??.32,s=b.verge??.22,at=b.at??b.W/2,q=b.back??b.eave,u0=b.u-(b.nol?0:s),u1=b.u+b.L+(b.nor?0:s),K=T.rk??S.slate,th=.13;X.frame();
  const slope=(d0,y0,d1,y1,n)=>{ // from the eave at d0 to the ridge at d1
   const k=(y1-y0)/Math.abs(d1-d0),D=d0+n*o,Y=y0-o*k;
   g.poly([[u0,Y+th,D],[u1,Y+th,D],[u1,y1+th,d1],[u0,y1+th,d1]],[0,1,n*k],T.roof,K);g.poly([[u0,Y,D],[u1,Y,D],[u1,y1,d1],[u0,y1,d1]],[0,-1,-n*k],T.under??T.trim);
   g.poly([[u0,Y-.05,D],[u1,Y-.05,D],[u1,Y+th,D],[u0,Y+th,D]],[0,0,n],T.trim);
   for(const [u,m,no] of [[u0,-1,b.nol],[u1,1,b.nor]])if(!no)g.poly([[u,Y-.08,D],[u,Y+th,D],[u,y1+th,d1],[u,y1-.08,d1]],[m,0,0],T.trim)
  };
  if(b.shed){const up=b.eave<q;slope(up?b.d:b.d-b.W,y+Math.min(b.eave,q),up?b.d-b.W:b.d,y+Math.max(b.eave,q),up?1:-1);return}
  slope(b.d,y+b.eave,b.d-at,y+b.ridge,1);slope(b.d-b.W,y+q,b.d-at,y+b.ridge,-1);
  if(T.rk!==S.metal&&T.rk!==S.plain||!T.rk)g.box(u0,u1,y+b.ridge+th-.03,y+b.ridge+th+.05,b.d-at-.09,b.d-at+.09,T.roof,0,'u')
 }
 function chimney(X,u,d,w,t,y0,y1,col=BRICK,kind=S.brick){const g=X.g;X.frame();g.box(u-w/2,u+w/2,y0,y1,d-t/2,d+t/2,col,kind,'ut');g.box(u-w/2-.06,u+w/2+.06,y1-.3,y1-.12,d-t/2-.06,d+t/2+.06,col,kind,'');g.box(u-w/2,u+w/2,y1-.02,y1,d-t/2,d+t/2,0x2a2624,0,'u')}
 function dormer(X,b,u,w,T){ // gabled, standing on the front slope
  const g=X.g,at=b.at??b.W/2,k=(b.ridge-b.eave)/at,d=b.d-.9,y=b.y+b.eave+.9*k,h=1.35,back=d-(h+.55)/k;X.frame();
  g.box(u-w/2,u+w/2,y-.1,y+h,Math.max(back,b.d-at),d,T.wall,T.kind,'bu');glass(g,u-w/2+.18,u+w/2-.18,y+.22,y+h-.08,d+.012,.3);
  for(const q of [u-w/2+.09,u+w/2-.09])g.box(q-.09,q+.09,y+.1,y+h,d,d+.05,T.trim);g.box(u-.02,u+.02,y+.22,y+h-.08,d+.012,d+.035,T.trim);g.box(u-w/2+.18,u+w/2-.18,y+.72,y+.77,d+.012,d+.035,T.trim);
  g.poly([[u-w/2-.05,y+h,d],[u+w/2+.05,y+h,d],[u,y+h+w*.42,d]],[0,0,1],T.trim);
  for(const s of [-1,1])g.poly([[u+s*(w/2+.2),y+h-.12,d+.15],[u,y+h+w*.42+.05,d+.15],[u,y+h+w*.42+.05,b.d-at],[u+s*(w/2+.2),y+h-.12,back]],[s*.8,1,0],T.roof,T.rk??S.slate)
 }
 /* porch on square posts: deck, posts, rail, low roof against the wall */
 function porch(X,u0,u1,d0,d1,y,o){
  const g=X.g,T=o.T,n=o.n??Math.max(2,Math.round((u1-u0)/2.6)),h=o.h??2.7,lo=X.low(u0,u1,d0,d1)-.5;X.frame();
  g.box(u0,u1,lo,y-.12,d0,d1-.12,o.base??FIELD,S.rubble,'bu');g.box(u0-.05,u1+.05,y-.12,y,d0,d1,PLANK,0,'b');
  g.poly([[u0-.25,y+h+.12,d1+.25],[u1+.25,y+h+.12,d1+.25],[u1+.25,y+h+(o.rise??.75),d0],[u0-.25,y+h+(o.rise??.75),d0]],[0,1,.3],o.roof??T.roof,o.rk??T.rk??S.slate);
  g.poly([[u0-.25,y+h,d1+.25],[u1+.25,y+h,d1+.25],[u1+.25,y+h+(o.rise??.75)-.12,d0],[u0-.25,y+h+(o.rise??.75)-.12,d0]],[0,-1,-.3],T.trim);g.box(u0-.25,u1+.25,y+h-.18,y+h+.12,d1-.05,d1+.25,T.trim,0,'');
  for(const u of [u0-.25,u1+.25])g.poly([[u,y+h-.02,d1+.25],[u,y+h+.12,d1+.25],[u,y+h+(o.rise??.75),d0],[u,y+h,d0]],[u<u1?-1:1,0,0],T.trim);
  for(let i=0;i<=n;i++){const u=lerp(u0+.1,u1-.1,i/n);g.box(u-.075,u+.075,y,y+h-.15,d1-.23,d1-.08,T.trim,0,'u');
   if(o.rail!==0&&i<n&&!(o.gap||[]).includes(i)){const v=lerp(u0+.1,u1-.1,(i+1)/n);for(const q of [.18,.88])g.box(u,v,y+q-.035,y+q+.035,d1-.19,d1-.12,T.trim,0,'lr');if(X.near)for(let p=u+.2;p<v-.1;p+=.17)g.box(p-.02,p+.02,y+.2,y+.86,d1-.175,d1-.135,T.trim,0,'ut')}}
  for(const i of o.gap||[]){const a=lerp(u0+.1,u1-.1,i/n),b=lerp(u0+.1,u1-.1,(i+1)/n),q=G(...X.at((a+b)/2,d1+.8)),m=Math.max(0,Math.ceil((y-q)/.18)-1);for(let s=0;s<m;s++)g.box(a+.2,b-.2,lo,y-.18*(s+1),d1+s*.3,d1+(s+1)*.3,FLAG,S.stone,'bu')}
 }
 const row=(n,L,y,w,h,o={})=>Array.from({length:n},(_,i)=>({x:L*(i+.5)/n,b:y,w,h,...o}));
 const HOUSE={
  /* 207 Lincoln Drive. The drawings give 13.58 by 5.66 m: 1725 part to the
     west, 1707 part to the east, one ridge 8.45 m above the stream side. */
  homestead(X){
   const T={wall:FIELD,kind:S.rubble,trim:OCHRE,shut:OCHRE,roof:SHINGLE},g=X.g,D=-.45,W=5.66,y=G(...X.at(10,D-W-.6)),lo=X.low(0,13.6,D-W,D)-.8,sash={m:[4,3,1]},A={u:.08,d:D,L:5.68,W,y,lo,eave:5.45,ridge:8.45,nor:1},B={u:5.76,d:D,L:7.9,W,y,lo,eave:4.7,ridge:8.45,nol:1,verge:.12};
   A.f=[{k:'p',x:1.75,b:2.75,w:1,h:2.3},{x:4,b:3.4,w:.78,h:1.7,s:1,m:[3,7]},{k:'p',x:4,b:1.42,w:1.15,h:.88}];
   A.b=[{x:1.75,b:3.4,w:.82,h:1.72,s:1,m:[4,6]},{x:4.1,b:3.4,w:.82,h:1.72,s:1,m:[4,6]},{x:1.75,b:1.45,w:1.2,h:.86,s:1,m:[4,3,1]},{x:4.1,b:1.45,w:1.2,h:.86,s:1,m:[4,3,1]}];
   A.l=[{x:2.83,b:6.35,w:.8,h:1,m:[3,3]},{x:2.9,b:3.38,w:.8,h:1.72,s:1,m:[4,7]},{x:2.9,b:1.5,w:1.15,h:.88,s:1,m:[4,3,1]}];
   B.f=[{x:2.65,b:3.27,w:1.08,h:.84,...sash},{k:'d',x:4.4,b:2.18,w:.9,h:1.95},{x:6.1,b:3.27,w:1.08,h:.84,...sash},{x:2.68,b:1.25,w:1.1,h:.66,m:[4,2,1]},{k:'v',x:6.2,b:1.34,w:.6,h:.48}];
   B.b=[{x:1.75,b:3.24,w:1.18,h:.9,...sash},{x:5,b:3.22,w:1.05,h:.9,...sash},{k:'d',x:3.43,b:.02,w:.9,h:1.85},{x:5.2,b:1.12,w:.55,h:.76,m:[2,3]}];
   B.r=[{x:2.9,b:5.08,w:.68,h:1.2,m:[3,4]},{k:'v',x:2.9,b:1.15,w:.5,h:.45}];
   block(X,A,T);block(X,B,T);chimney(X,5.98,D-W/2,.56,1.3,y+7.4,y+9.15);
   // the step between the two eaves
   X.frame();for(const d of [D,D-W])g.poly([[5.76,y+4.4,d],[5.76,y+5.45,d],[5.76,y+5.45+.9,d+(d===D?-.85:.85)],[5.76,y+4.4+1.05,d+(d===D?-.85:.85)]],[1,0,0],T.wall,T.kind);
   // date stone, 1707
   X.side('r',B);g.box(2.55,3.2,y+6.55,y+6.85,0,.03,0xb9b4a6,S.stone);
   // pent roof along the stream side
   X.side('b',{u:.08,d:D,L:13.58,W});g.poly([[-.1,y+2.58,1],[13.68,y+2.58,1],[13.68,y+3.18,0],[-.1,y+3.18,0]],[0,1,.6],SHINGLE,S.slate);g.poly([[-.1,y+2.48,1],[13.68,y+2.48,1],[13.68,y+3.02,0],[-.1,y+3.02,0]],[0,-1,-.4],OCHRE);g.box(-.1,13.68,y+2.4,y+2.58,.95,1.03,OCHRE,0,'');for(const u of [-.1,13.68])g.poly([[u,y+2.45,1],[u,y+2.58,1],[u,y+3.18,0],[u,y+2.45,0]],[u<0?-1:1,0,0],OCHRE);
   // hood and flagstone steps at the front door
   X.frame();const m=B.u+4.4,h=y+4.3;for(const s of [-1,1])g.poly([[m+s*1.05,h,D],[m,h+.5,D],[m,h+.5,D+.7],[m+s*1.05,h,D+.7]],[s*.5,1,0],SHINGLE,S.slate);g.poly([[m-1.05,h-.06,D+.68],[m+1.05,h-.06,D+.68],[m,h+.46,D+.68]],[0,0,1],OCHRE);g.box(m-1.05,m+1.05,h-.16,h-.04,D,D+.68,OCHRE,0,'b');
   const f=y+2.12;for(let i=0;i<5;i++)g.box(m-.78,m+.78,lo,f-i*.21,i?D+.75+i*.31:D,D+1.06+i*.31,FLAG,S.stone,'bu')
  },
  /* 207A: one room and a loft, brick chimney, oven under a board lean-to */
  bakehouse(X){
   const T={wall:FIELD,kind:S.rubble,trim:OCHRE,shut:OCHRE,roof:SHINGLE},g=X.g,D=-.1,y=G(...X.at(3,.5)),lo=X.low(0,6.4,-5.6,D)-1.4,b={u:.05,d:D,L:6.3,W:5.5,y,lo,eave:2.55,ridge:5.25};
   b.f=[{k:'d',x:.98,b:.1,w:.92,h:1.9,batten:1,t:.12},{x:3.25,b:.95,w:.62,h:.88,m:[2,3]}];b.b=[{x:2.4,b:1,w:.6,h:.8,m:[2,3]}];b.l=[{x:2.75,b:1,w:.62,h:.78,m:[2,3]},{x:2.75,b:3.25,w:.55,h:.68,m:[2,2]}];
   block(X,b,T);chimney(X,5.75,D-2.75,.8,1.05,y+4.4,y+6.25);
   for(let i=0;i<9;i++)g.box(.35+i*.7,.45+i*.7,y+2.38,y+2.52,D,D+.24,OCHRE,0,'b');
   const s={u:6.35,d:-.4,L:1.7,W:2.8,y,lo,eave:1.95,nol:1},P={...T,wall:0x716b61,kind:S.metal,trim:0x6a6358,roof:SHINGLE};
   // boards on a stone base, the roof falling away from the house
   X.frame();g.box(s.u,s.u+s.L,lo,y+.75,s.d-s.W,s.d,FIELD,S.rubble,'lu');g.poly([[s.u,y+.75,s.d],[s.u+s.L,y+.75,s.d],[s.u+s.L,y+1.6,s.d],[s.u,y+2.45,s.d]],[0,0,1],P.wall,P.kind);g.poly([[s.u,y+.75,s.d-s.W],[s.u+s.L,y+.75,s.d-s.W],[s.u+s.L,y+1.6,s.d-s.W],[s.u,y+2.45,s.d-s.W]],[0,0,-1],P.wall,P.kind);g.poly([[s.u+s.L,y+.75,s.d],[s.u+s.L,y+.75,s.d-s.W],[s.u+s.L,y+1.6,s.d-s.W],[s.u+s.L,y+1.6,s.d]],[1,0,0],P.wall,P.kind);
   for(const [h,n] of [[.1,1],[0,-1]])g.poly([[s.u,y+2.45+h,s.d+.2],[s.u+s.L+.25,y+1.48+h,s.d+.2],[s.u+s.L+.25,y+1.48+h,s.d-s.W-.2],[s.u,y+2.45+h,s.d-s.W-.2]],[n*.4,n,0],SHINGLE,S.slate);
   // stone buttresses down to the stream
   for(const u of [.9,2.6,4.4]){const p=lo-.6;for(const q of [u-.3,u+.3])g.poly([[q,p,D-5.5],[q,p,D-6.9],[q,y+1.1,D-5.5]],[q<u?-1:1,0,0],FIELD,S.rubble);g.poly([[u-.3,p,D-6.9],[u+.3,p,D-6.9],[u+.3,y+1.1,D-5.5],[u-.3,y+1.1,D-5.5]],[0,.6,-1],FIELD,S.rubble)}
  },
  /* 206, Abraham Rittenhouse: three storeys west, two and a half east, one long porch */
  abraham(X){
   const T={wall:WHITE,kind:S.plain,trim:CREAM,shut:BLACK,panel:0x353d39,roof:TIN,rk:S.metal},y=G(...X.at(5,2.8))+.55,lo=X.low(0,15.6,-8.7,1)-.8,m={u:.1,d:.05,L:9.2,W:5.6,y,lo,eave:7.5,ridge:8.75,over:.4},e={u:9.3,d:.05,L:6.3,W:6.9,y,lo,eave:5.35,ridge:7.7,nol:1,over:.4};
   m.f=[{x:1.15,b:.7,w:.95,h:1.75,s:1,m:[3,6]},{k:'d',x:3.45,b:0,w:1,h:2.2,col:BLACK},{x:5.75,b:.7,w:.95,h:1.75,s:1,m:[3,6]},{x:8.05,b:.7,w:.95,h:1.75,s:1,m:[3,6]},...row(4,9.2,3.25,.9,1.5,{s:1,m:[3,4]}),...row(4,9.2,5.65,.9,1.2,{s:1,m:[3,4]})];
   m.l=[{x:1.6,b:3.25,w:.85,h:1.5,s:1,m:[3,4]},{x:4,b:3.25,w:.85,h:1.5,s:1,m:[3,4]},{x:1.6,b:5.65,w:.85,h:1.2,s:1,m:[3,4]},{x:4,b:5.65,w:.85,h:1.2,s:1,m:[3,4]}];m.b=[...row(3,9.2,3.7,.85,1.4,{m:[3,4]}),...row(3,9.2,5.7,.85,1.2,{m:[3,4]})];
   e.f=[{x:1.6,b:.7,w:.95,h:1.75,s:1,m:[3,6]},{x:4.6,b:.7,w:.95,h:1.75,s:1,m:[3,6]},...row(2,6.3,3.2,.9,1.45,{s:1,m:[3,4]})];e.r=[{x:2,b:3.2,w:.85,h:1.45,s:1,m:[3,4]},{x:5,b:3.2,w:.85,h:1.45,s:1,m:[3,4]},{x:3.5,b:5.7,w:.7,h:.9,m:[2,2]}];e.b=row(2,6.3,3.2,.85,1.4,{m:[3,4]});
   block(X,m,T);block(X,e,T);
   // the board shed along the back
   block(X,{u:.1,d:-5.55,L:9.2,W:3.1,y,lo,eave:3.3,back:2.35,shed:1,over:.2,b:[{x:2,b:.9,w:.8,h:1.1,m:[2,4]},{k:'d',x:5,b:.05,w:.9,h:2,batten:1,col:0x5a5f58},{x:7.4,b:.9,w:.8,h:1.1,m:[2,4]}]},{...T,wall:0xd9d5c8,kind:S.siding});
   chimney(X,4.7,-2.75,.95,.8,y+8,y+9.9);chimney(X,15.75,-3.4,.7,1.1,lo,y+8.9);
   porch(X,.5,15.5,.05,2.1,y,{T,n:7,gap:[1],h:2.6,base:0xb9b3a4})
  },
  /* 208: four windows wide, stucco, a hood on brackets over the door */
  h208(X){
   const T={wall:0xe2dccb,kind:S.plain,trim:CREAM,shut:0x3f4f45,panel:0x4a5b50,roof:0x5f5d58},y=G(...X.at(4.7,1))+.3,lo=X.low(0,9.5,-14,0)-.7,b={u:.05,d:-.05,L:9.4,W:6.15,y,lo,eave:5.4,ridge:7.35};
   b.f=[{x:1.15,b:.75,w:.9,h:1.6,s:1,m:[3,4]},{k:'d',x:3.5,b:0,w:1,h:2.15,col:0x3f4f45},{x:5.85,b:.75,w:.9,h:1.6,s:1,m:[3,4]},{x:8.2,b:.75,w:.9,h:1.6,s:1,m:[3,4]},...row(4,9.4,3.45,.88,1.45,{m:[3,4]})];b.l=b.r=[{x:1.9,b:3.45,w:.8,h:1.4,m:[3,4]},{x:4.3,b:3.45,w:.8,h:1.4,m:[3,4]}];
   block(X,b,T);for(const u of [.5,9])chimney(X,u,-3.1,.8,.75,y+5.6,y+8.2);
   const g=X.g;X.frame();for(const s of [-1,1]){g.poly([[3.55+s*.95,y+2.5,-.05],[3.55,y+3,-.05],[3.55,y+3,.85],[3.55+s*.95,y+2.5,.85]],[s*.5,1,0],T.roof,S.slate);g.bar(X.near?[3.55+s*.75,y+2.42,.7]:[3.55+s*.75,y+2.42,.6],[3.55+s*.75,y+1.75,0],.045,0xf1eee4)}
   g.poly([[2.6,y+2.42,.83],[4.5,y+2.42,.83],[3.55,y+2.96,.83]],[0,0,1],CREAM);g.box(2.6,4.5,y+2.38,y+2.48,-.05,.83,CREAM,0,'b');for(let i=0;i<2;i++)g.box(2.85,4.25,lo,y-.02-i*.18,-.05,.5+i*.32,FLAG,S.stone,'bu');
   // stone rear wing and the frame garage behind it
   block(X,{u:-2.1,d:-3.9,L:2.15,W:4.86,y,lo,eave:3.1,ridge:4.1,nor:1,f:[{x:1.05,b:.8,w:.7,h:1.1,m:[2,4]}]},{...T,wall:FIELD,kind:S.rubble});
   block(X,{u:.25,d:-6.2,L:6.3,W:3.6,y,lo,eave:4.6,back:3.7,shed:1,over:.15,r:[{x:1.8,b:1.1,w:.8,h:1.2,m:[2,4]}]},{...T,wall:FIELD,kind:S.rubble});
   block(X,{u:.3,d:-9.8,L:7,W:4,y,lo,eave:2.5,ridge:4,b:[],r:[{k:'d',x:2,b:-.1,w:2.5,h:2.1,col:0x6c7467,batten:1}]},{...T,wall:0xd3ccba,kind:S.siding})
  },
  /* 209: three windows wide and deep, door at the side, one dormer, a tall chimney off the middle */
  h209(X){
   const T={wall:0xe6e0d0,kind:S.plain,trim:CREAM,shut:0x4b3a30,panel:0x57453a,roof:0x605c55},y=G(...X.at(4.3,1))+.35,lo=X.low(0,8.6,-17.8,0)-.7,b={u:.05,d:-.05,L:8.5,W:11.6,y,lo,eave:5.7,ridge:9.9,at:5.4};
   b.f=[{k:'d',x:1.45,b:0,w:1.05,h:2.2,col:0x4b3a30},...[4.25,7.05].map(x=>({x,b:.75,w:.95,h:1.65,s:1,m:[3,4]})),...row(3,8.5,3.5,.92,1.5,{s:1,m:[3,4]})];b.r=[3,8.4].flatMap(x=>[{x,b:.75,w:.9,h:1.55,m:[3,4]},{x,b:3.5,w:.9,h:1.5,m:[3,4]},{x:x===3?4.4:6.6,b:6.5,w:.75,h:1.1,m:[2,4]}]);b.l=b.r.map(o=>({...o,x:11.6-o.x}));
   block(X,b,T);chimney(X,5.9,-5.45,1.5,.9,y+9,y+11.3);dormer(X,b,4.25,1.25,T);
   block(X,{u:.05,d:-11.6,L:5.15,W:6.15,y,lo,eave:2.9,back:2.7,ridge:5.3,r:[{x:1.6,b:.8,w:.8,h:1.2,m:[2,4]},{k:'d',x:4,b:.05,w:.9,h:2,batten:1,col:0x4b3a30}],l:[{x:3,b:.8,w:.8,h:1.2,m:[2,4]}],b:[{x:2.6,b:.8,w:.8,h:1.2,m:[2,4]}]},{...T});
   X.frame();for(let i=0;i<2;i++)X.g.box(.8,2.1,lo,y-.02-i*.18,-.05,.5+i*.32,FLAG,S.stone,'bu')
  },
  /* 210: five windows wide with the door in the middle, a porch before it */
  h210(X){
   const T={wall:0xe9e4d6,kind:S.plain,trim:CREAM,shut:0x37463c,panel:0x425348,roof:0x5b5a56},y=G(...X.at(5.8,2))+.4,lo=X.low(0,16.4,-8.4,1.5)-.7,b={u:.05,d:-.05,L:11.4,W:8,y,lo,eave:5.3,ridge:8.4};
   b.f=[...[1.14,3.42,7.98,10.26].map(x=>({x,b:.75,w:.9,h:1.55,s:1,m:[3,4]})),{k:'d',x:5.7,b:0,w:1.05,h:2.15,col:0x37463c},...row(5,11.4,3.4,.88,1.4,{s:1,m:[3,4]})];b.b=[...row(4,11.4,.8,.85,1.4,{m:[3,4]}),...row(4,11.4,3.4,.85,1.35,{m:[3,4]})];b.l=[{x:4,b:3.4,w:.8,h:1.3,m:[3,4]},{x:4,b:6,w:.65,h:.9,m:[2,2]}];b.r=[{x:4,b:6,w:.65,h:.9,m:[2,2]}];
   block(X,b,T);dormer(X,b,5.75,1.2,T);chimney(X,11,-4.05,.8,1,y+7.6,y+9.6);chimney(X,3.85,-4.05,.85,.9,y+7.6,y+9.6);
   block(X,{u:11.45,d:-3,L:4.9,W:5.4,y,lo,eave:2.75,ridge:4.5,nol:1,f:[{x:2.45,b:.8,w:.85,h:1.3,m:[3,4]}],r:[{x:2.7,b:.8,w:.85,h:1.3,m:[3,4]}],b:[{k:'d',x:2.4,b:.05,w:.9,h:2}]},{...T,wall:0xdcd6c6,kind:S.siding});
   porch(X,3.65,8.85,-.05,1.48,y,{T,n:3,gap:[1],h:2.5,rise:.6})
  },
  /* 210A: a stone bank barn, its framing, roof and doors renewed in the 1930s */
  barn(X){
   const T={wall:0x918c81,kind:S.rubble,trim:0x5d5548,shut:0x5d5548,roof:0x55514a},y=G(...X.at(4.7,1)),lo=X.low(-3.4,9.5,-9.5,0)-.8,b={u:.05,d:-.05,L:9.35,W:6.55,y,lo,eave:4.6,ridge:7.7},door={k:'d',batten:1,col:0x6e5a42};
   b.f=[{...door,x:2.6,b:.05,w:1.5,h:2.1},{...door,x:6.6,b:.05,w:1.5,h:2.1},{...door,x:2.6,b:2.9,w:1.1,h:1.2},{...door,x:6.6,b:2.9,w:1.1,h:1.2}];b.l=[{x:4.6,b:4.4,w:.6,h:.9,m:[2,3]}];b.r=[{x:3.3,b:.9,w:.7,h:.8,m:[2,2]},{x:3.3,b:4.6,w:.7,h:1,m:[2,3]}];b.b=[{...door,x:7.2,b:.6,w:2.6,h:2.8}];
   block(X,b,T);block(X,{u:3.65,d:-6.6,L:5.75,W:2.85,y,lo,eave:3.9,back:2.6,shed:1,over:.2,b:[{x:2,b:1,w:.8,h:.9,m:[2,2]}]},T);block(X,{u:-3.4,d:-2.1,L:3.45,W:4.5,y,lo,eave:2.6,ridge:4.2,nor:1,f:[{...door,x:1.7,b:.05,w:1.2,h:2}]},{...T,wall:0x7d705d,kind:S.siding})
  },
  /* The Wissahickon Environmental Center, once the Steinle farmhouse at Andorra
     Nursery: clapboard over a stucco base, two doors to the porch, and the porch
     rebuilt in 2015 with a planted flat roof and tree shapes cut in its rail. */
  treehouse(X){
   const G1=0x27392f,T={wall:0xece6d2,kind:S.siding,trim:G1,sash:0xf0ecdf,shut:G1,roof:0x8b7a68,under:0xe6e0ce},W=0xf2efe6,g=X.g,D=-4,y=G(...X.at(7.5,-4))+.82,lo=X.low(-3.7,7.5,-14.4,0)-.8,b={u:-3.7,d:D,L:11.2,W:8.1,y,lo:y-.02,eave:3.2,ridge:6.3,over:.45,verge:.3},w={w:.92,h:1.5,m:[3,4]};
   b.f=[{x:3.43,b:.82,...w},{k:'d',x:4.76,b:.02,w:.92,h:2.08,col:0x6d6257},{x:7.68,b:.82,...w},{k:'d',x:9.03,b:.02,w:.92,h:2.08,col:0xe9e3d0}];
   b.l=[{x:2.3,b:.82,...w},{x:5.8,b:.82,...w},{x:4.05,b:3.7,w:.85,h:1.2,m:[2,4]}];b.r=[{x:2.3,b:.82,...w},{x:5.8,b:.82,...w},{x:4.05,b:3.7,w:.85,h:1.2,m:[2,4]}];b.b=[{x:7.9,b:.82,...w},{x:9.9,b:.82,...w}];
   // stucco base, then its low door and window at the downhill end
   X.frame();g.box(-3.7,7.5,lo,y,D-8.1,D,0xe2dac6,S.plain,'tu');X.side('l',b);const p=G(...X.at(-4.2,-9.6))+.06;hole(g,X.near,p,{k:'d',x:2.4,b:0,w:.95,h:Math.min(1.95,y-p-.2),col:G1},T);hole(g,X.near,y,{x:5.6,b:-1.15,w:1,h:.7,m:[3,2]},T);
   block(X,b,T);chimney(X,1.6,D-4.05,.62,.55,y+5.9,y+7.15);g.box(-2.6,-2.48,y+4.4,y+5.2,-6.1,-5.98,0xd8d5cc,0,'b');
   // green band at the floor and green corner boards
   for(const [k,L] of [['f',11.2],['r',8.1],['b',11.2],['l',8.1]]){X.side(k,b);g.box(-.04,L+.04,y-.24,y,0,.05,G1);for(const u of [0,L-.13])g.box(u,u+.13,y,y+3.2,0,.04,G1,0,'b')}
   block(X,{u:1.2,d:D-8.1,L:6,W:2.3,y,lo,eave:2.95,back:2.2,shed:1,over:.15,verge:.15,b:[{x:1.4,b:.8,w:.85,h:1.15,m:[3,3]},{k:'d',x:4.4,b:.02,w:.92,h:1.95,col:G1}]},T);
   // porch: deck on posts, flat roof with sedum inside a gravel edge, one skylight
   const a=-3,e=6.7,q=-.12,h=y+2.62,n=5,at=i=>lerp(a+.1,e-.1,i/n);X.frame();
   g.box(a,e,y-.2,y-.03,D,q,PLANK);g.box(a-.03,e+.03,y-.34,y-.2,q-.16,q+.03,W);
   g.box(a-.15,e+.15,h,h+.34,D+.02,q+.17,W,0,'');g.box(a-.15,e+.15,h+.34,h+.38,D+.02,q+.17,0xb9b2a0,S.stone,'b');g.box(a+.35,e-.35,h+.38,h+.45,D+.42,q-.3,0x6f7d45,0,'b');
   const m=(a+e)/2,z=(D+q)/2;g.box(m-.95,m+.95,h+.4,h+.5,z-.8,z+.8,0xb9b2a0,S.stone,'b');g.box(m-.7,m+.7,h+.45,h+.68,z-.55,z+.55,G1,0,'b');g.poly([[m-.62,h+.69,z+.47],[m+.62,h+.69,z+.47],[m+.62,h+.69,z-.47],[m-.62,h+.69,z-.47]],[0,1,0],0x9fb9bb,S.glass,[[.4,.5],[.4,.5],[.4,.9],[.4,.9]]);
   for(let i=0;i<=n;i++){const u=at(i);g.box(u-.08,u+.08,y-.03,h,q-.16,q,W,0,'u');g.box(u-.1,u+.1,Math.min(lo,y-1),y-.2,q-.18,q+.02,0x8b8576,S.stone,'u')}
   const pick=(u,v,d,k)=>{for(const t of [.1,.98])g.box(u,v,y+t-.045,y+t+.045,d-.05,d+.05,W,0,'lr');if(!X.near)return;
    if(!k)for(let t=u+.13;t<v-.05;t+=.14)g.box(t-.022,t+.022,y+.14,y+.94,d-.02,d+.02,W,0,'ut');
    else{const c=(u+v)/2,K=(v-u)/2-.05;g.bar([c,y+.1,d],[c,y+.62,d],.05,G1);for(const [f,r,t] of [[.2,1,.55],[.32,.85,.93],[.42,.42,.93],[.5,.12,.93]])for(const j of [-1,1]){g.bar([c,y+f,d],[c+j*K*r,y+t,d],.026,G1);if(r>.5)g.bar([c+j*K*r*.5,y+(f+t)/2,d],[c+j*K*r*.62,y+.93,d],.018,G1)}}};
   for(const i of [0,1,3,4])pick(at(i)+.08,at(i+1)-.08,q-.08,i%4===0);
   // steps down to the path that meets the middle bay
   {const A=at(2)+.2,B=at(3)-.2,v=G(...X.at((A+B)/2,q+1.6)),k=Math.max(1,Math.ceil((y-v)/.18)-1);for(let i=0;i<k;i++)g.box(A,B,y-.09-.18*(i+1),y-.03-.18*(i+1),q+i*.29,q+(i+1)*.29+.03,PLANK,0,'');
    for(const u of [A,B]){const E=[u,y-.12-.18*k,q+k*.29],O=[u,y-.12,q];g.bar(O,E,.07,W);g.bar([u,y+.9,q],[u,E[1]+.98,E[2]],.045,W);g.box(u-.05,u+.05,v-.5,E[1]+1,E[2]-.1,E[2],W,0,'b')}}
   // the end rails, and steps down at the uphill end
   const end=(u,d0,d1)=>{for(const t of [.1,.98])g.box(u-.05,u+.05,y+t-.045,y+t+.045,d0,d1,W,0,'fk');if(X.near)for(let t=d0+.13;t<d1-.05;t+=.14)g.box(u-.02,u+.02,y+.14,y+.94,t-.022,t+.022,W,0,'ut')};
   end(a+.08,D+.05,q-.16);end(e-.08,D+1.5,q-.16);g.box(e-.16,e,y-.03,y+1.05,D+1.4,D+1.54,W,0,'b');
   const f=G(...X.at(e+1,D+.8)),k=Math.max(1,Math.ceil((y-f)/.18)-1);for(let i=0;i<k;i++)g.box(e+i*.3,e+(i+1)*.3,f-.6,y-.03-.18*(i+1),D+.12,D+1.4,PLANK,0,'b')
  }
 };
 const AT={467510:['treehouse',[-6007.01,-14295.47],[.2068,.9784]],108576:['homestead',[-2235.23,-8549.45],[.9731,-.2305]],106195:['bakehouse',[-2219.49,-8560.79],[.9943,-.1063]],111920:['abraham',[-2220.43,-8602.19],[.9938,-.1111]],10:['h208',[-2300.77,-8572.43],[.9207,-.3902]],9:['h209',[-2333.06,-8553.9],[.812,-.5837]],13:['h210',[-2376.94,-8469.34],[-.0795,-.9968]],11:['barn',[-2434.07,-8502.38],[.7295,-.684]]};
 for(const [id,[name,o,u]] of Object.entries(AT)){const key='rt_'+name;Landmarks[key]=function*(g,b){HOUSE[name](new Site(g,o,u),b);g.world();yield};Landmarks.BY_ID[id]=key}
})();
