/* Building positions are in city coordinates. The model envelope includes
   porches, cornices and stairs, so the clearance test covers those too. */
'use strict';
const Architecture = (() => {
  const surveys = new Map(), geometry = new Map();
  const scale=CityScale.units;
  for (const [x,z,w,d,ry,h] of StudySites.lots) {
    const k=tkey(Math.floor(x*scale/TILE),Math.floor(z*scale/TILE));
    if (!surveys.has(k)) surveys.set(k,[]);
    surveys.get(k).push({x:x*scale,z:z*scale,w:w*scale,d:d*scale,ry,h});
  }
  function model(L) {
    if (L.church || L.mural!==undefined || L.st===1 || L.st===2 || L.nm ||
        !['row','big','infill'].includes(L.k) || L.h>24 || L.w>23 || L.w<1.75 || L.d<3) return;
    const hood=L.H.n, q=hash2(Math.round(L.x*10),Math.round(L.z*10));
    let region;
    if (/West Philadelphia|Cobbs Creek|Mantua|Carroll Park|Spruce Hill|Cedar Park|University City|Powelton|Parkside|Kingsessing|Southwest|Eastwick|Overbrook|Wynnefield|Elmwood/.test(hood)) region='west';
    else if (/Fishtown|Kensington|Harrowgate|Port Richmond|Frankford|Bridesburg|Tacony|Torresdale|Mayfair|Bustleton|Rhawnhurst|Fox Chase|Somerton|Holmesburg|Northeast|Oxford Circle|Castor|Lawncrest|Pennypack|Parkwood|Wissinoming/.test(hood)) region='east';
    else if (/Queen Village|Society Hill|Old City|Bella Vista|South Philly|South Philadelphia|Point Breeze|Passyunk|Whitman|Pennsport|Grays Ferry|Graduate Hospital|Italian Market|Hawthorne|Girard Estate/.test(hood)) region='south';
    else if (['north','stone','yunk','twin'].includes(L.H.k) || /North Philly|Temple|Fairmount|Brewerytown|Rittenhouse|Spring Garden|Germantown|Strawberry Mansion|Girard|Olney/.test(hood)) region='north';
    else if (L.H.k==='south'||L.H.k==='old') region='south';
    else if (L.H.k==='ne') region='east';
    else if (L.H.k==='west') region='west';
    else return;
    if (L.w>=8 && L.d>=5 && L.h>=7 && L.w/L.d>1.1 && q<.65) return 'brick_apartment';
    let style='row';
    if (region==='east' && /Rhawnhurst|Bustleton|Somerton|Northeast|Fox Chase|Pennypack|Torresdale/.test(hood) && q<.55 || L.w>=8 || L.h>=13 || /Kingsessing|Southwest|Elmwood/.test(hood) && q<.75) style='apartment';
    else if (/Queen Village|Society Hill|Old City|Rittenhouse|Spruce Hill|Powelton|Cedar Park|Spring Garden|Fairmount/.test(hood) && q<.74 ||
             region==='north' && q<.19 || region==='east' && L.w>=5 && q<.04) style='ornate';
    return region+'_'+style;
  }
  function box(L) { return [L.x,L.z,L.w/2,L.d/2,L.ry]; }
  // Test full road strips, including alleys missing from the transit graph.
  function roadConflict(L) {
    const b=box(L), r=Math.hypot(b[2],b[3]);
    function crosses(x,z,dx,dz,len,width) {
      const a=x+dx/2,c=z+dz/2;
      if (Math.abs(a-L.x)>r+Math.abs(dx)/2+width || Math.abs(c-L.z)>r+Math.abs(dz)/2+width) return false;
      return obbHit(b,[a,c,width,len/2,Math.atan2(dx,dz)],.12);
    }
    const reach=r+25;
    for(let i=Math.floor((L.x-reach)/FC);i<=Math.floor((L.x+reach)/FC);i++)
      for(let j=Math.floor((L.z-reach)/FC);j<=Math.floor((L.z+reach)/FC);j++){
        const k=i*8192+j;
        for(const [ri,x,z,x1,z1,s] of FH.get(k)||[]) {
          const a=ROADS[ri];
          if (a.gone || a.kd(s)===2) continue;
          const dx=x1-x,dz=z1-z;
          if(crosses(x,z,dx,dz,Math.hypot(dx,dz),a.w+(a.bfb ? SW+1 : a.c ? .25 : 1))) return true;
        }
        for(const e of District.cells.get(k)||[])
          if(crosses(e.x,e.z,e.dx,e.dz,e.len,e.r.w+.18))return true;
      }
    return false;
  }
  function occupied(L,accepted) {
    const b=box(L), r=Math.hypot(b[2],b[3]);
    for(const q of accepted) if(Math.abs(q[0]-L.x)<r+q[2]+q[3] && Math.abs(q[1]-L.z)<r+q[2]+q[3] && obbHit(b,q,.005))return true;
    for(let i=Math.floor((L.x-r)/CC);i<=Math.floor((L.x+r)/CC);i++)
      for(let j=Math.floor((L.z-r)/CC);j<=Math.floor((L.z+r)/CC);j++)
        for(const o of COL.get(ckey(i,j))||[]) if(o.y0<=-1e8 && obbHit(b,[o.x,o.z,o.w,o.d,Math.atan2(o.s,o.c)],.005))return true;
    return false;
  }
  function surveyed(site) {
    const {x,z,w,d,ry}=site;
    const main=roadAt(x,z,26), side=District.near(x,z,26);
    const a=side && (!main || side.d<main.d) ? side : main;
    if(!a || keepNear(x,z,-1) || isWater(x,z) || inPark(x,z)) return;
    const p=a.r.pos(a.s), facing=(p.x-x)*Math.sin(ry)+(p.z-z)*Math.cos(ry);
    const fl=clamp(Math.round(site.h/3.15),2,12);
    return {x,z,w,d,ry:ry+(facing<0?Math.PI:0),fl,h:fl*3.05,k:'infill',survey:true,
      H:hoodAt(x,z),n:0,q:Math.floor(hash2(x*10,z*10)*9999),shop:-1,st:0,c:'#995942',lit:.4};
  }
  function plan(T) {
    const fitted=[], accepted=[], sites=surveys.get(tkey(T.i,T.j))||[];
    const spots=spotsByTile.get(tkey(T.i,T.j))||[];
    const measured=sites.map(surveyed).filter(Boolean);
    const existing=T.lots, priority=L=>L.church||L.k==='civic'||L.st===1||L.nm;
    const candidates=[...existing.filter(priority),...measured,...existing.filter(L=>!priority(L))];
    for(const L of candidates) {
      const x=L.x,z=L.z,s=Math.sin(L.ry),c=Math.cos(L.ry);
      const blocked=roadConflict(L)||lotInRoad(L);
      let placed=false;
      for(const shift of blocked?[.5,1,1.6,2.4,3.2]:[0]) {
        L.x=x-shift*s; L.z=z-shift*c;
        if (shift && (L.k==='wing'||L.rear||keepNear(L.x,L.z,-1)||isWater(L.x,L.z)||inPark(L.x,L.z)||roadConflict(L)||lotInRoad(L))) continue;
        if ((L.survey||shift) && spots.some(([a,b])=>Math.abs(a-L.x)<30 && Math.abs(b-L.z)<30 &&
            Math.abs((a-L.x)*c-(b-L.z)*s)<L.w/2+1 && Math.abs((a-L.x)*s+(b-L.z)*c)<L.d/2+1))continue;
        if (occupied(L,accepted)||overCut(L.x,L.z,1)||lotOnRail(L))continue;
        placed=true;
        if(shift)L.shift=shift;
        break;
      }
      if(!placed)continue;
      L.model=model(L);
      accepted.push(box(L));
      fitted.push(L);
    }
    T.lots=fitted;
  }
  let brickMaterials;
  function material(key) {
    if (key!=='brick_apartment') return MAT.vc;
    if (!brickMaterials) brickMaterials=['0.png','1.jpg','2.jpg'].map(file=>{
      const map=new T3.TextureLoader().load('img/brick-'+file);
      map.wrapS=map.wrapT=T3.RepeatWrapping;
      map.colorSpace=T3.SRGBColorSpace;
      return new T3.MeshStandardMaterial({map,roughness:.88,side:T3.DoubleSide});
    });
    return brickMaterials;
  }
  function mesh(key) {
    if (!geometry.has(key)) {
      const geo=fuse([{m:KIT.m[key],col:i=>MESHDRegions.colors[i]}]);
      if (key==='brick_apartment') {
        const m=KIT.m[key];
        geo.setAttribute('uv',new T3.BufferAttribute(m.uv.map(v=>6*v-3),2));
        let start=0;
        while(start<m.i.length) {
          const slot=m.s[m.i[start]];
          let end=start+3;
          while(end<m.i.length && m.s[m.i[end]]===slot) end+=3;
          geo.addGroup(start,end-start,slot);
          start=end;
        }
      }
      geo.userData.shared=true;
      geometry.set(key,geo);
    }
    return geometry.get(key);
  }
  function near(T,G) {
    const groups=new Map();
    for(const L of T.lots) if(L.model) {
      if(!groups.has(L.model))groups.set(L.model,[]);
      groups.get(L.model).push(L);
    }
    for(const [key,list] of groups) {
      const m=new T3.InstancedMesh(mesh(key),material(key),list.length);
      m.userData.region=true;
      list.forEach((L,i)=>{
        const mat=new T3.Matrix4().makeRotationY(L.ry);
        mat.scale(V3(L.w/6,L.h/10,L.d/12)).setPosition(L.x,L.y,L.z);
        m.setMatrixAt(i,mat);
        m.setColorAt(i,new T3.Color().setScalar(.74+.32*hash2(L.x|0,L.z|0)));
      });
      m.castShadow=m.receiveShadow=true;
      G.add(m);
    }
  }
  function tower(b,y) {
    const [x,z,w,d,ry]=b.o;
    const landmark=[
      [-289.86,-144.17,'tech',1121],[-209.50,-132.96,'comcast',975],
      [-193.04,-9.83,'one',945],[-164.04,38.75,'two',848]
    ].find(([a,c])=>Math.hypot(x-a,z-c)<3 && b.h>100);
    if(!landmark)return false;
    const key='tower_'+landmark[2];
    b.h=landmark[3]*.3048*CityScale.units;
    const m=new T3.Mesh(mesh(key),MAT.vc);
    m.name=key; m.position.set(x,y,z); m.rotation.y=ry;
    m.scale.set(w/3,b.h/10,d/6);
    m.castShadow=m.receiveShadow=true;
    W.far.add(m);
    return true;
  }
  return {plan,near,tower,roadConflict,box};
})();
