/* Every outline the game draws as a shop, restaurant or other business.
     node raw/shops/dump.cjs OUT.json [part/parts]     (game served on PORT, 8172)
   Asks Models.claim, so the list always agrees with what is drawn. One row:
   [id, model, use, kind, height, area, ring, sides] with the ring in decimetres. */
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const [out,part='0/1']=process.argv.slice(2),[n,of]=part.split('/').map(Number),url='http://127.0.0.1:'+(process.env.PORT||8172)+'/';
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--no-sandbox']}),all=[];
 try{
  const p=await b.newPage({viewport:{width:200,height:120}});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));
  await p.goto(url);await p.waitForFunction(()=>Game.mode==='street',null,{timeout:90000});
  const names=await p.evaluate(()=>{window.requestAnimationFrame=()=>0;return [...new Set([...Geography.available,...Suburbs.index.pages.map(p=>Array.isArray(p)?p.join('_'):p)])]});
  const mine=names.filter((_,i)=>i%of===n);
  for(let i=0;i<mine.length;i+=12){
   const rows=await p.evaluate(async names=>{
    const rows=[],SHOP=/^(storefront|strip|food|bar|gas|auto|bank|hotel|office|flats|tower|rec|mill|warehouse)$/;
    for(const name of names){
     const lists=[];
     if(Geography.available.has(name)){const r=await fetch('map/'+name+'.bin'),page=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();for(const t of Object.values(page))lists.push([t.b,Survey.data.uses])}
     if(Suburbs.has(name)){const had=Suburbs.resident.has(name),q=await Suburbs.page(name),uses={};for(let i=0;i<q.uses.length;i+=2)uses[q.uses[i]]=q.uses[i+1];for(const t of Object.values(q.tiles))lists.push([t.b,uses]);if(!had)Suburbs.drop(name,{})}
     for(const [list,uses] of lists)for(const [h,rings,fronts,fid] of list){
      const ring=rings[0],xs=rings.flat().map(p=>p[0]),zs=rings.flat().map(p=>p[1]),[use='unknown',zone='',kind='',back=0]=uses[fid]||[];
      const area=Math.abs(T3.ShapeUtils.area(ring.map(p=>new T3.Vector2(...p)))),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
      const c=Models.claim({cx,cz,fid,h,fronts,ring,area,use,zone,kind,back});if(!c||c.special)continue;
      const model=c.block||(/shop|mixed/.test(use)?'corner':'');
      if(!model||c.block&&!SHOP.test(c.block)||/^(mill|warehouse|flats)$/.test(model)&&!/shop|mixed|office/.test(use)&&!/loft|warehouse|factory/.test(kind))continue;
      rows.push([fid,model,use,kind,+h.toFixed(1),Math.round(area),ring.map(p=>p.map(v=>Math.round(v*10))),fronts])
     }
    }
    return rows
   },mine.slice(i,i+12));
   all.push(...rows)
  }
  fs.writeFileSync(out,JSON.stringify(all));console.log(mine.length,'pages',all.length,'outlines')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
