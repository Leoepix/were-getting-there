/* Patrol utility, nose toward -Z. One shared atlas, no photo assets. */
const Patrol = (() => {
  const white = '#f3f5fa', ink = '#101723', blue = '#103989', gold = '#ffcb26';
  function paint(c) {
    const rect = (x,y,w,h,col) => { c.fillStyle=col; c.fillRect(x,y,w,h); };
    function poly(col,...p) {
      c.beginPath();
      for(let i=0;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
      c.closePath(); c.fillStyle=col; c.fill();
    }
    function dot(x,y,r,col) {
      c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
    }
    function label(t,x,y,h,w,col=blue) {
      c.font='900 '+h+'px Arial, sans-serif'; c.textAlign='center';
      c.fillStyle=col; c.fillText(t,x,y,w);
    }
    function shield(x,y) {
      c.save(); c.translate(x,y);
      for(const col of [white,blue,gold,blue]) {
        poly(col,0,-45,18,-39,30,-40,40,-28,34,-12,36,15,27,31,0,43,-27,31,-36,15,-34,-12,-40,-28,-30,-40,-18,-39);
        c.scale(.93,.93);
      }
      label('PHILADELPHIA',0,-23,9,62,gold);
      label('POLICE',0,-3,21,66,gold);
      dot(0,14,14,white); dot(0,14,11,gold);
      poly(blue,-8,20,-8,11,-4,11,0,3,4,11,8,11,8,20);
      rect(-17,29,34,3,gold); c.restore();
    }
    rect(0,0,1024,1024,white);
    rect(815,400,160,96,ink);
    for(const flip of [false,true]) {
      c.save(); c.translate(4,4+(flip?192:0));
      c.beginPath(); c.rect(-3,-2,946,184); c.clip();
      if(flip){c.translate(940,0);c.scale(-1,1);}
      rect(-3,155,946,28,ink); rect(10,158,920,4,'#455365');
      rect(0,120,940,5,'#d3dae3');
      poly(blue,285,155,336,155,458,0,406,0);
      poly(gold,264,155,278,155,398,0,384,0);
      for(const x of [282,482,673]) rect(x,0,2,155,'#8e99ab');
      for(const x of [435,626]) {rect(x,21,34,8,ink);rect(x,22,32,2,'#515b69');}
      for(const x of [180,760]) {
        dot(x,138,91,'#323b47'); dot(x,138,84,'#080b11');
      }
      rect(0,16,50,32,'#8697ab');rect(38,19,9,26,'#ff9236');
      rect(891,0,49,49,'#9c1734');rect(892,7,46,8,'#ff4852');
      if(flip){c.translate(940,0);c.scale(-1,1);}
      const X=x=>flip?940-x:x;
      shield(X(383),68);
      label('T33',X(245),30,22,49);
      label('DIAL',X(828),23,18,54); label('911',X(828),50,29,55);
      label('225106',X(38),83,14,59);
      c.restore();
    }
    // Fascia, grille mesh, projector lamps and tailgate.
    c.save(); c.translate(5,523);
    rect(0,128,380,50,ink);rect(67,104,246,37,ink);
    poly(ink,63,5,317,5,290,73,90,73);
    for(let y=12;y<70;y+=7) for(let x=83+y*.25;x<300-y*.25;x+=9)
      rect(x+(y%2)*4,y,4,2,'#495569');
    dot(190,36,15,'#a0b4c3');dot(190,36,12,blue);
    for(const x of [0,302]) {
      rect(x,6,78,43,ink);rect(x+4,11,70,4,'#f8ffff');
      for(const dx of [23,52]) {dot(x+dx,30,13,'#647991');dot(x+dx,30,9,'#e2f6ff');}
      rect(x+11,88,56,32,ink);rect(x+16,94,46,6,'#b6cfe6');
    }
    c.translate(400,0);
    rect(0,119,380,62,ink);rect(0,0,380,16,blue);
    for(const x of [0,310]) {
      rect(x,0,70,60,'#9d142c');rect(x+6,7,58,10,'#ff5260');rect(x+13,29,44,9,white);
    }
    label('POLICE',190,49,33,180); label('225106',310,90,18,82);
    rect(152,61,76,36,ink);rect(156,65,68,28,white);label('T33',190,87,21,58);
    for(let x=0;x<380;x+=38) rect(x,106,38,10,x%76?white:'#ce2036');
    c.restore();
    // Wheel face with stamped vents, brushed hub and five lugs.
    dot(900,612,94,'#10131a');dot(900,612,73,'#39424e');dot(900,612,69,ink);
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5; dot(900+51*Math.cos(a),612+51*Math.sin(a),11,'#040608');
    }
    dot(900,612,31,'#ccd3dc');dot(900,612,18,'#778391');
    for(let i=0;i<5;i++) dot(900+23*Math.cos(i*1.257),612+23*Math.sin(i*1.257),4,ink);
    label('POLICE',195,809,68,285);
    const glass=c.createLinearGradient(0,860,0,995);
    glass.addColorStop(0,'#425976');glass.addColorStop(.65,'#192939');glass.addColorStop(1,'#101721');
    rect(0,851,1010,160,glass);
    poly('#31455e',32,858,108,858,232,1000,156,1000);
    label('POLICE',610,894,27,155,white);
  }
  function build() {
    const g=new GB(), trim=new GB(), uv=[];
    // Each quad goes bottom left, bottom right, top right, top left as seen from outside.
    function face(a,b,d,e,x,y,w,h) {
      g.quad(a,b,d,e,white);
      for(const [u,v] of [[x,y+h],[x+w,y+h],[x+w,y],[x,y]]) uv.push(u/1024,1-v/1024);
    }
    const glass=[8,862,360,134], f=-2.35, r=2.35;
    const across=(z,y,w)=>[[-w,y,z],[w,y,z]];
    // Hood and roof run from windshield toward the viewer at the nose.
    const hood=across(f,1.01,.83), sill=across(-1.06,1.10,.91);
    const top=across(-.39,1.69,.76), end=across(1.98,1.68,.78), back=across(r,1.1,.85);
    function span(a,b,tex) {face(a[1],a[0],b[0],b[1],...tex);}
    span(hood,sill,[8,720,374,119]); span(sill,top,[423,862,374,134]);
    span(top,end,[400,720,370,112]);span(end,back,glass);
    span(across(f,.22,.83),hood,[5,523,380,162]);
    face([-.85,.22,r],[.85,.22,r],back[1],back[0],405,523,380,174);
    for(const s of [-1,1]) {
      const i=s<0?0:1;
      const belt=[hood[i],[.95*s,1.063,-1.99],sill[i],[.94*s,1.10,1.99],back[i]];
      for(let j=1;j<belt.length;j++) {
        const a=belt[j-1],b=belt[j], lo=p=>[p[0],.22,p[2]];
        const left=s<0?a:b,right=s<0?b:a;
        face(lo(left),lo(right),right,left,4+470-s*left[2]*200,s<0?4:196,(b[2]-a[2])*200,176);
      }
      // Close the shoulder where the hood and rear glass taper in.
      const pane=(a,b,d,e,tex)=>s<0?face(a,b,d,e,...tex):face(b,a,e,d,...tex);
      const paintUV=[420,730,300,90];
      pane(belt[0],belt[1],belt[2],belt[2],paintUV);

      const lower=z=>[s*(.91+.03*(z+1.06)/3.05),1.1,z];
      const upper=z=>[s*(.76+.02*(z+.39)/2.37),1.69-.01*(z+.39)/2.37,z];
      const posts=[[-1.06,-.39],[-.97,-.31],[-.01,-.01],[.08,.08],[1.01,.94],[1.17,1.10],[1.99,1.88],[2.35,1.98]];
      for(let j=1;j<posts.length;j++) {
        const [a,b]=posts[j-1], [d,e]=posts[j];
        pane(lower(a),j===7?back[i]:lower(d),upper(e),upper(b),j%2?paintUV:glass);
      }
      // Tire cross section, outside wall and recessed wheel center.
      for(const z of [-1.45,1.45]) {
        const ring=(k,w,radius)=>[s*w,.407+radius*Math.sin(k),z+radius*Math.cos(k)];
        // Keep the high contrast wheel arch readable from the chase camera.
        trim.add('cyl6',s*.997,.407,z,.066,.038,.066,'#afb8c4',{rz:Math.PI/2});
        for(let j=0;j<12;j++) {
          const a=(j-1)*Math.PI/10,b=j*Math.PI/10;
          const lip=t=>ring(t,.965,.432), outer=t=>ring(t,.954,.474);
          const base=t=>ring(t,.888,.474);
          pane(lip(a),lip(b),outer(b),outer(a),[872,435,36,36]);
          pane(outer(a),outer(b),base(b),base(a),[872,435,36,36]);
        }
        const profile=[[.76,.407],[.94,.407],[.985,.361],[.985,.249]];
        for(let j=0;j<16;j++) {
          const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
          for(let k=1;k<profile.length;k++) {
            const p=profile[k-1],q=profile[k];
            pane(ring(a,...p),ring(b,...p),ring(b,...q),ring(a,...q),[872,435,36,36]);
          }
          const pt=t=>ring(t,.985,.249), center=[s*.985,.407,z];
          const angles=s<0?[a,b]:[b,a];
          g.quad(pt(angles[0]),pt(angles[1]),center,center,white);
          g.i.length-=3; // triangle fan, omit collapsed half of each quad
          for(const t of [...angles,null,null]) uv.push((900+(t===null?0:68*Math.cos(t)))/1024,1-(612-(t===null?0:68*Math.sin(t)))/1024);
        }
      }
    }
    const body=g.geo();body.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));
    const mat=new T3.MeshStandardMaterial({map:canvasTex(1024,1024,paint),roughness:.39,metalness:.15,side:T3.DoubleSide});
    const shell=new T3.Mesh(body,mat); Gfx.adopt(shell,'car');
    // A-pillar searchlight on the driver side.
    trim.add('cyl',-.96,1.34,-.88,.079,.118,.079,ink,{rx:Math.PI/2});
    trim.add('cyl6',-.96,1.34,-.943,.063,.012,.063,'#c4d2dd',{rx:Math.PI/2});
    trim.box(-.938,1.26,-.88,.04,.145,.042,ink);
    for(const s of [-1,1]) {
      trim.box(.57*s,1.72,.78,.04,.04,1.98,ink);
      trim.box(.59*s,.55,-2.36,.20,.03,.02,'#aab7c3');
    }
    trim.box(0,.26,0,1.68,.12,4.64,ink);
    trim.box(0,1.69,1.96,1.62,.056,.27,white);
    trim.box(0,1.782,.02,1.43,.077,.24,'#98adc0');
    for(const s of [-1,1]) {
      trim.box(.44*s,1.725,.02,.12,.075,.21,ink);
      trim.box(.96*s,1.18,-.85,.21,.07,.076,ink);
      trim.box(1.044*s,1.23,-.84,.18,.135,.20,ink);
      trim.box(.43*s,.64,-2.41,.065,.76,.115,ink);
      trim.box(.67*s,.862,-2.36,.26,.045,.025,'#fffad9',{glow:1});
    }
    for(const y of [.39,.72,.97]) trim.box(0,y,-2.445,.87,.052,.06,ink);
    const root=new T3.Group();root.add(shell,trim.mesh());
    for(const s of [-1,1]) {
      const flash=new GB(),color=s<0?'#ff2435':'#225aff';
      flash.box(.35*s,1.79,.02,.665,.089,.251,color,{glow:6});
      flash.box(.24*s,.84,-2.365,.13,.049,.034,color,{glow:5});
      root.add(flash.mesh(MAT.vc,false));
    }
    root.children.forEach(m=>m.geometry.userData.shared=true);
    return root;
  }
  let template;
  return {mesh(){
    if(!template) template=build();
    const m=template.clone();
    m.userData.L=m.children.slice(2);
    return m;
  }};
})();
