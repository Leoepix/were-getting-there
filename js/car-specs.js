/* Real figures for the vehicles, and the tuning that makes the physics of drive-physics.js meet them.
   [top speed in mph, seconds from 0 to 60, side grip in g]. A fourth number is the speed the seconds are for, where 60 is out of reach.
   The named models have published figures (docs/cars.md); the invented ones take those of the kind of car they are. */
'use strict';
const CarSpecs=(()=>{
 const MPH=1/2.236936,DATA={
  altima18:[130,7.4,.84],charger20:[175,4.1,.93],challenger20:[182,4.2,.93],trackhawk:[180,3.5,.88],corvette_c8:[194,2.9,1.03],bmw_m3_f80:[155,4.1,.98],slingshot:[125,4.9,1],
  raptor700:[77,5.2,.75],trx450:[75,5.6,.75],crf450:[85,4.6,.75],yz450:[87,4.5,.75],
  pip:[110,10.5,.78],commuter:[120,8.5,.8],hauler:[100,11,.72],bandit:[155,3.4,1],ridge:[107,7.5,.75],stoga:[118,7.8,.78],kelpius:[160,4.7,.92],wiss:[112,10,.7],rose:[155,4.9,.86],gt:[190,3.4,1.03],comet:[250,2.6,1.1],
  scoot:[55,8,.8,40],cart:[25,6,.7,20],wagon:[105,12,.7],minivan:[116,7.6,.76],micro:[96,11.5,.78],muscle:[125,6.4,.75],roadster:[135,6.2,.92],taxi:[118,9,.78],
  icecream:[70,24,.6],boxtruck:[72,19,.6],mail:[65,22,.65,55],trash:[65,30,.55,55],schoolbus:[66,28,.55,55],patrol:[137,6.2,.85],bicycle:[22,8,.8,16]};
 const cache=new Map(),INPUT={gas:1,brake:0,steer:0};
 // Drives a tuned profile in a straight line: seconds to v, and the speed after T seconds.
 function run(p,v,T){const s=RoadDrive.state(p),dt=1/50;let t=0,reached=null;for(;t<T;t+=dt){RoadDrive.step(s,INPUT,1,0,dt);if(reached===null&&s.forward>=v){reached=t;if(T<=60)break}}return [reached??Infinity,s.forward]}
 /** Handling profile of a vehicle for RoadDrive.state(). */
 function profile(id,M){
  if(cache.has(id))return cache.get(id);
  const [mph,secs,g,to=60]=DATA[id]||[Math.min(130,(M?.max||25)*4),9,.8],top=mph*MPH,base=RoadDrive.config(M||{},id),ride=!!M?.ride,truck=base.mass>2300&&mph<80;
  const n=mph<40?2:mph<90?5:7,low=mph<40?1.8:truck?6:4.4,radius=base.radius||.345,gears=Array.from({length:n},(_,i)=>low**((n-1-i)/(n-1)));
  const p={...base,max:top,grip:g*1.05,brk:truck?8.5:ride?13:16,scale:1,over:1,push:6,calm:.45,aero:4.6e-4/Math.max(1,(mph/130)**2),bite:1,gears,final:base.red/60*2*Math.PI*radius/(top*1.04)};
  if(ride)Object.assign(p,{mass:mph<40?420:truck?p.mass:Math.min(p.mass,230),wb:M.L>1.2?1.7:1.4});
  const force=base.torque;
  for(const bite of [1,1.25,1.55,1.9,2.4]){
   p.bite=bite;let a=.02,b=14;for(let i=0;i<13;i++){const m=Math.sqrt(a*b);p.torque=force*m;if(run(p,to*MPH,60)[0]>secs)a=m;else b=m}
   p.torque=force*b;if(run(p,to*MPH,60)[0]<=secs*1.03)break
  }
  // Slippery enough to get there: air is all that holds a car back at the top.
  for(let i=0;i<8&&run(p,1e9,75)[1]<top*.96;i++)p.aero*=.6;
  p.max*=top/run(p,1e9,75)[1];
  cache.set(id,p);return p
 }
 return {DATA,MPH,profile,run}
})();
if(typeof module!=='undefined')module.exports=CarSpecs;
