/* m3.js — original procedural F80 M3, built from the supplied four-view reference.
   No reference photography is bundled. Coordinates are metres, nose points -Z. */
'use strict';
const F80 = (() => {
  const id = 'bmw_m3_f80', metal = '#aeb6bf';
  const detail = (quality = 0, parts = false) => {
    const lod=quality===1,hero=quality===0;
    const slots13=()=>Array.from({length: 13}, () => new GB());
    let a=slots13();
    const box = (s,x,y,z,w,h,d,o) => a[s].box(x,y,z,w,h,d,'#fff',o);
    const rod = (s,p,q,r) => a[s].rod(V3(...p),V3(...q),r,'#fff');
    // Panel sections with smoothed near-model normals.
    const face = (s, points, toward) => {
      let p = points.map(v=>V3(...v)), n = V3().subVectors(p[1],p[0]).cross(V3().subVectors(p[2],p[0]));
      if(n.lengthSq()<1e-10) return;
      if(n.dot(V3(...toward))<0){p.reverse();n.negate();}
      n.normalize(); const g=a[s], k=g.p.length/3;
      p.forEach(v=>{g.p.push(...v.toArray());g.n.push(...n.toArray());});
      for(let i=1;i<p.length-1;i++)g.i.push(k,k+i,k+i+1);
    };
    const sideFace=(s,k,pts)=>face(s,pts.map(([x,y,z])=>[k*x,y,z]),[k,0,0]);
    const endFace=(s,z,pts)=>face(s,pts.map(([x,y])=>[x,y,z]),[0,0,Math.sign(z)]);
    // Body sections: z, shoulder half-width, shoulder height, hood/deck height, sill width.
    const sections=[[-2.34,.73,.58,.67,.69],[-2.18,.85,.70,.79,.80],[-1.82,.91,.78,.88,.86],[-1.40,.93,.81,.91,.88],[-.98,.91,.81,.90,.86],[-.62,.89,.83,.92,.86],[0,.88,.82,.88,.85],[.65,.88,.81,.86,.85],[1.18,.93,.80,.85,.88],[1.45,.94,.80,.85,.89],[1.83,.91,.77,.84,.85],[2.18,.85,.73,.82,.80],[2.34,.76,.61,.72,.70]];
    const at=z=>{let i=sections.findIndex(r=>r[0]>=z);if(i<=0)return sections[Math.max(0,i)].slice();let p=sections[i-1],q=sections[i],t=(z-p[0])/(q[0]-p[0]);return p.map((v,j)=>lerp(v,q[j],t));};
    const axles=[-1.38,1.43], wheelR=.345, arch=.405;
    const zs=[...sections.map(r=>r[0])];
    if(!lod)for(let i=1;i<sections.length;i++){const steps=hero?5:2;for(let j=1;j<steps;j++)zs.push(lerp(sections[i-1][0],sections[i][0],j/steps));}
    const archSteps=lod?8:hero?32:16;
    for(const z of axles)for(let j=0;j<=archSteps;j++)zs.push(z+arch*Math.cos(Math.PI*j/archSteps));
    const rows=[...new Set(zs.map(z=>+z.toFixed(5)))].sort((x,y)=>x-y).map(at);
    const low=z=>{let y=.18; for(const w of axles){let d=Math.abs(z-w);if(d<arch)y=Math.max(y,.35+Math.sqrt(arch*arch-d*d));}return y;};
    for(let i=1;i<rows.length;i++){
      const [za,wa,ha,ta,ba]=rows[i-1],[zb,wb,hb,tb,bb]=rows[i];
      for(const k of [-1,1]){
        const ya=low(za),yb=low(zb);
        // Shoulder-to-arch skins leave genuine open wheel wells.
        sideFace(0,k,[[wa,ha,za],[wb,hb,zb],[bb,yb,zb],[ba,ya,za]]);
        sideFace(0,k,[[wa,ha,za],[wa*.77,ta,za],[wb*.77,tb,zb],[wb,hb,zb]]);
        if(ya<.23&&yb<.23)sideFace(0,k,[[ba+.015,.22,za],[bb+.015,.22,zb],[bb+.01,.145,zb],[ba+.01,.145,za]]);
        // Inset wheel-well return.
        sideFace(5,k,[[ba,ya,za],[bb,yb,zb],[bb-.13,yb,zb],[ba-.13,ya,za]]);
      }
      const crown=lod?0:.024,steps=lod?1:hero?8:4;
      for(let j=0;j<steps;j++){const a=-1+2*j/steps,b=-1+2*(j+1)/steps;face(0,[[wa*.77*a,ta+crown*(1-a*a),za],[wa*.77*b,ta+crown*(1-b*b),za],[wb*.77*b,tb+crown*(1-b*b),zb],[wb*.77*a,tb+crown*(1-a*a),zb]],[0,1,0]);}
    }
    box(5,0,.24,0,1.23,.15,4.25);
    // Shaped nose and raised trunk, with black lower bumper/diffuser.
    for(const z of [-2.34,2.34]){const r=at(z);endFace(0,z,[[-r[1],r[2]],[-r[1]*.77,r[3]],[r[1]*.77,r[3]],[r[1],r[2]],[r[4],.23],[-r[4],.23]]);
      endFace(5,z*1.001,[[-.69,.23],[.69,.23],[.65,.15],[-.65,.15]]);}
    // Greenhouse silhouette: sloping windshield, carbon roof and rear glass.
    const cab=[[-.94,.75,.90],[-.56,.67,1.21],[-.23,.61,1.40],[.34,.61,1.42],[.70,.64,1.35],[1.06,.71,1.16],[1.38,.76,.85]];
    for(let i=1;i<cab.length;i++){
      let [za,wa,ya]=cab[i-1],[zb,wb,yb]=cab[i];
      face(i<=2||i>=5?1:5,[[-wa,ya,za],[wa,ya,za],[wb,yb,zb],[-wb,yb,zb]],[0,1,0]);
      for(let k of [-1,1]){
        sideFace(1,k,[[wa,ya,za],[wb,yb,zb],[.875,.835,zb],[.875,.835,za]]);
        rod(5,[k*wa,ya+.006,za],[k*wb,yb+.006,zb],.016);
        rod(7,[k*.879,.842,za],[k*.879,.842,zb],.009);
      }
    }
    for(const k of [-1,1]){
      for(const z of [-.56,.10,.76,1.34]){
        const r=cab.reduce((p,q)=>Math.abs(q[0]-z)<Math.abs(p[0]-z)?q:p);
        rod(5,[k*r[1],r[2],r[0]],[k*.88,.84,z],z===.10?.037:.022);
      }
      // Four-door shut lines, shoulder character line, side gill, and mirrors.
      for(const z of [-.61,.13,1.0]){const y=low(z);if(y<.65)rod(5,[k*.886,.81,z],[k*.865,Math.max(.27,y+.02),z+.025],.006);}
      for(const z of [-.02,.68])box(3,k*.892,.73,z,.025,.045,.18);
      box(5,k*.92,.63,-.91,.025,.075,.19);box(3,k*.933,.64,-.91,.018,.025,.16);
      rod(5,[k*.82,.91,-.64],[k*1.00,.92,-.64],.026);
      box(0,k*1.025,.94,-.65,.18,.09,.17,{ry:k*.12});box(3,k*1.025,.94,-.557,.145,.066,.015);
    }
    // Two signature kidney grilles, vertical slats and white twin light elements.
    for(const k of [-1,1]){
      let x=k*.164;
      endFace(3,-2.346,[[x-.153,.69],[x+.153,.69],[x+.158,.48],[x+.11,.455],[x-.11,.455],[x-.158,.49]]);
      endFace(5,-2.351,[[x-.135,.675],[x+.135,.675],[x+.14,.49],[x+.10,.47],[x-.10,.47],[x-.14,.50]]);
      for(let i=-3;i<=3;i++)box(3,x+i*.036,.576,-2.36,.009,.185,.012);
      endFace(1,-2.351,[[k*.34,.70],[k*.69,.69],[k*.77,.61],[k*.64,.50],[k*.36,.53]]);
      for(const dx of [.43,.59]){const cx=k*dx;for(let j=0;j<8;j++){let t=j*Math.PI/4,u=(j+1)*Math.PI/4;rod(6,[cx+.052*Math.cos(t),.61+.051*Math.sin(t),-2.360],[cx+.052*Math.cos(u),.61+.051*Math.sin(u),-2.360],.009);}}
      endFace(5,-2.352,[[k*.43,.43],[k*.73,.44],[k*.66,.25],[k*.45,.26]]);
      endFace(2,2.345,[[k*.39,.72],[k*.76,.73],[k*.79,.59],[k*.65,.55],[k*.39,.58]]);
      box(2,k*.57,.32,2.345,.24,.047,.025);
      for(let j=0;j<2;j++){const xx=k*(.43+j*.13);a[3].add('cyl',xx,.21,2.36,.055,.10,.055,'#fff',{rx:Math.PI/2});a[5].add('cyl',xx,.21,2.416,.039,.008,.039,'#fff',{rx:Math.PI/2});}
    }
    endFace(5,-2.353,[[-.37,.43],[.37,.43],[.40,.27],[.32,.23],[-.32,.23],[-.40,.27]]);
    for(let j=-5;j<=5;j++)box(3,j*.055,.335,-2.36,.007,.14,.01);
    box(5,0,.80,2.28,1.32,.035,.10);box(4,0,.53,2.351,.36,.115,.013);
    box(5,0,.145,2.27,1.26,.08,.20);
    box(5,0,1.435,.63,.075,.055,.15);
    // Wheels with sunk dark centres, silver split spokes and brake hubs.
    const body=a,wheels=[];
    for(const k of [-1,1])for(const z of axles){
      a=slots13();
      const x=k*.865, edge=k*1.013;
      wheels.push({x,y:wheelR,z,front:z<0,a});
      if(!hero)a[5].add(lod?'cyl':'cyl24',x,wheelR,z,wheelR,.28,wheelR,'#fff',{rz:Math.PI/2});
      else{
        const g=a[5],profile=[[-.14,.79],[-.141,.89],[-.12,.975],[-.065,1],[.065,1],[.12,.975],[.141,.89],[.14,.79],[-.14,.79]];
        for(let j=1;j<profile.length;j++){
          const [a,r]=profile[j-1],[b,s]=profile[j],dx=b-a,dr=(s-r)*wheelR,N=Math.hypot(dx,dr);
          for(let i=0;i<64;i++){const off=g.p.length/3;for(const [u,v,t] of [[a,r,i],[a,r,i+1],[b,s,i+1],[b,s,i]]){const C=Math.cos(t*TAU/64),S=Math.sin(t*TAU/64);g.p.push(x+u,wheelR+v*wheelR*C,z+v*wheelR*S);g.n.push(-dr/N,dx*C/N,dx*S/N);}g.i.push(off,off+1,off+2,off,off+2,off+3);}
        }
      }
      a[3].add('cyl24',edge,wheelR,z,.275,.018,.275,'#fff',{rz:Math.PI/2});
      a[5].add('cyl24',edge+k*.012,wheelR,z,.245,.019,.245,'#fff',{rz:Math.PI/2});
      a[3].add('torusT',edge+k*.029,wheelR,z,.263,.263,.263,'#fff',{ry:Math.PI/2});
      a[7].add('cyl',edge+k*.025,wheelR,z,.10,.045,.10,'#fff',{rz:Math.PI/2});
      for(let j=0;j<(lod?5:10);j++){
        const t=j*TAU/(lod?5:10), tx=edge+k*.032;
        for(const v of lod?[0]:[-.105,.105])rod(3,[tx,wheelR+.073*Math.cos(t),z+.073*Math.sin(t)],[tx,wheelR+.242*Math.cos(t+v),z+.242*Math.sin(t+v)],lod?.021:.011);
      }
      a[1].add('cyl',edge+k*.053,wheelR,z,.047,.014,.047,'#fff',{rz:Math.PI/2});
    }
    // Convert authored geometry to the same slot-based format used for all game cars.
    function pack(sets){
      const p=[],n=[],indices=[],slots=[];
      for(const a of sets)for(let s=0;s<a.length;s++){const g=a[s],off=p.length/3;p.push(...g.p);n.push(...g.n);for(const i of g.i)indices.push(i+off);for(let i=0;i<g.p.length/3;i++)slots.push(s);}
      if(p.length/3>=65536)throw Error('F80 mesh exceeds 16-bit vertex limit');
      return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(indices),s:new Uint8Array(slots),nv:p.length/3};
    }
    function soften(m){
      if(lod)return m;
      const map=new Map(),norm=m.n.slice();
      for(let i=0;i<m.nv;i++)if(m.s[i]===0||m.s[i]===1){const k=m.s[i]+':'+Array.from(m.p.slice(i*3,i*3+3),x=>Math.round(x*10000)).join(',');if(!map.has(k))map.set(k,[]);map.get(k).push(i);}
      for(const a of map.values())if(a.length>1)for(const j of a){const t=j*3;let x=0,y=0,z=0;for(const i of a){const o=i*3;if(norm[t]*norm[o]+norm[t+1]*norm[o+1]+norm[t+2]*norm[o+2]<.82)continue;x+=norm[o];y+=norm[o+1];z+=norm[o+2];}const l=Math.hypot(x,y,z);if(l){m.n[t]=x/l;m.n[t+1]=y/l;m.n[t+2]=z/l;}}
      return m;
    }
    if(parts)return {body:soften(pack([body])),wheels:wheels.map(({a,...w})=>({...w,m:pack([a])}))};
    return soften(pack([body,...wheels.map(w=>w.a)]));
  }
  let driveParts;
  function drivingMesh(col){
    if(!driveParts){
      const p=detail(0,true);
      driveParts={body:fuse([{m:p.body,col:carCol}]),wheels:p.wheels.map(w=>({...w,g:fuse([{m:w.m,col:carCol,at:[-w.x,-w.y,-w.z]}])}))};
    }
    const group=new T3.Group(),body=new T3.InstancedMesh(driveParts.body,MAT.car,1);
    group.userData.pipes=[-.56,-.43,.43,.56].map(x=>[x,.21,2.42]);
    body.setMatrixAt(0,new T3.Matrix4());body.setColorAt(0,C(col||'#c8ccd0'));body.castShadow=true;group.add(body);
    group.userData.roadWheels=driveParts.wheels.map(w=>{
      const pivot=new T3.Group(),spin=new T3.Group(),m=new T3.Mesh(w.g,MAT.car);
      m.castShadow=true;spin.add(m);pivot.add(spin);group.add(pivot);
      pivot.position.set(w.x,w.y,w.z);
      return {front:w.front,pivot,spin};
    });
    return group;
  }
  function install(){
    for(let l=0;l<2;l++){const m=detail(l?1:2);KIT.m['car_'+id+(l?'1':'')]=m;(CGEO[id]||(CGEO[id]=[])).push(fuse([{m,col:carCol}]));}
  }
  function interior(col){
    const g=new GB(), root=new T3.Group(), dark='#181b20', leather='#292b2e', trim=metal, seam='#3e4247';
    // Coordinates are relative to the driver's eyes (not the car centre).
    g.box(.38,-.40,-.91,1.65,.27,.52,dark);
    g.box(.38,-.255,-1.13,1.66,.075,.48,leather);
    g.box(.38,-.34,-.65,1.56,.048,.035,trim);
    g.box(.38,-.57,-.80,1.52,.26,.20,dark);
    g.box(.55,-.70,-.24,.31,.25,.95,leather);
    g.box(.55,-.55,-.14,.29,.047,.75,trim);
    g.box(.55,-.505,-.33,.16,.025,.21,dark);
    g.box(.55,-.43,-.35,.075,.14,.10,dark,{rx:-.20});
    g.add('cyl',.54,-.52,-.045,.065,.035,.065,trim);
    for(let i=0;i<2;i++){let x=.48+i*.22;g.box(x,-.365,-.638,.19,.096,.024,dark);for(let j=0;j<4;j++)g.box(x,-.398+j*.02,-.621,.175,.008,.012,trim);}
    g.box(.59,-.465,-.645,.38,.09,.029,dark);
    for(let j=0;j<7;j++)g.box(.45+j*.047,-.47,-.624,.025,.014,.01,'#aeb6bf');
    g.box(.59,-.19,-.88,.32,.17,.055,dark,{rx:-.16});
    g.box(.59,-.19,-.844,.287,.132,.012,'#172331',{glow:.15});
    // Hood and full cabin structure, allowing left/right free look.
    g.box(.38,-.49,-1.75,1.60,.078,1.19,col||'#c8ccd0',{rx:-.035});
    g.box(.38,.27,.20,1.32,.045,1.34,dark);
    for(const k of [-1,1]){
      const x=.38+k*.86;
      g.rod(V3(x,-.35,-1.06),V3(.38+k*.65,.26,-.42),.045,dark);
      g.rod(V3(.38+k*.65,.26,-.42),V3(.38+k*.64,.26,.74),.033,dark);
      g.box(x,-.53,.02,.075,.31,1.48,leather);
      g.box(x,-.35,.02,.065,.04,1.45,trim);
      g.box(x-k*.045,-.43,.12,.035,.045,.19,trim);
      g.rod(V3(.38+k*.67,.26,.72),V3(x,-.33,1.02),.04,dark);
    }
    for(const x of [0,.76]){
      g.box(x,-.77,.36,.48,.13,.54,leather);g.box(x,-.45,.62,.48,.66,.13,leather,{rx:-.12});
      g.box(x,-.07,.67,.27,.20,.12,leather);
      for(const k of [-1,1]){g.box(x+k*.20,-.69,.36,.09,.16,.53,seam);g.box(x+k*.20,-.45,.55,.09,.55,.12,seam);}
    }
    g.box(.38,-.70,1.14,1.4,.15,.52,leather);
    g.box(.38,-.37,1.37,1.38,.50,.12,leather);
    g.box(.38,.12,-.70,.22,.085,.03,dark);g.box(.38,.12,-.679,.19,.058,.009,'#7e909e');
    g.box(-.57,-.12,-.63,.19,.09,.028,dark);g.box(-.57,-.12,-.609,.15,.065,.01,'#7e909e');
    g.box(1.33,-.12,-.63,.19,.09,.028,dark);g.box(1.33,-.12,-.609,.15,.065,.01,'#7e909e');
    const cluster=new GB();cluster.box(0,-.28,-.69,.43,.22,.09,dark);
    for(const x of [-.106,.106]){
      cluster.add('cyl24',x,-.28,-.632,.085,.013,.085,trim,{rx:Math.PI/2});
      cluster.add('cyl24',x,-.28,-.620,.078,.013,.078,'#111317',{rx:Math.PI/2});
      for(let j=0;j<=10;j++){let a=(-225+j*27)*Math.PI/180;cluster.rod(V3(x+.064*Math.cos(a),-.28+.064*Math.sin(a),-.61),V3(x+.074*Math.cos(a),-.28+.074*Math.sin(a),-.61),.002,'#eaf0ef',{glow:.6});}
    }
    root.add(g.mesh(MAT.vc,false),cluster.mesh(MAT.vc,false));
    const wheel=new T3.Group(), w=new GB();
    w.add('torus',0,0,0,.172,.172,.13,dark);w.box(0,0,0,.15,.09,.05,leather);
    for(let i=0;i<3;i++){const t=(i*120+30)*Math.PI/180;w.rod(V3(0,0,0),V3(.151*Math.cos(t),.151*Math.sin(t),0),.025,trim);}
    wheel.add(w.mesh(MAT.vc,false));wheel.position.set(0,-.38,-.45);wheel.rotation.x=-.30;root.add(wheel);
    const needles=[];
    for(const x of [-.106,.106]){let n=new T3.Group(), b=new GB();b.rod(V3(),V3(.064,0,0),.004,'#f34b28',{glow:1});n.add(b.mesh(MAT.vc,false));n.position.set(x,-.28,-.601);root.add(n);needles.push(n);}
    root.userData.f80={wheel,needles};
    return root;
  }
  return {id,detail,install,interior,drivingMesh};
})();
MOTORS[F80.id]={n:'BMW M3 (F80)',s:'M3',k:F80.id,t:'l',price:12800,acc:16,max:36,brk:25,turn:1.72,r:1.03,eye:1.14,L:2.34,slip:.39,tough:1.25,cols:['#c8ccd0','#24272b','#557c9e','#f0eee8'],say:'Carbon roof, four doors, and the long way home.'};
K2M[F80.id]=F80.id;
// Five display bays exist per showroom; replace the duplicated SUV slot here only.
const f80Dealer=DEALERS.find(d=>d.id==='mainline');
if(f80Dealer) f80Dealer.stock=f80Dealer.stock.map(k=>k==='stoga'?F80.id:k);
{
  const base=buildKit;buildKit=function(){base();F80.install();};
  const cab=cockpit;cockpit=function(t,col,M){return M&&M.k===F80.id?F80.interior(col):cab(t,col,M);};
  const on=Drive.on;Drive.on=function(type,x,z,h,o){
    on.call(this,type,x,z,h,o);
    const v=Game.veh;if(!v||v.mot!==F80.id)return;
    const old=v.m,parent=old.parent,mesh=F80.drivingMesh(v.col);
    mesh.position.copy(old.position);mesh.rotation.copy(old.rotation);disposeTree(old);
    parent.add(mesh);v.m=mesh;
  };
  const upd=Drive.update;Drive.update=function(dt){
    upd.call(this,dt);
    const v=Game.veh, f=v&&v.c.userData.f80;if(!f)return;
    f.wheel.rotation.z=-(v.st||0)*.98;
    f.needles[0].rotation.z=-2.35+clamp(Math.abs(v.v)/v.K.max)*4.7;
    f.needles[1].rotation.z=-2.35+clamp(v.rd?v.rd.rpm/v.rd.p.red:.11+Math.abs(v.v)/v.K.max*.66+(Inp.k.has('w')?.18:0))*4.7;
  };
}

