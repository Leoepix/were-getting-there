// Launch in a fresh browser context. Read the assembled network, including runtime fixes.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../..');
const fixture = path.join(__dirname,'scale-transit.json');

function inventory() {
  const lines = [], round = n => Math.round(n*100)/100;
  function check(ok,msg) { if (!ok) throw Error(msg); }
  const ids = [...LIST].sort();
  check(ids.length===new Set(ids).size && Object.keys(LN).length===ids.length,'line registry mismatch');
  const stops = new Set(STOPS);
  let count = 0;
  for (const id of ids) {
    const l = LN[id];
    check(l && l.id===id && l.len>0 && Number.isFinite(l.len) && l.st.length>=2,'invalid route '+id);
    const visits = l.st.map((s,i) => {
      const label = id+'#'+i;
      check(stops.delete(s) && s.line===l && s.i===i && STOPS[s.g]===s,label+' registry');
      check([s.x,s.z,s.s,l.y(s.s)].every(Number.isFinite),label+' coordinate');
      check((!i || s.s>=l.st[i-1].s) && s.s>=0 && s.s<=l.len,label+' outside route');
      count++;
      const links = s.xf.map(other => {
        check(other.xf.includes(s) && LN[other.line.id].st[other.i]===other,label+' broken transfer');
        return other.line.id+'#'+other.i;
      }).sort();
      return [s.name,round(s.s),round(s.x),round(s.z),Number(!!s.curb),Number(!!s.closed),links];
    });
    lines.push({id,name:l.name,kind:l.kind||'metro',ends:l.ends,cars:l.cars,length:round(l.len),visits});
  }
  check(!stops.size && count===STOPS.length,'unregistered stops');
  return lines;
}

async function capture(metric, probe = inventory) {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:800,height:460}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='http://localhost') return route.fulfill({body:''});
      const file=path.resolve(root,'.'+url.pathname);
      if(!file.startsWith(root+path.sep)||!fs.existsSync(file)) return route.fulfill({status:404});
      return route.fulfill({path:file});
    });
    await page.goto('http://localhost/index.html'+(metric?'?scale=1':''),{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#lmsg').textContent.includes('Doors are open'),null,{timeout:120000});
    const result=await page.evaluate(probe);
    assert.deepEqual(errors,[]);
    return result;
  } finally { await browser.close(); }
}

if(require.main===module) capture(process.argv.includes('--metric')).then(lines=>{
  if(process.argv.includes('--capture')) {
    process.stdout.write('[\n'+lines.map(l=>JSON.stringify(l)).join(',\n')+'\n]\n');
  } else {
    const reference=JSON.parse(fs.readFileSync(fixture));
    const factor=process.argv.includes('--metric')?1/.3:1;
    compare(reference,lines,factor);
    console.log('Verified '+lines.length+' transit lines.');
  }
}).catch(e=>{ console.error(e); process.exitCode=1; });

function compare(reference,lines,factor=1) {
  assert.deepEqual(lines.map(l=>l.id),reference.map(l=>l.id),'line registry');
  const near=(a,b,msg)=>assert.ok(Math.abs(b-a*factor)<=(factor===1 ? .02 : Math.max(5,.005*Math.abs(a*factor))),msg+' '+a+' -> '+b);
  for(const [i,l] of lines.entries()) {
    const r=reference[i];
    for(const key of ['name','kind','ends','cars']) assert.deepEqual(l[key],r[key],l.id+' '+key);
    near(r.length,l.length,l.id+' length');
    assert.equal(l.visits.length,r.visits.length,l.id+' stops');
    for(const [j,v] of l.visits.entries()) {
      const tag=l.id+'#'+j, old=r.visits[j];
      for(const k of [0,4,5,6]) assert.deepEqual(v[k],old[k],tag+' stop metadata');
      for(const k of [1,2,3]) near(old[k],v[k],tag+' position '+k);
    }
  }
}
module.exports={compare,capture};
