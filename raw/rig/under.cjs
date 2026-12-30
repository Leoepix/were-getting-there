// Walks along streets that pass below a highway, and through the covered
// parts of I-95, with the game's own movement code. Serve on 8172 first:
//   node raw/rig/under.cjs [step=12]     (every step-th crossing)
const {chromium}=require('playwright'),zlib=require('zlib'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../..'),read=f=>JSON.parse(zlib.inflateRawSync(fs.readFileSync(path.join(root,'map',f+'.bin'))));
const list=f=>JSON.parse(fs.readFileSync(path.join(root,'map',f,'index.json')));
const decks=new Map(),put=(k,v)=>{if(!decks.has(k))decks.set(k,[]);decks.get(k).push(v)};
for(const n of list('transit'))for(const t of Object.values(read('transit/'+n)))for(const s of t.way)if(s[3]&&/^motorway|^trunk/.test(s[5]))put(Math.floor(s[0][0]/64)+','+Math.floor(s[0][2]/64),s);
const held=(x,z)=>x>-1790&&x<896&&z>-1290&&z<(x<-1000?200:-420),walks=[];
for(const r of read('network').street){
 if(/EXPY|RAMP/.test(r[5]))continue;
 const p=r[6];let L=0;
 for(let i=1;i<p.length;i++){
  const [a,b]=[p[i-1],p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const s of decks.get(Math.floor((a[0]+b[0])/128)+u+','+(Math.floor((a[1]+b[1])/128)+v))||[]){
   const [c,,z]=s[0],d=s[1],e=(b[0]-a[0])*(d[2]-z)-(b[1]-a[1])*(d[0]-c);if(!e)continue;
   const f=((c-a[0])*(d[2]-z)-(z-a[1])*(d[0]-c))/e,g=((c-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0]))/e;
   // A street that changes over to the deck beside it does not pass below it.
   if(Math.abs(e)<.35*Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(d[0]-c,d[2]-z))continue;
   if(f<0||f>1||g<0||g>1||held(c,z)||L+l*f<34)continue;
   // 32 m before the crossing to 32 m after it, along the street.
   const at=q=>{let k=1,t=q;for(;k<p.length-1;k++){const m=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);if(t<=m)break;t-=m}const m=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);return t>m?null:[p[k-1][0]+(p[k][0]-p[k-1][0])*t/m,p[k-1][1]+(p[k][1]-p[k-1][1])*t/m]};
   const w=[];for(let q=-32;q<=32;q+=4){const v=at(L+l*f+q);if(v)w.push(v)}
   if(w.length>15)walks.push({name:r[1],w,y:s[0][1]})
  }
  L+=l
 }
}
const bores=[];for(const n of list('under'))for(const t of Object.values(read('under/'+n)))for(const b of t.bore||[])bores.push(b);
(async()=>{
 const step=+process.argv[2]||12,only=process.env.ONLY,some=(only?walks.filter(w=>w.name===only):walks).filter((_,i)=>i%step===0),bad=[];let n=0;
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 await Promise.all([0,1,2,3].map(async lane=>{
  const p=await b.newPage({viewport:{width:320,height:200}});p.on('pageerror',e=>{console.error(e.stack);process.exitCode=1});
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8172/')?r.continue():r.fulfill({body:''}));
  await p.goto('http://127.0.0.1:8172/');await p.waitForFunction(()=>Game.mode==='street',null,{timeout:60000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
  for(let i=lane;i<some.length;i+=4){
   const r=await p.evaluate(async({w,y})=>{
    const P=Game.P;await Geography.near(...w[0]);const h=Rebuild.sample(...w[0]);if(h===null)return 'skip';
    await Rebuild.start(-1,['under',w[0][0],w[0][1],0,0,h]);
    const mid=w[w.length>>1],over=HighwayPhase.floor(mid[0],mid[1],y+.07);
    for(const [x,z] of w.slice(1)){
     const dx=x-P.x,dz=z-P.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));
     // Step round a pier the way a player would.
     for(let k=0;k<n;k++)if(!Rebuild.move(dx/n,dz/n)&&!Rebuild.move(dz/n*3,-dx/n*3)&&!Rebuild.move(-dz/n*3,dx/n*3))return [P.x,P.y,P.z,'stuck'];
    }
    return over===null?'level':null
   },some[i]);
   n++;if(Array.isArray(r))bad.push([some[i].name,...r])
  }
  if(!lane){
   // Through a tunnel: every piece within reach of the one before.
   const r=await p.evaluate(async B=>{
    const out=[],P=Game.P,used=new Set();
    for(const s of B){if(B.some(o=>o[1][0]===s[0][0]&&o[1][2]===s[0][2]))continue;
     await Rebuild.start(-1,['bore',s[0][0],s[0][2],0,0,s[0][1]+.075]);let q=s,d=0;
     while(q){const [x,y,z]=q[1],dx=x-P.x,dz=z-P.z,n=Math.ceil(Math.hypot(dx,dz)/.2);for(let k=0;k<n;k++)if(!Rebuild.move(dx/n,dz/n)){out.push(['tunnel',P.x,P.y,P.z,'stuck']);q=null;break}
      if(!q)break;d+=Math.hypot(q[1][0]-q[0][0],q[1][2]-q[0][2]);if(Math.abs(P.y-y-.075)>.5){out.push(['tunnel',P.x,P.y,P.z,'off the road']);break}q=B.find(o=>o[0][0]===x&&o[0][2]===z)}
     used.add(Math.round(d))}
    return [out,[...used]]},bores);
   bad.push(...r[0]);console.log('tunnels walked, metres:',...r[1])
  }
 }));
 await b.close();console.log(n,'of',walks.length,'crossings walked;',bad.length,'failed');for(const r of bad)console.log(...r.map(v=>typeof v==='number'?+v.toFixed(2):v));
 if(bad.length)process.exitCode=1
})()
