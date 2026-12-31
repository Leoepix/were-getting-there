/* gun-effects.js: what guns.js shows but does not decide. Flames: the stream of
   the flamethrower and what it leaves burning. Bows: the crossbow and the
   hunting bow taken apart, so the string and the arrow can move, and the arrows
   that fly and stay stuck. */
'use strict';
const Flames=(()=>{
 const N=900,burn=[];let points,at=0,time=0,left=0;
 function init(){
  const g=new T3.BufferGeometry(),A=(n,k)=>{const a=new T3.BufferAttribute(new Float32Array(N*k),k);a.setUsage(T3.DynamicDrawUsage);g.setAttribute(n,a);return a};
  const o={p:A('position',3),v:A('aV',3),l:A('aL',4)};for(let i=0;i<N;i++)o.l.setX(i,-99);g.boundingSphere=new T3.Sphere(V3(),1e9);
  // aL: born, life, size at the end, how far it may fly before it meets something.
  points=new T3.Points(g,new T3.ShaderMaterial({transparent:true,depthWrite:false,blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.OneMinusSrcAlphaFactor,uniforms:{t:{value:0},h:{value:700}},
   vertexShader:`attribute vec3 aV;attribute vec4 aL;uniform float t,h;varying float f,seed;void main(){float a=t-aL.x;f=a/aL.y;seed=fract(aL.x*7.13+position.x*3.7+aL.z*11.);if(a<0.||f>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
    float v=length(aV),go=min((1.-exp(-1.7*a))/1.7*v,aL.w);vec3 p=position+(v>0.?aV/v:vec3(0.))*go;p.y+=.9*a*a+(go>=aL.w?a*.7:0.);p+=vec3(sin(a*11.+seed*40.),cos(a*13.+seed*30.),sin(a*9.+seed*20.))*.07*f;
    vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float s=aL.z*mix(.13,1.,sqrt(f));gl_PointSize=min(s*h*projectionMatrix[1][1]/max(-m.z,.2)*.5,420.);}`,
   fragmentShader:`varying float f,seed;void main(){vec2 q=(gl_PointCoord-.5)*2.;float c=cos(seed*6.28+f*3.),s=sin(seed*6.28+f*3.);q=mat2(c,-s,s,c)*q;float r=length(q)+.22*sin(q.x*5.+seed*20.+f*6.)*cos(q.y*6.+seed*9.);float a=smoothstep(1.,.15,r)*smoothstep(0.,.06,f)*(1.-smoothstep(.55,1.,f));if(a<.01)discard;
    vec3 k=mix(vec3(1.5,1.,.38),vec3(1.35,.42,.05),smoothstep(0.,.3,f));k=mix(k,vec3(.6,.09,.012),smoothstep(.35,.75,f));k=mix(k,vec3(.05,.045,.04),smoothstep(.75,1.,f));gl_FragColor=vec4(k*(1.2-.6*r)*a*.75,a*.75);}`}));
  points.frustumCulled=false;points.renderOrder=31;points.o=o;W.scene.add(points)
 }
 function put(p,v,life,size,reach){const {o}=points,i=at;at=(at+1)%N;o.p.setXYZ(i,p.x,p.y,p.z);o.v.setXYZ(i,v.x,v.y,v.z);o.l.setXYZW(i,time,life,size,reach);for(const k in o)o[k].needsUpdate=true}
 return {
  /* The stream, for one frame. from: the nozzle, d: its direction, reach: metres until something is in the way. */
  stream(from,d,reach,dt){
   if(!points)init();left+=dt*130;const u=V3();
   for(;left>=1;left--){u.set(d.x+rnd(-.055,.055),d.y+rnd(-.055,.055),d.z+rnd(-.055,.055)).normalize();put(from.clone().addScaledVector(u,rnd(0,.25)),u.multiplyScalar(rnd(17,22)),rnd(.5,.8),rnd(.9,1.6),Math.max(.2,reach-.15))}
  },
  /* Something keeps burning here for a moment. */
  light(p){if(burn.some(b=>b.p.distanceTo(p)<.45&&(b.t=1.8)))return;burn.push({p:p.clone(),t:1.8});if(burn.length>24)burn.shift()},
  tick(dt){
   time+=dt;if(!points)return;points.material.uniforms.t.value=time;points.material.uniforms.h.value=W.r.domElement.height;
   for(const b of burn){b.t-=dt;if(Math.random()<dt*26)put(V3(b.p.x+rnd(-.3,.3),b.p.y+rnd(0,.1),b.p.z+rnd(-.3,.3)),V3(0,rnd(.8,1.7),0),rnd(.4,.7),rnd(.35,.7)*Math.min(1,b.t+.3),9)}
   while(burn.length&&burn[0].t<=0)burn.shift()
  },
  get burning(){return burn.length},get live(){if(!points)return 0;let n=0;const l=points.o.l;for(let i=0;i<N;i++)if(time-l.getX(i)<l.getY(i))n++;return n}
 }
})();
const Bows=(()=>{
 /* Which lumps of the baked models move, told by the box they fill. nock: where the
    arrow's tail sits when drawn; rest: where the string is when it is not. */
 const SPEC={
  longbow:{ends:[[0,.6,.12],[0,-.6,.12]],nock:[0,.01,.29],rest:.12,color:'#2b2a28',string:b=>b.hi[1]-b.lo[1]>1.1,arrow:b=>b.lo[0]>.01&&b.hi[2]-b.lo[2]<.8&&b.hi[1]<.03},
  bow:{ends:[[-.35,.06,-.245],[.35,.06,-.245]],nock:[0,.088,.012],rest:-.245,color:'#d5b380',string:b=>b.hi[0]-b.lo[0]>.33&&b.hi[1]>.09,arrow:b=>b.lo[1]>.079&&b.hi[0]<.011}
 };
 function parts(id){
  const m=KIT.m['yard_'+id],up=new Map(),key=i=>m.p[i*3].toFixed(4)+','+m.p[i*3+1].toFixed(4)+','+m.p[i*3+2].toFixed(4),find=k=>{while(up.get(k)!==k)k=up.get(k);return k};
  const keys=Array.from({length:m.nv},(_,i)=>key(i));for(const k of keys)up.set(k,k);
  for(let i=0;i<m.i.length;i+=3){const a=find(keys[m.i[i]]);for(const j of[1,2])up.set(find(keys[m.i[i+j]]),a)}
  const box=new Map();keys.forEach((k,i)=>{const r=find(k);if(!box.has(r))box.set(r,{lo:[9,9,9],hi:[-9,-9,-9]});const b=box.get(r);for(let a=0;a<3;a++){const v=m.p[i*3+a];b.lo[a]=Math.min(b.lo[a],v);b.hi[a]=Math.max(b.hi[a],v)}});
  const S=SPEC[id],kind=keys.map(k=>{const b=box.get(find(k));return S.string(b)?'string':S.arrow(b)?'arrow':'body'});
  // yardMesh, for the triangles of one kind only.
  return want=>{if(want==='body'&&GunSkin.has(id))return GunSkin.mesh(id);const g=new GB();yardMesh(g,'yard_'+id);g.i=g.i.filter((v,i)=>kind[m.i[i-i%3]]===want);return g.mesh(MAT.vc,false)}
 }
 const made={},unit=new T3.CylinderGeometry(.0022,.0022,1,6);unit.userData.shared=true;
 function make(id){
  const part=made[id]??=parts(id),G=new T3.Group(),S=SPEC[id];G.add(part('body'));G.arrow=part('arrow');G.add(G.arrow);G.bow=id;
  const c=C(S.color),n=unit.attributes.position.count,geo=unit.clone(),col=new Float32Array(n*3);for(let i=0;i<n;i++)col.set([c.r,c.g,c.b],i*3);
  geo.setAttribute('color',new T3.BufferAttribute(col,3));geo.setAttribute('glow',new T3.BufferAttribute(new Float32Array(n),1));
  G.cords=S.ends.map(()=>{const m=new T3.Mesh(geo,MAT.vc);G.add(m);return m});for(const m of G.children)m.frustumCulled=false;return G
 }
 /* pull: 0 string at rest, 1 drawn. slide: how far the arrow still has to come, null for none. */
 function set(G,{pull,slide,buzz}){
  const S=SPEC[G.bow],z=S.rest+(S.nock[2]-S.rest)*pull+buzz,mid=V3(S.nock[0],S.nock[1],z);
  S.ends.forEach((e,i)=>{const a=V3(...e),v=mid.clone().sub(a),L=v.length();G.cords[i].position.copy(a).addScaledVector(v,.5);G.cords[i].quaternion.setFromUnitVectors(V3(0,1,0),v.divideScalar(L));G.cords[i].scale.set(1,L,1)});
  G.arrow.visible=slide!==null;if(slide!==null){G.arrow.position.set(0,-slide*.1,z-S.nock[2]+slide*.42);G.arrow.rotation.x=slide*.5}
  G.hand?.position.set(0,-(slide??0)*.1,z-S.nock[2]);return z
 }
 /* From the gun's own numbers: loaded, just shot, or being strung again. */
 let shot=9;
 function state(id){
  const G=GUN[id],loading=Arms.rl>0&&Arms.rw===id,buzz=shot<.35?Math.sin(shot*150)*.012*(1-shot/.35):0;
  if(!loading)return Game.save.mag[id]>0?{pull:1,slide:0,buzz:0}:{pull:0,slide:null,buzz};
  const u=1-Arms.rl/G.rl;
  // The crossbow's string goes back first and the bolt is laid in; on the bow the arrow comes first.
  if(id==='bow')return{pull:clamp((u-.12)/.4),slide:u<.6?null:1-clamp((u-.6)/.25),buzz:0};
  return{pull:clamp((u-.6)/.35),slide:u<.25?null:1-clamp((u-.25)/.28),buzz}
 }
 /* First person: the drawing hand of the hunting bow belongs to the string. */
 function hands(){
  for(const id in SPEC){
   const H=Game.hands[id],sl='#2f5fa8',sk='#d9a07a';disposeTree(H.children[0]);H.clear();
   const G=make(id),g=new GB();
   if(id==='longbow'){
    const h=new GB();h.rod(V3(.2,-.23,.32),V3(.016,.006,.276),.04,sl);h.sph(.016,.006,.276,.035,sk);G.hand=h.mesh(MAT.vc,false);G.hand.frustumCulled=false;G.add(G.hand);
    g.sph(0,-.03,.03,.052,sk);g.rod(V3(-.24,-.34,.24),V3(-.01,-.05,.04),.042,sl)
   }else{g.rod(V3(.1,-.34,.3),V3(.01,-.075,.055),.045,sl);g.sph(.004,-.06,.035,.046,sk);g.rod(V3(-.26,-.36,.16),V3(-.02,-.03,-.22),.042,sl);g.sph(-.004,-.012,-.25,.044,sk)}
   G.add(g.mesh(MAT.vc,false));H.add(G);H.rig=G
  }
 }
 /* Arrows in the air and in the wall. The hit itself has already been decided. */
 const out=[];
 function loose(id,from,to,stick){
  shot=0;const m=(made[id]??=parts(id))('arrow'),b=new T3.Box3().setFromObject(m),c=b.getCenter(V3()),H=new T3.Group();m.position.set(-c.x,-c.y,-b.min.z);H.add(m);m.frustumCulled=false;
  const v=to.clone().sub(from),L=v.length();if(L<.3){disposeTree(H);return}
  H.position.copy(from);W.scene.add(H);H.lookAt(from.clone().sub(v));out.push({H,from:from.clone(),d:v.divideScalar(L),L,u:0,stick,t:stick?14:0});
  if(out.length>24)disposeTree(out.shift().H)
 }
 function tick(dt){
  shot+=dt;
  for(let i=out.length;i--;){
   const a=out[i];
   if(a.u<a.L){a.u=Math.min(a.L,a.u+95*dt);a.H.position.copy(a.from).addScaledVector(a.d,a.u);if(a.u>=a.L&&!a.stick)a.t=0;continue}
   if((a.t-=dt)<=0){disposeTree(a.H);out.splice(i,1)}
  }
 }
 return {SPEC,make,set,state,hands,loose,tick,out,has:id=>id in SPEC,clear(){for(const a of out.splice(0))disposeTree(a.H)}}
})();
