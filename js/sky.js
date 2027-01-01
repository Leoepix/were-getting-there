/* sky.js: the sky of the 1:1 city. Colours through the day, volumetric clouds, sun, moon, stars, and the haze on
   everything in the distance, which takes the colour of the sky behind it. See docs/sky.md.

   Clouds are marched through a real 3D noise volume, but not once per picture: they go into a round picture of
   the whole sky, one square of it each frame (Clouds.tick). That costs a few thousand rays a frame on any screen.
   The picture holds how much sun and how much sky light each cloud gets, not colours, so sunsets run smoothly
   while the clouds themselves are redrawn about every two seconds and faded over.

   Sky.look(name) sets the quality: low, medium, high, ultra. Loads after world.js and before anything is compiled. */
'use strict';
const Sky=(()=>{
 const T=T3,C=h=>new T.Color(h),RISE=.235,SET=.82,DAY=(SET-RISE)/1800,NIGHT=(1-SET+RISE)/600; // 30 minutes from sunrise to sunset, 10 from sunset to sunrise
 /* time, top of the sky, half way, horizon, horizon under the sun, sunlight, its power, ambient, night, lit cloud, cloud in shade */
 const KEYS=[
  [0,   '#050a1f','#0b1738','#1a2348','#1c264c','#8fa9ff',.5,.5,1,'#5b6ba0','#0d1430'],
  [.212,'#060c24','#101c42','#232a55','#33305c','#8fa9ff',.4,.5,1,'#5b6ba0','#0f1735'],
  [.238,'#12245c','#4a4588','#a96f9d','#ee8a86','#ff8d7a',.14,.55,.82,'#d67aa4','#2c2f68'],
  [.27, '#2f62b4','#a99bd6','#f4b3c6','#ffb58c','#ffa070',1.6,.8,.34,'#ffb4a6','#6c74b0'],
  [.33, '#2c70c6','#8ebbea','#e4dbe4','#ffdfb8','#ffd8a6',2.9,1,0,'#fff0dc','#7690bf'],
  [.45, '#1d62c0','#68a7e6','#bddaf2','#dbe9f4','#fff2da',3.7,1.25,0,'#ffffff','#6f8dbb'],
  [.62, '#2166c0','#70aae2','#c6ddee','#e6e9ea','#ffedcc',3.6,1.2,0,'#fffaf0','#6f8ab8'],
  [.70, '#2a68bf','#86addf','#e3cdd8','#ffd6a2','#ffc98c',3.3,1.05,.03,'#ffe2c2','#8693bd'],
  [.75, '#2a62c0','#8399da','#dba9cc','#ffae82','#ffa066',2.5,.92,.14,'#ffb3a4','#6f76b6'],
  [.785,'#2454b8','#8078d0','#d08cc4','#ff926e','#ff7f62',1.5,.8,.38,'#ff8fae','#5360aa'],
  [.812,'#1b3f9c','#6a58ba','#b26ab6','#ff7c78','#ff6878',.6,.66,.66,'#ff74ac','#41458e'],
  [.838,'#11246a','#483b8a','#74499a','#e0668e','#b070d0',.12,.55,.88,'#bd60a4','#2a2c68'],
  [.872,'#070e2c','#141c48','#262a56','#3c3564','#8fa9ff',.38,.5,1,'#5b6ba0','#10173a'],
  [1,   '#050a1f','#0b1738','#1a2348','#1c264c','#8fa9ff',.5,.5,1,'#5b6ba0','#0d1430']
 ].map(k=>k.map(v=>typeof v==='string'?C(v):v));
 const now={z:SKY.z,h:SKY.h,s:SKY.s,m:C(0),g:C(0),lit:C(0),dark:C(0)},tmp=C(0),grey=C(0),sunV=new T.Vector3(0,1,0),moonV=new T.Vector3(0,1,0);

 /* ---- one colour function for the sky and for the haze in front of it ---- */
 const K=new Float32Array(28); // sun+night, top+ground height, middle+on, horizon+rain, sun side, glow, where Center City is
 const BASE=`
vec3 skyAt(vec3 v,vec4 k[7]){
 float y=max(v.y,0.),n=k[0].w,sd=max(dot(v,k[0].xyz),0.);
 vec2 f=normalize(v.xz+1e-4);float az=.5+.5*dot(f,normalize(k[0].xz+1e-4));
 vec3 h=mix(k[3].rgb,k[4].rgb,az*az*az*(1.-k[3].w));
 vec3 c=mix(h,k[2].rgb,smoothstep(-.03,.3,y));c=mix(c,k[1].rgb,pow(smoothstep(.04,.7,y),.72));
 c+=k[5].rgb*(pow(sd,5.)*.1+pow(sd,26.)*.14)*(1.-k[3].w*.8);
 c=mix(c,mix(k[2].rgb,k[1].rgb,.55)*.62,smoothstep(0.,-.32,v.y)*.88); /* looking down into it from high up: the blue from overhead */
 c+=vec3(.05,.034,.042)*n*n*exp(-y*6.5)*(.35+.65*pow(.5+.5*dot(f,k[6].xy),2.)*k[6].z); /* the lights of the city on the air */
 return c;}`;

 /* ---- haze: fog_fragment of every built-in material. It closes before the detailed map ends, 560 m out. Houses
    drown in it; what stands over them on a material with TALLFOG comes out of it again, like the far skyline. ---- */
 {const S=T.ShaderChunk,on=S.fog_pars_fragment.includes('vFogDepth');
  if(on){
   S.fog_pars_vertex='#ifdef USE_FOG\n\tvarying float vFogDepth;varying vec3 vFogV;\n#endif';
   S.fog_vertex='#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;vFogV = mvPosition.xyz;\n#endif';
   S.fog_pars_fragment=S.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogV;uniform vec4 fogK[7];').replace(/#endif$/,BASE+'\n#endif');
   S.fog_fragment=S.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`
	if(fogK[2].w>.5){
		vec3 fv=vFogV*mat3(viewMatrix);float fl=length(fv);
		#ifdef FOG_EXP2
		fogFactor=1.-exp(-fogDensity*fogDensity*fl*fl);
		#endif
		#ifdef TALLFOG
		fogFactor=mix(fogFactor,1.-exp(-fl/${'FAR_HAZE'}),smoothstep(38.,95.,cameraPosition.y+fv.y-fogK[1].w));
		#endif
		if(fogFactor>.002)gl_FragColor.rgb=mix(gl_FragColor.rgb,skyAt(fv/fl,fogK),fogFactor);
	}else gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );`.replace('FAR_HAZE','5200.'));
   for(const k in T.ShaderLib)if(T.ShaderLib[k].uniforms.fogColor)T.ShaderLib[k].uniforms.fogK={value:K};
   T.UniformsLib.fog.fogK={value:K}
  }else console.warn('sky.js: haze left as it was, three.js has changed')
 }

 /* ---- clouds ---- */
 const LOOK={low:{n:'Low',size:512,cols:16,rows:8,steps:26,sun:3,lamps:.4},medium:{n:'Medium',size:768,cols:16,rows:8,steps:36,sun:4,lamps:.7},
  high:{n:'High',size:1024,cols:16,rows:8,steps:48,sun:5,lamps:1},ultra:{n:'Ultra',size:1536,cols:16,rows:8,steps:64,sun:6,lamps:1}};
 const LOW=1250,THICK=2300;
 const Clouds={at:0,mix:1,ready:false,day:-1,wet:-1,off:new T.Vector3(),
  init(r){
   const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(f,un)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false});
   this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.sc=new T.Scene();this.sc.add(this.quad);
   /* the noise volume, drawn once: r billows, g finer billows, b slow hills and hollows. It repeats without a seam. */
   const N=64,vol=this.vol=new T.WebGL3DRenderTarget(N,N,N),t=vol.texture;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.generateMipmaps=false;
   const bake=M(`uniform float z;
    vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    float wor(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float d=1.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){vec3 o=vec3(a,b,c),q=o+h3(mod(i+o,n)+n*7.)-f;d=min(d,dot(q,q));}return 1.-clamp(sqrt(d),0.,1.);}
    float val(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float s=0.;for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int c=0;c<2;c++){vec3 o=vec3(a,b,c);vec3 w=mix(1.-f,f,o);s+=w.x*w.y*w.z*h3(mod(i+o,n)+n*3.).x;}return s;}
    void main(){vec3 p=vec3(u,z);float w=wor(p,4.)*.625+wor(p,8.)*.25+wor(p,16.)*.125,v=val(p,4.)*.5+val(p,8.)*.3+val(p,16.)*.2;
     gl_FragColor=vec4(clamp((v-(1.-w))/max(w,.01)*.9+.35,0.,1.)*.45+w*.55,wor(p,6.)*.55+wor(p,12.)*.3+wor(p,24.)*.15,val(p+.3,3.)*.55+val(p,6.)*.3+val(p,12.)*.15,1.);}`,{z:{value:0}});
   const was=r.getRenderTarget();this.quad.material=bake;for(let i=0;i<N;i++){bake.uniforms.z.value=(i+.5)/N;r.setRenderTarget(vol,i);r.render(this.sc,this.cam)}r.setRenderTarget(was);bake.dispose();
   this.m=M(`precision highp sampler3D;uniform sampler3D vol;uniform vec3 sun,off;uniform sampler2D old;uniform float cover,jit,thick,keep;
    const float R=6371000.;
    float shell(float y,float h){float b=R*y,c=2.*R*h+h*h;return c/(b+sqrt(b*b+c));}
    float dens(vec3 p,float h,float fine){
     vec4 w=texture(vol,vec3(p.xz/17000.,.37));float big=w.b*1.5-.25+(texture(vol,vec3(p.zx/61000.,.71)).b-.5)*.8;
     float cov=clamp(cover+(big-.5)*.95,0.,1.);if(cov<.02)return 0.;
     float top=mix(.22,1.,clamp(big*1.15-.1+cover*.3,0.,1.)),sh=smoothstep(0.,.07,h)*(1.-smoothstep(top*.45,top,h));
     float b=texture(vol,p/vec3(5600.,4300.,5600.)).r*sh;float d=clamp((b-(1.-cov)*.78)/.3,0.,1.);if(d<=0.)return 0.;
     float e=texture(vol,p/1250.).g*.65+(fine>.5?texture(vol,p/430.).g*.35:.17);return clamp(d-(1.-d)*(1.-e)*.95,0.,1.)*mix(.55,1.25,h);}
    void main(){
     vec2 q=(u-.5)*2./.985;float r=length(q);gl_FragColor=vec4(0.);if(r>1.01)return;vec4 was=texture2D(old,u)*keep;gl_FragColor=was;
     float el=pow(1.-min(r,.9999),1.6)*1.5708;vec3 v=vec3(q/max(r,1e-4)*cos(el),sin(el)).xzy;
     float t0=shell(v.y,${LOW}.),t1=min(shell(v.y,${LOW+THICK}.),t0+17000.);if(t0>62000.)return;
     float dt=(t1-t0)/float(STEPS),j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+jit*61.)*43758.5453);
     float T=1.,lum=0.,amb=0.,far=0.,fw=0.;
     for(int i=0;i<STEPS;i++){
      float t=t0+dt*(float(i)+j),alt=v.y*t+t*t*(1.-v.y*v.y)/(2.*R),h=(alt-${LOW}.)/${THICK}.;vec3 p=vec3(v.x*t,alt,v.z*t)+off;
      float d=dens(p,h,t<16000.?1.:0.);if(d<.004)continue;
      float s=0.,l=70.;vec3 g=p;for(int k=0;k<SUN;k++){g+=sun*l;float a=(g.y-${LOW}.)/${THICK}.;if(a>1.||a<0.)break;s+=dens(g,a,0.)*l;l*=1.75;}
      float e=s*.0042*thick,L=(exp(-e)+.28*exp(-e*.22))/1.28*(1.-.55*exp(-d*9.)),a=1.-exp(-d*dt*.0075*thick);
      lum+=T*a*L;amb+=T*a*clamp(h*1.25+.12+(1.-d)*.2,0.,1.);far+=T*a*t;fw+=T*a;T*=1.-a;if(T<.015)break;}
     if(fw<.002)return;float A=1.-T;A*=smoothstep(62000.,38000.,t0);
     gl_FragColor=was+vec4(lum/fw*A,amb/fw*A,(1.-exp(-far/fw/21000.))*A,A)*(1.-keep);}`,
    {vol:{value:t},sun:{value:new T.Vector3()},off:{value:this.off},cover:{value:.5},jit:{value:0},thick:{value:1},old:{value:null},keep:{value:0}});
   this.ready=true;this.size()
  },
  size(){
   if(!this.ready)return;const q=Sky.q;for(const t of this.rt||[])t.dispose();
   this.rt=[0,1,2].map(()=>{const t=new T.WebGLRenderTarget(q.size,q.size,{type:T.HalfFloatType,depthBuffer:false});t.scissorTest=true;return t});
   this.m.defines={STEPS:q.steps,SUN:q.sun};this.m.needsUpdate=true;this.at=0;this.fresh=true
  },
  /* n squares of the round picture. When the last is done the new picture fades in over the time the next one takes. */
  draw(r,n){
   const q=Sky.q,G=q.cols,all=G*q.rows,w=q.size/G,h=q.size/q.rows,to=this.rt[2],was=r.getRenderTarget(),clear=r.autoClear;r.autoClear=false;this.quad.material=this.m;
   while(n-->0){
    if(!this.at){const u=this.m.uniforms,P=W.cam.getWorldPosition(_v);this.P=[P.x,P.z];u.jit.value=(u.jit.value+.618034)%1;u.old.value=this.rt[1].texture;u.keep.value=this.fresh?0:.7; /* most of the last picture stays, which smooths the grain */u.cover.value=this.cover;u.thick.value=1+.9*(W.wetT||0);u.sun.value.copy(W.day>.855||W.day<.222?moonV:sunV);u.sun.value.y=Math.max(u.sun.value.y,-.02);u.sun.value.normalize();this.off.set(P.x+this.wind,0,P.z+this.wind*.35)}
    // rings from the horizon up would be no better: every square is a few thousand rays
    const i=this.at%G,j=this.at/G|0;to.scissor.set(i*w,j*h,w,h);r.setRenderTarget(to);r.render(this.sc,this.cam);
    if(++this.at===all){this.at=0;const [a,b,c]=this.rt;this.rt=[b,c,a];this.mix=this.fresh?1:0;if(this.fresh)this.rt[0]=b;this.fresh=false;this.show()}
   }
   r.autoClear=clear;r.setRenderTarget(was)
  },
  show(){const u=W.sky.material.uniforms;u.ca.value=this.rt[0].texture;u.cb.value=this.rt[1].texture},
  wind:0,cover:.5,
  tick(dt){
   if(!this.ready||!W.sky||!W.cam)return;const wet=W.wetT||0;this.wind+=dt*11;
   // some days are clearer than others
   const c=this.wind*.00021,some=.5*Math.sin(c)+.3*Math.sin(c*2.3+1)+.2*Math.sin(c*.41+2);this.cover=lerp(.47+.1*some,.93,wet);
   const far=this.P&&Math.hypot(W.cam.position.x-this.P[0],W.cam.position.z-this.P[1]),d=Math.abs(W.day-this.day);
   if(Math.min(d,1-d)>.012||Math.abs(wet-this.wet)>.3||far>3000){this.at=0;this.fresh=true;this.P=null}
   this.day=W.day;if(this.fresh)this.wet=wet;else this.wet=lerp(this.wet,wet,.05);
   const n=Sky.q.cols*Sky.q.rows;this.draw(W.r,this.fresh?16:1);this.mix=Math.min(1,this.mix+1/n);W.sky.material.uniforms.cm.value=this.fresh?1:this.mix
  }
 };

 /* ---- the dome ---- */
 const STAR=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){s+=a*n(p);p=m*p+7.1;a*=.5;}return s;}`;
 function dress(){
  const m=W.sky.material;Object.assign(m.uniforms,{k:{value:K},lit:{value:now.lit},dark:{value:now.dark},moon:{value:moonV},ca:{value:null},cb:{value:null},cm:{value:1},wet:U.wet,cc:{value:0}});
  m.fragmentShader=`varying vec3 d;uniform vec3 sunC,lit,dark,moon;uniform float time,night,cm,wet,cc;uniform vec4 k[7];uniform sampler2D ca,cb;${BASE}${STAR}
