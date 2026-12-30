// Isolated browser probe. Run against a local game host with Playwright installed.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel:'chrome', args:['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({viewport:{width:780,height:500}});
    p.on('pageerror', e=>console.error(e.message));
    p.on('response', r=>{if (r.status()>=400) console.warn(r.status(),r.url())});
    await p.goto(process.argv[2] || 'http://localhost:8152/', { waitUntil:'domcontentloaded', timeout:90000 });
    await p.waitForFunction(()=>typeof ROADS!=='undefined' && ROADS.length>0 && CityScale.units===.5 && RS>5, null, { timeout:90000 });
    console.log(await p.evaluate(()=>{
      if (!Knit.P.size) throw Error('Missing junction index');
      const [x,z]=CityScale.project(39.9541,-75.1655);
      const roads = [], joins = [], v=V3();
      for (const r of ROADS) if (!r.gone) {
        const h=Knit.onto(r,x,z);
        if(h)roads.push([r.n,r.i,Math.round(h.d),r.kd(h.s)]);
        if (!r.K) continue;
        for (let s=0;s<r.len;s+=4) {
          if (!r.lifted(s)) continue;
          r.pos(s,0,v);
          Knit.near(r.i,v.x,v.z,10,(q,d,u,a)=>{
            if(q.gone || d>q.w-.25 || q.lifted(u)&&q.i<r.i) return;
            const delta=Math.abs(r.hs(s)-q.hs(u));
            if(delta<.01 || delta>2.2 || !Knit.joins(r,s,q,u,delta,d,Math.abs(Math.cos(a-r.ang(s)))>.87))return;
            joins.push({r,s,q,u,x:v.x,z:v.z});
          });
        }
      }
      const scan=()=>{
        let love=0,express=0,total=0,max=0,contact=0;
        for(const t of joins){
          const d=Math.abs(roadY(t.x,t.z,t.r,t.s)-roadY(t.x,t.z,t.q,t.u));
          if(!Number.isFinite(d)) throw Error('Non-finite surface');
          if(Math.hypot(t.x-x,t.z-z)<100) {
            const y=surfY(t.r,t.s,t.x,t.z);
            if(Math.abs(groundY(t.x,t.z,y)-y)>.15) contact++;
          }
          max=Math.max(max,d);
          if(d>.15){
            total++;
            if(Math.hypot(t.x-x,t.z-z)<100) love++;
            if(!t.r.c || !t.q.c) express++;
          }
        }
        return {total,love,express,max,contact};
      };
      const cells=Knit.P; Knit.P=new Map();
      const before=scan(); Knit.P=cells;
      const after=scan();
      if (!before.love || after.love || after.contact || after.express>=before.express || after.total>=before.total)
        throw Error('Grade regression '+JSON.stringify({before,after}));
      return {roads,count:joins.length,cells:cells.size,before,after};
    }));
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
