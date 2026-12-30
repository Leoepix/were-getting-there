/* Close-up grain for pavement, from world position in metres. It draws on
   top of whatever colour a material already has, so lane markings and the
   base asphalt colour stay with the code that owns them.

     SurfaceDetail.apply(mesh.material)                       road and sidewalk by colour
     SurfaceDetail.apply(mat,{angle:radians})                 patches and joints along the street
     SurfaceDetail.apply(mat,{kind:'asphalt'})                or 'concrete', 'curb'
     SurfaceDetail.apply(mat,{edge:'toCurb'})                 float attribute, metres to the curb,
                                                              for a dirty gutter

   Works on MeshLambert and MeshStandard, with a map, vertex colours or a
   plain colour. Only faces that look upward change, except 'curb'. A shared
   material changes everywhere it is used: clone it first (SurfaceDetail.copy). */
const SurfaceDetail=(()=>{
 const T=T3;let noise;
 // One 256 x 256 tiling texture: r grit, g soft cloud, b crack lines, a grass blades.
 function texture(){
  if(noise)return noise;
  const n=256,N=n*n,data=new Uint8Array(N*4);let seed=20177;
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const at=(x,y)=>(y&255)*n+(x&255);
  const grit=Float32Array.from({length:N},rnd),soft=new Float32Array(N),line=new Float32Array(N),blade=new Float32Array(N).fill(.32);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)data[at(x,y)*4]=255*(.45*grit[at(x,y)]+.2*(grit[at(x+1,y)]+grit[at(x,y+1)])+.15*grit[at(x+1,y+1)]);
  for(const [cells,amp] of [[4,.4],[8,.27],[16,.17],[32,.1],[64,.06]]){
   const g=Float32Array.from({length:cells*cells},rnd),s=n/cells;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/s,v=y/s,i=Math.floor(u),j=Math.floor(v),a=(u-i)**2*(3-2*(u-i)),b=(v-j)**2*(3-2*(v-j));
    const q=(i,j)=>g[(j%cells)*cells+i%cells];
    soft[at(x,y)]+=amp*((q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b)
   }
  }
  // Distance to the border between scattered cells makes a crack network
  const c=7,pts=Array.from({length:c*c},()=>[rnd(),rnd()]);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const w=soft[at(x+91,y)]*.9,z=soft[at(x,y+57)]*.9,u=x/n*c+w,v=y/n*c+z,i=Math.floor(u),j=Math.floor(v);let a=9,b=9;
   for(let p=-1;p<2;p++)for(let q=-1;q<2;q++){
    const [r,s]=pts[((j+q+c)%c)*c+(i+p+c)%c],d=Math.hypot(i+p+r-u,j+q+s-v);
    if(d<a){b=a;a=d}else if(d<b)b=d
   }
   line[at(x,y)]=Math.max(0,1-(b-a)*2.6)
  }
  for(let k=0;k<5200;k++){
   let x=rnd()*n,y=rnd()*n;const a=rnd()*6.283,L=5+rnd()*9,tone=.2+.8*rnd();
   for(let s=0;s<L;s++){const i=at(Math.floor(x),Math.floor(y));blade[i]=tone*(.55+.45*s/L);x+=Math.cos(a);y+=Math.sin(a)}
  }
  for(let i=0;i<N;i++){data[i*4+1]=255*Math.min(1,Math.max(0,(soft[i]-.5)*1.7+.5));data[i*4+2]=255*line[i];data[i*4+3]=255*blade[i]}
  noise=new T.DataTexture(data,n,n,T.RGBAFormat);noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.anisotropy=8;noise.needsUpdate=true;
  return noise
 }
 const glsl=`
  uniform highp sampler2D sdNoise;
  vec4 sdF,sdA,sdB,sdC;float sdPx,sdCuts=1.;
  // All texture and slope reads happen here, outside any branch, so mip levels are sound.
  void sdRead(highp vec2 w){
   sdPx=max(.002,.5*(fwidth(w.x)+fwidth(w.y)));
   sdF=texture2D(sdNoise,w*1.63);
   sdA=texture2D(sdNoise,vec2(w.x*.806-w.y*.592,w.x*.592+w.y*.806)*.457);
   sdB=texture2D(sdNoise,vec2(w.x*.914+w.y*.407,w.y*.914-w.x*.407)*.107);
   // Two turned copies of the clouds, so neither repeat can be seen
   float cloud=texture2D(sdNoise,vec2(w.x*.588-w.y*.809,w.x*.809+w.y*.588)*.0413).g;
   sdC=texture2D(sdNoise,vec2(w.x*.788+w.y*.616,w.y*.788-w.x*.616)*.0127);
   sdB.g=clamp((sdB.g*.45+cloud*.55-.5)*1.35+.5,0.,1.);
  }
  float sdHash(vec2 p){p=mod(p,4096.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  // A line of width t at distance d, never thinner than its pixel
  float sdLine(float d,float t,float px){return clamp((t*.5-d)/px+.5,0.,1.)*min(1.,t/px);}
  vec2 sdTurn(highp vec2 w,vec2 dir){return vec2(dot(w,dir),dot(w,vec2(-dir.y,dir.x)));}
  vec3 sdAsphalt(vec3 base,highp vec2 w,vec2 dir,float gutter){
   float px=sdPx,far=smoothstep(.012,.12,px);
   float grit=mix((sdF.r-.5)*1.1+(sdA.r-.5)*.35,0.,far);
   vec3 c=base*(1.+grit)*(.80+.24*sdB.g+.18*sdC.g);
   c+=vec3(.05,.049,.046)*smoothstep(.70,.86,sdF.r)*(1.-far);
   highp vec2 q=sdTurn(w,dir);
   // Utility cuts and repairs, square to the street, with a sealed edge
   vec2 size=vec2(8.7,3.3),id=floor(q/size),f=(q/size-id)*size;float h=sdHash(id+7.),k=sdHash(id+91.);
   vec2 lo=vec2(.5+2.6*k,.3+.7*h*4.),hi=size-vec2(.6+3.2*fract(h*37.),.3+.8*k);
   float on=sdCuts*step(h,.13)*step(lo.x+.8,hi.x)*step(lo.y+.5,hi.y);
   vec2 e=min(f-lo,hi-f);float inside=min(e.x,e.y);
   c*=1.+on*clamp(inside/px+.5,0.,1.)*(k<.6?-.15:.09);
   c*=1.-on*.42*smoothstep(.25,.6,sdA.g)*sdLine(abs(inside),.04,px);
   // Cracks gather in worn stretches
   float worn=smoothstep(.50,.72,sdC.g*.55+sdB.g*.45);
   c*=1.-.62*worn*smoothstep(.90,.985,sdB.b)*(1.-.7*far);
   c*=1.-.4*smoothstep(.62,.8,sdC.g)*smoothstep(.90,.99,sdA.b)*(1.-far);
   c=mix(c,vec3(.075,.069,.060)*(.7+.6*sdA.g),gutter*(.45+.4*sdA.g));
   return c;
  }
  vec3 sdConcrete(vec3 base,highp vec2 w,vec2 dir,float slab){
   float px=sdPx,far=smoothstep(.012,.12,px);
   highp vec2 q=sdTurn(w,dir)/slab;vec2 id=floor(q),f=q-id;float h=sdHash(id),k=sdHash(id+53.);
   vec3 c=base*(.91+.15*h)*(1.+mix((sdF.r-.5)*.34+(sdA.r-.5)*.12,0.,far))*(.86+.16*sdB.g+.12*sdC.g);
   c*=mix(vec3(1.),k<.07?vec3(1.13,1.12,1.09):k>.93?vec3(.80,.81,.83):vec3(1.),1.-.5*far);
   vec2 e=min(f,1.-f)*slab;
   c*=1.-.58*max(sdLine(e.x,.013,px),sdLine(e.y,.013,px));
   c*=1.-.12*(1.-smoothstep(.0,.07,min(e.x,e.y)))*(1.-far);
   c*=1.-.5*step(.80,fract(h*7.13))*smoothstep(.93,.99,sdB.b)*(1.-far);
   c*=1.-.22*smoothstep(.62,.85,sdA.g)*smoothstep(.5,.8,sdB.g);
   return c;
  }
  // Works out from the colour itself what it is looking at.
  vec3 sdPavement(vec3 base,highp vec2 w,vec2 dir,float gutter){
   float hi=max(base.r,max(base.g,base.b)),lo=min(base.r,min(base.g,base.b)),grey=1.-smoothstep(.22,.5,(hi-lo)/max(hi,.01));
   float dark=(1.-smoothstep(.13,.24,hi))*grey;
   if(dark>.99)return sdAsphalt(base,w,dir,gutter);
   float slab=smoothstep(.24,.34,hi)*(1.-smoothstep(.66,.76,hi))*grey;
   if(slab>.99)return sdConcrete(base,w,dir,1.52);
   // Paint: worn thin over grit and cracks
   vec3 c=base*(.84+.2*sdB.g)*(1.-.35*smoothstep(.93,.99,sdB.b));
   c=mix(c,vec3(.062),.55*smoothstep(.60,.80,sdF.r*.5+sdA.g*.5));
   return mix(c,sdAsphalt(base,w,dir,gutter),dark);
  }`;
 function hook(m,key,edit){
  const before=m.onBeforeCompile,old=m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile=function(s,r){before?.call(this,s,r);s.uniforms.sdNoise={value:texture()};edit(s)};
  m.customProgramCacheKey=()=>(old?old():'')+key;m.needsUpdate=true;return m
 }
 function apply(m,{kind='auto',angle=0,edge,turn:heading}={}){
  if(m.userData.surfaceDetail)return m;m.userData.surfaceDetail=true;
  const turn={value:new T.Vector2(Math.cos(angle),Math.sin(angle))};
  return hook(m,'|surface-'+kind+(edge||'')+(heading||''),s=>{
   s.uniforms.sdDir=turn;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying highp vec3 vSdAt;varying vec3 vSdUp;'+(edge?`attribute float ${edge};varying float vSdEdge;`:'')+(heading?`attribute float ${heading};flat varying vec3 vSdTurn;`:''))
    .replace('#include <project_vertex>','#include <project_vertex>\nvSdAt=(modelMatrix*vec4(transformed,1.)).xyz;vSdUp=mat3(modelMatrix)*normal;'+(edge?`vSdEdge=${edge};`:'')+(heading?`vSdTurn=vec3(cos(mod(${heading},20.)),sin(mod(${heading},20.)),step(${heading},10.));`:''));
   const call={asphalt:'sdAsphalt(c,vSdAt.xz,sdDir,g)',concrete:'sdConcrete(c,vSdAt.xz,sdDir,1.52)',auto:'sdPavement(c,vSdAt.xz,sdDir,g)',
    curb:'sdCurb(c,vSdAt,vSdUp)'}[kind];
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying highp vec3 vSdAt;varying vec3 vSdUp;${heading?'flat varying vec3 vSdTurn;\n#define sdDir vSdTurn.xy\n':'uniform vec2 sdDir;'}${edge?'varying float vSdEdge;':''}${glsl}
    // Two metre stones with tight joints, scuffed and darker at the foot
    vec3 sdCurb(vec3 c,highp vec3 p,vec3 up){
     up=normalize(up);float side=1.-smoothstep(.3,.6,abs(up.y));vec2 along=normalize(vec2(-up.z,up.x)+1e-4);
     highp float u=dot(p.xz,along)/2.13;float f=u-floor(u);
     c*=1.+((sdF.r-.5)*.5+(sdA.g-.5)*.35)*(1.-.85*side);
     c*=1.-.6*side*sdLine(min(f,1.-f)*2.13,.012,max(sdPx,fwidth(p.y)));
     return c;
    }`)
    .replace('#include <color_fragment>',`#include <color_fragment>
    sdRead(vSdAt.xz);${heading?'sdCuts=vSdTurn.z;':''}
    if(${kind==='curb'?'true':'abs(normalize(vSdUp).y)>.7'}){vec3 c=diffuseColor.rgb;float g=${edge?'1.-smoothstep(.05,.55,vSdEdge)':'0.'};diffuseColor.rgb=${call};}`)
  })
 }
 // Keeps the glow hook of the shared vertex colour material.
 function copy(m,options){
  const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.userData={...m.userData,own:false};delete c.userData.surfaceDetail;return apply(c,options)
 }
 return {apply,copy,hook,glsl,texture}
})();
