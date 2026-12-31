// Default to ten simulated minutes without drawing. The retention run draws
// once per stop and collects the Chrome heap between laps. Repeat to
// check resource retention across eviction, rotations and quality changes.
const drawStops=typeof renderLap!=='undefined' && renderLap;
Game.noSave=1;sb().god=1;sb().cops=0;
const places=[
  [39.925,-75.166],[39.952,-75.144],[39.985,-75.159],
  [39.958,-75.164],[39.952,-75.208],[39.9503,-75.166]
];
const laps=[];
for(let lap=0;lap<(drawStops?1:5);lap++){
  const samples=[],entries=[];
  for(const [i,[lat,lon]] of places.entries()){
    const preset=['lite','phone','low','med','high','ultra'][i];
    Gfx.set(preset,true);
    TT.geo(lat,lon,.14,.5);
    for(let j=0;j<600;j++){
      const t=performance.now();
      Game.P.yaw+=.026;
      Game.step(1/30);
      samples.push(performance.now()-t);
      if(!Number.isFinite(Game.P.x+Game.P.z+Game.P.y))throw Error('player pose');
    }
    if(Game.mode!=='street' || Tiles.size>170)throw Error('streaming '+Game.mode+' '+Tiles.size);
    if(drawStops)Game.draw();
    entries.push({preset,tiles:Tiles.size,colliders:new Set([...COL.values()].flat()).size,parking:Parked.all.size});
  }
  samples.sort((a,b)=>a-b);
  laps.push({mean:samples.reduce((a,b)=>a+b)/samples.length,p99:samples[Math.floor(samples.length*.99)],entries});
}
for(let i=0;i<places.length;i++){
  const first=laps[0].entries[i],last=laps.at(-1).entries[i];
  if(last.tiles>first.tiles+10 || last.colliders>first.colliders*1.2+100 || last.parking>first.parking+12)
    throw Error('retention '+JSON.stringify({first,last}));
}
return laps;
