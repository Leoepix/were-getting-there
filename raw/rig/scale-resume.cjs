// Playwright smoke test. Never opens a persistent profile or reads an existing ride.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'../..');

async function resume() {
  const browser = await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:800,height:460}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,180));});
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='http://localhost') return route.fulfill({body:''});
      const file=path.resolve(root,'.'+url.pathname);
      if(!file.startsWith(root+path.sep)||!fs.existsSync(file)) return route.fulfill({status:404});
      return route.fulfill({path:file});
    });
    const line={id:'S1',t:'sky',c:'#3399ff',n:'Test',paid:250,p:[[90,90,1,'Start'],[120,135,0],[165,195,1,'End']]};
    const legacy=JSON.stringify({
      v:1,day:.55,loc:['L',0],pos:[123,102,.27],wp:{x:60,z:75,n:'Pin'},
      stats:{dist:600},cash:843,done:true,plus:{seen:1,r:[line]},
      sb:{put:[['wall',165,171,.5]]},voice:false
    });
    await page.addInitScript(raw=>{localStorage.setItem('wgt',raw);},legacy);
    await page.goto('http://localhost/index.html?scale=1',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#lmsg').textContent.includes('Doors are open'),null,{timeout:120000});
    const result=await page.evaluate(()=>{
      if (!Game.saved || !CityScale.metric || localStorage.getItem(CityScale.save)) throw Error('Import isolation failed');
      const source=Game.saved.pos.slice();
      // Force a blocked starting point and let the actual resume path find a new one.
      const obstacle=addCol(source[0],source[1],2,2,0,'lot');
      Game.hold=true; Inp.lock=()=>{};
      let fade; UI.fade=callback=>{fade=callback;};
      Game.begin(true); fade();
      Game.store();
      const p=Game.P, clear=!solidAt(p.x,p.z,.4) && !Game.wet(p.x,p.z);
      rmCol(obstacle);
      const preview=JSON.parse(localStorage.getItem(CityScale.save));
      readRide();
      return {mode:Game.mode,source,clear,pos:preview.pos,version:preview.coordinateVersion,
        raw:localStorage.getItem('wgt'),wp:Game.saved.wp,prop:Game.saved.sb.put[0],
        distance:Game.saved.stats.dist,cash:Game.saved.cash,
        points:Game.saved.plus.r[0].p,stops:LN.S1?.st.map(s=>s.name)};
    });
    const west=await page.evaluate(()=>{
      const old=JSON.stringify({v:1,pos:[-11868,300,.1]});
      const migrated=JSON.parse(ScaleSave.read({getItem:k=>k==='wgt'?old:null},CityScale));
      const bill=Plus.cost({t:'sky',p:[[0,0,1],[1000,0,1]]},{len:1000});
      const route={id:'S2',t:'bullet',c:'#003388',far:1,p:[[-21000,300,1,'A'],[-22500,300,1,'B']]};
      const bullet=Air.make(route).l;
      Far.see(Far.C[0]);
      const loaded=!!Far.grp;
      Far.see(0);
      return {bill,loaded,dropped:!Far.grp,west:Far.want(-7600),edge:TX0===Far.x0,
        center:Far.C[0]-TX0,station:Far.st[0]-TX0,incline:Far.IN.x-TX0,
        import:migrated.pos[0]===Far.C[0]&&migrated.pos[1]===Far.C[1],
        end:bullet.st.at(-1).name,aligned:Math.hypot(bullet.st.at(-1).x-Far.st[0],bullet.st.at(-1).z-Far.st[1])<=DS+.01};
    });
    assert.deepEqual(west,{bill:1360,loaded:true,dropped:true,west:false,edge:true,
      center:-4700,station:-4485,incline:-4680,import:true,end:'Pittsburgh',aligned:true});
    assert.deepEqual(errors,[]);
    assert.equal(result.raw,legacy);
    assert.equal(result.mode,'street');
    assert.equal(result.version,2);
    assert.equal(result.clear,true);
    assert.deepEqual(result.source,[410,340,.27]);
    const displacement=Math.hypot(result.pos[0]-410,result.pos[1]-340);
    assert.ok(displacement>2 && displacement<=32.1);
    assert.deepEqual(result.wp,{x:200,z:250,n:'Pin'});
    assert.deepEqual(result.prop,['wall',550,570,.5]);
    assert.equal(result.cash,843);
    assert.equal(result.distance,2000);
    assert.deepEqual(result.points,[[300,300,1,'Start'],[400,450,0],[550,650,1,'End']]);
    assert.deepEqual(result.stops,['Start','End']);
    console.log({mode:result.mode, displacement, stops:result.stops, errors});
  } finally {await browser.close();}
}
resume().catch(e=>{console.error(e);process.exitCode=1;});
