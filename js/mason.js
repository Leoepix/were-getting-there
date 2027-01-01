/* Geometry for hand-designed buildings at real size. Everything is measured in
   metres in a local frame: u along a wall, y up, d out from the wall.
   One material draws every surface. `skin` = [kind, u, v] tells it which. */
'use strict';
const FINISH={plain:0,brick:1,stone:2,slate:3,glass:4,curtain:5,siding:6,rubble:7,panes:8,ribbon:9,glazed:10,sash:11,metal:12,grid:13,seat:14,stand:15,lamp:16};
const Mason=(()=>{
 const T=T3;
 const HEAD=`
varying vec3 vSkin;uniform float uNight;uniform vec3 uSky;
float mh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mbox(vec2 f,vec2 a,vec2 z,vec2 e){vec2 b=smoothstep(a-e,a+e,f)*(1.-smoothstep(z-e,z+e,f));return b.x*b.y;}
float mline(float x,float w,float f){return 1.-smoothstep(w,w+f,min(x,1.-x));}`;
 const PAINT=`
float kind=floor(vSkin.x+.5),mGlow=0.,mLamp=0.,mRough=.88,mSky=0.,mSeed=vSkin.y;vec2 q=vSkin.yz,fw=fwidth(q)+1e-5;
if(kind>13.5){ /* js/stadiums.js: a row of chairs, a whole bank of them from afar, floodlights */
 if(kind<14.5){float f=fract(q.x),n=1.-smoothstep(.15,.5,fw.x);diffuseColor.rgb*=1.-n*.72*mline(f,.05,fw.x);diffuseColor.rgb*=.9+.2*n*mh(floor(q)+3.);mRough=.55;}
 else if(kind<15.5){
  float n=1.-smoothstep(.25,.7,fw.y),r=fract(q.y),con=.64;vec3 c=diffuseColor.rgb*.8,k=vec3(.44,.43,.4);
  vec3 row=mix(k,c,smoothstep(.3,.42,r));row*=1.-.45*(1.-smoothstep(.0,.16,r));
  c=mix(mix(k,c,.66)*.92,row,n);diffuseColor.rgb=mix(c,vec3(.56,.55,.51),1.-smoothstep(.055,.055+fw.x,min(q.x,1.-q.x)*2.));
 }else{vec2 f=fract(q)-.5;float n=1.-smoothstep(.2,.6,max(fw.x,fw.y));diffuseColor.rgb*=mix(.8,1.-.5*smoothstep(.36,.44,length(f)),n);mLamp=1.;}
}else if(kind<.5){diffuseColor.rgb*=.97+.06*mh(floor(q*1.7));}
else if(kind<1.5){
 vec2 s=vec2(.21,.072),g=q/s;float row=floor(g.y);g.x+=mod(row,2.)*.5;vec2 id=floor(g),f=fract(g),e=fw/s;
 float near=1.-smoothstep(.3,1.3,max(e.x,e.y));
 float m=mix(.22,max(mline(f.x,.028,e.x),mline(f.y,.085,e.y)),near);
 diffuseColor.rgb*=mix(1.,.86+.28*mh(id),near)*(.94+.12*mh(floor(q*.45)));
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5+vec3(.2,.185,.165),m*.8);
}else if(kind<2.5){
 vec2 s=vec2(1.25,.6),g=q/s;float row=floor(g.y);g.x+=mod(row,2.)*.5;vec2 id=floor(g),f=fract(g),e=fw/s;
 float near=1.-smoothstep(.15,.6,max(e.x,e.y));
 float m=max(mline(f.x,.012,e.x),mline(f.y,.025,e.y))*near;
 diffuseColor.rgb*=(.93+.13*mh(id)*near+.05*mh(floor(q*.21)))*(1.-.34*m);
}else if(kind<3.5){
 vec2 s=vec2(.3,.21),g=q/s;float row=floor(g.y);g.x+=mod(row,2.)*.5;vec2 id=floor(g),f=fract(g),e=fw/s;
 float near=1.-smoothstep(.25,.9,max(e.x,e.y));
 diffuseColor.rgb*=mix(1.,(.76+.44*mh(id))*(1.-.4*mline(f.y,.05,e.y)*step(f.y,.5)),near);mRough=.7;
}else if(kind<4.5){
 float r=q.x,lit=step(.5,fract(r*7.31+.21));
 diffuseColor.rgb*=.55+.5*fract(r*3.7);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.58,.49),step(.62,fract(r*5.13))*step(.42+.4*fract(r*9.7),q.y)*.75);
 mGlow=lit*uNight;mRough=.12;mSky=.55;
}else if(kind<5.5){
 vec2 s=vec2(1.52,3.9),g=q/s,id=floor(g),f=fract(g),e=fw/s;float tall=clamp(q.y/205.,0.,1.);
 float nx=1.-smoothstep(.2,.8,e.x),ny=1.-smoothstep(.3,.95,e.y);
 float span=mix(.36,.3,tall),band=smoothstep(span+e.y,span,f.y);
 float mull=mline(f.x,.035,e.x)*nx;
 vec3 stone=mix(vec3(.55,.56,.57),vec3(.36,.45,.54),tall),glassy=mix(vec3(.075,.13,.2),vec3(.09,.2,.33),tall)*(.8+.4*mh(id));
 float solid=mix(span*mix(1.,.6,tall),band,ny);
 float strip=diffuseColor.r;                        /* 1 = stone-banded, 0 = all glass */
 solid=max(solid*strip,mull*.6);
 diffuseColor.rgb=mix(glassy,stone,solid);
 mSeed=mh(id+7.);mGlow=(1.-solid)*step(.7,mh(id+floor(q.x/9.)))*uNight*.55;mRough=mix(.14,.6,solid);mSky=(1.-solid)*.6+.12;
}else if(kind<6.5){
 float f=fract(q.y/.18),e=fw.y/.18;diffuseColor.rgb*=1.-.3*mline(f,.05,e)*step(f,.5)*(1.-smoothstep(.3,.9,e));
}else if(kind>7.5&&kind<8.5||kind>10.5&&kind<11.5||kind>12.5){
 /* window walls: one unit across is a bay, one unit up is a floor. The part of
    skin.x past the whole number is how light the frames are. */
 bool sash=kind>10.5&&kind<11.5,deep=kind>12.5;
 vec2 id=floor(q),f=fract(q),e=min(fw,vec2(.5)),a=sash?vec2(.1,.14):deep?vec2(.11,.13):vec2(.22,.25),z=sash?vec2(.9,.87):deep?vec2(.89,.85):vec2(.78,.82);
 float near=1.-smoothstep(.16,.5,max(fw.x,fw.y)),fine=1.-smoothstep(.03,.12,max(fw.x,fw.y)),r=mh(id+vec2(3.,11.)),mean=(z.x-a.x)*(z.y-a.y);
 float hole=mix(mean,mbox(f,a,z,e),near),pane=mix(mean*.86,mbox(f,a+vec2(.035,.03),z-vec2(.035,.03),e),near);
 vec3 wall=diffuseColor.rgb,frame=deep?wall*.62:mix(vec3(.13,.14,.15),vec3(.86,.84,.78),clamp((vSkin.x-kind)+.5,0.,1.));
 vec2 p=(f-a)/(z-a);
 vec3 glass=vec3(.075,.115,.16)*(.7+.7*mix(.5,r,near));
 glass=mix(glass,vec3(.6,.57,.5),near*step(.6,fract(r*5.13))*step(.45+.4*fract(r*9.7),p.y)*(sash?0.:.7));
 float bars=sash?max(mline(fract(p.x*4.),.05,e.x*5.),mline(fract(p.y*5.),.05,e.y*6.)):deep?mline(fract(p.x*2.),.03,e.x*2.5):1.-smoothstep(.02,.02+e.y*1.8,abs(p.y-.52));
 if(sash)glass=mix(glass,vec3(.3,.36,.36),fine*.55*mh(floor(p*vec2(4.,5.))+id*7.));
 pane*=1.-bars*fine*.9;
 wall*=1.+.22*near*mbox(f,vec2(a.x-.05,a.y-.05),vec2(z.x+.05,a.y),e);
 diffuseColor.rgb=mix(wall,mix(frame,glass,hole>0.?clamp(pane/max(hole,.001),0.,1.):0.),hole);
 diffuseColor.rgb*=1.-.35*near*hole*smoothstep(z.y-.1,z.y,f.y);
 mSeed=r;mGlow=pane*mix(.34,step(.66,fract(r*7.31+.21)),near)*uNight*.8;mRough=mix(.88,.18,pane);mSky=pane*.4;
}else if(kind>8.5&&kind<9.5){
 vec2 id=floor(q),f=fract(q);float ny=1.-smoothstep(.2,.6,fw.y),nx=1.-smoothstep(.15,.5,fw.x),r=mh(id+5.);
 float band=mix(.5,smoothstep(.36-fw.y,.36+fw.y,f.y)*(1.-smoothstep(.86-fw.y,.86+fw.y,f.y)),ny);
 float mull=mline(f.x,.03,fw.x)*nx;
 vec3 glass=vec3(.07,.105,.15)*(.75+.6*mix(.5,r,nx*ny));glass=mix(glass,vec3(.5,.48,.43),nx*ny*step(.7,fract(r*5.1))*step(.62,f.y)*.6);
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.16*mull),mix(glass,vec3(.3,.32,.34),mull),band);
 mSeed=r;mGlow=band*(1.-mull)*mix(.4,step(.6,mh(vec2(floor(q.x/4.),id.y))),nx*ny)*uNight*.7;mRough=mix(.85,.16,band);mSky=band*.45;
}else if(kind>9.5&&kind<10.5){
 vec2 id=floor(q),f=fract(q);float ny=1.-smoothstep(.2,.6,fw.y),nx=1.-smoothstep(.15,.5,fw.x),r=mh(id+5.);
 float slab=mix(.2,1.-smoothstep(.2-fw.y,.2+fw.y,f.y),ny),mull=max(mline(f.x,.028,fw.x)*nx,mline(f.y,.012,fw.y)*ny*.7);
 vec3 tint=diffuseColor.rgb*(.72+.5*mix(.5,r,nx*ny));
 diffuseColor.rgb=mix(mix(tint,diffuseColor.rgb*.62+.05,slab),diffuseColor.rgb*.6+vec3(.3),mull*.75);
 mSeed=r;mGlow=(1.-slab)*(1.-mull)*mix(.36,step(.64,mh(vec2(floor(q.x/3.),id.y))),nx*ny)*uNight*.65;mRough=.14;mSky=.5*(1.-mull);
}else if(kind>11.5&&kind<12.5){
 float f=fract(q.x/.32),n=1.-smoothstep(.2,.7,fw.x/.32);diffuseColor.rgb*=1.+n*(.2*smoothstep(.0,.3,f)*(1.-smoothstep(.5,.62,f))-.13);
 diffuseColor.rgb*=.95+.1*mh(vec2(floor(q.x/.96),1.));mRough=.6;
}else{
 vec2 g=q/vec2(.44,.2);float row=floor(g.y);g.x+=mh(vec2(row,3.))*2.;g.x*=.75+.5*mh(vec2(row,9.));vec2 id=floor(g),f=fract(g),e=fw/vec2(.44,.2);
 float near=1.-smoothstep(.25,.9,max(e.x,e.y));
 diffuseColor.rgb*=mix(1.,.72+.5*mh(id),near);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.4,.36),.7*near*max(mline(f.x,.03,e.x),mline(f.y,.07,e.y)));
}`;
 let mat;
 function material(){
  if(mat)return mat;
  mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0});mat.defines.TALLFOG='';
  mat.onBeforeCompile=s=>{
   s.uniforms.uNight=U.night;s.uniforms.uSky=U.sky;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 skin;varying vec3 vSkin;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=skin;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>'+HEAD)
    .replace('#include <color_fragment>','#include <color_fragment>'+PAINT)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mRough;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{vec3 V=normalize(vViewPosition);float fr=pow(1.-clamp(abs(dot(normal,V)),0.,1.),3.);
totalEmissiveRadiance+=vec3(1.,.97,.9)*mLamp*(.12+2.4*uNight)*diffuseColor.rgb+uSky*mSky*(.16+.75*fr)*(1.-.88*uNight)+mix(vec3(1.,.5,.2),vec3(1.,.68,.36),fract(mSeed*17.3))*mGlow*(.38+.3*fract(mSeed*29.7));}`);
  };
  return mat;
 }
 class Builder{
  constructor(lod=0){this.lod=lod;this.p=[];this.n=[];this.c=[];this.s=[];this.i=[];this.world()}
  world(){return this.frame(0,0,1,0,0,1)}
  /* o = origin, (ux,uz) = direction of u, (nx,nz) = direction of d */
  frame(ox,oz,ux,uz,nx,nz){this.f=[ox,oz,ux,uz,nx,nz];return this}
  at(u,d){const f=this.f;return [f[0]+u*f[2]+d*f[4],f[1]+u*f[3]+d*f[5]]}
  /* points [u,y,d] in order round the face; n = the side that should be seen */
  poly(pts,n,col,kind=0,uv){
   const f=this.f,k=this.p.length/3;col=C(col);
   const w=pts.map(([u,y,d])=>[f[0]+u*f[2]+d*f[4],y,f[1]+u*f[3]+d*f[5]]);
   const nx=n[0]*f[2]+n[2]*f[4],nz=n[0]*f[3]+n[2]*f[5],l=Math.hypot(nx,n[1],nz)||1;
   for(let i=0;i<w.length;i++){
    this.p.push(...w[i]);this.n.push(nx/l,n[1]/l,nz/l);this.c.push(col.r,col.g,col.b);
    const a=pts[i],t=uv?uv[i]:Math.abs(n[1])>.8?[a[0],a[2]]:Math.abs(n[0])>Math.abs(n[2])?[a[2],a[1]]:[a[0],a[1]];
    this.s.push(kind,t[0],t[1]);
   }
   for(let i=2;i<w.length;i++){
    const [a,b,c]=[w[0],w[i-1],w[i]],e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],g=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const dot=(e[1]*g[2]-e[2]*g[1])*nx+(e[2]*g[0]-e[0]*g[2])*n[1]+(e[0]*g[1]-e[1]*g[0])*nz;
    dot>=0?this.i.push(k,k+i-1,k+i):this.i.push(k,k+i,k+i-1)
   }
  }
  face(u0,u1,y0,y1,d,col,kind,uv){this.poly([[u0,y0,d],[u1,y0,d],[u1,y1,d],[u0,y1,d]],[0,0,1],col,kind,uv)}
  /* box; skip lists faces to leave out: b(ack) f(ront) l r t u(nder) */
  box(u0,u1,y0,y1,d0,d1,col,kind=0,skip='b'){
   const has=c=>!skip.includes(c),v=(u,y,d)=>[u,y,d];
   if(has('f'))this.poly([v(u0,y0,d1),v(u1,y0,d1),v(u1,y1,d1),v(u0,y1,d1)],[0,0,1],col,kind);
   if(has('b'))this.poly([v(u0,y0,d0),v(u1,y0,d0),v(u1,y1,d0),v(u0,y1,d0)],[0,0,-1],col,kind);
   if(has('l'))this.poly([v(u0,y0,d0),v(u0,y0,d1),v(u0,y1,d1),v(u0,y1,d0)],[-1,0,0],col,kind);
   if(has('r'))this.poly([v(u1,y0,d0),v(u1,y0,d1),v(u1,y1,d1),v(u1,y1,d0)],[1,0,0],col,kind);
   if(has('t'))this.poly([v(u0,y1,d0),v(u1,y1,d0),v(u1,y1,d1),v(u0,y1,d1)],[0,1,0],col,kind);
   if(has('u'))this.poly([v(u0,y0,d0),v(u1,y0,d0),v(u1,y0,d1),v(u0,y0,d1)],[0,-1,0],col,kind)
  }
  /* flat wall with rectangular openings [u0,u1,y0,y1] */
  wall(u0,u1,y0,y1,holes,col,kind=1,d=0){
   const ys=[...new Set([y0,y1,...holes.flatMap(h=>[h[2],h[3]])])].filter(y=>y>=y0&&y<=y1).sort((a,b)=>a-b);
   for(let i=1;i<ys.length;i++){
    const a=ys[i-1],b=ys[i];if(b-a<1e-4)continue;
    let u=u0;
    for(const h of holes.filter(h=>h[2]<b-1e-4&&h[3]>a+1e-4).sort((p,q)=>p[0]-q[0])){
     if(h[0]>u+1e-4)this.face(u,h[0],a,b,d,col,kind);u=Math.max(u,h[1])
    }
    if(u<u1-1e-4)this.face(u,u1,a,b,d,col,kind)
   }
  }
  /* n-sided solid of revolution about (u,d); prof = [[radius,y],...] going up */
  turn(u,d,prof,n,col,kind=0,o={}){
   const ph=o.phase??Math.PI/n,su=o.su??1,sd=o.sd??1,from=o.from??0,to=o.to??n;
   for(let j=1;j<prof.length;j++){
    const [r,y]=prof[j-1],[s,z]=prof[j];if(r<=0&&s<=0)continue;
    for(let i=from;i<to;i++){
     const a=ph+i*TAU/n,b=a+TAU/n,m=(a+b)/2,k=(r-s)*Math.cos(Math.PI/n);
     const P=(q,h,t)=>[u+Math.cos(t)*q*su,h,d+Math.sin(t)*q*sd],n1=[Math.cos(m)*(z-y),k,Math.sin(m)*(z-y)];
     if(Math.abs(z-y)<1e-5&&Math.abs(k)<1e-5)continue;
     const w=2*Math.sin(Math.PI/n),pts=[P(r,y,a),P(r,y,b)],uv=[[i*w*r,y],[(i+1)*w*r,y]];
     if(s>1e-4){pts.push(P(s,z,b),P(s,z,a));uv.push([(i+1)*w*r,z],[i*w*r,z])}else{pts.push(P(0,z,a));uv.push([(i+.5)*w*r,z])}
     if(r<=1e-4){pts.splice(0,1);uv.splice(0,1)}
     this.poly(pts,n1,col,kind,Math.abs(z-y)<.02?undefined:uv)
    }
   }
  }
  /* rectangle that shrinks as it rises: prof = [[inset,y],...] */
  hip(u0,u1,d0,d1,prof,col,kind=3,cap){
   for(let j=1;j<prof.length;j++){
    const [a,y]=prof[j-1],[b,z]=prof[j],h=z-y,t=b-a;
    const r=(i,y)=>[[u0+i,y,d0+i],[u1-i,y,d0+i],[u1-i,y,d1-i],[u0+i,y,d1-i]],p=r(a,y),q=r(b,z);
    [[0,t,-h],[h,t,0],[0,t,h],[-h,t,0]].forEach((n,i)=>{const k=(i+1)%4;this.poly([p[i],p[k],q[k],q[i]],n,col,kind)})
   }
   const [i,y]=prof[prof.length-1];
   this.poly([[u0+i,y,d0+i],[u1-i,y,d0+i],[u1-i,y,d1-i],[u0+i,y,d1-i]],[0,1,0],cap??col,0)
  }
  bar(a,b,r,col){ /* thin square rod between two points */
   const v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],up=Math.abs(v[1])>Math.hypot(v[0],v[2])?[1,0,0]:[0,1,0];
   const x=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],un=p=>{const l=Math.hypot(...p);return p.map(e=>e/l)};
   const s=un(x(v,up)),t=un(x(s,v)),c=(p,i,j)=>p.map((e,k)=>e+(s[k]*i+t[k]*j)*r);
   for(const [i,j,k,l] of [[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]])
    this.poly([c(a,i,j),c(a,k,l),c(b,k,l),c(b,i,j)],s.map((e,m)=>e*(i+k)/2+t[m]*(j+l)/2),col)
  }
  geometry(){
   const g=new T.BufferGeometry(),a=(k,v)=>g.setAttribute(k,new T.Float32BufferAttribute(v,3));
   a('position',this.p);a('normal',this.n);a('color',this.c);a('skin',this.s);g.setIndex(this.i);return g
  }
  /* same as mesh(), spread over several frames for big buildings */
  *slowMesh(name){
   const g=new T.BufferGeometry();
   for(const [k,v] of [['position',this.p],['normal',this.n],['color',this.c],['skin',this.s]]){
    const n=v.length,out=new Float32Array(n);for(let i=0;i<n;i+=60000){for(let j=i,e=Math.min(n,i+60000);j<e;j++)out[j]=v[j];if(n>60000)yield}
    g.setAttribute(k,new T.BufferAttribute(out,3))
   }
   g.setIndex(new T.BufferAttribute(Uint32Array.from(this.i),1));yield;g.computeBoundingSphere();
   const m=new T.Mesh(g,material());m.name=name;m.castShadow=m.receiveShadow=true;return m
  }
  mesh(name){const m=new T.Mesh(this.geometry(),material());m.name=name;m.castShadow=m.receiveShadow=true;return m}
 }
 return {Builder,material};
})();
