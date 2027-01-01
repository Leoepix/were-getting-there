/* What the ground is made of: lawns, yards, lots, sidewalks, soil, woods.
   map/ground holds a class for every 50 cm cell of the city, compiled from
   public surveys by raw/rebuild/surface.py. See docs/ground.md.
   The tile's painted canvas still carries roads and markings. Here it gets
   the mean ground colours for the distance, and the shader draws the classes
   sharply, with detail in metres, near the camera. */
const GroundCover=(()=>{
 const T=T3,W0=256,W1=512,STALL=30,LOT=3,ROAD=1;
 // name, colour, second colour, family. Colours are chosen by eye, not surveyed.
 const looks=[
  ['none','#8d8a78','#7d8a5a',4],['road','#47484c','#47484c',0],['walk','#b5afa3','#b5afa3',1],['lot','#56575a','#56575a',0],['drive','#a39c90','#a39c90',2],
  ['alley','#928d84','#928d84',2],['patio','#a69e92','#a69e92',2],['plaza','#b3aa9b','#b3aa9b',3],['yard','#6f6c67','#6f6c67',0],['pool','#4fb0c4','#4fb0c4',9],
  ['earth','#8d7c63','#776a55',5],['infield','#a5744d','#94643f',6],['ballast','#77726b','#8b857c',7],['soil','#776552','#625443',5],['wood','#5e513c','#535c39',8],
  ['marsh','#5f5a42','#5d6b3a',8],['water','#407c90','#407c90',9],['lawn','#5f6e44','#777952',4],['garden','#606c45','#7d7556',4],['rough','#6f7050','#8a7f5c',4],
  ['turf','#5a7540','#68794a',4],['synth','#3b7a3f','#44834a',4],['tennis','#3f6f86','#3f6f86',6],['court','#5d7a68','#5d7a68',6],['green','#64874b','#6d8d52',4],
  ['sand','#cbb98f','#bfae86',6],['track','#9a4f3c','#9a4f3c',6],['play','#85694c','#745b42',7],['runway','#65656a','#65656a',0],['town','#7d8a5a','#a39d92',10],['stall','#56575a','#56575a',0],['apron','#8c8a83','#8c8a83',1]];
 /* Places where the survey says "lot" but it isn't one, or where the fitted
    stalls miss the real ones. Outlines in metres, read off the City's 2025
    aerial. See "Put right by hand" in docs/ground.md. */
 const YARD=8,GRAVEL=12,byHand=[
  // PennDOT's fenced work yard inside the I-76 ramp loop
  {to:YARD,edge:[[-1478,-500],[-1478,-560],[-1468,-597],[-1452,-606],[-1434,-600],[-1435,-545],[-1443,-500]]},
  // Gravel and dirt between that ramp and I-76
  {to:GRAVEL,edge:[[-1466,-728],[-1452,-728],[-1428,-640],[-1430,-600],[-1452,-606],[-1472,-598],[-1477,-606],[-1457,-660]]},
  // Amtrak's paved yard north of the Cira garage: cars, but no stalls
  {to:YARD,edge:[[-1615,-850],[-1555,-850],[-1556,-657],[-1613,-657]]},
  // The parking deck over the tracks: x, z, heading, side and count of each row
  {edge:[[-1569,-607],[-1476,-592],[-1489,-507],[-1573,-519]],rows:[
   [-1563.4,-604.1,14,1,30],[-1536.1,-585.9,142,-1,21],[-1517.9,-581.1,142,1,19],[-1517.9,-581.1,142,-1,19],
   [-1498.8,-580,142,1,19],[-1498.8,-580,142,-1,19],[-1479.6,-581.9,142,1,24],[-1541.1,-517.6,14,-1,17]]},
  // The Autopark under the Ben Franklin Bridge. The survey only saw the deck
  // above, so every cell changes. No picture shows its stalls: these are a guess.
  {to:LOT,all:1,edge:[[1779.9,-208.9],[1785.3,-239.7],[1841.3,-228.3],[1860.8,-223.7],[1853.1,-192.9]],rows:[
   [1786.7,-239,17,1,26],[1784.6,-226.5,17,1,26],[1781.5,-209.2,17,-1,26]]}];
 // Under the Knights Road bridge the survey saw the road, not the creek.
 byHand.push({to:19,all:1,late:1,edge:[[17466,-16025],[17487,-16014],[17506,-16044],[17484,-16058]]},
  {to:19,was:[1,2,3,4,5,6,7,8,10],late:1,edge:[[17478,-16016],[17492,-16004],[17522,-16004],[17522,-16040],[17500,-16036]]},
  {to:16,all:1,late:1,edge:[[17460,-16051],[17472,-16045],[17481,-16037.5],[17490,-16032],[17503,-16029],[17508,-16022],[17500,-16022],[17488,-16027],[17477,-16033],[17468,-16041],[17458,-16045]]});
 // The Delaware under the Ben Franklin Bridge: the old map had its road and walks here.
 byHand.push({to:16,all:1,late:1,edge:[[2486,-98],[2700,-50],[2838,-20],[2838,52],[2700,22],[2486,-26]]});
 // The Schuylkill under both Roosevelt Boulevard bridges, for the same reason.
 byHand.push({to:16,all:1,late:1,edge:[[-2574,-6031],[-2556,-6017],[-2540,-6005],[-2532,-5992],[-2500,-5985],[-2440,-6063],[-2452,-6072],[-2471,-6085],[-2484,-6094],[-2496,-6103],[-2504,-6112]]});
 for(const h of byHand){const x=h.edge.map(p=>p[0]),z=h.edge.map(p=>p[1]);h.box=[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]}
 const within=(h,x,z)=>{
  if(x<h.box[0]||x>h.box[2]||z<h.box[1]||z>h.box[3])return false;
  let odd=false;
  h.edge.forEach(([a,b],n)=>{const [c,d]=h.edge[(n||h.edge.length)-1];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd});
  return odd
 };
 const touching=(X,Z,m=0)=>byHand.filter(({box:b})=>b[0]<X+128+m&&b[2]>X-m&&b[1]<Z+128+m&&b[3]>Z-m);
 const pages=new Map(),cells=new Map();let odds,outer,live=false,queue=Promise.resolve();
 const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 const mean=looks.map(([,a,b,f])=>{const p=hex(a),q=hex(b),k=f===10?.4:f>3&&f<9?.35:0;return p.map((v,i)=>Math.round(v+(q[i]-v)*k))});
 const packed=Uint32Array.from(mean,([r,g,b])=>(128<<24|b<<16|g<<8|r)>>>0);
 async function load(){
  if(new URLSearchParams(location.search).has('oldground'))return;
  try{
   const r=await fetch('map/ground/odds.bin');if(!r.ok)throw Error('odds');
   odds=new Uint16Array(await r.arrayBuffer());live=true;
   const o=await fetch('map/ground/outer.bin');
   if(o.ok)outer=new Uint8Array(await new Response(o.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
  }catch(e){console.warn('Ground surfaces unavailable',e)}
 }
 // Streams beside the map page. A missing page falls back to plain ground.
 async function page(name){
  if(typeof CityParks!=='undefined')await CityParks.page(name);
  if(!live||pages.has(name))return;
  const get=()=>fetch('map/ground/'+name+'.bin').then(r=>r.ok?r.arrayBuffer():null);
  // One at a time, so nine pages at once don't swamp a small server
  const turn=queue.then(get).catch(get).catch(()=>null);queue=turn;
  const b=await turn;if(b)pages.set(name,b)
 }
 function drop(name){
  pages.delete(name);const [u,v]=name.split('_').map(Number);
  for(let i=u*8;i<u*8+8;i++)for(let j=v*8;j<v*8+8;j++)cells.delete(tkey(i,j))
 }
 // The coder of surface.py, backwards: three yes/no questions, then a class.
 function decode(bytes,at,q){
  const P=odds.slice(),T=W0;let range=0xffffffff,code=0;
  for(let i=0;i<4;i++)code=(code<<8|bytes[at++])>>>0;
  function bit(slot){
   const p=P[slot],r=(range>>>12)*p;let b;
   if(code<r){b=0;range=r;P[slot]=Math.min(4064,p+(4096-p>>5))}
   else{b=1;code-=r;range-=r;P[slot]=Math.max(32,p-(p>>5))}
   while(range<16777216){range=range*256;code=code*256+(bytes[at++]||0)}
   return b
  }
  // Two blank rows above and three blank columns each side save edge tests
  const S=T+6,g=new Uint8Array(S*(T+2));
  for(let y=0;y<T;y++){
   let i=(y+2)*S+3;
   for(let x=0;x<T;x++,i++){
    const w=g[i-1],a=g[i-S],b=g[i-S+1],d=g[i-S-1],f=g[i-S+2];let c=w;
    if(bit((a===w)|(b===w)<<1|(f===w)<<2|(d===w)<<3|((x>1?g[i-2]:0)===w)<<4|(g[i-2*S]===w)<<5|(g[i-2*S+1]===w)<<6|(g[i-2*S-1]===w)<<7|(g[i-3]===w)<<8|(g[i-S-2]===w)<<9)){
     if(a!==w&&!bit(1024+((b!==a)|(d!==a)<<1|(f!==b)<<2|(d===w)<<3)))c=a;
     else if(b!==w&&b!==a&&!bit(1040+(d===b)))c=b;
     else{let t=1;for(let k=0;k<5;k++)t=t*2+bit(1056+w*32+t);c=t-32}
    }
    g[i]=c
   }
   q.set(g.subarray((y+2)*S+3,(y+2)*S+3+T),y*T)
  }
 }
 // js/airport.js lays its own pavement over whatever the surveys had there.
 const field=(i,j,q)=>typeof Airport==='undefined'?q:Airport.ground(i,j,q);
 function tile(i,j){
  const k=tkey(i,j);if(cells.has(k))return cells.get(k);
  const hand=(q,late)=>{for(const h of touching(i*128,j*128))if(h.to&&!h.late===!late)for(let n=0;n<q.length;n++)
   if((h.all||(h.was?h.was.includes(q[n]):q[n]===LOT))&&within(h,i*128+((n&255)+.5)/2,j*128+((n>>8)+.5)/2))q[n]=h.to};
  let past=Suburbs.ground(i,j);if(past){hand(past,1);const own=field(i,j,past);if(own!==past)cells.set(k,own);return own}
  const p=pages.get((i>>3)+'_'+(j>>3));if(!p)return null;
  const head=new DataView(p),n=(i&7)*8+(j&7),a=head.getUint32(n*4,true),b=head.getUint32(n*4+4,true);
  if(a===b)return null;
  let q=new Uint8Array(W0*W0);const body=264+head.getUint32(260,true)*8;
  decode(new Uint8Array(p,body+a,b-a),0,q);
  // wild.js draws the creek and Forbidden Drive itself. Under them the ground
  // is woodland and bare earth, so no blue or asphalt shows past their edges.
  const own=Survey.data.tiles[k];
  if(own?.wild)for(let n=0;n<q.length;n++){
   if(q[n]===16)q[n]=14;
   else if(q[n]===ROAD&&own.drive(i*128+((n&255)+.5)/2,j*128+((n>>8)+.5)/2,10))q[n]=10
  }
  hand(q);Suburbs.beyond(i,j,q);hand(q,1);if(typeof CityParks!=='undefined')CityParks.paint(i,j,q);q=field(i,j,q);
  cells.set(k,q);if(cells.size>180)cells.delete(cells.keys().next().value);
  return q
 }
 function at(x,z){
  const i=Math.floor(x/128),j=Math.floor(z/128),q=tile(i,j);
  return q?looks[q[Math.floor((z-j*128)*2)*W0+Math.floor((x-i*128)*2)]][0]:null
 }
 // Cells with a border copied from the neighbours, so tiles meet unseen.
 const B=8,N=W0+2*B;
 function* bordered(i,j){
  const out=new Uint8Array(N*N);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
   const q=tile(i+a,j+b);yield;
   const x0=a<0?W0-B:0,x1=a>0?B:W0,y0=b<0?W0-B:0,y1=b>0?B:W0;
   if(q)for(let y=y0;y<y1;y++)out.set(q.subarray(y*W0+x0,y*W0+x1),(y+b*W0+B)*N+a*W0+B+x0)
  }
  // No neighbour, past the city limit: repeat the last cell
  const own=(x,y)=>out[(Math.max(0,Math.min(W0-1,y))+B)*N+Math.max(0,Math.min(W0-1,x))+B];
  for(let y=-B;y<W0+B;y++)for(let x=-B;x<W0+B;x++){
   if(x===0&&y>=0&&y<W0)x=W0;
   const k=(y+B)*N+x+B;if(!out[k])out[k]=own(x,y)
  }
  return out
 }
 // Double the resolution, two bytes a cell: the class, then a second class
 // (high five bits) with its share of the cell in sevenths. Turn staircases
 // back into the straight, slanted edges they were drawn from. A run of the boundary that steps by one cell
 // at its end really passes through the middle of that step.
 function* sharpen(q){
  const M=N*2,out=new Uint16Array(M*M);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=q[y*N+x],k=(y*2*M)+x*2;out[k]=out[k+1]=out[k+M]=out[k+M+1]=c}
  const share=(k,c,f)=>{f=Math.min(7,Math.round(f*14));if(f>(out[k]>>8&7))out[k]=out[k]&255|(c<<3|f)<<8};
  // u runs along the boundary, v crosses it
  for(const [du,dv,DU,DV] of [[1,N,1,M],[N,1,M,1]])for(let v=1;v<N-3;v++){
   if(v%64===1)yield;
   let u=1;
   while(u<N-1){
    const k=v*dv+u*du,A=q[k],C=q[k+dv];
    if(A===C){u++;continue}
    let e=u+1;while(e<N-1&&q[v*dv+e*du]===A&&q[(v+1)*dv+e*du]===C)e++;
    const step=n=>{
     const s=v*dv+n*du;
     if(q[s+dv]===A&&q[s+2*dv]===C)return .5;
     if(q[s]===C&&q[s-dv]===A)return -.5;
     return 0
    };
    const l=step(u-1),r=step(e),L=e-u;
    if(l||r)for(let n=0;n<L*2;n++){
     const t=(n+.5)/2;let o;
     if(l*r<0)o=l+(r-l)*t/L;
     else{const h=Math.min(L/2,8);o=t<L/2?l*Math.max(0,1-t/h):r*Math.max(0,1-(L-t)/h)}
     if(o>0)share((v*2+2)*DV+(u*2+n)*DU,A,o);
     else share((v*2+1)*DV+(u*2+n)*DU,C,-o)
    }
    u=e
   }
  }
  // Keep two fine cells of border
  const K=W1+4,o=B*2-2,small=new Uint16Array(K*K);
  // Steep diagonals have runs too short for that. Average those edges over
  // half a metre, but leave anything one cell wide alone.
  const near=[[0,1],[1,.78],[-1,.78],[M,.78],[-M,.78],[M+1,.6],[M-1,.6],[1-M,.6],[-1-M,.6],[2,.36],[-2,.36],[2*M,.36],[-2*M,.36]];
  for(let y=0,i=0;y<K;y++){if(y%96===0)yield;for(let x=0;x<K;x++,i++){
   const k=(y+o)*M+x+o,here=out[k];small[i]=here;
   if(out[k-2]===here&&out[k+2]===here&&out[k-2*M]===here&&out[k+2*M]===here)continue;
   const A=here&255,s=(y+o>>1)*N+(x+o>>1),l=q[s-1]===A,r=q[s+1]===A,u=q[s-N]===A,d=q[s+N]===A;
   if(!(l&&u&&q[s-N-1]===A||r&&u&&q[s-N+1]===A||l&&d&&q[s+N-1]===A||r&&d&&q[s+N+1]===A))continue;
   let C=-1,a=0,c=0;
   for(let n=0;n<13;n++){
    const v=out[k+near[n][0]],w=near[n][1],one=v&255,two=v>>11,part=(v>>8&7)/7;
    if(C<0){if(one!==A)C=one;else if(part&&two!==A)C=two}
    a+=w*((one===A?1-part:0)+(two===A?part:0));c+=w*((one===C?1-part:0)+(two===C?part:0))
   }
   if(C<0)continue;
   const f=c/(a+c);
   small[i]=f>.5?C|(A<<3|Math.round((1-f)*7))<<8:A|(C<<3|Math.round(f*7))<<8
  }}
  return new Uint8Array(small.buffer)
 }
 // Every row of stalls on this tile, in the tile's own metres
 function rows(t,visit){
  if(typeof WillowGrove!=='undefined')for(const [x,z,k,side,count] of WillowGrove.rows(t.i,t.j)){const a=k*Math.PI/256;visit(x-t.i*128,z-t.j*128,k,Math.cos(a),Math.sin(a),side,count*2.7)}
  const p=pages.get((t.i>>3)+'_'+(t.j>>3));if(!p)return;
  const view=new DataView(p),count=view.getUint32(260,true),ox=(t.i&7)*128,oz=(t.j&7)*128;
  const X=t.i*128,Z=t.j*128,hand=touching(X,Z,100);
  for(let r=0;r<count;r++){
   const o=264+r*8,k=view.getInt16(o+4,true),a=(k&255)*Math.PI/256;
   const x=view.getInt16(o,true)/20-ox,z=view.getInt16(o+2,true)/20-oz,c=Math.cos(a),s=Math.sin(a),side=k&256?1:-1,L=view.getInt16(o+6,true)*2.7;
   // Judge a fitted row by its middle
   if(hand.some(h=>within(h,X+x+c*L/2-side*s*2.6,Z+z+s*L/2+side*c*2.6)))continue;
   visit(x,z,k&255,c,s,side,L)
  }
  for(const h of hand)for(const [x,z,k,side,count] of h.rows||[]){const a=k*Math.PI/256;visit(x-X,z-Z,k,Math.cos(a),Math.sin(a),side,count*2.7)}
 }
 // Stall lines for the distance, thinned to the canvas's 33 cm pixels
 function stripes(t,g){
  g.save();g.globalCompositeOperation='source-atop';g.beginPath();g.rect(t.i*128,t.j*128,128,128);g.clip();
  g.beginPath();const X=t.i*128,Z=t.j*128;
  rows(t,(x,z,k,c,s,side,L)=>{
   if(x>140+L||z>140+L||x< -L-12||z< -L-12)return;
   x+=X;z+=Z;g.moveTo(x,z);g.lineTo(x+L*c,z+L*s);
   for(let u=0;u<=L+.1;u+=2.7){const a=x+u*c,b=z+u*s;g.moveTo(a,b);g.lineTo(a-side*5.2*s,b+side*5.2*c)}
  });
  g.lineWidth=.34;g.strokeStyle='rgba(205,202,190,.27)';g.stroke();g.restore()
 }
 // Per half metre: street direction for joints, and where the stall lines are.
 function guide(t,D){
  const n=W0,g=new Uint8Array(n*n*4),turn=t.turn=new Uint8Array(256),X=t.i*128,Z=t.j*128,segs=[];
  for(const [,p] of D.s||[])for(let k=1;k<p.length;k++){
   const [a,b]=p[k-1],[c,d]=p[k];if(Math.hypot(c-a,d-b)>3)segs.push([a-X,b-Z,c-a,d-b,Math.round(Math.atan2(d-b,c-a)/Math.PI*256)&255])
  }
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   let best=1e9,angle=segs.length?0:14;
   for(const [a,b,u,v,k] of segs){
    const p=x*8+4-a,q=y*8+4-b,f=Math.max(0,Math.min(1,(p*u+q*v)/(u*u+v*v))),d=(p-u*f)**2+(q-v*f)**2;
    if(d<best){best=d;angle=k}
   }
   turn[y*16+x]=angle;
   for(let r=0;r<16;r++)for(let c=0;c<16;c++)g[((y*16+r)*n+x*16+c)*4]=angle
  }
  const q=tile(t.i,t.j);if(!q)return g;
  const mod=(a,b)=>((a%b)+b)%b;
  rows(t,(x,z,k,c,s,side,L)=>{
   const xs=[x,x+L*c,x-side*5.4*s,x+L*c-side*5.4*s],zs=[z,z+L*s,z+side*5.4*c,z+L*s+side*5.4*c];
   const x0=Math.max(0,Math.floor(Math.min(...xs)*2)),x1=Math.min(n,Math.ceil(Math.max(...xs)*2)),z0=Math.max(0,Math.floor(Math.min(...zs)*2)),z1=Math.min(n,Math.ceil(Math.max(...zs)*2));
   if(x0>=x1||z0>=z1)return;
   const u0=mod(x*c+z*s,2.7)/2.7*255,v0=mod(-x*s+z*c,12.8)/12.8*255;
   for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
    const dx=(i+.5)/2-x,dz=(j+.5)/2-z,u=dx*c+dz*s,v=(-dx*s+dz*c)*side;
    if(u< -.3||u>L+.3||v< -.3||v>5.4||q[j*n+i]!==LOT)continue;
    const m=(j*n+i)*4;g[m]=k;g[m+1]=Math.round(u0);g[m+2]=Math.round(v0);g[m+3]=255
   }
  });
  return g
 }
 let scratch;
 // First coat on the tile's canvas. Half alpha marks it as ground, so the
 // shader can tell it from the roads painted over it.
 function* base(t,D,g){
  t.ground=null;
  if(!live)return false;
  const q=tile(t.i,t.j);if(!q)return false;
  const fine=yield* sharpen(yield* bordered(t.i,t.j)),K=W1+4;yield;
  if(!scratch){scratch=document.createElement('canvas');scratch.width=scratch.height=W1}
  const c=scratch.getContext('2d',{willReadFrequently:true}),im=c.createImageData(W1,W1),px=new Uint32Array(im.data.buffer);
  for(let y=0;y<W1;y++)for(let x=0,k=(y+2)*K+2;x<W1;x++){const c=fine[k*2],o=fine[k*2+1];px[y*W1+x]=packed[(o&7)>3?o>>3:c];k++}
  c.putImageData(im,0,0);
  const x=t.i*128,z=t.j*128;
  g.clearRect(x,z,128,128);g.imageSmoothingQuality='high';g.drawImage(scratch,x,z,128,128);
  stripes(t,g);
  yield;t.ground={fine,guide:guide(t,D)};yield;
  return true
 }
 const family=looks.map(l=>l[3]),lin=c=>new T.Color(c),A=looks.map(l=>lin(l[1])),C2=looks.map(l=>lin(l[2]));
 const shader=`
  uniform vec3 gcA[32],gcB[32];uniform int gcF[32];float gcSteep=0.;
  vec3 gcSurface(int k,highp vec2 w,vec2 dir,vec4 mark,highp vec2 local,float rim){
   vec3 a=gcA[k],b=gcB[k];int f=gcF[k];float far=smoothstep(.03,.3,sdPx);
   // Paving too steep to walk on is a wall of the 8 m height grid: no slabs
   if(f<4&&gcSteep>.5)return vec3(.30,.29,.265)*(.72+.4*sdC.g+.2*sdB.g)*(1.+.25*(sdF.r-.5)*(1.-far));
   if(f==0){
    sdCuts=k==28?0.:1.;vec3 c=sdAsphalt(a,w,dir,0.);sdCuts=1.;
    if(k==${LOT}&&mark.a>.5){
     // Stall lines, worn. The lot is surveyed, the layout is fitted to it.
     highp vec2 q=vec2(dot(local,dir),dot(local,vec2(-dir.y,dir.x)))-vec2(mark.g*2.7,mark.b*12.8);
     float u=abs(fract(q.x/2.7+.5)-.5)*2.7,v=abs(fract(q.y/12.8+.5)-.5)*12.8;
     float line=max(sdLine(u,.1,sdPx)*step(v,5.15),sdLine(v,.1,sdPx));
     c=mix(c,vec3(.62,.61,.57),line*(.9-.65*smoothstep(.42,.75,sdF.r*.4+sdB.g*.6)));
    }
    return c;
   }
   if(f==1)return sdConcrete(a,w,dir,k==31?6.1:1.52);
   if(f==2)return sdConcrete(a*(.9+.2*sdC.g),w,dir,k==4?3.05:2.44);
   if(f==3)return sdConcrete(a,w,dir,.91);
   if(f==4){
    // Grass: blades, clumps, then dry and thin places
    float dry=clamp((sdC.g-.5)*1.6+(sdB.g-.5)*1.1+.35,0.,1.);
    vec3 c=mix(a,b,dry);
    float blade=mix(sdF.a*.6+sdA.a*.4,.45,far);
    c*=.52+.95*blade;c*=.80+.4*mix(sdB.g,.5,.4*far);
    c.rg*=1.+.12*(sdA.g-.5);
    float bare=k==20||k==21||k==24?0.:smoothstep(k==18?.70:.78,.9,sdA.g*.45+sdB.g*.55+.06*sdF.r);
    return mix(c,vec3(.17,.12,.075)*(.7+.6*sdF.r),bare*.8);
   }
   if(f==5||f==7){
    vec3 c=mix(a,b,sdB.g)*(.86+.28*sdC.g);
    float stone=f==7?1.5:.8;c*=1.+stone*mix(sdF.r-.5,0.,far)+.5*stone*(sdA.r-.5);
    if(f==5)c=mix(c,vec3(.12,.15,.05)*(.6+.8*sdF.a),.75*smoothstep(.60,.74,sdA.g*.4+sdC.g*.6));
    return c;
   }
   if(f==6)return mix(a,b,sdB.g)*(1.+.3*mix(sdF.r-.5,0.,far))*(.9+.2*sdA.g);
   if(f==8){
    // Leaf litter with ferns and moss, or mud with reeds
    float leaf=mix(sdF.a*.55+sdA.a*.45,.45,far);
    vec3 c=a*(.38+1.3*leaf)*(.78+.44*sdB.g);
    c=mix(c,vec3(.21,.13,.062)*(.6+.8*sdF.r),.7*smoothstep(.50,.72,sdA.a)*(1.-far));
    return mix(c,b*(.45+1.15*leaf),.85*smoothstep(.40,.66,sdB.g*.5+sdA.g*.35+sdF.a*.15));
   }
   if(f==10){
    float lawn=smoothstep(.44,.54,sdC.g*.4+sdB.g*.6);
    return mix(b*(.85+.3*sdA.g),a*(.55+.9*mix(sdA.a,.45,far)),lawn);
   }
   return a*(.94+.12*sdB.g);
  }
  // Pick the strongest class around the fragment, on a smooth 3x3 kernel.
  // Growing edges are ragged, built edges stay straight.
  vec3 gcMix(highp sampler2D map,highp vec2 q,highp vec2 w,vec2 dir,vec4 mark,highp vec2 local,float cell,out float rim){
   ivec2 size=textureSize(map,0)-1;
   ivec2 i=ivec2(floor(q));vec2 f=q-vec2(i);
   vec3 wx=vec3(.5*(1.-f.x)*(1.-f.x),0.,.5*f.x*f.x),wy=vec3(.5*(1.-f.y)*(1.-f.y),0.,.5*f.y*f.y);
   wx.y=1.-wx.x-wx.z;wy.y=1.-wy.x-wy.z;
   int id[9],od[9];float v[9],kv[9];
   for(int y=0;y<3;y++)for(int x=0;x<3;x++){
    vec2 cell2=texelFetch(map,clamp(i+ivec2(x-1,y-1),ivec2(0),size),0).rg*255.+.5;int n=y*3+x,o=int(cell2.g);
    float s=float(o&7)/7.,k=wx[x]*wy[y];id[n]=int(cell2.r);od[n]=o>>3;v[n]=k*(1.-s);kv[n]=k*s;
   }
   int sx=f.x<.5?3:5,sy=f.y<.5?1:7,sd=sy+(f.x<.5?-1:1);
   ivec4 pick=ivec4(id[4],id[sx],id[sy],id[sd]);vec4 sum=vec4(0.);float paved=0.;
   for(int n=0;n<9;n++){sum+=v[n]*vec4(equal(pick,ivec4(id[n])))+kv[n]*vec4(equal(pick,ivec4(od[n])));if(gcF[id[n]]==0)paved+=v[n]+kv[n];}
   // Blades lean over a hard edge, unevenly
   float lean=(sdA.a*.5+sdF.a*.5-.36)*.5;
   for(int n=0;n<4;n++)if(gcF[pick[n]]>3&&sum[n]>.02)sum[n]+=lean;
   int c0=pick.x,c1=pick.x;float s0=sum.x,s1=-1.;
   for(int n=1;n<4;n++){
    if(pick[n]==c0)continue;
    if(sum[n]>s0){c1=c0;s1=s0;c0=pick[n];s0=sum[n];}
    else if(sum[n]>s1){c1=pick[n];s1=sum[n];}
   }
   rim=1.-paved;
   vec3 c=gcSurface(c0,w,dir,mark,local,rim);
   // One kind of growth fades into another over half a metre
   float soft=max(gcF[c0]>3&&gcF[c1]>3?.75:.05,sdPx/cell*1.2),k=clamp(.5+.5*(s0-s1)/soft,0.,1.);
   if(s1>0.&&k<.995)c=mix(gcSurface(c1,w,dir,mark,local,rim),c,k);
   return c;
  }`;
 const texture=(data,n,format)=>{
  const t=new T.DataTexture(data,n,n,format);t.unpackAlignment=1;t.needsUpdate=true;return t
 };
 const colours={gcA:{value:A},gcB:{value:C2},gcF:{value:family}};
 // The tile's own material. The canvas map stays its colour far away.
 function material(t,map){
  const m=new T.MeshLambertMaterial({map});m.userData.own=true;
  const X=t.i*128,Z=t.j*128,ground=t.ground;t.ground=null;
  if(!ground)return live?SurfaceDetail.apply(m):m;
  const fine=texture(ground.fine,W1+4,T.RGFormat),guide=texture(ground.guide,W0,T.RGBAFormat);
  m.addEventListener('dispose',()=>{fine.dispose();guide.dispose()});
  const own={gcFine:{value:fine},gcGuide:{value:guide},gcAt:{value:new T.Vector2(X,Z)}};
  return SurfaceDetail.hook(m,'|ground',s=>{
   Object.assign(s.uniforms,colours,own);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGcUp;').replace('#include <project_vertex>','#include <project_vertex>\nvGcUp=mat3(modelMatrix)*normal;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vGcUp;${SurfaceDetail.glsl}${shader}uniform highp sampler2D gcFine,gcGuide;uniform highp vec2 gcAt;`)
   .replace('#include <map_fragment>',`
    vec4 gcPaint=texture2D(map,vMapUv);
    highp vec2 gcL=vec2(vMapUv.x,1.-vMapUv.y)*128.,gcW=gcAt+gcL;
    sdRead(gcW);gcSteep=1.-smoothstep(.62,.72,abs(normalize(vGcUp).y)+(sdB.g-.5)*.06);
    float gcNear=1.-smoothstep(.16,.42,sdPx),gcOver=smoothstep(.58,.92,gcPaint.a);
    vec3 gcC=gcPaint.rgb;
    if(gcNear>0.){
     vec4 gcM=texelFetch(gcGuide,clamp(ivec2(gcL*2.),ivec2(0),ivec2(255)),0);
     float gcT=floor(gcM.r*255.+.5)*.01227184630,gcR=0.;vec2 gcD=vec2(cos(gcT),sin(gcT));
     vec3 c=gcMix(gcFine,gcL*4.+2.,gcW,gcD,gcM,gcL,.25,gcR);
     if(gcOver>0.)c=mix(c,sdPavement(gcPaint.rgb,gcW,gcD,smoothstep(.05,.8,gcR)*.8),gcOver);
     gcC=mix(gcPaint.rgb,c,gcNear);
    }
    diffuseColor.rgb*=gcC;`)
  })
 }
 // Curbs and road decks are other modules' meshes with one shared material.
 // They get a copy of it that adds the grain. Nothing about them moves.
 // The draped streets have materials of their own, so those take it directly,
 // with the heading of the nearest street on every vertex.
 let stone,deck;
 const paving=/^(Road bridges|I-676$|Ben Franklin|Station district)/;
 function finish(group,t){
  if(!live)return;
  for(const m of group.children){
   // Drawn last, the ground is not shaded where a road or a house covers it
   if(m.name==='Street'||m.name==='Beyond the city limit')m.renderOrder=1;
   if(m.name==='Street surface'||m.name==='I-676 markings'){
    const p=m.geometry.attributes.position,n=p.count,a=new Float32Array(n).fill(.17);
    const q=t?.turn,ix=m.geometry.index.array;
    if(q){
     // Where the heading changes there are no repairs: +20 says so.
     const head=Float32Array.from(q,(k,c)=>{
      const x=c&15,z=c>>4,off=(X,Z)=>X>=0&&Z>=0&&X<16&&Z<16&&Math.abs((q[Z*16+X]-k+384&255)-128)>8;
      return k*Math.PI/256+(off(x-1,z)||off(x+1,z)||off(x,z-1)||off(x,z+1)?20:0)
     });
     // No two terrain squares share a vertex, so a triangle can own its three
     for(let i=0;i<ix.length;i+=3){
      const [b,c,d]=[ix[i],ix[i+1],ix[i+2]],x=((p.getX(b)+p.getX(c)+p.getX(d))/3-t.i*128)>>3,z=((p.getZ(b)+p.getZ(c)+p.getZ(d))/3-t.j*128)>>3;
      a[b]=a[c]=a[d]=head[Math.min(15,Math.max(0,z))*16+Math.min(15,Math.max(0,x))]
     }
    }
    m.geometry.setAttribute('heading',new T.BufferAttribute(a,1));SurfaceDetail.apply(m.material,{turn:'heading'});continue
   }
   if(m.material!==MAT.vc)continue;
   if(m.name==='Curbs and cycle facilities')m.material=stone??=SurfaceDetail.copy(MAT.vc,{kind:'curb',angle:.17});
   else if(paving.test(m.name))m.material=deck??=SurfaceDetail.copy(MAT.vc,{angle:.17})
  }
 }
 // Land past the limit. Its vertex colours already mark water and roads.
 const X0=-12800,Z0=-23296,NX=3328,NZ=3584;
 function beyond(m){
  if(!outer)return m;
  const map=new T.DataTexture(outer,NX,NZ,T.RedFormat);map.unpackAlignment=1;map.needsUpdate=true;
  return SurfaceDetail.hook(m,'|beyond',s=>{
   Object.assign(s.uniforms,colours,{gcOuter:{value:map}});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying highp vec2 vGcW;').replace('#include <project_vertex>','#include <project_vertex>\nvGcW=(modelMatrix*vec4(transformed,1.)).xz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying highp vec2 vGcW;uniform highp sampler2D gcOuter;${SurfaceDetail.glsl}${shader}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
    sdRead(vGcW);
    if(vColor.r>.15&&vColor.g>=vColor.b){
     float r;vec3 c=gcMix(gcOuter,(vGcW-vec2(${X0}.,${Z0}.))*.1+(vec2(sdC.g,sdC.a)-.5)*.9,vGcW,vec2(1.,0.),vec4(0.),vGcW,10.,r);
     diffuseColor.rgb=c;
    }else if(vColor.r<=.15&&vColor.g<.12)diffuseColor.rgb=sdAsphalt(diffuseColor.rgb,vGcW,vec2(1.,0.),0.);`)
  })
 }
 return {load,page,drop,rows,base,material,finish,beyond,at,tile,bordered,sharpen,looks,get live(){return live}}
})();
