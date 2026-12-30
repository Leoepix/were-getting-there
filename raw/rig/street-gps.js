const pairs=[
  [39.925,-75.166,39.9503,-75.166],
  [39.9503,-75.166,39.985,-75.159],
  [39.952,-75.144,39.95,-75.18],
  [39.927,-75.164,39.94,-75.15]
];
const report=[];
for(const drive of [false,true]) for(const [a,b,c,d] of pairs){
  const [x,z]=geoXZ(a,b),[u,v]=geoXZ(c,d);
  const time=performance.now(),path=StreetGPS.plan({x,z},{x:u,z:v},drive);
  report.push([drive,Math.round(path?.length||0),Math.round(performance.now()-time),path?.turn?.action,Math.round(path?.walk||0)]);
  if(path && (!path.points.every(p=>Number.isFinite(p.x+p.z)) || path.length<Math.hypot(x-u,z-v)-32))throw Error('invalid path');
}
if(report.filter(r=>r[1]).length<8)throw Error(JSON.stringify(report));
TT.geo(39.925,-75.166,0,.55);
const [x,z]=geoXZ(39.9503,-75.166);
Game.save.wp={x,z,n:'Test'};
Game.reguide();
Mini2.draw(1);
UI.passport();MapV.draw();MapV.info();
if(!document.getElementById('street-mode')) throw Error('no route toggle');
document.getElementById('street-mode').click();
if(!Game.save.wp.transit)throw Error('no transit switch');
Dev.on=1;MapV.k=1.4;MapV.info();
for(let i=0;i<5;i++){
  document.getElementById('district-view').click();
  MapV.draw();
}
if(MapV.debugLayer!==0)throw Error('overlay cycling');
return report;
