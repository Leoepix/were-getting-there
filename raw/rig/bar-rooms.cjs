/* The bars, restaurants, arcade and apartments (js/bar-rooms.js), with "python3 play.py PORT" running:
     node raw/rig/bar-rooms.cjs [PORT] [ale,ralphs,dal,velvet,pulse,manayunk] [PICTURE FOLDER]
   Walks every room from its door in 10 cm steps on both floors, and says which E can't be reached.
   Rooms are independent, so they can run at once. */
const [,,port=8172,which='ale,ralphs,dal,velvet,pulse,manayunk',shots]=process.argv;
const CAM={ale:[[0,1.7,-.9,0,-.05],[-1.8,1.7,-11.4,2.7,-.08],[4.2,1.7,-1.1,.5,-.05],[1.2,5.6,-10.9,2.9,-.1],[-3,5.6,-10.8,-2.5,-.1]],
 ralphs:[[0,1.7,-.8,0,-.06],[.6,1.7,-17.2,2.95,-.08],[1.6,1.7,-18.9,.5,-.1],[1.9,5.4,-10.9,2.75,-.12],[-.3,1.7,-9.4,-.1,-.05]],
 dal:[[.9,1.7,-.8,.2,-.08],[1.2,1.7,-9.6,2.6,-.1],[-.3,1.7,-6.6,1.1,-.12]],
 velvet:[[0,1.75,-1,0,-.02],[5,1.75,-8,.5,0],[0,2.5,-14.6,3.14,-.08],[-3,1.7,-9,1.1,-.05]],
 pulse:[[0,1.7,-.9,0,-.03],[1.5,1.6,-9.8,.25,-.02],[-3.4,1.7,-9,3.6,-.08]],
 manayunk:[[0,1.7,-.9,0,-.06],[-1.2,1.7,-9.6,.2,-.1],[1.5,5.25,-9.9,.8,-.1],[1.5,5.25,-5.4,.75,-.12],[1.6,5.25,-4.4,2.4,-.1]]};
require('./page.cjs')(port,shots,async({p,step})=>{
 for(const id of which.split(',')){
  await step(id,async id=>{
   await Indoors.begin(id);
   tick(2);const P=Game.P,S=.3,at=[P.x,P.y,P.z,P.yaw],key=(x,y,z)=>Math.round(x/S)+','+Math.round(z/S)+','+Math.round(y*1.1),seen=new Map([[key(...at),at]]),q=[at];
   while(q.length&&seen.size<16000){const [a,b,c]=q.pop();for(const [dx,dz] of[[S,0],[-S,0],[0,S],[0,-S]]){P.x=a;P.y=b;P.z=c;for(let i=0;i<3;i++)Rebuild.move(dx/3,dz/3);if(Math.hypot(P.x-a,P.z-c)<.12)continue;const k=key(P.x,P.y,P.z);if(!seen.has(k)){const v=[P.x,P.y,P.z];seen.set(k,v);q.push(v)}}}
   const L=[...seen.values()],miss=Inn.th.filter(t=>!L.some(([x,y,z])=>Math.abs(y-IY-t.y)<1.2&&Math.hypot(x-t.x,z-t.z)<t.r-.15)).map(t=>(typeof t.t==='function'?t.t():t.t)+'@'+(t.x-IX).toFixed(1)+','+t.z.toFixed(1)),
    out=L.filter(([x,y,z])=>z>1||Math.abs(x-IX)>9||z<-28).length;let tri=0,calls=0;Inn.G.traverse(m=>{if(m.isMesh){calls++;tri+=(m.geometry.index?.count||0)/3}});
   [P.x,P.y,P.z]=at;return {cells:seen.size,up:L.filter(c=>c[1]-IY>3).length,uses:Inn.th.length,miss,out,tri,calls,bad:miss.length||out?1:0}},id);
  if(shots)for(const [i,c] of CAM[id].entries()){await p.evaluate(c=>{if(typeof Me!=='undefined'&&Me.G)Me.G.visible=false;window.cam0??=Hero.camera;Hero.camera=()=>{W.cam.position.set(IX+c[0],IY+c[1],c[2]);W.cam.rotation.set(c[4],c[3],0,'YXZ');W.cam.fov=75;W.cam.updateProjectionMatrix();W.cam.updateMatrixWorld()};document.body.classList.add('bare');tick(2);window.renderFrame=draws;tick(1);window.renderFrame=()=>{}},c);await p.screenshot({path:`${shots}/${id}-${i}.png`})}
  await p.evaluate(()=>{if(window.cam0)Hero.camera=cam0;if(SideRoom.on)SideRoom.drop();tick(1)})
 }
});
