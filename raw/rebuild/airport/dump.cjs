const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:300,height:200}});await p.route(/fonts\.g/,r=>r.abort());
await p.goto('http://127.0.0.1:8172/');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street',null,{timeout:90000});
await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
const out=await p.evaluate(async()=>{const T={},O={};
for(let x=-9728;x<=-4096;x+=2048)for(let z=7168;z<=10240;z+=1536){Survey;await Geography.near(x,z);for(const [k,t] of Object.entries(Survey.data.tiles)){const id=k;if(T[id])continue;T[id]={b:t.b?.map(q=>[q[0],q[1],q[2],q[3],Survey.data.uses[q[3]]]),s:t.s,way:t.transit?.way,h:Array.from(t.h),keys:Object.keys(t),wild:!!t.wild,banks:!!t.banks,ride:t.ride,main:t.transit?.main,a:t.a}}}
const st=Stations.list.filter(s=>/irport/.test(s.n)).map(s=>({n:s.n,c:s.c,P:s.P.map(p=>({c:p.c,w:p.w,g:p.g,up:p.up,dy:p.dy})),st:s.st.map(({st,...q})=>q),blocks:s.blocks}));
return JSON.stringify({T,st,tk:tkey(-55,66)})});
fs.writeFileSync('/tmp/air/map.json',out);console.log(out.length);await b.close()})();
