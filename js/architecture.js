/* Shared parametric facades. Each row is a kit, each column a reusable bay.
   All distances are metres. Entrances and trim follow the wall's local axes. */
function architecture(T){
 const kits=[
  ['Market stone',3.5,['#c3b49d','#ded3bd','#a39787'],'#434d50','#997342'],
  ['Rail district',3.35,['#926453','#997c69','#b19f85'],'#293d42','#505f61'],
  ['West Victorian',2.65,['#974b35','#ad6a49','#b68a65','#894a3a'],'#f2dfb6','#336059'],
  ['South row',2.18,['#98472f','#ba6242','#a14939','#e2c6a1','#824030'],'#f4e8d7','#733832'],
  ['North terrace',2.55,['#824536','#ad523a','#91624f','#c89467'],'#e2c4a1','#313f48'],
  ['Curtain wall',2.05,['#788f9e','#a7b6be','#698595'],'#46525e','#607983'],
  ['Warehouses',3.7,['#834c3a','#986452','#95604a'],'#313d44','#5e342d'],
  ['Campus',3.1,['#99523f','#ac745a','#c3aa8a'],'#e6d9bf','#812d3a']
 ];
 const N=256,canvas=document.createElement('canvas');canvas.width=canvas.height=N*8;
 const g=canvas.getContext('2d');
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function glass(x,y,w,h,cols,rows,trim,lit){
  rect(x-6,y-7,w+12,h+15,'#201d20a0');rect(x-3,y-3,w+6,h+6,trim);
  let grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,lit?'#ac7e4a':'#243242');grad.addColorStop(.62,lit?'#ffe4ab':'#536d7c');grad.addColorStop(1,lit?'#cca470':'#1f2e38');
  rect(x,y,w,h,grad);rect(x,y,w,10,'#11182766');rect(x+4,y+5,w*.14,h-8,'#ffffff17');
  for(let i=1;i<cols;i++)rect(x+w*i/cols-1.5,y,3,h,trim);
  for(let i=1;i<rows;i++)rect(x,y+h*i/rows-2,w,4,trim)
 }
 kits.forEach(([,bay,palette,trim,accent],k)=>{
  for(let col=0;col<8;col++){
   g.save();g.translate(col*N,k*N);
   const stone=k===0||k===1,tower=k===5,unit=stone?32:6.4;
   let seed=k+23;function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
   rect(0,0,N,N,palette[0]);
   for(let j=0;j<N/unit;j++){
    let w=stone?128:32;
    for(let i=-1;i<N/w;i++){
     let x=i*w+(j%2)*w/2,y=j*unit;
     rect(x<0?0:x,y,Math.min(w,N-x,x+w),unit,'rgba(30,18,10,'+random()*.14+')');
     rect(Math.max(0,x),y,Math.min(w,N-x,x+w),stone?1.5:.85,'#ffebce55');
     if(x>=0&&x<N)rect(x,y,1,unit,'#f2d5b655')
    }
   }
   if(col===0){g.restore();continue}
   if(col===4||col===5){
    let door=col===4?accent:['#183e43','#263f4d','#682d23','#26443e','#544741'][k%5];
    rect(59,47,138,209,'#231f22');rect(65,52,126,204,trim);rect(73,59,110,197,door);
    glass(81,64,94,27,3,1,'#b89c75',false);
    glass(85,109,86,61,k===2?3:1,2,door,false);
    for(let a of [85,131]){rect(a,181,40,60,'#00000065');rect(a+3,184,35,55,door)}
    rect(166,174,7,15,'#deb464');rect(54,40,148,9,trim)
   }else if(col===6){
    glass(6,61,244,167,3,1,'#233033',false);rect(0,10,N,40,accent);rect(0,47,N,3,'#eacb83');rect(0,233,N,23,'#3a3734')
   }else if(col===7){
    rect(17,55,222,201,'#353436');for(let y=62;y<256;y+=10)rect(22,y,212,9,'#86857d')
   }else{
    let w=tower?239:k===6?191:k===2?132:k===3?122:154;
    let x=(256-w)/2,y=tower?14:k===4?60:46,h=tower?226:k===6?132:155;
    if(k===2||k===4){
     g.fillStyle=trim;g.beginPath();g.ellipse(128,y,w/2+10,25,0,Math.PI,2*Math.PI);g.fill();
     g.fillStyle=accent;g.beginPath();g.ellipse(128,y,w/2-2,15,0,Math.PI,2*Math.PI);g.fill()
    }
    glass(x,y,w,h,k===6?5:k===2||k===7?3:k===3?1:2,k===6?4:2,trim,col===3);
    if(col===2&&!tower){rect(x,y,w,40,'#d2c8b8');for(let a=0;a<40;a+=5)rect(x,y+a,w,1,'#756e61')}
    if(!tower){rect(x-13,y+h+9,w+26,9,'#00000055');rect(x-11,y+h+3,w+22,9,trim);if(k!==2&&k!==4)rect(x-9,y-16,w+18,10,trim)}
   }
   g.restore()
  }
 });
 const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.flipY=false;
 atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter;
 const material=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,vertexColors:true});material.defines={TALLFOG:''};
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec4 bay; varying vec4 vBay;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvBay=bay;');
  shader.fragmentShader='varying vec4 vBay;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 cell=floor(vMapUv);
   float r=fract(sin(dot(cell+vBay.ww,vec2(12.9898,78.233)))*43758.5453);
   float tile=r<.065?3.:(r<.34?2.:1.);
   if(vBay.z<.5||cell.y<0.) tile=0.;
   else if(cell.y==0.){
    if(cell.x==vBay.y)tile=4.+mod(vBay.w,2.);
    else if(vBay.z==3.)tile=6.;
    else if(vBay.z==4.)tile=7.;
   }
   vec2 uvCell=vec2(fract(vMapUv.x),1.-fract(vMapUv.y));
   vec4 paint=texture2D(map,(vec2(tile,vBay.x)+clamp(uvCell,.005,.995))/8.);
   // Tint the masonry while keeping glass and painted trim neutral.
   if(tile>0.5&&uvCell.x>.18&&uvCell.x<.82&&uvCell.y>.12&&uvCell.y<.9)
    paint.rgb/=mix(vec3(1.),max(vColor.rgb,vec3(.08)),.86);
   diffuseColor*=paint;
  `)
 };
 // Shared unit box pool. Batches of details are activated only near the camera.
 const box=new T.BoxGeometry(1,1,1),trimMat=new T.MeshLambertMaterial(),matrix=new T.Matrix4(),color=new T.Color();
 let chunks,active,owner;
 function begin(k){owner=k}
 function drop(k){active.get(k)?.removeFromParent();active.get(k)?.dispose();active.delete(k);chunks.delete(k)}
 function clear(){
  if(active)for(let mesh of active.values()){mesh.removeFromParent();mesh.dispose()}
  active=new Map();chunks=new Map()
 }
 function update(parent,x,z){
  for(let [id,list] of chunks){
   const near=Math.hypot(list.x-x,list.z-z)<138;
   if(!near&&active.has(id)){let mesh=active.get(id);mesh.removeFromParent();mesh.dispose();active.delete(id)}
   if(!near||active.has(id))continue;
   let mesh=new T.InstancedMesh(box,trimMat,list.length);mesh.castShadow=mesh.receiveShadow=true;
   list.forEach(([u,v,w,a,b,c,angle,tint],i)=>{
    matrix.makeRotationY(angle);matrix.scale(new T.Vector3(a,b,c));matrix.setPosition(u,v,w);
    mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint))
   });
   active.set(id,mesh);parent.add(mesh)
  }
 }
 function style(d,h,seed,area){
  let k=h>40?5:d===1&&area>850?6:d===4&&area>550?7:d;
  let [,bay,palette,trim,accent]=kits[k];
  const tint=new T.Color(palette[seed%palette.length]);
  let ref=new T.Color(palette[0]);tint.r/=ref.r;tint.g/=ref.g;tint.b/=ref.b;
  return {k,bay,trim,accent,tint,seed}
 }
 function detail(style,a,b,c,d,ground,top,side,n,door,store){
  const {k,trim,accent,seed}=style,len=Math.hypot(c-a,d-b),dx=(c-a)/len,dz=(d-b)/len;
  const angle=-Math.atan2(dz,dx),cx=Math.floor((a+c)/80),cz=Math.floor((b+d)/80),id=owner;
  if(!chunks.has(id))chunks.set(id,Object.assign([],{x:cx*40+20,z:cz*40+20}));
  let out=chunks.get(id);
  function place(offset,y,depth,w,h,l,col){
   out.push([a+dx*offset+side*dz*depth,y,b+dz*offset-side*dx*depth,w,h,l,angle,col])
  }
  if(style.pilot?.detail(place,style,len,ground,top,n,door,store))return;
  if(style.south&&southDetail(place,style,len,ground,top,n,door,store))return;
  place(len/2,top-.23,.08,len,.25,.24,trim);
  place(len/2,top-.06,.14,len+.08,.12,.36,accent);
  if(k===0||k===1||k===7)for(let i=0;i<=n;i++)place(i*len/n,(top+ground)/2,.055,.22,top-ground,.16,trim);
  if(door<0)return;
  let center=(door+.5)*len/n,wide=len/n*.55;
  if(store){
   place(len/2,ground+2.67,.52,len,.16,1.1,accent);
   place(len/2,ground+2.51,1,len,.22,.12,accent);
   for(let i=0;i<=n;i++)place(i*len/n,ground+1.25,.07,.13,2.5,.18,trim);
  }else{
   let porch=k===2&&len>3.5;
   let span=porch?len:wide+.43,mid=porch?len/2:center;
   place(mid,ground+2.72,porch?.7:.31,span,.16,porch?1.5:.72,accent);
   place(mid,ground+2.83,porch?.7:.31,span+.09,.08,porch?1.54:.74,trim);
   if(porch)for(let sign of [-1,1])place(mid+sign*(span/2-.18),ground+1.34,1.22,.14,2.68,.14,trim);
   for(let i=0;i<3;i++)place(center,ground-.085-i*.145,.17+i*.30,wide+.34,.17,.34,0xa39c92);
   for(let sign of [-1,1])place(center+sign*(wide/2+.045),ground+1.21,.065,.085,2.42,.14,trim);
   if(k===3&&seed%3===0)place(len/2,ground+3.12,.085,len,.13,.23,trim)
  }
 }
 return {material,style,detail,clear,update,begin,drop}
}
