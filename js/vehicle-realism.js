/* Vehicle realism: original, metre-scaled cockpit geometry, separate from the
   inexpensive instanced street models. The cabin has its own material batches
   so plastic, leather, brushed metal, glass and paint respond differently. */
'use strict';
const VehicleRealism = (() => {
  const profiles = {
    altima18: {layout:'economy', upper:'#282c30', seat:'#42464a', insert:'#33383d', trim:'#a7adb2', stitch:'#81868b', dial:'#e0eaff', hood:.86, roof:1.47, width:.91, max:140},
    charger20: {layout:'muscle', upper:'#202126', seat:'#29292d', insert:'#404047', trim:'#757a81', stitch:'#a04a3b', dial:'#f4e4d5', hood:.92, roof:1.48, width:.99, max:180},
    challenger20: {layout:'retro', upper:'#222429', seat:'#2b2d31', insert:'#454549', trim:'#92979e', stitch:'#b18b75', dial:'#f3e7d5', hood:.95, roof:1.44, width:.98, max:180},
    trackhawk: {layout:'suv', upper:'#252524', seat:'#3c2926', insert:'#4b3531', trim:'#9a9b9b', stitch:'#b58d73', dial:'#e8efff', hood:1.12, roof:1.77, width:.98, max:200},
    corvette_c8: {layout:'supercar', upper:'#1e2226', seat:'#58312d', insert:'#27272a', trim:'#a7a9aa', stitch:'#d08d75', dial:'#b9e2ff', hood:.70, roof:1.23, width:.99, max:220},
    bmw_m3_f80: {layout:'sport', upper:'#202226', seat:'#44352b', insert:'#342b25', trim:'#a3a8ad', stitch:'#c2a383', dial:'#f6e6d3', hood:.91, roof:1.44, width:.93, max:180}
  };
  const textureCache = {};
  // Small repeatable, original microtexture. Fine-grain variation rather than
  // noisy dirt baked into the cabin. The shared bump maps live for the session.
  function grain(kind) {
    if(textureCache[kind])return textureCache[kind];
    const N=128, p=new Uint8Array(N*N*4), rnd=new RNG(81+kind.length*142);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const v=kind==='cloth'?128+22*Math.sin(x*Math.PI*.5)*Math.cos(y*Math.PI*.5)+rnd.r(-18,18):kind==='metal'?128+22*Math.sin(y*.9)+rnd.r(-8,8):128+rnd.r(-36,36)+12*Math.sin(x*.63+y*.58);
      const i=(y*N+x)*4;p[i]=p[i+1]=p[i+2]=v;p[i+3]=255;
    }
    const t=new T3.DataTexture(p,N,N,T3.RGBAFormat);t.wrapS=t.wrapT=T3.RepeatWrapping;
    t.repeat.set(3,3);t.magFilter=T3.LinearFilter;t.minFilter=T3.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
    return textureCache[kind]=t;
  }
  function profile(M) {
    if(profiles[M.k])return {...profiles[M.k],eye:M.eye,L:M.L,open:!!M.open};
    const sport=M.t==='l', tall=M.eye>1.35, classic=/classic|wagon/.test(M.k), shape=Coachwork.shapes.get(M.k);
    return {layout:classic?'retro':tall?'suv':sport?'sport':'economy',upper:classic?'#3b3028':'#272a2d',seat:classic?'#79604c':sport?'#40342e':'#3e4245',insert:classic?'#5c4839':'#303439',trim:classic?'#c3b6a6':sport?'#92989d':'#777e84',stitch:classic?'#c3a58a':'#868d92',dial:classic?'#efe0c2':'#e1eaff',eye:M.eye,L:M.L,open:!!M.open,hood:shape?.top(-M.L*.7)??M.eye-.29,roof:shape?.H??M.eye+.32,width:clamp(shape?.w??M.r,.72,1.12),max:sport?180:140};
  }
  // Round corners with an actual curved surface (not an inset cube).
  function rounded(w,h,d,r) {
    r=Math.min(r,w*.499,h*.499,d*.499);
    const seg=r<.009?4:6,g=new T3.BoxGeometry(w,h,d,seg,seg,seg),p=g.attributes.position,n=g.attributes.normal;
    // More samples near the radiused edge, irrespective of the panel's size.
    const remap=(v,h)=>{const t=v/h;return Math.abs(t)<1e-5?0:Math.sign(t)*Math.max(Math.abs(t)*Math.max(.0001,h-r),h-(1-Math.abs(t))*r*seg*.5);};
    for(let i=0;i<p.count;i++){
      const v=V3().fromBufferAttribute(p,i);
      v.set(remap(v.x,w*.5),remap(v.y,h*.5),remap(v.z,d*.5));
      const q=V3(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r));
      const k=v.clone().sub(q).normalize();v.copy(q).addScaledVector(k,r);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,k.x,k.y,k.z);
    }
    return g;
  }
  // Smooth, contoured dashboard sweep across the cockpit. Cross sections in
  // Y/Z follow the windshield, upper pad, fascia, lower pad and footwell.
  function loft(sections) {
    const p=[],uv=[],i=[],n=sections[0][1].length;
    for(let a=0;a<sections.length;a++){const [x,row]=sections[a];for(let j=0;j<n;j++){p.push(x,...row[j]);uv.push(a/(sections.length-1),j/(n-1));}}
    for(let a=0;a<sections.length-1;a++)for(let j=0;j<n-1;j++){const k=a*n+j;i.push(k,k+n,k+1,k+1,k+n,k+n+1);}
    const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));g.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));g.setIndex(i);g.computeVertexNormals();return g;
  }
  function builder(parent,mats) {
    const batches=new Map(), batch=s=>{if(!batches.has(s))batches.set(s,{p:[],n:[],uv:[],i:[]});return batches.get(s);};
    function add(s,g,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
      const b=batch(s),off=b.p.length/3;g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
      const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
      for(let j=0;j<p.count;j++){b.p.push(p.getX(j),p.getY(j),p.getZ(j));b.n.push(n.getX(j),n.getY(j),n.getZ(j));b.uv.push(uv?uv.getX(j):0,uv?uv.getY(j):0);}
      for(let j=0;j<(g.index?g.index.count:p.count);j++)b.i.push(off+(g.index?g.index.getX(j):j));
      g.dispose();
    }
    const box=(s,x,y,z,w,h,d,r=.014,rx=0,ry=0,rz=0)=>add(s,rounded(w,h,d,r),x,y,z,rx,ry,rz);
    const flat=(s,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(s,new T3.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
    const ell=(s,x,y,z,w,h,d,rx=0)=>add(s,new T3.SphereGeometry(1,24,16).scale(w,h,d),x,y,z,rx);
    const cyl=(s,x,y,z,r,h,rx=0)=>add(s,new T3.CylinderGeometry(r,r,h,40),x,y,z,rx);
    const tor=(s,x,y,z,r,t,rx=0)=>add(s,new T3.TorusGeometry(r,t,16,64),x,y,z,rx);
    function rod(s,a,b,r){const A=V3(...a),B=V3(...b),v=B.clone().sub(A),g=new T3.CylinderGeometry(r,r,v.length(),12);g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(V3(0,1,0),v.normalize()));const c=A.add(B).multiplyScalar(.5);add(s,g,c.x,c.y,c.z);}
    function finish(){
      for(const [s,b] of batches){const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T3.Float32BufferAttribute(b.uv,2));g.setIndex(b.i);const m=new T3.Mesh(g,mats[s]);m.name='cabin/'+s;parent.add(m);}
    }
    return {add,box,flat,ell,cyl,tor,rod,finish};
  }
  function material(color,roughness,metalness=0,kind=null,extra={}) {
    const m=new T3.MeshStandardMaterial({color,roughness,metalness,side:T3.DoubleSide,...extra});
    m.userData.own=true;
    if(kind){m.bumpMap=grain(kind);m.bumpScale=kind==='metal'?.00012:.00048;}
    // Existing game environment/ambient lighting, without its concrete texture
    // treatment (which makes plastic dashboards look like brick).
    return m;
  }
  function labelTexture(w,h,draw) {
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');if(!ctx)return null;draw(ctx,w,h);
    const t=new T3.CanvasTexture(canvas);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;
    return {canvas,ctx,t};
  }
  function display(parent,x,y,z,w,h,draw,circular=false) {
    const a=labelTexture(768,384,draw);if(!a)return null;
    const m=new T3.MeshBasicMaterial({map:a.t,toneMapped:false});m.userData.own=true;
    const mesh=new T3.Mesh(circular?new T3.CircleGeometry(w/2,64):new T3.PlaneGeometry(w,h),m);mesh.position.set(x,y,z);parent.add(mesh);return a;
  }
  function dial(parent,x,y,z,r,limit,unit,ink) {
    const face=display(parent,x,y,z,r*2,r*2,(c,W,H)=>{
      c.clearRect(0,0,W,H);c.save();c.scale(W/384,H/384);
      c.fillStyle='#090d12';c.fillRect(0,0,384,384);
      c.strokeStyle='#28323c';c.lineWidth=4;c.beginPath();c.arc(192,192,179,0,TAU);c.stroke();
      const count=unit==='MPH'?10:8;
      for(let k=0;k<=count*5;k++){const t=(225-k*270/(count*5))*Math.PI/180,major=k%5===0,r0=major?145:158;c.strokeStyle=k>count*4&&unit!=='MPH'?'#e15445':ink;c.lineWidth=major?4:1.6;c.beginPath();c.moveTo(192+Math.cos(t)*r0,192-Math.sin(t)*r0);c.lineTo(192+Math.cos(t)*173,192-Math.sin(t)*173);c.stroke();
        if(major){c.fillStyle=ink;c.font='600 23px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(Math.round(limit*k/(count*5)),192+Math.cos(t)*122,192-Math.sin(t)*122);}
      }
      c.fillStyle=ink;c.font='500 19px sans-serif';c.textAlign='center';c.fillText(unit,192,258);c.restore();
    },true);
    return face;
  }
  function make(M,col) {
    const P=profile(M),root=new T3.Group(),layout=P.layout,sport=layout==='sport'||layout==='supercar',tall=layout==='suv',retro=layout==='retro',eco=layout==='economy',sw=P.width;
    const y=clamp(P.hood-P.eye,-.44,-.20), roof=clamp(P.roof-P.eye,.22,.45),X=.38,edge=sw-.055, left=X-edge,right=X+edge,radioX=layout==='supercar'?.49:.56;
    const mats={
      dash:material(P.upper,.82,0,'plastic'),soft:material(P.seat,.63,0,eco?'cloth':'leather'),insert:material(P.insert,.88,0,eco?'cloth':'leather'),
      black:material('#111316',.83,0,'plastic'),floor:material('#202125',.98,0,'cloth'),headliner:material(eco?'#666769':'#303137',.96,0,'cloth'),
      metal:material(P.trim,.32,.64,'metal'),chrome:material('#bec6ce',.18,.9,'metal'),rubber:material('#111316',.94,0,'plastic'),
      thread:material(P.stitch,.87),red:material('#8a2024',.72),screen:material('#10181f',.21,.15),paint:material(col||M.cols?.[0]||'#87929e',.23,.45,null),
      glass:material('#a2b9c7',.12,.12,null,{transparent:true,opacity:.045,depthWrite:false}),
      glow:material(P.dial,.54,0,null,{emissive:P.dial,emissiveIntensity:.35})
    };
    // Keep separate specular responses even though the rest of the city is
    // batched. Gfx handles the car paint as it does other shiny surfaces.
    if(typeof Gfx!=='undefined'&&Gfx.dress)Gfx.dress(mats.paint,'paint');
    const b=builder(root,mats),{box,flat,ell,cyl,tor,rod}=b;
    // Real dashboard volume, contoured toward driver on sports cars.
    const sections=[];
    for(let j=0;j<=24;j++){
      const u=j/24,x=lerp(left,right,u),driver=Math.exp(-Math.pow(x/.31,2)),sweep=-.075*driver,end=Math.pow(Math.abs(u*2-1),5),top=y+.055+.034*driver-.048*end;
      sections.push([x,[[top-.085,-1.34],[top-.012,-1.21],[top+.008,-1.05],[top-.005,-.87+sweep],[top-.033,-.73+sweep],[top-.086,-.65+sweep],[top-.19,-.655+sweep],[top-.30,-.77],[top-.34,-.99],[top-.30,-1.22]]]);
    }
    b.add('dash',loft(sections));
    // Real stitched seam follows the upper pad and is not floating over it.
    for(let j=1;j<sections.length;j++){const [x,a]=sections[j-1],[q,z]=sections[j];rod('thread',[x,a[3][0]+.003,a[3][1]],[q,z[3][0]+.003,z[3][1]],.0015);}
    for(const k of [-1,1])box('dash',X+k*(edge-.034),y-.125,-.74,.092,.28,.43,.035);
    box('black',X,y-.31,-.88,(right-left)*.95,.20,.30,.055);
    // Windshield base, scuttle, defroster vent and hood. It is curved across
    // its width and sloped toward the nose rather than floating in the view.
    const hood=[];
    for(let j=0;j<=20;j++){let x=lerp(left-.04,right+.04,j/20),c=.028*(1-Math.pow((x-X)/edge,2));hood.push([x,[[y-.02+c,-1.31],[y-.045+c,-1.53],[y-.07+c,-P.L*.88],[y-.13+c,-P.L-.11]]]);}
    b.add('paint',loft(hood));
    for(let i=0;i<26;i++)flat('black',X-.44+i*.034,y+.04,-1.175,.018,.009,.11);
    for(const k of [-1,1]){rod('black',[X+k*.08,y+.018,-1.29],[X+k*.52,y+.013,-1.38],.012);rod('black',[X+k*.52,y+.013,-1.38],[X+k*.43,y+.017,-1.22],.010);}
    // Deep, shadowed gauge hood. Separate binnacles for the traditional
    // instrument layouts; wider rectangular housing in the C8.
    const gy=y-.045,gz=-.635,wide=layout==='supercar',dialR=wide?.071:.087;
    box('black',0,gy,gz-.065,wide?.49:.46,.227,.19,.085);
    box('dash',0,gy+.105,gz-.13,wide?.53:.51,.081,.22,.038);
    const needles=[];
    for(let k=0;k<2;k++){let x=(k?1:-1)*(wide?.145:.112),r=dialR;
      cyl('metal',x,gy,gz+.018,r+.010,.024,Math.PI/2);cyl('black',x,gy,gz+.032,r-.002,.018,Math.PI/2);
      dial(root,x,gy,gz+.043,r-.004,k?Math.round((M.road?.red||7000)/1000)+1:P.max,k?'RPM x1000':'MPH',P.dial);
      const n=new T3.Group();n.position.set(x,gy,gz+.047);const a=builder(n,mats);a.box('red',r*.38,0,0,r*.92,.006,.008,.002);a.cyl('black',0,0,.006,.012,.012,Math.PI/2);a.finish();root.add(n);needles.push(n);
    }
    const info=display(root,0,gy-.018,gz+.050,wide?.096:.042,.064,(c,W,H)=>{c.fillStyle='#0b1118';c.fillRect(0,0,W,H);});
    // Steering rim: real toroidal cross-section, shaped hub, spokes, switches,
    // seam stitching and scroll controls. No oversized tube or rectangular slab.
    const wheel=new T3.Group(),wb=builder(wheel,mats),R=sport?.165:.178;
    wb.tor('soft',0,0,0,R,.019);
    for(let a=0;a<96;a++){let t=a*TAU/96;wb.rod('thread',[(R-.012)*Math.cos(t), (R-.012)*Math.sin(t),.011],[(R-.009)*Math.cos(t+.018),(R-.009)*Math.sin(t+.018),.016],.0015);}
    wb.box('black',0,-.009,.015,.158,.102,.052,.034);
    wb.box('soft',0,.002,.043,.136,.081,.037,.029);
    for(const k of [-1,1]){wb.box('metal',k*.104,.008,-.006,.117,.055,.031,.021,0,0,k*.13);wb.box('black',k*.111,.015,.018,.065,.040,.018,.009);for(let i=0;i<3;i++)wb.box('glow',k*.111-.016+i*.016,.016,.029,.008,.007,.005,.002);}
    wb.box('metal',0,-.108,-.015,.056,.105,.035,.022);wb.box('black',0,-.107,.005,.031,.077,.016,.01);
    wb.cyl('chrome',0,.005,.065,.023,.006,Math.PI/2);wb.cyl('screen',0,.005,.069,.017,.003,Math.PI/2);
    wb.finish();wheel.position.set(0,y-.225,-.455);wheel.rotation.x=-.28;root.add(wheel);
    // Stalks and paddle shifters, attached to the steering column.
    cyl('black',0,y-.235,-.565,.075,.19,Math.PI/2);
    for(const k of [-1,1]){rod('black',[k*.06,y-.20,-.55],[k*.22,y-.165,-.55],.012);box('rubber',k*.225,y-.165,-.55,.08,.023,.027,.009);}
    if(sport||layout==='muscle'||tall)for(const k of [-1,1])box('metal',k*.128,y-.195,-.505,.037,.095,.022,.012,0,0,k*.13);
    function vent(x,Y,Z,w,h,vertical=false){
      box('metal',x,Y,Z,w,h,.032,.018);box('black',x,Y,Z+.019,w-.018,h-.017,.021,.014);
      for(let j=0;j<(vertical?6:4);j++){const yy=Y-h*.30+j*h*.60/(vertical?5:3);flat('metal',x,yy,Z+.032,w-.036,.009,.011);}
      box('black',x,Y,Z+.043,.037,.022,.012,.006);
    }
    // Model-specific centre stacks: raised iDrive-style screen, C8's driver
    // oriented screen/flying divider, SUV vertical vents, recessed economy
    // unit, broad muscle-car fascia. The existing working radio stays pickable.
    const radioY=sport?y+.048:tall?y-.095:retro?y-.108:y-.085,radioZ=sport?-.73:-.65;
    box('dash',radioX,radioY-.044,radioZ-.08,sport?.43:.47,sport?.25:.33,.17,.046,0,sport?-.10:0);
    box('screen',radioX,radioY,radioZ-.025,.325,.171,.048,.014);
    if(tall){vent(radioX-.245,radioY-.01,radioZ,.082,.225,true);vent(radioX+.245,radioY-.01,radioZ,.082,.225,true);}
    else if(sport){vent(radioX-.11,radioY-.155,radioZ+.09,.191,.070);vent(radioX+.11,radioY-.155,radioZ+.09,.191,.070);}
    else{vent(radioX-.11,radioY+.153,radioZ,.19,.078);vent(radioX+.11,radioY+.153,radioZ,.19,.078);}
    vent(left+.13,y-.075,-.72,.17,.075);vent(right-.17,y-.075,-.72,layout==='supercar'?.25:.18,.075);
    const clY=radioY-(sport?.23:.17),clZ=radioZ+(sport?.12:.065);
    box('black',radioX,clY,clZ-.012,.40,.11,.055,.021);
    for(const k of [-1,1]){cyl('metal',radioX+k*.146,clY,clZ+.018,.036,.028,Math.PI/2);cyl('black',radioX+k*.146,clY,clZ+.036,.027,.016,Math.PI/2);flat('glow',radioX+k*.146,clY+.014,clZ+.045,.013,.004,.004);}
    for(let j=0;j<5;j++){box('dash',radioX-.074+j*.037,clY,clZ+.026,.032,.034,.019,.006);flat('glow',radioX-.074+j*.037,clY+.007,clZ+.037,.012,.003,.002);}
    box('red',radioX,clY-.077,clZ+.031,.045,.022,.017,.005);
    // Glovebox with clean panel seam, passenger trim and a latch.
    box('metal',.92,y-.175,-.702,.64,.034,.025,.01);box('black',.92,y-.288,-.679,.58,.163,.025,.022);
    box('dash',.92,y-.288,-.665,.56,.143,.025,.022);box('metal',.96,y-.239,-.645,.11,.017,.012,.006);
    // Carpet runs down to the actual footwells, mats, dead pedal and controls.
    box('floor',X,-P.eye+.16,.32,right-left,.12,2.52,.035);
    box('floor',X,-P.eye+.47,-1.12,right-left,.65,.13,.05);
    for(const k of [-1,1])box('black',X+k*(edge-.02),-P.eye+.43,-.82,.115,.59,.54,.045);
    for(const x of [0,.76]){box('rubber',x,-P.eye+.23,-.61,.43,.018,.61,.007);for(let j=0;j<12;j++)flat('black',x,-P.eye+.242,-.87+j*.044,.39,.004,.009);}
    for(const [x,W,H] of [[-.18,.06,.19],[.027,.105,.075],[.19,.048,.16]]){box('metal',x,-P.eye+.33,-.93,W,H,.022,.007,-.24);for(let j=0;j<5;j++)flat('rubber',x,-P.eye+.30+j*H/9,-.908,W*.78,.008,.006);}
    // Tunnel, leather gaiter, selector, cup-holder recesses and padded armrest.
    const consoleY=tall?-.52:layout==='supercar'?-.50:-.64;
    box('black',.48,consoleY-.095,.02,wide?.43:.335,.31,1.48,.075);
    box('metal',.48,consoleY+.046,-.19,.26,.035,.61,.017);
    box('black',.48,consoleY+.065,-.34,.17,.028,.23,.023);
    if(wide){for(let j=0;j<3;j++)box('metal',.48,consoleY+.089,-.41+j*.07,.098,.024,.041,.006);}
    else{ell('rubber',.48,consoleY+.09,-.35,.081,.06,.10);rod('metal',[.48,consoleY+.10,-.35],[.48,consoleY+.21,-.37],.026);box('soft',.48,consoleY+.22,-.37,.085,.07,.08,.029);flat('metal',.48,consoleY+.258,-.37,.037,.005,.035);}
    for(const z of [-.015,.14]){cyl('black',.48,consoleY+.064,z,.068,.027);tor('metal',.48,consoleY+.081,z,.065,.006,Math.PI/2);}
    box('soft',.48,consoleY+.105,.44,.28,.12,.40,.042);
    if(wide){box('dash',.71,consoleY+.19,-.12,.095,.24,.95,.036,-.16);for(let j=0;j<13;j++)box('metal',.71,consoleY+.33-j*.010,-.50+j*.064,.056,.016,.033,.004);}
    // Sculpted seats: cushions with deep bolsters and inset upholstered panels,
    // separate headrest posts, double stitching, shoulder support and buckles.
    const seatY=-P.eye+.33,seatZ=.34;
    for(const x of [0,.76]){
      box('black',x,seatY-.075,seatZ,.45,.14,.55,.04);
      box('soft',x,seatY+.045,seatZ,.46,.15,.57,.069);
      box('insert',x,seatY+.114,seatZ-.018,.282,.054,.44,.025);
      box('soft',x,seatY+.34,.59,.45,.55,.15,.07,-.16);
      box('insert',x,seatY+.34,.516,.285,.40,.075,.035,-.16);
      for(const k of [-1,1]){
        ell('soft',x+k*.181,seatY+.126,seatZ-.008,.077,.075,.285);
        ell('soft',x+k*.188,seatY+.37,.52,.079,.265,.084,-.16);
        for(let j=0;j<18;j++){flat('thread',x+k*.143,seatY+.143,seatZ-.25+j*.027,.005,.003,.012);flat('thread',x+k*.142,seatY+.16+j*.021,.455+j*.003,.005,.010,.003);}
        rod('chrome',[x+k*.075,seatY+.57,.62],[x+k*.075,seatY+.72,.64],.009);
      }
      box('soft',x,seatY+.70,.66,.282,.19,.155,.067);
      box('black',x+.24*(x===0?1:-1),seatY+.03,.46,.044,.13,.057,.009);
      box('red',x+.24*(x===0?1:-1),seatY+.092,.46,.035,.018,.047,.005);
    }
    if(!wide){box('soft',X,seatY+.04,1.13,1.40,.16,.50,.067);box('soft',X,seatY+.34,1.35,1.40,.48,.18,.062,-.14);for(const x of [-.10,.38,.86])box('soft',x,seatY+.65,1.43,.23,.15,.13,.048);}
    // Door cards, upholstered armrests, sculpted pull handles and switchgear.
    for(const k of [-1,1]){
      const x=X+k*edge,inside=x-k*.06;
      box('dash',x,seatY+.20,.10,.13,.55,1.54,.06);
      box('soft',inside,seatY+.31,.10,.075,.22,1.04,.035);
      box('metal',inside-k*.031,seatY+.435,-.10,.026,.042,1.05,.011);
      box('black',inside-k*.04,seatY+.26,-.02,.075,.075,.75,.026);
      box('soft',inside-k*.077,seatY+.30,.08,.09,.075,.64,.03);
      box('metal',inside-k*.055,seatY+.42,-.37,.045,.045,.17,.014);
      box('black',inside-k*.084,seatY+.33,-.23,.078,.024,.22,.008);
      for(let j=0;j<4;j++)box('metal',inside-k*.089,seatY+.35,-.305+j*.046,.045,.013,.032,.005);
      // Speaker grille, clear holes represented by actual tiny dark recesses.
      const sy=seatY+.035,sz=-.46;
      box('black',inside-k*.046,sy,sz,.035,.20,.25,.028);
      for(let j=0;j<9;j++)flat('metal',inside-k*.065,sy-.078+j*.019,sz,.007,.005,.20);
      // Door sill, B/C pillars, shoulder belts.
      box('metal',x,seatY-.07,.12,.082,.03,1.38,.008);
      if(!P.open){
        rod('headliner',[X+k*(edge-.015),y+.027,-1.22],[X+k*(edge-.17),roof,.00-.48],.044);
        rod('headliner',[X+k*(edge-.17),roof,-.48],[X+k*(edge-.18),roof,1.04],.037);
        rod('headliner',[X+k*(edge-.18),roof,1.04],[x,y-.01,1.50],.047);
        box('headliner',X+k*(edge-.05),roof-.24,.72,.068,.55,.085,.024,0,0,-k*.10);
        rod('black',[X+k*(edge-.06),roof-.12,.70],[X+k*(edge-.13),seatY+.19,.50],.018);
      }
      // Mirror housings and reflective face (static environment response).
      rod('black',[X+k*(edge-.015),y-.02,-.96],[X+k*(sw+.12),y+.075,-.93],.027);
      box('black',X+k*(sw+.16),y+.09,-.92,.24,.13,.17,.042,0,k*.13);
      box('chrome',X+k*(sw+.16),y+.09,-.822,.211,.099,.018,.029,0,k*.13);
    }
    if(!P.open){
      box('headliner',X,roof+.035,.38,1.43,.07,1.63,.032);
      for(const k of [-1,1])box('headliner',X+k*.36,roof-.025,-.59,.60,.038,.27,.017,-.22);
      box('black',X,roof-.07,-.48,.18,.060,.14,.027);
      box('screen',X,roof-.13,-.72,.245,.076,.033,.023);box('chrome',X,roof-.13,-.699,.223,.059,.012,.021);
      rod('black',[X,roof-.07,-.54],[X,roof-.13,-.73],.014);
      // Windshield with very subtle tint; no opaque screen in the driver's view.
      const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute([left,y+.04,-1.30,right,y+.04,-1.30,right-.16,roof,-.48,left+.16,roof,-.48],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();b.add('glass',g);
    }
    b.finish();root.userData={realisticCabin:true,radioAnchor:[radioX,radioY,radioZ+.012],fleetWheel:wheel,needles,info,profile:P,dialR,materials:mats};
    return root;
  }
  function update(v) {
    const d=v?.c?.userData;if(!d?.realisticCabin)return;
    const p=d.profile,mph=Math.abs(v.v||0)*2.236936,rpm=v.rd?.rpm??v.rpm??800,red=v.rd?.p.red??v.K?.road?.red??7000;
    const steering=v.rd?.steerAngle;if(Number.isFinite(steering))d.fleetWheel.rotation.z=-steering*8.5;else d.fleetWheel.rotation.z=-(v.st||0)*2.8;
    const revMax=(Math.round((v.K?.road?.red||7000)/1000)+1)*1000;
    d.needles[0].rotation.z=Math.PI*1.25-clamp(mph/p.max)*Math.PI*1.5;
    d.needles[1].rotation.z=Math.PI*1.25-clamp(rpm/Math.max(red,revMax))*Math.PI*1.5;
    const gear=v.rd?.gear??v.gear??(v.v<-.2?-1:1),key=Math.round(mph)+':'+gear;
    if(v.m?.userData.realisticExterior&&surfaceMats){
      const brake=clamp(v.rd?.brake||0);
      surfaceMats[5].emissive.setRGB(.50*brake,.010*brake,.006*brake);
      surfaceMats[5].emissiveIntensity=1.4;
    }
    if(d.info&&d.displayKey!==key){d.displayKey=key;const {ctx:c,canvas,t}=d.info,W=canvas.width,H=canvas.height;c.fillStyle='#0b1118';c.fillRect(0,0,W,H);c.fillStyle='#dbe9fa';c.font='700 136px sans-serif';c.textAlign='center';c.fillText(gear<0?'R':gear===0?'N':String(gear),W/2,175);c.font='500 82px sans-serif';c.fillText(Math.round(mph)+' MPH',W/2,300);t.needsUpdate=true;}
  }
  // A player owns only one full-detail car at a time. Split its fused geometry
  // into surface batches, retaining original meshes/rigs, instance paint and
  // the low-cost opaque geometry used for background traffic.
  let surfaceMats;
  function surfaces(){
    if(surfaceMats)return surfaceMats;
    const paint=new T3.MeshPhysicalMaterial({vertexColors:true,side:T3.DoubleSide,metalness:.62,roughness:.25,clearcoat:1,clearcoatRoughness:.13});
    const plastic=paintMat({roughness:.62,metalness:.03});
    const metal=paintMat({roughness:.27,metalness:.85});
    const rubber=paintMat({roughness:.94,metalness:0});
    const lamp=paintMat({roughness:.19,metalness:.12});
    const tail=paintMat({roughness:.2,metalness:.1});
    const glass=paintMat({roughness:.09,metalness:.12,transparent:true,opacity:.38,depthWrite:false});
    const plate=paintMat({roughness:.58,metalness:.05});
    if(typeof Gfx!=='undefined'&&Gfx.dress){Gfx.dress(paint,'paint');Gfx.dress(metal,'metal');}
    return surfaceMats=[paint,plastic,metal,rubber,lamp,tail,glass,plate];
  }
  function splitSurfaces(mesh,p,wheel=false,plain=false){
    const old=mesh?.geometry;if(!old?.index||!old.attributes.color)return;
    const g=old.clone(),pos=g.attributes.position,col=g.attributes.color,c=Array.from({length:13},(_,i)=>C(carCol(i)[0])),b=Array.from({length:8},()=>[]);
    for(let i=0;i<g.index.count;i+=3){
      const a=g.index.getX(i),n=g.index.getX(i+1),d=g.index.getX(i+2),r=col.getX(a),G=col.getY(a),B=col.getZ(a);
      let slot=0,err=Infinity;for(let j=0;j<c.length;j++){const q=c[j],e=(q.r-r)**2+(q.g-G)**2+(q.b-B)**2;if(e<err){err=e;slot=j;}}
      let m=slot===0?0:slot===3||slot===7||slot===11?2:slot===6||slot===8?4:slot===2?5:slot===4?7:wheel?3:1;
      if(!wheel&&slot===1&&(pos.getY(a)+pos.getY(n)+pos.getY(d))/3>p.hood-.085&&Math.abs((pos.getZ(a)+pos.getZ(n)+pos.getZ(d))/3)<p.L-.09)m=6;
      b[m].push(a,n,d);
    }
    g.clearGroups();let offset=0;const ix=[];
    b.forEach((q,m)=>{if(q.length){g.addGroup(offset,q.length,m);for(const j of q)ix.push(j);offset+=q.length;}});
    g.setIndex(ix);g.userData.shared=false;mesh.geometry=g;mesh.material=plain?surfaces().map((m,i)=>i===6?m:MAT.car):surfaces();
    if(!old.userData.shared)old.dispose();
  }
  function outside(v,any){ // any: also the plain cars, whose windows are dark otherwise (ride-along.js)
    if(!v?.c?.userData?.realisticCabin||!any&&!profiles[v.K?.k]||v.m.userData.realisticExterior)return;
    const p=v.c.userData.profile,body=v.m.isInstancedMesh?v.m:v.m.children.find(o=>o.isInstancedMesh);
    if(!body)return;
    splitSurfaces(body,p,false,any&&!profiles[v.K?.k]);
    if(!any||profiles[v.K?.k])for(const w of v.m.userData.roadWheels||[]){
      const m=w.spin.children.find(o=>o.isMesh);if(m)splitSurfaces(m,p,true);
      // Calipers move with steering/suspension, but do not rotate with the rim.
      if(w.pivot&&w.pivot.position.x){const r=v.K.road?.radius||.345,cal=new T3.Mesh(rounded(.045,r*.43,r*.27,.012),material(v.K.t==='l'?'#9d2828':'#575a5f',.42,.24));cal.position.set(Math.sign(w.pivot.position.x)*.065,r*.12,r*.43);cal.name='fixed brake caliper';w.pivot.add(cal);}
    }
    // The glazing is genuinely see-through on the detailed car. Seats,
    // headrests and the dashboard are visible in chase/around-car views,
    // without rendering the full first-person cabin twice.
    const shell=new T3.Group(),mats={soft:material(p.seat,.69,0,'leather'),insert:material(p.insert,.85),dash:material(p.upper,.82),metal:material(p.trim,.35,.55),black:material('#101215',.9)},b=builder(shell,mats);
    const seatZ=p.layout==='supercar'?.25:.33,seatY=.50;
    for(const k of [-1,1]){
      const x=k*.38;
      b.box('soft',x,seatY+.12,seatZ,.44,.15,.52,.065);
      b.box('soft',x,seatY+.38,seatZ+.19,.44,.58,.16,.065,-.16);
      b.box('insert',x,seatY+.39,seatZ+.10,.29,.43,.06,.03,-.16);
      for(const side of [-1,1])b.rod('metal',[x+side*.075,seatY+.60,seatZ+.23],[x+side*.075,seatY+.74,seatZ+.25],.009);
      b.box('soft',x,Math.min(p.roof-.12,seatY+.72),seatZ+.25,.27,.17,.14,.06);
    }
    if(p.layout!=='supercar'){b.box('soft',0,.60,1.04,1.35,.17,.48,.062);b.box('soft',0,.79,1.25,1.35,.40,.13,.05,-.13);for(const x of [-.45,0,.45])b.box('soft',x,Math.min(p.roof-.15,1.09),1.32,.22,.145,.12,.045);}
    b.box('dash',0,p.hood-.035,-.78,p.width*1.68,.15,.40,.045);b.tor('black',-.38,p.hood-.04,-.49,.17,.018,-.23);b.finish();shell.name='visible cabin through glazing';v.m.add(shell);
    v.m.userData.realisticExterior=true;
    // The body shop still expects a setColorAt-compatible vehicle root.
    if(!v.m.setColorAt&&body.setColorAt){v.m.setColorAt=(i,c)=>{body.setColorAt(i,c);v.c.userData.materials.paint.color.copy(c);};Object.defineProperty(v.m,'instanceColor',{get:()=>body.instanceColor});}
  }
  // All material batches are owned by the cabin. disposeTree can dispose a
  // material multiple times safely; the shared bump maps are not removed.
  return {make,update,outside,profiles,profile,rounded};
})();
{
  const prior=cockpit;
  cockpit=function(type,col,M){
    if(type==='car'&&!M?.offroad&&!M?.ride&&M?.k!=='slingshot')return VehicleRealism.make(M||MOTORS.commuter,col);
    return prior(type,col,M);
  };
  const priorOn=Drive.on;
  Drive.on=function(...args){priorOn.apply(this,args);VehicleRealism.outside(Game.veh);};
  const priorUpdate=Drive.update;
  Drive.update=function(dt){priorUpdate.call(this,dt);const v=Game.veh;VehicleRealism.update(v);};
}
