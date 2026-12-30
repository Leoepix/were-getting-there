// Run with Playwright and Chrome from the repo root. Pass --metric to test the 1:1 build.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../..');


async function capture(metric) {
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
    await page.evaluate(fs.readFileSync(path.join(__dirname,'../t2.js'),'utf8'));
    const result=await page.evaluate(fs.readFileSync(path.join(__dirname,'scale-scenes.js'),'utf8'));
    assert.deepEqual(errors,[]);
    return result;
  } finally { await browser.close(); }
}

capture(process.argv.includes('--metric')).then(console.log);