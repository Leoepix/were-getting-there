/* The engine owns camera, physics, streaming and removal. Survey content is
   attached to the same 128 m tile as its colliders and ground triangles. */
const Survey=(()=>{
 let data,enabled=false,library,wallMat,roofMat;
 async function load(){
  if(!CityScale.metric)return;
  data=await Geography.init();
  library=architecture(T3);library.clear();wallMat=library.material;
  roofMat=new T3.MeshLambertMaterial({color:0x817d78,side:T3.DoubleSide});
 }
 const at=(x,z)=>enabled&&data.tiles[Math.floor(x/128)*4096+Math.floor(z/128)];
 const tile=t=>enabled&&data.tiles[tkey(t.i,t.j)];
 // A generator, like the paint it calls: Rebuild.build does a piece of it a frame.
 function* pavement(t,D,mesh,lower=false){
  const resolution=3;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128*resolution;
  const g=canvas.getContext('2d'),x=t.i*128,z=t.j*128;
  g.scale(resolution,resolution);g.translate(-x,-z);g.lineJoin=g.lineCap='round';
  const ground=!lower&&(yield* GroundCover.base(t,D,g));
  if(!ground){g.fillStyle='#b4afa3';g.fillRect(x,z,128,128)}
  if(!lower&&typeof Industry!=='undefined')Industry.paint(t,g);
  function line(pts,width,col){
   if(!pts.length)return;
   g.beginPath();g.lineWidth=width;g.strokeStyle=col;g.moveTo(...pts[0]);
   for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.stroke()
  }
  const g0=g,road=new RoadSurface.Drape(x,z,(a,b)=>Rebuild.sample(a,b,lower?1:0));
  if(lower){
   const g=road,line=(...a)=>road.line(...a);
   g0.fillStyle=ROAD;g0.fillRect(x,z,128,128);g.lineCap='butt';
   const {axis,fork,ramp}=Rebuild.vine;
   const white='#f2eee1',gold='#efb431';
   // Interpolate paint across the actual abutment sections. Split stripes
   // at the merges so there is no solid shoulder across a ramp entrance.
   function stripe(side,offset,west,east,w,col,skip=()=>false){
    let path=[];
    for(let i=1;i<axis.length;i++){
     const [a,b]=axis[i-1],[u,v]=axis[i],n=Math.ceil((u-a)/2);
     for(let j=0;j<n;j++){
      const X=a+(u-a)*j/n,Z=b+(v-b)*j/n;
      if(skip(X)){line(path,w,col);path=[];continue}
      const f=clamp((-1034-X)/62,0,1),h=clamp((X-753)/71,0,1);
      const dz=side*(offset*1.013*(1-f-h)+west*f+east*h);
      path.push([X,Z+dz])
     }
    }
    line(path,w,col)
   }
   for(const [path,sign] of [[fork,1],[ramp,-1]]){
    for(const side of [-1,1]){
     const points=path.filter(([a])=>sign>0?a<=-1010:a<=-918);
     line(points.map(([a,b])=>[a,b+side*2.12]),.16,sign===side?white:gold)
    }
   }
   stripe(1,0,0,0,1.1,'#beb9a8',a=>a< -1055||a>765);
   for(const side of [-1,1]){
    stripe(side,1.35,.52,side>0?2.0:1.15,.16,gold);
    stripe(side,12.35,15.08,side>0?12.5:8.4,.17,white,
      a=>side>0?a>-1020&&a< -968:a>-928&&a< -859);
    g.setLineDash([3.05,9.15]);
    stripe(side,5,5.37,side>0?5.5:4.72,.17,white);
    stripe(side,8.65,10.23,side>0?9:8.4,.17,white,a=>side<0&&a>790);
    g.setLineDash([])
   }
  }else{
  // Beside a highway a steep face is the side of its cut.
  // Under a bridge deck at 30th Street it is the street that runs on the deck.
  // One on its own bridge has its paint lifted onto the deck (map/under/).
  road.bridge=RoadSurface.bridges(D.ride);
  road.steep=(ny,x,z)=>StationRoads.above(x,z)||Cuts.under(x,z)||ny<.3||ny<.91&&HighwayPhase.near(t,x,z,16);
  function fill(layer,color){
   g.fillStyle=color;
   for(const polygon of D[layer]||[]){
    g.beginPath();
    for(const ring of polygon){for(const [i,[a,b]] of ring.entries())i?g.lineTo(a,b):g.moveTo(a,b);g.closePath()}
    g.fill('evenodd')
   }
  }
  if(!ground)fill('park','#869967');if(!D.banks&&!D.wild)fill('water','#56818e');if(!D.wild)fill('river','#407c90');
  // The survey knows the sidewalk better than a halo round each centreline.
  const lay=(p,w,c)=>ground&&c==='#c8bfb0'||road.line(p,w,c);
  yield* StreetsPhase.pavement(t,D,road,lay);road.pass++;yield;
  HighwayPhase.paint(road,D,lay);road.pass++;yield;
  if(typeof Winter!=="undefined")Winter.paint(t,D,road,lay);road.pass++;yield;
  yield* StreetsPhase.bikePaint(road,D,lay);yield;
  for(let [p] of D.a){line(p,2,'#837973');line(p,.32,'#494745')}
  }
  const map=new T3.CanvasTexture(canvas);map.colorSpace=T3.SRGBColorSpace;map.anisotropy=4;
  const geom=mesh.geometry,pts=geom.attributes.position,uv=[];
  for(let i=0;i<pts.count;i++)uv.push((pts.getX(i)-x)/128,1-(pts.getZ(i)-z)/128);
  geom.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));
  mesh.material=GroundCover.material(t,map);
  if(lower){
   // The floor of the cut is asphalt throughout, the same as a deck.
   map.dispose();mesh.material.dispose();const c=C(ROAD),n=pts.count,a=new Float32Array(n*3);
   for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);
   geom.setAttribute('color',new T3.BufferAttribute(a,3));geom.setAttribute('glow',new T3.BufferAttribute(new Float32Array(n),1));mesh.material=MAT.vc
  }
  road.build(t.group,lower?'I-676 markings':'Street surface')
 }
 const AIRPORT=9030;   // the terminal: pale concrete with bands of windows, which seed 38 gives an office
 function build(t,group){
  const D=tile(t);if(!D)return;
  
  const T=T3,height=Rebuild.surface, district=t.j>9?3:t.j<-11?4:t.i<-18?2:t.i<-8?1:0;
  library.begin(tkey(t.i,t.j));
  const walls=[],uv=[],colors=[],roofs=[],bays=[],models=[];
  t.surveyCount=0;
  for(const [h,rings,sides,fid] of D.b){
   const fronts=fid===AIRPORT?rings[0].map(()=>1):sides; // glass on every side
   const points=rings.flat(),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),ys=points.map(p=>height(...p)),base=Math.max(...ys),top=base+h,bottom=Math.max(Math.min(...ys)-1,Rails.lid(rings[0],Math.min(...ys)-1,base+2));
   const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
   
   if(West.omit(cx,cz))continue;
   // Pier decks and tanks the city files as buildings: js/industry.js draws them.
   if(typeof Industry!=='undefined'&&Industry.omit(fid)){t.surveyCount++;continue}
   if(HighwayPhase.plaza(t,fid,rings[0],h)){t.surveyCount++;continue}
   const garage=typeof ParkingDecks!=='undefined'&&ParkingDecks.begin(t,fid,rings,top);
   const terminal=typeof Terminal69!=='undefined'&&Terminal69.owns(fid);
   if(terminal)Terminal69.colliders(t);
   else for(const ring of rings)for(let i=0;i<ring.length;i++){
    const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length],w=Math.hypot(c-a,d-b);
    if(w<.05)continue;
    if(garage&&ring===rings[0]&&i===garage.L.edge){ParkingDecks.wall(t,garage,ring[i],ring[(i+1)%ring.length],bottom,top);continue}
    if(garage?.L.gaps){for(const [p,q,way] of ParkingDecks.pieces(garage,ring[i],ring[(i+1)%ring.length])){const m=(p+q)/2/w,o=addCol(a+(c-a)*m,b+(d-b)*m,(q-p)/2,.065,Math.atan2(b-d,c-a),'tower');o.y0=bottom;o.y1=way?garage.roof-.05:top;o.fid=fid;t.colO.push(o)}continue}
    const o=addCol((a+c)/2,(b+d)/2,w/2,.065,Math.atan2(b-d,c-a),'tower');
    o.y0=typeof OuterLandmarks!=='undefined'&&OuterLandmarks.lift(fid)?base+OuterLandmarks.lift(fid):bottom;o.y1=top;o.fid=fid;t.colO.push(o)
   }
  const vectors=rings.map(r=>r.map(p=>new T.Vector2(...p))),faces=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1)),flat=vectors.flat();
  if(faces.length)t.surveyCount++;
  const claim=fid===AIRPORT?{block:'office',party:0}:typeof Models!=='undefined'&&faces.length&&Models.claim({cx,cz,fid,h,fronts,ring:rings[0],area:Math.abs(T.ShapeUtils.area(vectors[0])),use:(data.uses[fid]||['unknown'])[0],zone:(data.uses[fid]||[])[1]||'',kind:(data.uses[fid]||[])[2]||'',back:(data.uses[fid]||[])[3]||0});
  if(claim){
   const use=(data.uses[fid]||['unknown'])[0];if(pilotKit(cx,cz))(t.useCounts??={})[use]=(t.useCounts[use]||0)+1;
   models.push({claim,h,rings,fronts,fid,base,top,bottom,cx,cz,area:Math.abs(T.ShapeUtils.area(vectors[0])),use,zone:(data.uses[fid]||[])[1]||'',kind:(data.uses[fid]||[])[2]||'',party:claim.party,
    seed:fid===AIRPORT?38:Math.abs(Math.imul(Math.round(xs[0]*100),17389)^Math.imul(Math.round(zs[0]*100),3191))%65521});
   continue
  }
  for(const face of faces){
   let [a,b,c]=face.map(i=>flat[i]);
   for(let p of [c,b,a])roofs.push(p.x,top,p.y)
  }
  const seed=Math.abs(Math.imul(Math.round(xs[0]*100),17389)^Math.imul(Math.round(zs[0]*100),3191))%65521;
  const area=Math.abs(T.ShapeUtils.area(vectors[0]));
  const south=t.j+.5>Math.abs(t.i+.5),east=t.i+.5>Math.abs(t.j+.5);
  let kit=district;
  if(h<16&&area<310)kit=district===2?2:district===4?4:3;
  if(east)kit=h<17?(area>750?6:3):h<34&&area>900?6:0;
  if(south&&typeof southStyle==='function')kit=southStyle(cx,cz,h,area,seed);
  const style=library.style(kit,h,seed,area);style.south=south;
  const pilot=pilotKit(cx,cz),[use='unknown',zone='']=data.uses[fid]||[];
  Object.assign(style,{pilot,use,zone,x:cx,z:cz});
  if(pilot){
   pilot.apply(style,use,h,area);
   if(pilot!==SouthKit)style.south=false;
   (t.useCounts??={})[use]=(t.useCounts[use]||0)+1
  }
  for(let ring of rings)for(let i=0;i<ring.length;i++){
   let [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length],w=Math.hypot(c-a,d-b);
   const face=ring===rings[0]?fronts[i]:1;
   const street=Math.abs(face)===2;
   const n=Math.max(1,Math.round(w/style.bay)),door=street&&w>2.05?(seed%2?n-1:0):-1;
   const store=pilot?street&&w>=3&&(use==="shop"||use==="mixed"):style.k!==6&&street&&w>6&&(style.k===0||style.k===1||h>16||seed%4===0);
   const type=!face||w<1.25?0:store?3:style.k===6?4:street?2:1;
   const ground=height((a+c)/2,(b+d)/2)+.32;
   const m=Math.max(1,Math.round((top-ground)/3.2)),lo=(bottom-ground)*m/(top-ground);
   if(street&&w>2.05&&top-ground>2.95)library.detail(style,a,b,c,d,ground,top,Math.sign(face),n,door,store);
   walls.push(a,bottom,b,c,bottom,d,c,top,d,a,bottom,b,c,top,d,a,top,b);
   uv.push(0,lo,n,lo,n,m,0,lo,n,m,0,m);
   for(let j=0;j<6;j++){colors.push(style.tint.r,style.tint.g,style.tint.b);bays.push(style.k,door,type,seed%251)}
  }
 }
 if(models.length)Models.draw(t,group,models);
 if(!walls.length)return;
 for(let [vs,mat] of [[walls,wallMat],[roofs,roofMat]]){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.computeVertexNormals();
  if(vs===walls){g.setAttribute('bay',new T.Float32BufferAttribute(bays,4));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))}
  const shell=new T.Mesh(g,mat);shell.castShadow=true;shell.receiveShadow=true;group.add(shell)
 }
}
 return {load,build,at,tile,pavement,enable(){enabled=true},get data(){return data},
 update(pos){if(enabled)library.update(W.city,pos.x,pos.z)},
 drop(t){if(enabled)library.drop(tkey(t.i,t.j))}}
})();
