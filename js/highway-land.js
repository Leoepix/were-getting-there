/* Highways past the city line as ribbons, like the city's own, and places put
   right by hand. map/highway holds one small file per 1024 m page
   (raw/rebuild/suburb/highways.py). A page may have, by tile:
     way    ribbons with their own edges, instead of the paint and plain decks
            of map/suburb (all of them, when the page says `own`)
     h      ground heights in cm, [point, height, ...] on the 4 m grid
     ride   street bridges, as raw/rebuild/bridges.py writes them
     pave   more asphalt
   and for the whole page:
     drop, street   streets to leave out ([x, z, X, Z] of their ends) or add.
   ?plainhighways shows map/suburb as it is. */
'use strict';
const HighwayLand=(()=>{
 const has=new Set(),off=typeof location!=='undefined'&&new URLSearchParams(location.search).has('plainhighways');
 async function load(){
  if(off)return;
  try{const r=await fetch('map/highway/index.json');if(r.ok)for(const n of await r.json())has.add(n)}catch(e){console.warn('No highway land',e)}
 }
 async function page(name){
  if(!has.has(name))return null;
  const r=await fetch('map/highway/'+name+'.bin');if(!r.ok)throw Error('Missing highway page '+name);
  return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json()
 }
 const same=(q,p)=>Math.abs(q[0]-p[0][0])+Math.abs(q[1]-p[0][1])+Math.abs(q[2]-p.at(-1)[0])+Math.abs(q[3]-p.at(-1)[1])<.5;
 const left=(d,p)=>!d?.drop?.some(q=>same(q,p));
 const lower=(h,g)=>{for(let i=0;i<g.length;i+=2)h[g[i]]=g[i+1]};
 // Ribbons come as whole numbers: a page of a hundred of them stays small.
 function ribbon(r){
  if(!Array.isArray(r[0])){
   const [m,w,s,kind,lines,x,y,z,X,Y,Z,...e]=r,c=v=>v/100,E=e.map(c);
   return Object.assign([[c(x),c(y),c(z)],[c(X),c(Y),c(Z)],w,true,s,m,'',['','fill','road'][kind],[E.slice(0,6),E.slice(6,12)],lines&3],{past:true,median:lines>3})
  }
  if(r[10]){const o=r.slice(0,10);o.wide=r[10];return o}
  return r
 }
 // Into the page's own records, before they join the city's.
 function apply(p,d,tile){
  if(d.own)for(const t of Object.values(p.tiles)){t.transit.way=[];t.transit.main=[]}
  for(const [id,o] of Object.entries(d.tiles||{})){
   const i=Math.floor((+id+2048)/4096),t=tile(i,id-i*4096);
   if(o.way)t.transit.way.push(...o.way.map(ribbon));
   if(o.gone)t.transit.way=t.transit.way.filter(w=>w[8]);
   if(o.pave)t.pave=t.pave.concat(o.pave.map(q=>Object.assign(q,{plain:true})));   // no curbs
   if(o.ride)t.ride=(t.ride||[]).concat(o.ride);
   if(o.h){if(t.add)t.grade=o.h;else lower(t.h,o.h)}
  }
 }
 // A tile the city owns takes what stands beside its own.
 function join(c,t){
  if(t.grade&&c.h)lower(c.h,t.grade);
  if(t.ride)c.ride=(c.ride||[]).concat(t.ride);
  if(t.pave.length)c.pave=(c.pave||[]).concat(t.pave)
 }
 return {load,page,apply,join,left,has}
})();
