// Office lobbies and masonry shop bays share the building's true wall plane.
const CenterKit={
 apply(s,use,h,area){
  if(use==='industrial')s.k=6;
  else if(h>39)s.k=5;
  else if(use==='office'||use==='civic')s.k=0;
  else if(use==='house'||use==='mixed')s.k=3;
  s.bay=s.k===5?2.35:s.k===0?3.25:s.bay;
  s.trim=s.k===5?0x304452:0xd2bd9c;
  s.accent=[0x24483e,0x343e4e,0x734036,0x333338][s.seed%4]
 },
 detail(place,s,len,y,top,n,door,store){
  if(!store&&s.use!=='office'&&s.k!==5)return false;
  const width=len/n,h=Math.min(3.5,top-y-.25);
  for(let i=0;i<=n;i++)place(.08+i*(len-.16)/n,y+h/2,.09,.15,h,.2,s.trim);
  place(len/2,y+h-.14,.19,len,.25,.42,s.accent);
  if(door>=0){
   const x=(door+.5)*width;
   place(x,y+h-.22,.62,Math.min(width,3.6),.12,1.24,s.trim);
   for(const d of [-1,1])place(x+d*width*.34,y+h*.43,.13,.09,h*.86,.12,0xbba37a)
  }
  if(top-y>5)place(len/2,top-.22,.1,len,.34,.23,s.trim);
  return true
 }
};
function pilotKit(x,z){
 if(x< -6050||x>2340||z< -1650||z>6800)return null;
 if(x< -1550-.36*z)return typeof WestKit==='undefined'?null:WestKit;
 if(z>1020+.16*x)return SouthKit;
 if(x>1050&&z<750)return OldKit;
 return CenterKit
}
