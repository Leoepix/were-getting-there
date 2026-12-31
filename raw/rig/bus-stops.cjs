/* Bus stops: node raw/rig/bus-stops.cjs [port] [part] [folder for pictures]
   count: settles the stops of about 150 random tiles and looks for poles and shelters in a road, a wall, the El or each other.
   look: a picture at each place below. cost: what they add to a frame. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),port=process.argv[2]||8172,only=process.argv[3],out=process.argv[4]||'/tmp';
const SPOTS={cityhall:[-150,-20,'Market St'],walnut18:[-590,250],south:[300,2300],frankford:[7320,-7880],west69:[-8080,-1075],boulevard:[8000,-9500],ardmore:[-11080,-6190],kop:[-20300,-15100],underel:[-4741,-763],girard:[1500,-1830]};
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']}),errors=[];
 const p=await b.newPage({viewport:{width:900,height:560}});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>/Street claim|Bus stops/.test(m.text())&&errors.push(m.text()));
 await p.goto(`http://127.0.0.1:${port}/?start=18th`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&BusStops.ready&&StreetPlace.nodes,null,{timeout:90000});
 if(process.env.TILES)await p.evaluate(n=>window.TILES=n,+process.env.TILES);
 const parts={
  async count(){
   const T=await p.evaluate(async()=>{
    let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,all=new Map();for(const s of BusStops.list){const k=Math.floor(s.fx/128)+'_'+Math.floor(s.fz/128);if(!all.has(k))all.set(k,[]);all.get(k).push(s)}
    for(const k of ['render'])W.r[k]=()=>{};
    // 30 pages of the map picked at random, up to five tiles with stops on each
    const pages=new Map();for(const k of all.keys()){const g=k.split('_').map(q=>q>>3).join('_');(pages.get(g)||pages.set(g,[]).get(g)).push(k)}const names=[...pages.keys()],pick=a=>a.splice(Math.floor(rnd()*a.length),1)[0],keys=[];while(names.length&&keys.length<400){const l=pages.get(pick(names));for(let q=0;q<5&&l.length;q++)keys.push(pick(l))}
    const n={tiles:0,stops:0,found:0,over5:0,dropped:[],inRoad:[],inWall:[],wrongSide:[],shelterIn:[],wanted:0,shelters:0,slim:0,ms:[]},bad=(l,s,...m)=>l.push([s.id,s.name,Math.round(s.fx),Math.round(s.fz),...m].join(' '));
    while(n.tiles<(window.TILES||150)&&keys.length){
     const k=keys.shift(),[i,j]=k.split('_').map(Number);await Geography.near(i*128+64,j*128+64);if(!Survey.data.tiles[tkey(i,j)])continue;
     for(let t=0;!StreetPlace.ready(i,j)&&t<900;t++)await new Promise(r=>setTimeout(r,20));if(!StreetPlace.ready(i,j)){n.unready=(n.unready||0)+1;continue}
     n.tiles++;const t0=performance.now(),R=StreetPlace.roadside(i,j),t1=performance.now();BusStops.tile(i,j,R);n.ms.push(performance.now()-t1);
     for(const s of all.get(k)){
      n.stops++;if(!s.settled){bad(n.dropped,s,R.deck(s.fx,s.fz)!==null?'on a bridge':'',(R.kerb(s.fx,s.fz)?.d??99).toFixed(1));continue}
      n.found++;if(s.off>5)n.over5++;const q=R.kerb(s.x,s.z);if(q.d<.4)bad(n.inRoad,s,q.d);if(R.taken(s.x,s.z,.1))bad(n.inWall,s);if((s.x-s.fx)**2+(s.z-s.fz)**2>800)bad(n.inWall,s,'far');
      if(-(q.x*-s.hz+q.z*s.hx)<.7)bad(n.wrongSide,s);
      if(s.f&3){n.wanted++;const e=s.extra.find(e=>/shelter|slim/.test(e[0]));if(e){n.shelters++;n.slim+=e[0]==='slim';const [,x,z,ry,hw,hd]=e,c=Math.cos(ry),m=Math.sin(ry);for(const u of [-hw,0,hw])for(const w of [-hd,hd]){const a=x+c*u+m*w,b=z-m*u+c*w;if((R.kerb(a,b)?.d??1)<.2||R.taken(a,b,.05)){bad(n.shelterIn,s,u,w);u===hw;break}}}}
     }
    }
    n.ms.sort((a,b)=>a-b);n.ms={middle:+n.ms[n.ms.length>>1].toFixed(1),most:+n.ms.at(-1).toFixed(1)};return n
   });console.log(JSON.stringify(T,null,1));assert.equal(T.inRoad.length+T.inWall.length+T.wrongSide.length+T.shelterIn.length,0);assert(T.found>T.stops*.93)
  },
  async look(){
   await p.addStyleTag({content:'body>*:not(#gl):not(:has(#gl)){visibility:hidden!important}'});
   await p.evaluate(()=>{const f=W.r.render;window.draw=on=>W.r.render=on?f:()=>{};draw(0)});
   for(const [k,[x,z]] of Object.entries(SPOTS)){
    if(process.argv[5]&&!process.argv[5].split(',').includes(k))continue;
    const r=await p.evaluate(async([x,z])=>{draw(0);
     const c=BusStops.near(x,z,500).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));let s=c[0];if(!s)return null;await Rebuild.go({x:s.fx,z:s.fz});
     const wait=()=>new Promise(r=>setTimeout(r,250));for(let t=0;t<160&&!StreetDetails.cells.has(tkey(Math.floor(s.fx/128),Math.floor(s.fz/128)));t++)await wait();if(!s.settled)s=BusStops.near(x,z,500).find(q=>q.settled)||s;
     // from the road, some way before the stop
     const y=Rebuild.surface(s.x,s.z),f=[Math.sin(s.ry),Math.cos(s.ry)];await Rebuild.eye([s.x-s.hx*6+f[0]*2.5,y+2.2,s.z-s.hz*6+f[1]*2.5],[s.x-s.hx*1,y+1.6,s.z-s.hz*1]);for(let t=0;t<16;t++)await wait();draw(1);await wait();
     return [s.id,s.name,s.settled,'off',s.off?.toFixed(1),s.calls.map(c=>c.label+'>'+c.to).join(', '),s.extra?.map(e=>e[0]).join()]
    },[x,z]);console.log(k,...r||['no stop']);await p.screenshot({path:`${out}/${k}.png`,timeout:120000})
   }
   require('fs').writeFileSync(out+'/sheet.png',Buffer.from((await p.evaluate(()=>BusStops.sheet.toDataURL())).split(',')[1],'base64'))
  },
  async cost(){
   await p.waitForTimeout(8000);console.log(await p.evaluate(()=>{const t=n=>{const a=performance.now();for(let i=0;i<n;i++){BusStops.refresh();BusStops.update()}return (performance.now()-a)/n},f=t(10),a=performance.now();for(let i=0;i<2000;i++)BusStops.update();return {refillMs:+f.toFixed(2),idleUs:+((performance.now()-a)/2).toFixed(2),...BusStops.stats}}))
  }
 };
 for(const k in parts)if(!only||only==='all'||only===k)await parts[k]();
 assert.deepEqual(errors,[]);console.log('passed',only||'all');await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
