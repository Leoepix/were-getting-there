// node raw/rig/franklin.cjs http://localhost:8152/
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const url=new URL(process.argv[2]||'http://localhost:8152/');
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage(), errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>new URL(r.request().url()).origin===url.origin ?
      r.continue():r.fulfill({body:'',contentType:'text/css'}));
    await p.goto(url.href);
    await p.waitForFunction(()=>document.querySelector('#go').onclick!==null,null,{timeout:120000});
    await p.evaluate(()=>{Game.saved={pos:[...geoXZ(39.95318,-75.1342),1]};Game.begin(true)});
    await p.waitForFunction(()=>Game.mode==='street'&&Game.space?.parent&&!UI.fading,null,{timeout:90000});
    const result=await p.evaluate(()=>{
      const {road,mid,T}=W.bridge, ramp=ROADS.find(a=>a.franklin);
      const span=W.far.getObjectByName('Benjamin Franklin Bridge');
      span.updateWorldMatrix(true,false);
      const down=new T3.Raycaster(), checks=[];
      const spot=DEVSPOTS.find(a=>a[0]==='Ben Franklin Bridge');
      const [x,z]=geoXZ(spot[1],spot[2]);
      const landing=groundY(x,z);
      for(const a of [road,ramp,road.lk[0][0]]){
        let maxGap=0, blocked=0, water=0, minHeight=Infinity, missing=0, freeway=new Set();
        for(let s=0;s<(a===road || a===ramp?a.len:240);s++){
          const q=a.pos(s);
          if(s%100===0)streamTiles(q,true,5000);
          for(const offset of [-.72,0,.72]){
            const v=a.pos(s,offset*a.w),h=surfY(a,s,v.x,v.z);
            maxGap=Math.max(maxGap,Math.abs(h-groundY(v.x,v.z,h)));
            if(isWater(v.x,v.z)){water++;minHeight=Math.min(minHeight,h-waterY(v.x,v.z))}
            if((offset || a.c || a.ramp) && collide({x:v.x,z:v.z,y:h+.5},.7))blocked++;
            if(a===road && s%13===5){
              down.set(V3(v.x,h+1,v.z),V3(0,-1,0));
              if(!down.intersectObject(span,false).some(hit=>Math.abs(hit.point.y-h)<.35))missing++;
            }
          }
          if(a===road)Knit.near(a.i,q.x,q.z,3,(r,d,u)=>{
            if(r.n==='Delaware Expressway' && d<1 && a.hs(s)-r.hs(u)>5)freeway.add(r.i);
          });
        }
        checks.push({name:a.n,maxGap,blocked,water,minHeight,missing,freeway:freeway.size});
      }
      const joins=road.lk.map(([r],i)=>{
        const s=i?road.len:0,p=road.pos(s),q=r.pos(0);
        return Math.hypot(p.x-q.x,p.z-q.z,road.hs(s)-r.hs(0));
      });
      return {checks,landing,joins,spacing:T[1]-T[0],center:road.hs(mid)};
    });
    console.log(JSON.stringify(result));
    assert.deepEqual(errors,[]);
    assert.ok(result.landing>15 && Math.abs(result.center-result.landing)<.2);
    assert.ok(Math.abs(result.spacing-266.7)<.01);
    assert.ok(result.joins.every(g=>g<.01));
    assert.equal(result.checks[0].freeway,2);
    assert.ok(result.checks[0].water>900 && result.checks[0].minHeight>14);
    for(const c of result.checks){
      assert.equal(c.blocked,0);
      assert.equal(c.missing,0);
      assert.ok(c.maxGap<.25);
    }
  }finally{await b.close()}
})();
