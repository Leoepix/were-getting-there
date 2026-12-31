// Exercise individual lots through far/near transitions, eviction and repair.
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
Gfx.set('high',true);
TT.geo(39.925,-75.166,.24,.55);
const site=[...Tiles.values()].find(t=>t.g2&&t.blocks&&t.lots.some(l=>l.k==='infill'&&!l.rear));
check(site,'no grouped tile');
const reduction=site.shell.count-site.blocks.children[0].count;
check(reduction>0,'duplicate LOD');
const key=tkey(site.i,site.j),l=site.lots.find(l=>l.k==='infill'&&!l.rear);
const find=t=>t.colO.find(o=>o.x===l.x && o.z===l.z && o.tag==='lot');
const sample=t=>{
  const ray=new T3.Raycaster(V3(l.x,l.y+l.h+10,l.z),V3(0,-1,0),0,11);
  return ray.intersectObject(t.shell,false).length;
};
District.lod(site,4);check(site.blocks.visible&&!site.shell.visible,'far layer');
District.lod(site,1);check(!site.blocks.visible&&site.shell.visible&&sample(site),'near layer');
Wreck.hurt(find(site),100000,V3(l.x,l.y+1,l.z),V3(1,0,0));
District.lod(site,4);
check(!site.blocks.visible&&site.shell.visible&&!sample(site),'damage in distant group');
TT.geo(40.016,-75.16,.1,.55);
check(!Tiles.has(key),'eviction');
TT.geo(39.925,-75.166,.24,.55);
const back=Tiles.get(key);
check(back!==site && find(back).gone && !sample(back),'damage lost on reload');
Wreck.fix();
const fresh=Tiles.get(key);
check(!find(fresh).gone&&sample(fresh),'repair');
return {reduction,restored:true};
