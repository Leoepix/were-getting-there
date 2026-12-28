/* real-fleet.js — original procedural PS2-style Philadelphia vehicles. Nose -Z.
   All prices and performance limits are gameplay tuning, not official specs. */
'use strict';
const RealFleet = (() => {
  const D={
    altima18:{name:'Nissan Altima (2018)',short:'Altima',kind:'sedan',L:2.43,w:.91,hood:.86,roof:1.47,axle:1.39,radius:.33,price:1250,max:29,acc:9,brk:18,turn:1.57,mass:1470,torque:244,red:6200,drive:'FWD',grip:.96,cols:['#b8bdc0','#24272a','#e4e4df','#344b67','#852831']},
    charger20:{name:'Dodge Charger R/T Scat Pack',short:'Charger Scat Pack',kind:'charger',L:2.54,w:.99,hood:.92,roof:1.48,axle:1.53,radius:.365,price:7800,max:38,acc:16,brk:23,turn:1.48,mass:1990,torque:644,red:6400,drive:'RWD',grip:1.03,cols:['#25292b','#775093','#a92128','#504e42','#e5e5df']},
    challenger20:{name:'Dodge Challenger R/T Scat Pack',short:'Challenger Scat Pack',kind:'challenger',L:2.52,w:.98,hood:.95,roof:1.44,axle:1.47,radius:.365,price:8200,max:38,acc:16,brk:23,turn:1.43,mass:1930,torque:644,red:6400,drive:'RWD',grip:1.02,cols:['#26272b','#cb571e','#806095','#61734b','#d6d7d3']},
    trackhawk:{name:'Jeep Grand Cherokee Trackhawk',short:'Trackhawk',kind:'suv',L:2.42,w:.98,hood:1.12,roof:1.77,axle:1.46,radius:.385,price:14500,max:39,acc:18,brk:24,turn:1.40,mass:2430,torque:875,red:6200,drive:'AWD',grip:1.12,cols:['#232529','#e3e4e0','#767b80','#7d262e']},
    corvette_c8:{name:'Chevrolet Corvette C8 Stingray',short:'Corvette C8',kind:'c8',L:2.32,w:.99,hood:.70,roof:1.23,axle:1.37,radius:.34,price:23500,max:43,acc:20,brk:28,turn:1.90,mass:1530,torque:637,red:6500,drive:'RWD',grip:1.19,cols:['#b81722','#f0c02c','#22252a','#235a9e','#e6e7e4']},
    slingshot:{name:'Polaris Slingshot R',short:'Slingshot',kind:'trike',L:1.90,w:.99,hood:.70,roof:1.10,axle:1.33,radius:.32,price:5100,max:33,acc:15,brk:22,turn:1.82,mass:745,torque:195,red:8500,drive:'RWD',grip:1.02,cols:['#d92821','#31363d','#e6e5df','#e8b423']},
    raptor700:{name:'Yamaha Raptor 700R',short:'Raptor ATV',kind:'atv',L:1.0,w:.61,hood:.68,roof:1.04,axle:.64,radius:.28,price:1900,max:23,acc:13,brk:20,turn:2.1,mass:190,torque:56,red:7800,drive:'RWD',grip:1.1,cols:['#195bd5','#e6e6e2','#2a2a2c']},
    trx450:{name:'Honda TRX450R',short:'TRX ATV',kind:'atv',L:.95,w:.60,hood:.65,roof:1.05,axle:.64,radius:.27,price:1600,max:22,acc:12,brk:20,turn:2.15,mass:181,torque:42,red:9200,drive:'RWD',grip:1.08,cols:['#c21d25','#e7e6e0','#27292b']},
    crf450:{name:'Honda CRF450R',short:'CRF dirt bike',kind:'dirt',L:1.10,w:.34,axle:.74,radius:.34,price:1500,max:27,acc:14,brk:20,turn:2.15,cols:['#cf1925','#e8e9e4']},
    yz450:{name:'Yamaha YZ450F',short:'YZ dirt bike',kind:'dirt',L:1.09,w:.34,axle:.74,radius:.34,price:1600,max:28,acc:14,brk:20,turn:2.18,cols:['#1856bf','#e5e7e5']},
    horse:{name:'Riding horse',short:'Horse',kind:'horse',L:1.24,w:.4,price:0,max:11,acc:4,brk:9,turn:1.35,cols:['#805033','#51352b','#a48a6e']}
  };
  const newSlots=()=>Array.from({length:13},()=>new GB());
  function pack(sets){
    const p=[],n=[],i=[],s=[];
    for(const a of sets)for(let k=0;k<a.length;k++){const g=a[k],off=p.length/3;p.push(...g.p);n.push(...g.n);for(const j of g.i)i.push(j+off);for(let j=0;j<g.p.length/3;j++)s.push(k);}
    if(p.length/3>=65536)throw Error('Fleet model vertex limit');
    return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(i),s:new Uint8Array(s),nv:p.length/3};
  }
  function detail(id,lod=0){
    const d=D[id],{L,w,kind,axle,radius:r}=d,body=newSlots(),wheels=[],legs=[];
    let a=body;
    const box=(s,x,y,z,W,H,Z,o)=>a[s].box(x,y,z,W,H,Z,'#fff',o);
    const ell=(s,x,y,z,W,H,Z,o)=>a[s].add(lod?'ico0':'sph',x,y,z,W,H,Z,'#fff',o);
    const rod=(s,p,q,R)=>a[s].rod(V3(...p),V3(...q),R,'#fff');
    function face(s,p,dir){let v=p.map(x=>V3(...x)),n=V3().subVectors(v[1],v[0]).cross(V3().subVectors(v[2],v[0]));if(n.lengthSq()<1e-12)return;if(n.dot(V3(...dir))<0){v.reverse();n.negate();}n.normalize();const g=a[s],o=g.p.length/3;for(const x of v){g.p.push(...x.toArray());g.n.push(...n.toArray());}for(let j=1;j<v.length-1;j++)g.i.push(o,o+j,o+j+1);}
    function wheel(x,z,R,width,front,dirt=false){
      a=newSlots();const edge=x+(x<0?-1:1)*width*.5;
      a[5].add(lod?'cyl':'cyl24',x,R,z,R,width,R,'#fff',{rz:Math.PI/2});
      a[3].add('cyl',x,R,z,R*.76,width+.014,R*.76,'#fff',{rz:Math.PI/2});
      a[5].add('cyl',x,R,z,R*.64,width+.024,R*.64,'#fff',{rz:Math.PI/2});
      for(const side of [-1,1])for(let j=0;j<(lod?4:dirt?8:6);j++){
        const t=j*TAU/(lod?4:dirt?8:6),xx=x+side*(width*.5+.018);
        rod(3,[xx,R,z],[xx,R+R*.72*Math.cos(t),z+R*.72*Math.sin(t)],dirt?.009:.023);
      }
      if(dirt&&!lod)for(let j=0;j<14;j++){const t=j*TAU/14;box(5,x,R+R*.98*Math.cos(t),z+R*.98*Math.sin(t),width*.95,.033,.075,{rx:t});}
      wheels.push({x,y:R,z,front,m:pack([a])});a=body;
    }
    if(kind==='horse'){
      ell(0,0,1.02,.10,.34,.35,.82);ell(0,0,1.07,.63,.36,.35,.36);ell(0,0,1.10,-.48,.31,.36,.37);
      rod(0,[0,1.12,-.5],[0,1.73,-.88],.18);ell(0,0,1.68,-1.02,.16,.18,.32,{rx:-.23});ell(12,0,1.56,-1.24,.135,.11,.15);
      for(const k of [-1,1]){ell(0,k*.115,1.89,-.95,.047,.155,.045,{rz:k*.24});ell(5,k*.142,1.72,-1.09,.025,.025,.025);}
      rod(5,[0,1.74,-.79],[0,1.22,-.43],.09);rod(5,[0,1.28,.78],[0,.48,1.05],.09);
      box(5,0,1.34,.12,.43,.12,.48);box(12,0,1.42,.10,.32,.10,.32);for(const k of [-1,1])rod(5,[k*.25,1.32,.12],[k*.24,.93,.12],.025);
      for(const z of [-.5,.65])for(const x of [-.22,.22]){
        a=newSlots();rod(0,[x,1.02,z],[x,.51,z+.08],.09);rod(0,[x,.51,z+.08],[x,.13,z-.02],.06);box(5,x,.075,z-.05,.13,.15,.22);legs.push({x,y:1.02,z,m:pack([a])});a=body;
      }
    }else if(kind==='dirt'||kind==='atv'){
      const atv=kind==='atv';for(const z of [-axle,axle])for(const x of atv?[-w*.76,w*.76]:[0])wheel(x,z,r,atv?.24:.105,z<0,true);
      rod(3,[0,.37,axle],[0,.43,0],.06);rod(3,[0,.43,0],[0,.87,-.37],.055);
      rod(3,[0,.43,0],[0,.72,.42],.05);box(3,0,.42,.03,.30,.29,.32);
      box(0,0,.72,-.14,atv?.53:.26,.25,.48,{rx:.14});box(5,0,.86,.22,atv?.36:.20,.10,.53);
      box(0,0,.70,-axle,atv?.63:.20,.085,.52,{rx:.12});box(0,0,.71,axle,atv?.65:.21,.07,.47,{rx:-.14});
      for(const k of [-1,1]){rod(3,[k*.10,r,-axle],[k*.09,.91,-.37],.035);rod(3,[k*.08,.88,-.37],[k*.31,1.02,-.41],.022);box(5,k*.31,1.02,-.41,.15,.05,.05);rod(3,[k*.11,.45,.02],[k*.11,.38,axle],.035);if(atv){box(0,k*.43,.59,-axle,.37,.14,.51);box(0,k*.43,.63,axle,.38,.12,.51);box(5,k*.33,.38,.02,.28,.065,.42);}}
      box(6,0,.79,-.39,.19,.09,.045);box(2,0,.69,axle+.24,.17,.055,.04);rod(3,[.16,.53,.18],[.18,.59,.83],.045);
    }else if(kind==='trike'){
      for(const k of [-1,1])wheel(k*.81,-axle,r,.23,true);wheel(0,axle,r,.31,false);
      box(5,0,.27,.07,1.05,.30,2.9);face(0,[[-w,.53,-L],[w,.53,-L],[.61,.77,-.46],[-.61,.77,-.46]],[0,1,0]);
      for(const k of [-1,1]){box(0,k*.69,.52,-.95,.48,.24,1.36,{ry:-k*.15});box(6,k*.66,.57,-1.65,.29,.10,.05);box(0,k*.54,.52,.44,.30,.30,1.21,{ry:k*.21});box(5,k*.36,.54,.18,.42,.12,.50);box(5,k*.36,.78,.48,.41,.54,.13,{rx:-.22});rod(5,[k*.55,.56,.47],[k*.31,1.12,.67],.05);rod(5,[k*.31,1.12,.67],[k*.13,.75,.69],.05);}
      face(1,[[-.58,.77,-.45],[.58,.77,-.45],[.42,1.03,-.23],[-.42,1.03,-.23]],[0,1,0]);
      box(0,0,.54,.96,.69,.25,.82);box(2,0,.65,1.30,.48,.08,.07);box(5,0,.37,-L,.68,.24,.09);
    }else{
      const suv=kind==='suv',c8=kind==='c8',coupe=kind==='challenger'||c8,hood=d.hood,roof=d.roof,arch=r+.065;
      const sections=[[-L,w*.84,hood*.83,hood*.88],[-L+.2,w*.96,hood*.94,hood],[-axle,w,hood,hood+.015],[-.65,w*.98,hood,hood+.025],[.72,w*.98,hood,hood+.01],[axle,w,hood,hood+.015],[L-.18,w*.96,hood*.91,hood],[L,w*.85,hood*.82,hood*.91]];
      const at=z=>{let j=sections.findIndex(q=>q[0]>=z);if(j<1)return sections[Math.max(0,j)];let a=sections[j-1],b=sections[j],t=(z-a[0])/(b[0]-a[0]);return a.map((x,k)=>lerp(x,b[k],t));};
      const zz=sections.map(q=>q[0]);for(const x of [-axle,axle])for(let j=0;j<=8;j++)zz.push(x+arch*Math.cos(Math.PI*j/8));
      const rows=[...new Set(zz.map(z=>+z.toFixed(5)))].sort((a,b)=>a-b).map(at);
      const low=z=>{let y=suv?.25:.17;for(const x of [-axle,axle])if(Math.abs(z-x)<arch)y=Math.max(y,r+Math.sqrt(arch*arch-(z-x)**2));return y;};
      for(let i=1;i<rows.length;i++){const [z,w1,h,t]=rows[i-1],[q,w2,h2,t2]=rows[i];for(const k of [-1,1]){
        face(0,[[k*w1,h,z],[k*w2,h2,q],[k*w2*.94,low(q),q],[k*w1*.94,low(z),z]],[k,0,0]);face(0,[[k*w1,h,z],[k*w1*.78,t,z],[k*w2*.78,t2,q],[k*w2,h2,q]],[0,1,0]);
      }face(0,[[-w1*.78,t,z],[w1*.78,t,z],[w2*.78,t2,q],[-w2*.78,t2,q]],[0,1,0]);}
      box(5,0,.22,0,w*1.48,.15,L*1.76);
      for(const z of [-L,L]){const [,W,H,T]=at(z);face(0,[[-W,H,z],[-W*.78,T,z],[W*.78,T,z],[W,H,z],[W*.94,.24,z],[-W*.94,.24,z]],[0,0,Math.sign(z)]);}
      const cab=c8?[[-1.04,w*.77,hood],[-.62,w*.66,roof*.95],[-.17,w*.63,roof],[.35,w*.63,roof],[1.19,w*.90,hood]]:suv?[[-.92,w*.81,hood],[-.54,w*.76,roof], [1.59,w*.78,roof],[2.02,w*.84,hood]]:coupe?[[-.78,w*.78,hood],[-.38,w*.65,roof],[.48,w*.67,roof],[1.25,w*.84,hood]]:[[-.92,w*.80,hood],[-.43,w*.65,roof],[.54,w*.66,roof],[1.30,w*.82,hood]];
      for(let i=1;i<cab.length;i++){const [z,W,H]=cab[i-1],[q,W2,H2]=cab[i];face(i===1||i===cab.length-1?1:0,[[-W,H,z],[W,H,z],[W2,H2,q],[-W2,H2,q]],[0,1,0]);for(const k of [-1,1]){
        face(1,[[k*W,H,z],[k*W2,H2,q],[k*w*.94,hood,q],[k*w*.94,hood,z]],[k,0,0]);rod(5,[k*W,H,z],[k*W2,H2,q],.016);
      }}
      for(const k of [-1,1]){
        const z=kind==='challenger'?-.18:.08;rod(5,[k*w*.66,roof-.03,z],[k*w*.95,hood,z],.031);
        for(const z of coupe?[.21]:[-.20,.64]){box(3,k*w*.974,hood-.13,z,.027,.041,.14);rod(5,[k*w*.974,hood-.04,z+.19],[k*w*.943,Math.max(.28,low(z+.19)),z+.19],.005);}
        rod(5,[k*w*.78,hood+.09,-.65],[k*w*1.04,hood+.09,-.65],.025);box(0,k*w*1.04,hood+.12,-.65,.17,.09,.16);
        if(c8){face(5,[[k*w*.986,hood-.02,.26],[k*w*.987,hood-.16,.84],[k*w*.95,.30,.65],[k*w*.95,.36,.10]],[k,0,0]);box(5,k*.47,.26,L+.013,.34,.11,.025);}
        if(kind==='challenger'){for(let i=0;i<2;i++)a[6].add('cyl',k*(.52+i*.22),hood*.76,-L-.015,.078,.035,.078,'#fff',{rx:Math.PI/2});}
        else {let x=k*w*.72;face(6,[[x-k*.24,hood*.79,-L-.006],[x+k*.15,hood*.81,-L-.006],[x+k*.12,hood*.67,-L-.006],[x-k*.21,hood*.68,-L-.006]],[0,0,-1]);}
        if(kind==='charger')box(2,k*.41,hood*.76,L+.016,.76,.13,.03);
        else if(kind==='challenger')box(2,k*.47,hood*.76,L+.017,.52,.115,.03);
        else box(2,k*w*.70,hood*.76,L+.016,.33,.11,.03);
        wheel(k*w*.91,-axle,r,.25,true);wheel(k*w*.91,axle,r,c8?.31:.25,false);
      }
      if(suv){for(let j=-3;j<=3;j++)box(5,j*.145,hood*.73,-L-.017,.10,.29,.03);box(5,0,.34,-L-.016,1.4,.18,.03);box(5,0,roof+.028,.72,1.46,.04,.06);}
      else if(kind==='sedan'){face(5,[[-.47,hood*.82,-L-.014],[.47,hood*.82,-L-.014],[.31,.37,-L-.014],[-.31,.37,-L-.014]],[0,0,-1]);rod(3,[-.47,hood*.82,-L-.019],[-.31,.37,-L-.019],.025);rod(3,[.47,hood*.82,-L-.019],[.31,.37,-L-.019],.025);}
      else {box(5,0,hood*.72,-L-.012,.90,.14,.025);box(5,0,.33,-L-.017,1.35,.22,.04);if(!c8){box(5,0,hood+.034,-1.36,.36,.044,.48);box(5,0,hood+.036,L-.24,1.48,.042,.25);}else box(5,0,hood+.07,L-.17,1.57,.035,.21);}
      if(kind==='charger')box(5,0,hood*.76,L+.018,.10,.13,.035);
      box(4,0,.48,L+.022,.30,.10,.02);
    }
    const m=pack([body]);return {body:m,wheels,legs,full:join([m,...wheels.map(w=>w.m),...legs.map(w=>w.m)])};
  }
  function join(ms){let p=[],n=[],i=[],s=[];for(const m of ms){let o=p.length/3;for(const x of m.p)p.push(x);for(const x of m.n)n.push(x);for(const x of m.i)i.push(x+o);for(const x of m.s)s.push(x);}if(p.length/3>=65536)throw Error('Fleet combined vertex limit');return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(i),s:new Uint8Array(s),nv:p.length/3};}
  const parts={};function install(){
    for(const [id,d] of Object.entries(D)){let a=detail(id),b=detail(id,1);parts[id]=a;const prefix=MOTORS[id].ride?'ride_':'car_';KIT.m[prefix+id]=a.full;KIT.m[prefix+id+'1']=b.full;KIT.m['car_'+id]=a.full;KIT.m['car_'+id+'1']=b.full;CGEO[id]=[a.full,b.full].map(m=>fuse([{m,col:carCol}]));
      if(['dirt','atv','trike'].includes(d.kind)){
        const rider=newSlots(),x=d.kind==='trike'?-.35:0,y=d.kind==='trike'?.60:.89,z=d.kind==='trike'?.30:.20;
        rider[5].add('sph',x,y+.27,z-.08,.18,.32,.14,'#fff',{rx:.23});
        rider[3].add('sph',x,y+.63,z-.18,.13,.15,.13,'#fff');rider[1].box(x,y+.64,z-.293,.19,.065,.035,'#fff');
        for(const k of [-1,1]){rider[5].rod(V3(x+k*.14,y+.43,z-.10),V3(x+k*.23,y+.15,z-.45),.057,'#fff');rider[5].rod(V3(x+k*.10,y,z),V3(x+k*.22,y-.23,z-.20),.074,'#fff');rider[5].rod(V3(x+k*.22,y-.23,z-.20),V3(x+k*.25,y-.42,z+.03),.06,'#fff');}
        const m=pack([rider]);CGEO[id+'_traffic']=[a.full,b.full].map(q=>fuse([{m:q,col:carCol},{m,col:carCol}]));
      }}
  }
  function driving(id,col){const p=parts[id],root=new T3.Group(),mk=(m,at)=>{const g=fuse([{m,col:carCol,at}],{shared:false}),mesh=new T3.InstancedMesh(g,MAT.car,1);mesh.setMatrixAt(0,new T3.Matrix4());mesh.setColorAt(0,C(col||D[id].cols[0]));mesh.castShadow=true;return mesh;};root.add(mk(p.body));root.userData.roadWheels=p.wheels.map(w=>{let pivot=new T3.Group(),spin=new T3.Group();pivot.position.set(w.x,w.y,w.z);spin.add(mk(w.m,[-w.x,-w.y,-w.z]));pivot.add(spin);root.add(pivot);return {...w,pivot,spin};});root.userData.legs=p.legs.map(w=>{let pivot=new T3.Group();pivot.position.set(w.x,w.y,w.z);pivot.add(mk(w.m,[-w.x,-w.y,-w.z]));root.add(pivot);return pivot;});return root;}
  function cabin(id,col){const d=D[id],g=new GB(),root=new T3.Group(),dark='#181a1f',trim='#818891',leather='#282a30',paint=col||d.cols[0],open=['trike','atv','dirt','horse'].includes(d.kind);
    if(d.kind==='horse'){g.add('sph',0,-.38,-.7,.19,.36,.28,paint,{rx:-.42});g.add('sph',0,-.23,-.95,.14,.16,.28,paint);for(const k of [-1,1]){g.add('ico',k*.105,-.06,-.80,.04,.13,.04,paint);g.rod(V3(k*.12,-.29,-.96),V3(k*.28,-.49,-.28),.014,'#33251b');}}
    else if(['atv','dirt'].includes(d.kind)){g.box(0,-.60,-.54,.27,.16,.47,paint);g.box(0,-.46,-.62,.17,.08,.13,dark);for(const k of [-1,1]){g.rod(V3(0,-.48,-.55),V3(k*.39,-.35,-.48),.027,trim);g.box(k*.39,-.35,-.48,.14,.055,.055,dark);g.sph(k*.33,-.35,-.46,.05,'#b98d70');}if(d.kind==='atv')for(const k of [-1,1])g.box(k*.43,-.82,-.74,.4,.13,.55,paint);}
    else{
      const eye=d.kind==='suv'?1.48:d.kind==='c8'?.97:1.13;const y=d.hood-eye;
      g.box(.38,y-.15,-.83,1.65,.27,.49,dark);g.box(.38,y-.025,-1.06,1.65,.07,.42,leather);g.box(.38,y-.16,-.60,1.57,.035,.026,trim);g.box(.38,y-.21,-1.56,1.65,.06,1.13,paint);
      g.box(.53,-.66,-.16,.32,.24,.94,leather);g.box(.53,-.51,-.20,.20,.04,.30,trim);g.box(.53,-.45,-.32,.075,.13,.085,dark);
      for(const k of [-1,1]){const x=.38+k*.85;g.box(x,-.51,.04,.07,.30,1.40,leather);if(!open)g.rod(V3(x,y,-1.06),V3(.38+k*.65,.29,-.49),.037,dark);}
      if(!open){g.box(.38,.31,.14,1.33,.045,1.34,dark);g.box(.38,.17,-.69,.22,.075,.03,trim);}
      const wheel=new T3.Group(),wg=new GB();wg.add('torus',0,0,0,.16,.16,.13,dark);wg.box(0,0,0,.14,.085,.035,leather);for(let i=0;i<3;i++){let t=i*TAU/3;wg.rod(V3(),V3(.14*Math.cos(t),.14*Math.sin(t),0),.022,trim);}wheel.add(wg.mesh(MAT.vc,false));wheel.position.set(0,y-.12,-.42);wheel.rotation.x=-.30;root.add(wheel);root.userData.fleetWheel=wheel;
      g.box(0,y-.04,-.70,.41,.17,.035,dark);for(const k of [-1,1]){g.add('cyl24',k*.10,y-.04,-.673,.072,.012,.072,trim,{rx:Math.PI/2});g.add('cyl24',k*.10,y-.04,-.663,.061,.012,.061,'#101316',{rx:Math.PI/2});let needle=new T3.Group(),ng=new GB();ng.rod(V3(),V3(.057,0,0),.004,'#e45036',{glow:.8});needle.add(ng.mesh(MAT.vc,false));needle.position.set(k*.10,y-.04,-.65);root.add(needle);(root.userData.needles||(root.userData.needles=[])).push(needle);}
      root.userData.radioAnchor=[.55,y+.06,-.70];
    }root.add(g.mesh(MAT.vc,false));return root;
  }
  return {D,install,detail,driving,cabin};
})();
for(const [id,d] of Object.entries(RealFleet.D)){
  const ride=['dirt','horse'].includes(d.kind),small=d.kind==='atv',trike=d.kind==='trike',horse=d.kind==='horse';
  MOTORS[id]={n:d.name,s:d.short,k:id,t:['c8','suv'].includes(d.kind)?'l':'n',price:d.price,ride:ride?1:0,animal:horse,noRadio:ride||small,acc:d.acc,max:d.max,brk:d.brk,turn:d.turn,r:small?.64:ride?.46:d.w,eye:horse?1.93:ride?1.39:small?1.38:d.kind==='suv'?1.48:d.kind==='c8'?.97:1.13,L:d.L,slip:ride?.38:.45,tough:horse?1:small||ride?.65:1.3,cols:d.cols,say:horse?'A calm trail horse. Walk, trot and gallop; no motor required.':'Original low-poly '+d.short+' with its own handling profile.',road:d.mass?{mass:d.mass,torque:d.torque,red:d.red,wb:d.axle*2,radius:d.radius,drive:d.drive,grip:d.grip}:null,offroad:small,open:trike||small};
  K2M[id]=id;
}
{
  const bk=buildKit;buildKit=function(){bk();RealFleet.install();};
  const cp=cockpit;cockpit=function(t,c,M){return M&&RealFleet.D[M.k]?RealFleet.cabin(M.k,c):cp(t,c,M);};
  const on=Drive.on;Drive.on=function(type,x,z,h,o={}){on.call(this,type,x,z,h,o);const v=Game.veh;if(!v||!RealFleet.D[v.mot])return;const old=v.m,parent=old.parent,m=RealFleet.driving(v.mot,v.col);m.position.copy(old.position);m.rotation.copy(old.rotation);disposeTree(old);parent.add(m);v.m=m;};
  const up=Drive.update;Drive.update=function(dt){
    const before=Game.veh,isDirt=before&&RealFleet.D[before.mot]?.kind==='dirt';
    if(isDirt&&!before.dirtAir){const y=groundY(Game.P.x,Game.P.z,Game.P.y);before.dirtAir={y,support:y,vy:0,grounded:true,forward:0,airTime:0,heave:0};}
    up.call(this,dt);const v=Game.veh;if(!v||!RealFleet.D[v.mot])return;const d=RealFleet.D[v.mot];if(v.c.userData.fleetWheel)v.c.userData.fleetWheel.rotation.z=-(v.st||0)*.95;if(v.c.userData.needles){v.c.userData.needles[0].rotation.z=-2.3+clamp(Math.abs(v.v)/v.K.max)*4.6;v.c.userData.needles[1].rotation.z=-2.3+clamp(v.rpm/(v.rd?.p.red||7000)||0)*4.6;}
    if(isDirt&&before===v&&dt>0){const P=Game.P,a=v.dirtAir,ground=groundY(P.x,P.z,P.y);a.forward=v.v;RoadDrive.vertical(a,ground,Math.min(dt,.08));const delta=a.y-P.y;P.y=a.y;v.m.position.y+=delta;v.airborne=!a.grounded;if(!Game.save.chase)W.cam.position.y+=delta;else W.cam.position.y+=delta*.6;if(a.landing>5)Snd.play('step');}
    if(v.type==='bike'&&!v.K.animal){for(const w of v.m.userData.roadWheels){w.pivot.rotation.y=w.front?(v.st||0)*.28:0;w.spin.rotation.x=-(v.d||0)/d.radius;}}
    if(v.K.animal){const phase=(v.d||0)*5,amp=clamp(Math.abs(v.v)/4)*.60;v.m.rotation.z=0;v.m.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(phase+((i===0||i===3)?0:Math.PI))*amp);v.c.position.y=Math.sin(phase*2)*amp*.04;v.hoof=(v.hoof||0)-dt;if(Math.abs(v.v)>1&&v.hoof<=0){Snd.play('step');v.hoof=.45-clamp(Math.abs(v.v)/11)*.26;}}
  };
  const two=Cut.two;Cut.two=function(v){return !v?.K?.animal&&two.call(this,v);};
  const stocks={blvd:['altima18','charger20','raptor700','crf450','bandit'],pike:['altima18','challenger20','trx450','yz450','ridge'],snyder:['altima18','charger20','challenger20','slingshot','stoga'],atelier:['corvette_c8','trackhawk','challenger20','slingshot','comet']};
  for(const dealer of DEALERS)if(stocks[dealer.id])dealer.stock=stocks[dealer.id];
  // Seed free-to-mount horses on ordinary local streets in the North Philly map.
  const places=initPlaces;initPlaces=function(){places();for(const [la,lo,col] of [[39.987,-75.176,'#805033'],[39.989,-75.156,'#51352b'],[39.977,-75.167,'#a48a6e'],[39.998,-75.164,'#805033']]){const [x,z]=geoXZ(la,lo),q=roadAt(x,z,80);if(!q||!q.r.c||q.r.c>4)continue;const s=clamp(q.s,0,q.r.len),p=q.r.pos(s,q.sd*(q.r.w-1.05));if(SHARES.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<8))continue;SHARES.push({x:p.x,z:p.z,h:q.r.ang(s)+(q.sd>0?0:Math.PI),mot:'horse',col,paid:1});CARKEEP.push(p);}};
  if(typeof DevUI!=='undefined'){const base=DevUI.places;DevUI.places=function(){const list=base.call(this);SHARES.filter(c=>c.mot==='horse'&&!c.taken).forEach((c,i)=>list.push({c:'Finds',n:'North Philly horse '+(i+1),s:'Rideable horse',x:c.x+2,z:c.z,f:'north philadelphia horse riding mount'}));return list;};}
}
