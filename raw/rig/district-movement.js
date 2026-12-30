// Move on a single real street with the streamed collision grid active.
Game.noSave=1;sb().god=1;sb().cops=0;
Gfx.set('lite',true);
const result={};
const choose=(kind,min)=>{
  const r=District.roads.find(r=>r.kind===kind && r.len>min && r.p.length===2 &&
    Math.abs(r.hs(0)-r.hs(r.len))<2 && r.p.every(([x,z])=>Math.abs(x)<470 && z>0));
  if(!r)throw Error('No street '+kind);
  const dir=oneWay(r)||1,s=dir===1?6:r.len-6,p=r.pos(s);
  const yaw=r.ang(s)+(dir===1?Math.PI:0);
  TT.at(p.x,p.z,yaw,.5);
  return {p,r,yaw};
};
for(const [kind,min,vehicles] of [['alley',20,['foot','bike','crf450']],['small',35,['bandit','raptor700','horse','commuter']],['avenue',38,['boxtruck','corvette_c8']]]){
  const {r,p,yaw}=choose(kind,min);
  for(const id of vehicles){
    const P=Game.P;
    Object.assign(P,{x:p.x,z:p.z,y:groundY(p.x,p.z),yaw,kx:0,kz:0});
    if(id!=='foot'){
      if(id!=='bike'&&!MOTORS[id])throw Error(id);
      Drive.on(id==='bike'?'bike':'car',p.x,p.z,yaw,{mot:id==='bike'?undefined:id,hush:1,test:1});
      Game.veh.v=id==='corvette_c8'?Game.veh.K.max:5;
    }
    Inp.k.clear();Inp.k.add('w');
    for(let i=0;i<(id==='corvette_c8'?20:45);i++)Game.step(1/60);
    Inp.k.clear();
    const d=Math.hypot(P.x-p.x,P.z-p.z);
    result[id]=[r.n,+d.toFixed(2),!!District.near(P.x,P.z,.75)];
    if(Game.veh){Game.veh.gone=1;Drive.off(1)}
  }
}
if(Object.values(result).some(v=>!Number.isFinite(v[1])||v[1]<.5||!v[2]))throw Error(JSON.stringify(result));
return result;
