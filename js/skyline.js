/* skyline.js: the city past the edge of the detailed map, which ends about 560 m out. Towers with lit windows,
   street lamps, headlights on the fast roads, red lights on tall roofs, the lights of the Ben Franklin Bridge.

   map/skyline.bin comes from raw/rebuild/skyline.py. Five meshes, five draw calls, and the graphics card moves
   everything. A far tower hides itself within HIDE metres, where the real building stands. See docs/sky.md. */
'use strict';
const Skyline=(()=>{
 const T=T3,HIDE=430,G=new T.Group();G.name='Skyline';
 const U0={k:{value:Sky.K},time:U.time,night:U.night,sunC:{value:SKY.s},sun:U.sun,amb:{value:new T.Vector3()},px:{value:1},fewer:{value:1},rush:{value:1}};
 let D=null,asked=false,parts=[],lit=[];
 /* Haze as in js/sky.js: thick near the ground, thin over the roofs, and the sky's own colour. */
 const AIR=`uniform vec4 k[7];uniform float time,night;${Sky.BASE}
vec3 air(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d);float f=mix(1.-exp(-l*l*3.1e-6),1.-exp(-l/5200.),smoothstep(12.,95.,w.y-k[1].w));return mix(c,skyAt(d/l,k),f);}`;
 /* percent of a weekday's cars in each hour on urban interstates, as in js/traffic.js */
 const CARS=[1.17,.85,.78,.89,1.31,2.51,4.18,5.4,5.37,5.28,5.56,5.87,6.13,6.31,6.77,7.21,7.34,6.81,5.44,4.3,3.55,2.89,2.34,1.74];
 const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};

 /* ---- towers ---- */
 const WALL=['#8f8678','#a39a8b','#7d6a5d','#8a5a48','#9a9c9b','#b3ab9c'],GLASS=['#5d7892','#4e6a80','#6f8796','#3f566a'];
 function towers(){
  const P=[],N=[],C=[],Q=[],S=[],I=[],tops=[],col=new T.Color();
  const wall=(a,b,y0,y1,y2,c,base,seed,glass,A=a,B=b)=>{ /* a,b at the foot, A,B at the top */
   const w=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<.3)return;const n=P.length/3,nx=(b[1]-a[1])/w,nz=-(b[0]-a[0])/w;
   P.push(a[0],y0,a[1],b[0],y0,b[1],B[0],y1,B[1],A[0],y1,A[1]);for(let i=0;i<4;i++){N.push(nx,0,nz);C.push(c.r,c.g,c.b);S.push(seed,glass,y2-base)}
   Q.push(0,y0-base,w,y0-base,w,y1-base,0,y1-base);I.push(n,n+1,n+2,n,n+2,n+3)
  };
  const mid=r=>{let x=0,z=0;for(const p of r){x+=p[0];z+=p[1]}return [x/r.length,z/r.length]};
  const cen=[];
  for(const b of D.b){
   const h=b[0]/10,g=b[1]/10,r=[];let x=0,z=0;for(let i=2;i<b.length;i+=2){x+=b[i];z+=b[i+1];r.push([x/10,z/10])}
   let area=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];area+=p[0]*q[1]-q[0]*p[1]}if(area>0)r.reverse();
   const key=b[2]+','+b[3],crown=D.s[key],m=mid(r),seed=hash(b[2]*.13+b[3]*.7),city=key===Object.keys(D.s).at(-1);
   const glass=crown&&!city?1:h>70&&seed>.45||seed>.86?1:0;col.set(city?'#b9b3a4':glass?GLASS[seed*97%4|0]:WALL[seed*89%6|0]).multiplyScalar(.85+.3*hash(seed*9));
   const from=P.length/3,at=(s)=>r.map(p=>[m[0]+(p[0]-m[0])*s,m[1]+(p[1]-m[1])*s]),H=crown?crown.at(-1)[1]:h;
   for(const [y0,y1,s0,s1] of crown||[[0,h,1,1]]){
    const A=at(s0*.995),B=at(s1*.995);for(let i=0;i<r.length;i++){const j=(i+1)%r.length;wall(A[i],A[j],g+y0-(y0?0:6),g+y1,g+H,col,g,seed,glass,B[i],B[j])}
    if(s1>.04){const n=P.length/3,f=T.ShapeUtils.triangulateShape(B.map(p=>new T.Vector2(...p)),[]);for(const p of B){P.push(p[0],g+y1,p[1]);N.push(0,1,0);C.push(.16,.16,.17);Q.push(-9,-9);S.push(seed,0,H)}for(const t of f)I.push(n+t[0],n+t[2],n+t[1],n+t[0],n+t[1],n+t[2])}
   }
   for(let i=from;i<P.length/3;i++)cen.push(m[0],m[1]);if(H>112)tops.push([m[0],g+H+2.5,m[1],0])
  }
  /* The masts of Roxborough, js/antenna-farm.js. `cen` holds 1e6 plus the mast's number instead of a place:
     they hide one by one, when the real mast is up, and not by distance like the towers. */
  AntennaFarm.list.forEach((m,i)=>{
   const from=P.length/3,n=AntennaFarm.BANDS,H=m.top-m.g,at=y=>{const w=Math.max(y>m.top-m.pole+.1?.4:AntennaFarm.wide(m,y)*.6,.7)/2;return [[m.x-w,m.z-w],[m.x-w,m.z+w],[m.x+w,m.z+w],[m.x+w,m.z-w]]};
   for(let j=0;j<n;j++){const y=m.g+H*j/n,t=m.g+H*(j+1)/n,A=at(y),B=at(t);col.set(AntennaFarm.band((j+.5)/n));for(let k=0;k<4;k++)wall(A[k],A[(k+1)%4],y-(j?0:6),t,t,col,m.g,0,2,B[k],B[(k+1)%4])}
   if(m.arms){const y=m.top-6.4,r=m.arms;col.set('#b8452f');for(const [u,v] of [[1,0],[0,1]])wall([m.x-u*r,m.z-v*r],[m.x+u*r,m.z+v*r],y,m.top,m.top,col,m.g,0,2)}
   for(let k=from;k<P.length/3;k++)cen.push(1e6+i,0);for(const f of [.33,.66,1])tops.push([m.x,m.g+H*f+.5,m.z,1])
  });
  const g=new T.BufferGeometry(),a=(n,v,s)=>g.setAttribute(n,new T.Float32BufferAttribute(v,s));a('position',P,3);a('normal',N,3);a('color',C,3);a('q',Q,2);a('s',S,3);a('cen',cen,2);g.setIndex(I);
  const m=new T.ShaderMaterial({uniforms:{...U0,up:{value:AntennaFarm.up}},vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:8,
   vertexShader:`uniform float up[${AntennaFarm.list.length}];attribute vec2 q,cen;attribute vec3 s;varying vec3 w,n,c,z;varying vec2 v;void main(){w=position;n=normal;c=color;v=q;z=s;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);if(cen.x>9e5?up[int(cen.x-1e6+.5)]>.5:distance(cen,cameraPosition.xz)<${HIDE}.)gl_Position=vec4(0.,0.,9.,1.);}`,
   fragmentShader:`varying vec3 w,n,c,z;varying vec2 v;uniform vec3 sunC,sun,amb;${AIR}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21)+z.x*7.);p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
 vec3 N=normalize(n),e=normalize(w-cameraPosition);float dn=max(dot(N,sun),0.);vec3 a=c;float g=z.y;vec3 o=vec3(0.);
 if(v.y>-8.&&g<1.5){
  vec2 s=vec2(3.1,3.7),p=v/s,fw=fwidth(p)+1e-4,b=floor(p),f=fract(p);float far=smoothstep(.22,.6,max(fw.x,fw.y));
  float in1=step(.2,f.x)*step(f.x,.82)*step(.28,f.y)*step(f.y,.86);in1=mix(in1,.36,far);
  a=mix(a,g>.5?a*.8:vec3(.1,.13,.17),in1*(g>.5?.5:.75));
  /* one lit window in three; from far off whole floors blend into a glow that still isn't even */
  float on=step(.66,h1(b+3.)),tone=h1(b+11.);vec3 warm=mix(vec3(1.,.66,.34),vec3(.82,.9,1.),step(g>.5?.45:.8,tone));
  float blur=.34*(.35+1.3*h1(floor(p/vec2(5.,4.))));o=warm*in1*mix(on,blur,far)*night*(g>.5?1.15:1.3);
  float top=smoothstep(z.z-7.,z.z-3.,v.y)*step(138.,z.z);vec3 tint=z.x<.3?vec3(.35,.6,1.4):z.x<.55?vec3(1.3,1.15,.9):z.x<.75?vec3(1.3,.35,.75):vec3(.4,1.1,.95);o+=tint*top*night*.7; /* lit crowns */
 }
 vec3 r=a*(sunC*dn*.34+amb);if(g>.5&&g<1.5&&v.y>-8.){vec3 R=reflect(e,N);R.y=abs(R.y)+.05;float fr=.28+.6*pow(1.-abs(dot(e,N)),3.);r=mix(r,skyAt(normalize(R),k)*.9,fr);r+=sunC*pow(max(dot(normalize(R),sun),0.),60.)*.9*(1.-night);}
 gl_FragColor=vec4(air(r+o,w),1.);}`});
  const M=new T.Mesh(g,m);M.name='Far towers';return [M,tops]
 }

 /* ---- lights: points that add to what is behind them ---- */
 const GLOW=`varying vec3 c;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(c*(exp(-r*5.)+.12*(1.-r)),1.);}`;
 // a light keeps at least a pixel and a half, and gets weaker instead of smaller, or it would flicker
 const SIZE=`float l=-m.z,s=size*px/max(l,1.);gl_PointSize=clamp(s,1.7*px1,9.*px1);c*=min(1.,s/(1.7*px1)+.05)*exp(-l/6500.);`;
 function points(name,attrs,n,vs){
  const g=new T.BufferGeometry();for(const [k,[v,s]] of Object.entries(attrs))g.setAttribute(k,new T.BufferAttribute(v,s));if(!attrs.position)g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
  const m=new T.ShaderMaterial({uniforms:U0,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,fragmentShader:GLOW,
   vertexShader:`${Object.entries(attrs).filter(([k])=>k!=='position').map(([k,v])=>`attribute ${['float','vec2','vec3'][v[1]-1]} ${k};`).join('')}uniform float time,night,px,fewer,rush;varying vec3 c;float h(float n){return fract(sin(n*127.1)*43758.5453);}void main(){float px1=px/620.,size;${vs}}`});
  const o=new T.Points(g,m);o.name=name;o.frustumCulled=false;o.renderOrder=25;return o
 }
 const OFF='gl_Position=vec4(0.,0.,9.,1.);gl_PointSize=0.;';
 function lamps(){
  const {x,z,y,k}=D.l,n=x.length,p=new Float32Array(n*3),a=new Float32Array(n*2);let X=0,Z=0;
  for(let i=0;i<n;i++){X+=x[i];Z+=z[i];p[i*3]=X;p[i*3+2]=Z;a[i*2]=hash(i+.5);a[i*2+1]=+k[i]}
  for(let i=0,Y=0;i<n;i++)p[i*3+1]=Y+=y[i];
  return points('Far lamps',{position:[p,3],a:[a,2]},n,`float r=a.x;vec4 m=viewMatrix*vec4(position,1.);float d=-m.z;
   float on=smoothstep(.34+r*.4,.5+r*.4,night)*smoothstep(260.,470.,distance(position.xz,cameraPosition.xz));if(on<.01||fract(r*37.)>fewer||d<1.){${OFF}return;}
   c=r<.6?vec3(1.,.42,.11):r<.95?vec3(.8,.88,1.):r<.965?vec3(1.,.2,.45):r<.98?vec3(.2,.75,1.):vec3(.3,1.,.5);if(a.y>.5&&a.y<1.5)c=mix(c,vec3(1.,.45,.13),.6);c*=on*(.85+.15*sin(time*(2.+r*3.)+r*90.))*(a.y>1.5?1.5:1.9);size=a.y>.5&&a.y<1.5?3.4:2.7;
   gl_Position=projectionMatrix*m;${SIZE}`)
 }
 function cars(){
  const c=D.c,S=c.length/6,EACH=5,n=S*EACH,a=new Float32Array(n*3),b=new Float32Array(n*3),r=new Float32Array(n);
  for(let i=0,o=0;i<S;i++)for(let j=0;j<EACH;j++,o++){[0,2,1].forEach((k,q)=>{a[o*3+q]=c[i*6+k];b[o*3+q]=c[i*6+3+k]});r[o]=(j+hash(o)*.9)/EACH}
  return points('Far traffic',{a:[a,3],b:[b,3],r:[r,1]},n,`vec3 e=b-a;float L=length(e),f=fract(r+time*24./L);vec3 w=a+e*f;vec2 sd=normalize(vec2(-e.z,e.x))*(h(r*91.+a.x)*5.-1.);w.xz+=sd;w.y+=1.;vec4 m=viewMatrix*vec4(w,1.);
   float d=distance(w.xz,cameraPosition.xz),on=smoothstep(.15,.4,night)*smoothstep(330.,430.,d)*smoothstep(0.,.04,f)*smoothstep(1.,.96,f);if(on<.01||h(r*53.+a.z)>rush||-m.z<1.){${OFF}return;}
   float to=dot(normalize(e),normalize(cameraPosition-w));c=(to>0.?vec3(1.5,1.42,1.25)*(.5+1.5*to*to):vec3(1.5,.07,.03)*(.5+.6*to*to))*on*1.5;size=3.1;gl_Position=projectionMatrix*m;${SIZE}`)
 }
 function roofs(tops){
  const n=tops.length,p=new Float32Array(n*3),a=new Float32Array(n*2);tops.forEach((t,i)=>{p.set(t.slice(0,3),i*3);a[i*2]=hash(i+.3);a[i*2+1]=t[3]});
  return points('Roof lights',{position:[p,3],a:[a,2]},n,`vec4 m=viewMatrix*vec4(position,1.);float on=smoothstep(.2,.5,night);if(on<.01||-m.z<1.){${OFF}return;}
   c=vec3(2.6,.09,.05)*on*(.2+.8*pow(.5+.5*sin(time*(1.7+a.x*.5)+a.x*20.),2.));size=7.;gl_Position=projectionMatrix*m;${SIZE.replace('/8500.','/16000.')}`)
 }
 /* Lamps along the cables of the Ben Franklin Bridge, at the curve of js/east.js. */
 function necklace(){
  const path=Geography.graph.street.find(r=>r[0]===13644)?.[6];if(!path)return null;const s=path.slice().sort((a,b)=>a[0]-b[0]),P=[];
  const mid=x=>{let i=1;while(i<s.length-1&&s[i][0]<x)i++;const f=(x-s[i-1][0])/(s[i][0]-s[i-1][0]);return lerp(s[i-1][1],s[i][1],f)},high=x=>x<2242?52+62*Math.pow(clamp((x-1890)/352),2):53+61*Math.pow((2514-x)/272,2);
  for(let x=1890;x<=2514;x+=9)for(const o of[-12.25,12.25])P.push(x,high(x)+.6,mid(x)+o);
  const n=P.length/3;return points('Bridge lights',{position:[new Float32Array(P),3]},n,`vec4 m=viewMatrix*vec4(position,1.);float on=smoothstep(.3,.6,night);if(on<.01||-m.z<1.){${OFF}return;}
   c=mix(vec3(.45,.65,1.6),vec3(.9,.95,1.3),.5+.5*sin(position.x*.012+time*.25))*on*1.5;size=2.;gl_Position=projectionMatrix*m;${SIZE}`)
 }
 async function load(){
  asked=true;const r=await fetch('map/skyline.bin');if(!r.ok)throw Error('no map/skyline.bin');
  D=await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json();
  const rest=()=>new Promise(r=>setTimeout(r,30)),[M,tops]=towers();await rest();parts=[M];lit=[lamps()];await rest();lit.push(cars(),roofs(tops));const b=necklace();if(b)lit.push(b);
  for(const o of parts.concat(lit)){o.matrixAutoUpdate=false;G.add(o)}D=null;W.scene.add(G);W.cam.far=Math.max(W.cam.far,26000);W.cam.updateProjectionMatrix()
 }
 function tick(){
  if(!asked&&W.scene&&W.cam&&typeof Geography!=='undefined'&&Geography.graph)load().catch(e=>console.warn('No far skyline:',e.message));
  if(!parts.length)return;
  const n=U.night.value,wet=W.wetT||0,h=W.day*24;for(const o of lit)o.visible=n>.12;
  U0.px.value=(Post.main?.height||720)*.8;U0.fewer.value=Sky.q.lamps;
  U0.rush.value=CARS[h|0]/7.34;
  const c=W.hemi.color,i=W.hemi.intensity*.3;U0.amb.value.set(c.r*i,c.g*i,c.b*i)
 }
 {const f=updateSky;updateSky=function(dt){f(dt);tick()}}
 return {G,get ready(){return parts.length>0},U0}
})();
