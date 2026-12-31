/* Walks the Wissahickon: all of Forbidden Drive both ways, every bridge both
   ways, and one side trail in STEP. Serve the repository on 8172 (play.py),
   then run the parts side by side:
     node raw/rig/wissahickon.cjs drive 0 3    (part 0 of 3)
     node raw/rig/wissahickon.cjs bridges 0 1
     node raw/rig/wissahickon.cjs trails 0 3 */
const {chromium}=require('playwright'),[what='drive',part=0,of=1]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--enable-unsafe-swiftshader']});
 try{
  const url='http://127.0.0.1:'+(process.env.PORT||8172)+'/',p=await b.newPage({viewport:{width:160,height:100}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&!/ERR_|404/.test(e.text()))errors.push(e.text().slice(0,300))});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.fulfill({body:''}));await p.goto(url);
  await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street',null,{timeout:60000});
  const r=await p.evaluate(async([what,part,of,step])=>{
   window.requestAnimationFrame=()=>0;const P=Game.P,tick=()=>new Promise(r=>setTimeout(r)),out={metres:0,lines:0,stuck:[],bare:[],looked:0,worst:0};
   await Geography.near(-4633,-11290);await Rebuild.start(0,['t',-4633,-11290,0,0]);await Parks.settle(P);
   const D=Wild.data,ray=new T3.Raycaster(),down=new T3.Vector3(0,-1,0);
   // keep the ground loaded round the walker, and wait for what is solid there
   let last=[1e9,1e9];const load=async()=>{if(Math.hypot(P.x-last[0],P.z-last[1])<30)return;last=[P.x,P.z];await Geography.near(P.x,P.z);Rebuild.streamTest?.(P);for(let k=0;k<400;k++){Parks.update(P,true);if(k>3&&Parks.idle())break;if(k%40===39)await tick()}out.worst=Math.max(out.worst,Parks.stats.worst)};
   const put=(x,z)=>{P.x=x;P.z=z;let y=Rebuild.surface(x,z);for(let k=0;k<4;k++)y=Parks.floor(x,z,y+.3)??y;P.y=y};
   const come=async q=>{await Geography.near(...q);await Rebuild.start(0,['t',q[0],q[1],0,0]);last=[1e9,1e9];await load();put(...q)};
   async function walk(l,name){
    await come(l[0]);out.lines++;
    for(const [x,z] of l){let d=Math.hypot(x-P.x,z-P.z),n=0;
     while(d>.35&&n++<4000){await load();const k=Math.min(.12,d)/d,a=P.x,c=P.z;Rebuild.move((x-P.x)*k,(z-P.z)*k);out.metres+=Math.hypot(P.x-a,P.z-c);const e=Math.hypot(x-P.x,z-P.z);if(e>d-.004){const q={x:a+(x-a)*k,z:c+(z-c)*k,y:P.y+.5},w={...q};collide(w,.32);out.stuck.push([name,'pushed '+Math.hypot(w.x-q.x,w.z-q.z).toFixed(2)+' deck '+Parks.floor(w.x,w.z,P.y)?.toFixed(2)+' ground '+Rebuild.sample(w.x,w.z)?.toFixed(2)+' at '+P.y.toFixed(2),+P.x.toFixed(1),+P.z.toFixed(1),+P.y.toFixed(1),+Rebuild.surface(P.x,P.z).toFixed(1)]);put(x,z);break}d=e}
    }
   }
   const len=l=>l.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-l[i][0],q[1]-l[i][1]),0);
   if(what==='drive'){
    // joined up: two lines, with the paved road at Valley Green Inn between them
    const L=D.trails.filter(t=>t[1]===0).map(t=>t[2]).concat(D.bridges.filter(b=>b[3]==='Forbidden Drive').map(b=>b[2])).map(l=>l.slice()),lines=[],E=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<1.5;
    while(L.length){let line=L.shift();for(let go=true;go;){go=false;for(const [i,l] of L.entries()){const a=line[0],z=line.at(-1);if(E(l[0],z))line=line.concat(l.slice(1));else if(E(l.at(-1),z))line=line.concat(l.slice().reverse().slice(1));else if(E(l.at(-1),a))line=l.concat(line.slice(1));else if(E(l[0],a))line=l.slice().reverse().concat(line.slice(1));else continue;L.splice(i,1);go=true;break}}lines.push(line)}
    out.pieces=lines.map(l=>Math.round(len(l)));const total=lines.reduce((s,l)=>s+len(l),0),cuts=[];let s=0;
    for(const line of lines){let cut=[];for(let i=0;i<line.length;i++){if(i)s+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);if(s>=total*part/of-30&&s<=total*(+part+1)/of+30)cut.push(line[i])}if(cut.length>1)cuts.push(cut)}
    for(const cut of cuts){
    // the ground must not show through it
    let here='';for(let i=1;i<cut.length;i++){const [a,c]=[cut[i-1],cut[i]],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;if(WildPlaces.over(x,z,3))continue;await (async()=>{const k=Math.round(x/60)+'_'+Math.round(z/60);if(k!==here){here=k;await come([x,z])}})();
     const road=[];W.scene.traverse(o=>{if(o.isMesh&&o.name.startsWith('Forbidden Drive'))road.push(o)});for(const o of [-1.5,0,1.5]){const u=x-(c[1]-a[1])/l*o,v=z+(c[0]-a[0])/l*o;ray.set(new T3.Vector3(u,Rebuild.surface(u,v)+3,v),down);out.looked++;if(!ray.intersectObjects(road,false).length)out.bare.push([+u.toFixed(1),+v.toFixed(1)])}}
    await walk(cut,'out');await walk(cut.slice().reverse(),'back')}
   }else if(what==='bridges'){
    for(const [i,b] of WildPlaces.spans.entries()){if(i%of!=part)continue;WildPlaces.lay(b);
     // from a step before the deck to a step past it
     const q=b.q,e=(a,c)=>{const l=Math.hypot(a[0]-c[0],a[1]-c[1])||1;return [a[0]+(a[0]-c[0])/l*.8,a[1]+(a[1]-c[1])/l*.8]},l=[e(q[0],q[1]),...q,e(q.at(-1),q.at(-2))];await walk(l,b.n+' '+b.kind+' '+Math.round(b.len));await walk(l.slice().reverse(),b.n+' back')}
   }else{let n=0;for(const t of D.trails){if(t[1]===0||len(t[2])<25)continue;if(n++%(of*step)!=part)continue;await walk(t[2],t[3]||'trail')}}
   out.metres=Math.round(out.metres);out.worst=+out.worst.toFixed(1);return out
  },[what,part,of,+process.env.STEP||6]);
  console.log(what,part+'/'+of,JSON.stringify(r),errors);
  if(errors.length||(what!=='trails'&&r.stuck.length)||r.stuck.length/r.metres>.01||r.bare.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
