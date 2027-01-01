/* stand.js: people of the newer stories who wait at a real address on the 1:1 map.
   Stand.put(key, {id, ll | x+z, re, u, v, wild, ...Cast options}) has somebody stand on the free sidewalk nearest to
   that address; re picks the street (names are upper case), u and v shift them along and off the wall, `wild` is for
   the woods and takes the spot itself. The spot is looked up when you come near, so nothing is settled from afar.
   Stand.spot(key) is where they ended up, or the address while nobody has looked. Stand.rm(key) sends them away. */
'use strict';
const Stand=(()=>{
 const P=Game.P,all=new Map();let wait=0;
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 /* The address in meters, on the named street where there is one within 600 m. */
 const site=(ll,re)=>{const [x,z]=CityScale.project(ll[0],ll[1]),q=re&&StarMissions.onto(re,x,z);return q&&Math.hypot(q.x-x,q.z-z)<600?{x:q.x,z:q.z}:{x,z}};
 function put(key,o){rm(key);const q={key,x:o.x,z:o.z,wild:o.wild,spot:null,o};if(o.ll)Object.assign(q,site(o.ll,o.re));all.set(key,q);return q}
 function rm(key){if(all.delete(key))Cast.rm(key)}
 const spot=key=>{const q=all.get(key);return q&&(q.spot||q)};
 function update(dt){
  if((wait-=dt)>0)return;wait=.3;
  for(const q of all.values()){if(q.spot||Math.hypot(q.x-P.x,q.z-P.z)>220)continue;if(!Quests.settle(q))return;const {id,ll,re,u=0,v=0,wild,x,z,ry,...o}=q.o,s=q.spot,a=ry??s.a,p=L2W({x:s.x,z:s.z,ry:s.a},u,v);Cast.put(id||q.key,p.x,p.z,a,{key:q.key,y:u||v?undefined:s.y,...o});return}
 }
 return{put,rm,spot,site,shuffle,update,all}
})();
SideStories.parts.push(Stand);
