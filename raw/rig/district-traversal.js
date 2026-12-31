// Stay aboard one moving train while the camera turns and the city streams.
Game.noSave=1;
Gfx.set('lite',true);
const line=LN.L;
TT.ride('L',line.S('Berks'),1,1.54,0,-6,.6);
let t=Game.T;
const start=t.s;
const report={frames:0,steps:0,checkpoints:[]};
for(let i=0;i<3600;i++){
  Game.P.yaw+=.011;
  Game.step(1/30);
  if(Game.T!==t){
    // Game.turn replaces the consist when it reverses at a terminal.
    const next=Game.T;
    if(!next||Game.line!==line||!t.at||line.st[t.at.i+t.dir]||next.at!==t.at||next.dir!==-t.dir)
      throw Error('unexpected exit '+JSON.stringify([i,Game.mode,t.at?.name,t.dir,next?.at?.name,next?.dir]));
    t=next;
  }
  if(i%45===0){
    Game.draw();
    report.frames++;
    if(!Number.isFinite(t.s+W.cam.position.y)||Tiles.size>170)throw Error('stream failure');
    if(i%450===0)report.checkpoints.push([i,Math.round(t.s),Tiles.size,Parked.all.size,W.r.info.memory.geometries]);
  }
  report.steps++;
}
report.distance=Math.abs(t.s-start);
if(report.distance<70)throw Error('stalled train '+JSON.stringify(report));
return report;
