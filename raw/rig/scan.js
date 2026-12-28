/* scan.js: every road and line, checked against every other for overlaps, wrong levels, ground through the surface and vehicles off the asphalt.
   returns {kind: [{...}]}; window.SCAN keeps the lot */
for(const id in LN)LN[id].ang=function(s){const t=this.tan(s);return Math.atan2(t.x,t.z)};const LLs=(x,z)=>LLof(x,z).map(v=>+v.toFixed(4)),S={par:[],lvl:[],dirt:[],rail:[],rdirt:[],off:[]};const p=V3(),q=V3();
const near=(r,x,z,R,f)=>{const n=Math.ceil((R+12)/FC),ci=Math.floor(x/FC),cj=Math.floor(z/FC),best=new Map();for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const g of FH.get((ci+i)*8192+cj+j)||[]){if(r&&g[0]===r.i)continue;const ex=g[3]-g[1],ez=g[4]-g[2],l=ex*ex+ez*ez||1,t=clamp(((x-g[1])*ex+(z-g[2])*ez)/l),d=Math.hypot(x-g[1]-ex*t,z-g[2]-ez*t);if(d>R)continue;const b=best.get(g[0]);if(!b||d<b.d)best.set(g[0],{d,s:g[5]+Math.sqrt(l)*t,a:Math.atan2(ex,ez),sg:ex*(z-g[2])-ez*(x-g[1])>0?1:-1})}for(const [i,b] of best)f(ROADS[i],b)};
const run=new Map();
const push=(K,key,o,len)=>{const k=K+key,e=run.get(k);if(e&&Math.abs(o.s-e.s1)<=10){e.o.len=o.s-e.s0;e.s1=o.s;if(o.v>e.o.v)Object.assign(e.o,{v:o.v,x:o.x,z:o.z,dy:o.dy,ms:o.s});return}const O={...o,len:0,ms:o.s};S[K].push(O);run.set(k,{s0:o.s,s1:o.s,o:O})};
for(const r of ROADS){if(r.gone)continue;const wr=r.w;for(let s=0;s<=r.len;s+=4){r.pos(s,0,p);const y=r.hs(s),a=r.ang(s),L=r.lifted(s);
 near(r,p.x,p.z,wr+9,(b,h)=>{const pa=Math.abs(Math.cos(a-h.a))>.87,yb=b.hs(h.s),dy=Math.abs(yb-y),ov=wr+b.w-h.d;
  if(b.i>r.i&&pa&&dy<3.4&&ov>.4){push('par',r.i+'_'+b.i,{a:r.n,b:b.n,ai:r.i,bi:b.i,ca:r.c,cb:b.c,s,x:p.x|0,z:p.z|0,v:ov,dy:+dy.toFixed(2),K:r.kd(s)+''+b.kd(h.s),rp:(r.ramp?1:0)+(b.ramp?2:0)})}
  if(b.i>r.i&&!pa&&dy>.6&&dy<3.9&&h.d<wr+b.w-1.5){push('lvl',r.i+'_'+b.i,{a:r.n,b:b.n,ai:r.i,bi:b.i,ca:r.c,cb:b.c,s,x:p.x|0,z:p.z|0,v:dy,dy:+(yb-y).toFixed(2),K:r.kd(s)+''+b.kd(h.s),end:h.s<6||h.s>b.len-6||s<6||s>r.len-6,rp:(r.ramp?1:0)+(b.ramp?2:0)})}});
 if(L)for(const o of [-1,-.6,0,.6,1]){r.pos(s,o*(wr-.2),q);const t=terr(q.x,q.z)-y;if(t>.12&&!cutAt(q.x,q.z)&&r.kd(s)!==2)push('dirt',''+r.i,{a:r.n,ai:r.i,ca:r.c,s,x:p.x|0,z:p.z|0,v:t,K:r.kd(s),rp:r.ramp?1:0})}}}
for(const id in LN){const l=LN[id];for(let s=0;s<=l.len;s+=3){const k=l.kd(s);if(l.dup&&l.dup[s/DS|0])continue;l.pos(s,0,p);const y=l.y(s),a=l.ang?l.ang(s):0;
 if(l.street){const o=l.off?l.off(s):0;const D=dim(l);for(const sd of [1,-1]){l.pos(s,sd*(o||0),q);let ok=false,md=99,nm='';near(null,q.x,q.z,14,(b,h)=>{const e=h.d-b.w;if(e<md){md=e;nm=b.n}});if(md>-.4&&k===9)push('off',id+sd,{l:id,a:nm,s,x:q.x|0,z:q.z|0,v:md,K:k})}}
 if(k===2)continue;if(k!==9){const t=terr(p.x,p.z)-y;if(t>.35&&!cutAt(p.x,p.z)&&k!==1)push('rdirt',id,{l:id,s,x:p.x|0,z:p.z|0,v:t,K:k});
 near(null,p.x,p.z,12,(b,h)=>{const yb=b.hs(h.s),d=y-yb,pa=Math.abs(Math.cos((l.ang?l.ang(s):0)-h.a))>.87,ov=b.w+1.5-h.d;if(ov<.3)return;if(d>-5&&d<4.2&&(Math.abs(d)>.6||pa))push('rail',id+'_'+b.i,{l:id,b:b.n,bi:b.i,cb:b.c,s,x:p.x|0,z:p.z|0,v:ov,dy:+d.toFixed(2),pa,K:k+''+b.kd(h.s),rp:b.ramp?1:0})})}}}
window.SCAN=S;const o={};for(const k in S){for(const e of S[k])e.ll=LLs(e.x,e.z);o[k]=S[k].length}
return o