void main(){
 vec3 v=normalize(d);float y=max(v.y,0.),sd=dot(v,k[0].xyz),sp=max(sd,0.);vec3 c=skyAt(v,k);if(v.y<-.02){gl_FragColor=vec4(c,1.);return;}
 float above=smoothstep(-.004,.004,v.y);vec2 f=normalize(v.xz+1e-4);float az=.5+.5*dot(f,normalize(k[0].xz+1e-4));
 vec4 w=vec4(0.);float el=asin(clamp(v.y,0.,1.))/1.5708;if(cc>.5){vec2 q=.5+.5*.985*(1.-pow(el,.625))*f;w=mix(texture2D(ca,q),texture2D(cb,q),cm);}
 float a=w.a*smoothstep(.0,.035,v.y),cl=1.-a;vec3 q=w.rgb/max(w.a,.001);
 if(night>.45){ /* stars, and the Milky Way where the city leaves any of it */
  float ng=smoothstep(.55,1.,night)*(1.-wet)*smoothstep(.03,.4,v.y);vec2 g=v.xz/(v.y+.35);c+=vec3(.05,.055,.085)*exp(-pow(dot(g,vec2(.6,.8))-.15,2.)*7.)*fb(g*5.)*ng*cl;
  for(int i=0;i<2;i++){vec2 u=g*(i==0?170.:80.),b=floor(u),e=fract(u)-.5;float s=step(.9945,h(b)),z=h(b+3.);c+=mix(vec3(1.,.82,.66),vec3(.74,.86,1.),h(b+9.))*s*z*z*exp(-dot(e,e)*(i==0?16.:34.))*(i==0?1.1:2.6)*ng*cl*(.75+.25*sin(time*2.3+z*90.));}}
 float md=dot(v,moon);if(night>.5&&md>.998){vec3 r=normalize(cross(moon,vec3(0.,1.,0.)));vec2 mp=vec2(dot(v,r),dot(v,cross(r,moon)))*46.;c+=(vec3(1.5,1.6,1.8)*smoothstep(.99965,.99975,md)*(.62+.45*n(mp*2.+3.))+vec3(.05,.06,.1)*pow(max(md,0.),900.))*smoothstep(.6,1.,night)*cl*above;}
 c+=(sunC*16.*smoothstep(.99952,.99972,sd)+sunC*.5*pow(sp,420.))*above*max(0.,1.-night*.9)*pow(cl,1.5)*(1.-wet);
 if(cl>.03){ /* ice clouds, thin and very high: the first and the last to catch the sun */
  vec2 p=v.xz/(v.y+.11);vec2 wr=vec2(fb(p*.45+time*.0006),fb(p*.45+9.));float s=fb(vec2(p.x*.5+p.y*.22,p.y*1.9-p.x*.5)*.85+wr*1.3+time*.0012);
  float ci=smoothstep(.46,.86,s)*smoothstep(.02,.3,v.y)*(1.-wet)*.62*cl;vec3 cw=mix(lit,k[4].rgb*1.15,az*az*.5)*(1.+.5*pow(sp,5.));c=mix(c,cw,ci*(1.-.75*smoothstep(.8,1.,night)));}
 if(a>.001){
  vec3 L=mix(lit,k[4].rgb*1.25,pow(az,3.)*.55*(1.-night*.4)),B=mix(dark,mix(k[2].rgb,k[1].rgb,.35)*.95,q.g*.55);
  B+=vec3(.13,.07,.055)*night*night*(1.-q.g)*.8; /* lit from below by the city */
  vec3 k3=B*(.6+.5*q.g)+L*q.r*q.r*(1.1+.25*q.g)*(1.-.35*wet);
  k3+=sunC*q.r*(1.-a*.75)*(pow(sp,7.)*1.2+pow(sp,40.)*2.)*(1.-night*.7)*(1.-wet); /* the silver lining */
  c=mix(c,mix(k3,skyAt(v,k),q.b*.86),a);}
 gl_FragColor=vec4(c,1.);}`;
  m.needsUpdate=true
 }
 {const f=buildSky;buildSky=function(){f();dress();try{Clouds.init(W.r);W.sky.material.uniforms.cc.value=1;Clouds.show()}catch(e){console.warn('No volumetric clouds here:',e.message)}}}

 /* ---- the day ---- */
 const arc=(out,ang,el)=>out.set(Math.cos(ang)*.95,el,.42).normalize();
 updateSky=function(dt){
  W.day=((W.day+dt*(W.dayRate===DAY&&(W.day>=SET||W.day<RISE)?NIGHT:W.dayRate))%1+1)%1;const t=W.day,wet0=W.weather==='clear'?0:1;let i=1;while(KEYS[i][0]<t)i++;
  const a=KEYS[i-1],b=KEYS[i],f=(t-a[0])/(b[0]-a[0]),L=(n,o)=>o.lerpColors(a[n],b[n],f);
  L(1,now.z);L(2,now.m);L(3,now.h);L(4,now.g);L(5,now.s);SKY.pow=lerp(a[6],b[6],f);SKY.amb=lerp(a[7],b[7],f);SKY.night=lerp(a[8],b[8],f);L(9,now.lit);L(10,now.dark);SKY.fog=.0007;
  const wet=W.wetT=damp(W.wetT||0,wet0,.5,dt);
  if(wet>.01){ /* rain and snow: one grey ceiling, still a little of the hour's colour */
   const g=(now.h.r+now.h.g+now.h.b)/3;grey.setRGB(g*.78,g*.84,g*.93);now.h.lerp(grey,wet*.72);now.g.lerp(grey,wet*.72);now.m.lerp(tmp.copy(grey).multiplyScalar(.8),wet*.75);now.z.lerp(tmp.copy(grey).multiplyScalar(.6),wet*.75);
   now.lit.lerp(tmp.copy(grey).multiplyScalar(1.05),wet*.7);now.dark.lerp(tmp.copy(grey).multiplyScalar(.5),wet*.7);SKY.pow*=1-wet*.6;SKY.fog*=1+wet*1.2
  }
  U.night.value=clamp(SKY.night+wet*.25);U.wet.value=wet;U.sky.value.copy(now.h).lerp(now.z,.35);
  // The sun sets and the moon rises; the light and its shadows change over while both are faint. Light moves in small steps, or shadows crawl.
  const A=(t-.235)/.585*Math.PI,q=Math.round(t*2880)/2880,moon=q>.84||q<.2365;
  arc(sunV,clamp(A,-.5,Math.PI+.5),Math.sin(clamp(A,-.5,Math.PI+.5))*.95);const m=((t+.18)%1)/.415*Math.PI;arc(moonV,m,Math.max(-.1,Math.sin(m)*.8));
  const u=moon?((q+.18)%1)/.415*Math.PI:(q-.235)/.585*Math.PI;arc(U.sun.value,u,Math.max(Math.sin(u),.055)*(moon?.8:.95));U.sunCol.value.copy(SKY.s);
  const ug=W.ug;W.sunL.color.copy(SKY.s);W.sunL.intensity=SKY.pow*(1-ug);W.sunL.visible=ug<.98;
  W.hemi.intensity=lerp(SKY.amb*1.75,1.9,ug);W.hemi.color.copy(now.z).lerp(now.m,.35).lerp(tmp.set('#ffffff'),.42).lerp(tmp.set('#ffe7c4'),ug);W.hemi.groundColor.copy(now.h).multiplyScalar(.45).lerp(tmp.set('#6e6254'),.5);
  W.scene.fog.density=lerp(SKY.fog,.0045,ug);W.scene.fog.color.copy(now.h).lerp(tmp.set('#14110f'),ug);W.sky.visible=ug<.97||W.forceSky;
  const p=W.cam.position,put=(n,c,w)=>{K[n*4]=c.r;K[n*4+1]=c.g;K[n*4+2]=c.b;K[n*4+3]=w},y=typeof Rebuild!=='undefined'&&Rebuild.surface?Rebuild.surface(p.x,p.z):0;
  ground=Number.isFinite(y)?ground===null?y:damp(ground,y,.8,dt):ground??0;
  K[0]=sunV.x;K[1]=sunV.y;K[2]=sunV.z;K[3]=U.night.value;put(1,now.z,ground);put(2,now.m,ug<.3&&!W.miniScene?1:0);put(3,now.h,wet);put(4,now.g,0);
  tmp.copy(SKY.s).multiplyScalar(SKY.pow*.42*(1-SKY.night*.5));put(5,tmp,0);const l=Math.hypot(p.x,p.z)||1;K[24]=-p.x/l;K[25]=-p.z/l;K[26]=clamp(l/1500)*clamp(1-(l-9000)/16000,.15,1);
  if(W.sky.visible&&!W.miniScene)Clouds.tick(dt)
 };
 let ground=null;
 return {DAY,K,BASE,LOOK,Clouds,now,sunV,q:LOOK.high,lv:'high',
  init(){
   let s=null;try{s=localStorage.getItem('wgt-sky')}catch{}
   this.look(LOOK[s]?s:matchMedia?.('(pointer:coarse)').matches?'low':'high',true)
  },
  look(k,quiet){this.lv=LOOK[k]?k:'high';this.q=LOOK[this.lv];if(!quiet){Clouds.size();try{localStorage.setItem('wgt-sky',this.lv)}catch{}}},
  /* a copy of a material whose tall parts stand out of the haze */
  tall(m){const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=()=>m.customProgramCacheKey()+'tall';c.defines={...m.defines,TALLFOG:''};return c},
  /* the menu's switch */
  button(box){const b=document.createElement('button'),say=()=>b.textContent='Clouds · '+this.q.n;b.onclick=()=>{const k=Object.keys(LOOK);this.look(k[(k.indexOf(this.lv)+1)%k.length]);say()};say();box.append(b)},
  /* tests and pictures: all of it, now */
  settle(){if(Clouds.ready){updateSky(0);Clouds.at=0;Clouds.fresh=true;for(let i=0;i<4;i++)Clouds.draw(W.r,Sky.q.cols*Sky.q.rows);Clouds.mix=1;W.sky.material.uniforms.cm.value=1}},
  report(){return {look:this.lv,day:+W.day.toFixed(3),cover:+Clouds.cover.toFixed(2),ready:Clouds.ready}}}
})();
Sky.init();
