// usage: node pw.js script.js  — script exports async(page)=>{}
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+(process.env.VW||960),height:+(process.env.VH||540)}});const errs=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/GPU stall|GL Driver/.test(m.text()))errs.push(m.text().slice(0,500))});p.on('pageerror',e=>errs.push('PE '+e.stack.slice(0,600)));
await p.route(/fonts\.g/,r=>r.abort());await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>document.getElementById('go').style.display===''&&document.getElementById('load').style.display==='none'||/WebGL/.test(document.getElementById('lmsg').textContent),null,{timeout:110000}).catch(e=>errs.push('BOOT '+e.message));
await p.evaluate(async()=>{if(window.Game)Game.hold=true;(0,eval)(await(await fetch('/raw/t2.js')).text())});
try{const r=await require(require('path').resolve(process.argv[2]))(p);if(r!==undefined)console.log(typeof r==='string'?r:JSON.stringify(r))}catch(e){errs.push('SCRIPT '+e.stack.slice(0,900))}
console.log('ERRS',JSON.stringify([...new Set(errs)].slice(0,12),null,1));await b.close()})();
