/* Walks every parking deck: in from the street, up each ramp to the roof, down again and out,
   then pushes at the walls of every level. Serve the repository on 8172 first.
   node parking-decks.cjs [part] [parts]   runs a share of them. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const [part=0,parts=1]=process.argv.slice(2).map(Number),b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:320,height:200}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route(/fonts\.g/,r=>r.abort());await p.goto('http://127.0.0.1:'+(process.env.PORT||8172)+'/');
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street',null,{timeout:60000});
  const r=await p.evaluate(async([part,parts,only])=>{
   window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,60));
   const P=Game.P,out={},ids=Object.keys(ParkingDecks.data).filter((f,i)=>only?only===f:i%parts===part);
   for(const f of ids){
    const L=ParkingDecks.data[f],c=Math.cos(L.a),s=Math.sin(L.a),W=(u,d)=>[u*c-d*s,u*s+d*c],bad=[];
    const [m,n]=L.way,l=Math.hypot(n[0]-m[0],n[1]-m[1]),st=W(m[0]-(n[0]-m[0])/l*3,m[1]-(n[1]-m[1])/l*3);
    await Rebuild.start(0,['t',...st,0,0]);const D=ParkingDecks.get(+f);if(!D){out[f]=['not built'];continue}
    P.y=Rebuild.surface(P.x,P.z);
    const to=(u,d,why)=>{const g=W(u,d);let k=0,last=1e9;for(;k<3000;k++){const x=g[0]-P.x,z=g[1]-P.z,e=Math.hypot(x,z);if(e<.12)return true;const y=P.y;Rebuild.move(x/e*Math.min(e,.1),z/e*Math.min(e,.1));if(Math.abs(P.y-y)>.47)bad.push(why+' jump '+(P.y-y).toFixed(2));if(k%40===39){if(last-e<.3){const q=[P.x*c+P.z*s,P.z*c-P.x*s];bad.push(`${why} stuck ${e.toFixed(1)} m short at u ${q[0].toFixed(1)} d ${q[1].toFixed(1)} y ${P.y.toFixed(1)}`);return false}last=e}}return false};
    const at=(k,why)=>{const y=k?D.Y(k):D.y(P.x*c+P.z*s,P.z*c-P.x*s);if(Math.abs(P.y-y)>.3)bad.push(`${why}: at ${P.y.toFixed(2)}, floor ${k} is ${y.toFixed(2)}`)};
    const up=L.flip>0,A=up?D.a-L.end/2:D.b+L.end/2,B=up?D.b+L.end/2:D.a-L.end/2,mid=(D.p+D.q)/2,go=(pts,w)=>pts.every(q=>to(...q,w));
    const last=L.way[L.way.length-1],lane=L.lane,first=[...L.way.slice(1),[last[0],lane],[A,lane],[A,mid]];
    // a way in that ends beside the ramp's end goes straight there
    const inn=Math.abs(last[1]-lane)>.3?[...L.way.slice(1),[last[0],lane],[A,lane],[A,mid]]:first;
    let ok=go(inn,'in');at(0,'ground');
    const push=k=>{const x=P.x,z=P.z,y=P.y;for(let a=0;a<8;a++){P.x=x;P.z=z;P.y=y;for(let i=0,v=y;i<900;i++){Rebuild.move(Math.cos(a*.785+.2)*.1,Math.sin(a*.785+.2)*.1);
     // down a ramp and out of the door is allowed, off a floor is not
     if(Math.abs(P.y-v)>.47){bad.push(`level ${k}: fell ${(v-P.y).toFixed(1)}, way ${a}`);break}v=P.y;if(P.y>D.Y(1)-1&&!D.in(P.x*c+P.z*s,P.z*c-P.x*s)){bad.push(`level ${k}: through the wall, way ${a}`);break}}}P.x=x;P.z=z;P.y=y};
    for(let k=1;k<=D.n&&ok;k++){ok=go([[B,mid]],'ramp '+k);at(k,'top of ramp '+k);if(ok&&(k===1||k===D.n))push(k);if(ok&&k<D.n)ok=go([[B,lane],[A,lane],[A,mid]],'level '+k)}
    if(ok)for(let k=D.n;k>0&&ok;k--){ok=go([[A,mid]],'down '+k);at(k-1,'foot of ramp '+k);if(ok&&k>1)ok=go([[A,lane],[B,lane],[B,mid]],'back '+k)}
    if(ok)ok=go([...inn.slice(0,-1).reverse(),L.way[0],[m[0]-(n[0]-m[0])/l*2,m[1]-(n[1]-m[1])/l*2]],'out');
    out[f]=bad.length?bad.slice(0,6):{floors:D.n+1,storey:+D.fh.toFixed(2),cars:D.cars?.count,inside:D.inner?.geometry.index.count/3|0}
   }
   out.worst=+ParkingDecks.stats.worst.toFixed(1);return out},[part,parts,process.env.ONLY||'']);
  let bad=0;for(const [k,v] of Object.entries(r)){if(Array.isArray(v))bad++;console.log(k,JSON.stringify(v))}
  console.log(Object.keys(r).length-1,'decks,',bad,'bad',errors);assert.equal(bad,0);assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1});
