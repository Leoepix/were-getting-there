/* West Philadelphia. Keep the measured shell and use the shared facade
   atlas. Adapt the post/rail pattern from raw/blender/come85.py porch()
   to the actual door bay and the width of each street-facing edge. */
const WestKit=(()=>{
 const brick=[0x974b35,0xab6248,0x893f30,0x964832,0x854539,0xb9825c];
 const paint=[[0xf1e2bd,0x28534c],[0xe1d1ad,0x6a302d],[0xe4e2cd,0x344a58],[0xd2c3aa,0x594432]];
 function apply(s,use,h,area){
  const seed=s.seed>>>0;
  const row=use==='house'||use==='apartment'||use==='unknown';
  let k=2,bay=2.45,colors=brick,[trim,accent]=paint[(seed>>>5)%paint.length];
  if(h>40||(use==='office'&&h>21)){
   k=5;bay=2.1;colors=[0x788f9e,0x77949c,0x687e8c,0x9bafb5];trim=0x415761;accent=0x869ba1
  }else if(use==='industrial'){
   k=6;bay=3.7;colors=[0x834c3a,0x995a40,0x926952];trim=0x383e41;accent=0x604439
  }else if(use==='civic'||use==='office'||area>650||h>16){
   k=7;bay=3.1;colors=[0x99523f,0x874536,0xa7644b,0xae9073];trim=0xe0d2b9;accent=0x662e33
  }else if(!row)bay=2.95;
  const tint=new T3.Color(colors[seed%colors.length]),base=new T3.Color(colors[0]);
  tint.r/=base.r;tint.g/=base.g;tint.b/=base.b;
  Object.assign(s,{k,bay,tint,trim,accent,seed,porch:k===2&&row&&area<320})
 }
 function detail(place,s,len,ground,top,n,door,store){
  if(!s.porch||store||door<0||n<2||len>10)return false;
  const {trim,accent,seed}=s,mid=len/2,bay=len/n,entry=(door+.5)*bay;
  const depth=(seed&8)?1.24:1.04,post=(seed&16)?.17:.115;
  const floor=(top-ground)/Math.round((top-ground)/3.2),roof=ground+Math.min(2.8,top-ground-.41,floor*.91);
  // Frieze, projecting cap and paired end brackets.
  place(mid,top-.22,.08,len,.26,.2,accent);
  place(mid,top-.07,.14,len,.14,.32,trim);
  for(const x of [.19,len-.19])place(x,top-.29,.16,.18,.31,.27,trim);
  place(mid,ground-.35,depth/2,len-.08,.7,depth,0x89837a);
  place(mid,roof,depth/2,len,.14,depth+.18,accent);
  place(mid,roof-.13,depth,len,.14,.13,trim);
  const count=len>6.6?3:2;
  for(let i=0;i<count;i++){
   const x=.2+(len-.4)*i/(count-1);
   place(x,(ground+roof)/2,depth-.09,post,roof-ground,post,trim);
   place(x,ground+.32,depth-.09,.26,.64,.26,accent);
   place(x,roof-.26,depth-.09,.3,.15,.23,trim)
  }
  // Leave the end bay clear so the railing never closes off a door.
  const w=len-bay-.2,rail=door===0?bay+w/2:.2+w/2;
  place(rail,ground+.79,depth-.09,w,.09,.11,trim);
  place(rail,ground+.34,depth-.09,w,.58,.11,accent);
  for(let i=0;i<2;i++)place(entry,ground-.09-.16*i,depth+.14+i*.26,Math.min(1.45,bay-.14),.18,.29,0xada697);
  return true
 }
 return {apply,detail}
})();
