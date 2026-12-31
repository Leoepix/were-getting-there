// Climbs every parking garage's stair from the street floor to the roof and back,
// and on each level checks the door leads to the ramp's lane. PORT, ONLY=<fid>.
const {chromium}=require('playwright'),assert=require('assert');
(async()=>{
 const [part=0,parts=1]=process.argv.slice(2).map(Number),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:320,height:200}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route(/fonts\.g/,r=>r.abort());await p.goto('http://127.0.0.1:'+(process.env.PORT||8172)+'/');await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street',null,{timeout:60000});
  const r=await p.evaluate(async([part,parts,only])=>{
   window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,60));const P=Game.P,out={};
   for(const f of Object.keys(ParkingDecks.data).filter((f,i)=>only?only===f:i%parts===part)){
    const L=ParkingDecks.data[f];if(!L.stair){out[f]='no stair';continue}
    const c=Math.cos(L.a),s=Math.sin(L.a),W=(u,d)=>[u*c-d*s,u*s+d*c],bad=[];await Rebuild.start(0,['t',...W(...L.way[1]),0,0]);
    const D=ParkingDecks.get(+f),S=D?.st;if(!S){out[f]=D?'solid':['not built'];continue}
    const e=S.out,mid=[(e[0]+e[1])/2,(e[2]+e[3])/2],l=S.land/2,A=S.P(l,S.wid/4),B=S.P(l,S.wid*3/4),C=S.P(S.len-l,S.wid/4),E=S.P(S.len-l,S.wid*3/4),din=S.way==='end'?S.P(l,S.wid/2):S.P(l+.06,S.wid/2);
    const to=(q,why)=>{const g=W(...q);for(let k=0;k<400;k++){const x=g[0]-P.x,z=g[1]-P.z,e=Math.hypot(x,z);if(e<.12)return true;const y=P.y;Rebuild.move(x/e*Math.min(e,.08),z/e*Math.min(e,.08));if(Math.abs(P.y-y)>.35)bad.push(why+' jump '+(P.y-y).toFixed(2))}bad.push(why+' stuck '+Math.hypot(g[0]-P.x,g[1]-P.z).toFixed(1));return false};
    const w=W(...mid);P.x=w[0];P.z=w[1];P.y=D.y(...mid);
    // the door is joined to the lane on every level
    const reach=(k)=>{const q=W(...mid),y=k?D.Y(k):null,seen=new Set(['0_0']),todo=[[0,0]],T=[(D.a+D.b)/2,L.lane];while(todo.length){const [i,j]=todo.pop(),u=mid[0]+i*.4,d=mid[1]+j*.4;if(Math.hypot(u-T[0],d-T[1])<1.5)return true;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(i+a)+'_'+(j+b);if(seen.has(n))continue;seen.add(n);const U=u+a*.4,V=d+b*.4;if(!D.in(U,V)||U>D.a-.2&&U<D.b+.2&&V>D.p-.2&&V<D.q+.2)continue;const h=W(U,V);if(!collide({x:h[0],y:(y??D.y(U,V))+.3,z:h[1]},.32))todo.push([i+a,j+b])}}return false};
    for(let k=0;k<=D.n;k++)if(!reach(k))bad.push('level '+k+' cut off');
    let ok=to(din,'in');
    for(let k=0;k<D.n&&ok;k++){ok=to(A,'landing')&&to(C,'up')&&to(E,'half')&&to(B,'up2')&&to(din,'door')&&to(mid,'out');if(Math.abs(P.y-D.Y(k+1))>.1)bad.push(`level ${k+1}: ${P.y.toFixed(2)} not ${D.Y(k+1).toFixed(2)}`),ok=false;ok=ok&&to(din,'back in')}
    // pushing every way on the top landing must not drop anyone
    if(ok){const y=P.y,x=P.x,z=P.z;for(let a=0;a<12;a++){P.x=x;P.z=z;P.y=y;for(let i=0,v=y;i<150;i++){Rebuild.move(Math.cos(a*.5236)*.08,Math.sin(a*.5236)*.08);if(Math.abs(P.y-v)>.4){bad.push('fell '+(v-P.y).toFixed(1));break}v=P.y}}P.x=x;P.z=z;P.y=y}
    for(let k=D.n;k>0&&ok;k--)ok=to(B,'down')&&to(E,'down')&&to(C,'half')&&to(A,'down2')&&to(din,'foot');
    if(ok&&to(mid,'leave')&&Math.abs(P.y-D.y(...mid))>.3)bad.push('ends at '+P.y.toFixed(2));
    out[f]=bad.length?bad.slice(0,5):S.way+' '+D.n
   }return out},[part,parts,process.env.ONLY||'']);
  let bad=0;for(const [k,v] of Object.entries(r)){if(Array.isArray(v))bad++;console.log(k,JSON.stringify(v))}console.log(Object.keys(r).length,'garages,',bad,'bad',errors);assert.equal(bad,0);assert.equal(errors.length,0)
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1});
