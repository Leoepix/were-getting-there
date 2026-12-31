/* pace.js: keeps the map ahead of a fast car without holding up a frame.
   Anything slow is written as a generator that yields every millisecond or so.
   Rebuild.stream runs a piece of it each frame (Pace.slice); whoever needs it
   at once runs it to the end (Pace.whole). Map pages are unpacked in a worker,
   and what is left to do with them is spread out as well (Pace.rest).
   Pace.follow watches how fast the view moves, so that tiles (Pace.lead) and
   pages (Pace.route) are fetched where it is going, not only where it is. */
'use strict';
const Pace=(()=>{
 const TILE=5,FRAME=9,TOP=130;               // ms a frame for tiles, ms for tiles and houses, fastest speed to plan for (m/s)
 let x=NaN,z=0,at=0,vx=0,vz=0,speed=0,began=0,hurry=0,slice0=0;
 /* The view is here now. A jump across the map is not speed. */
 function follow(p){
  const now=performance.now(),dt=(now-at)/1000;began=now;
  if(dt<.004)return;
  const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);x=p.x;z=p.z;at=now;
  if(!(d<200)||dt>1){vx=vz=speed=0;return}
  // Some 0.4 s, so one slow frame or a bend doesn't throw the aim about.
  const k=1-Math.exp(-dt/.4),q=Math.min(1,TOP*dt/(d||1))/dt;vx+=(dx*q-vx)*k;vz+=(dz*q-vz)*k;speed=Math.hypot(vx,vz)
 }
 /** Where the view will be in t seconds, at most `most` metres on. Itself when it is slow. */
 function lead(p,t=2,most=190){
  if(speed<12)return p;const k=Math.min(t,most/speed);return {x:p.x+vx*k,y:p.y,z:p.z+vz*k}
 }
 /** Names of the 1024 m pages the next seconds lead over, with room to each side. */
 function route(p){
  const out=new Set();if(speed<12)return out;
  for(let s=2;s<=10;s+=2)for(const o of [-560,0,560]){const u=vx/speed,v=vz/speed,d=speed*s+560;out.add(Math.floor((p.x+u*d-v*o)/1024)+'_'+Math.floor((p.z+v*d+u*o)/1024))}
  return out
 }
 const whole=it=>{let r;do r=it.next();while(!r.done);return r.value};
 /** Work on it until `ms` from now. True once it is finished. */
 function slice(it,ms){const end=performance.now()+ms;do if(it.next().done)return true;while(performance.now()<end);return false}
 /** What this frame still has for houses. */
 const left=()=>FRAME-(performance.now()-began);
 /* For loading between frames: 3 ms of work, then room for a frame.
    A jump or a start is waiting for the page itself, so it doesn't stop. */
 const due=()=>!hurry&&performance.now()-slice0>3;
 const rest=()=>new Promise(r=>setTimeout(()=>{slice0=performance.now();r()},8));
 async function through(it){let r;while(!(r=it.next()).done)if(due())await rest();return r.value}
 async function urgent(p){hurry++;try{return await p}finally{hurry--}}
 /* ---- pages: {tile id: record}, deflated JSON ---- */
 let worker,n=0;const waits=new Map();
 const code=`onmessage=async({data:[n,url]})=>{try{const r=await fetch(url);if(!r.ok)throw Error('Missing map page '+url);
  const o=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json(),k=Object.keys(o);postMessage([n,k,k.map(q=>JSON.stringify(o[q]))])}catch(e){postMessage([n,String(e&&e.message||e)])}}`;
 function begin(){
  if(worker!==undefined)return worker;
  try{
   worker=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
   worker.onmessage=({data:[n,k,v]})=>{const w=waits.get(n);waits.delete(n);if(w)v?w[0]([k,v]):w[1](Error(k))};
   worker.onerror=()=>{worker=null;for(const w of waits.values())w[1](Error('No worker'));waits.clear()}
  }catch(e){worker=null}
  return worker
 }
 async function page(name){
  const url='map/'+name+'.bin';
  if(begin())try{
   const [k,v]=await new Promise((ok,no)=>{waits.set(++n,[ok,no]);worker.postMessage([n,new URL(url,location.href).href])}),out={};
   for(let i=0;i<k.length;i++){if(due())await rest();out[k[i]]=JSON.parse(v[i])}
   return out
  }catch(e){if(worker)console.warn(e.message)}
  // No worker here, or it failed: the plain way, which also gives the real error.
  const r=await fetch(url);if(!r.ok)throw Error('Missing map page '+name);
  return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json()
 }
 return {TILE,follow,lead,route,whole,slice,left,due,rest,through,urgent,page,get speed(){return speed},get v(){return [vx,vz]}}
})();
