/* South Philly. The footprint, street-facing edges, door positions and
   observed roof elevation belong to the city compiler. This kit only dresses
   the facade. All dimensions are face-local metres. */
const SouthKit=(()=>{
 // Brick and stone colors from Town.WALL. Original market canvas colors
 // from Sights' 9th Street stalls. The facade atlas is multiplied in linear RGB.
 const base=[0xc3b49d,0x926453,0x974b35,0x98472f,0x824536,0x788f9e,0x834c3a,0x99523f];
 const brick=[0x8f4a36,0x7c4030,0xa05c42,0x96543e,0xa56a4c,0xb08a62];
 const stone=[0xd8ccb4,0xb98f70,0xc9c4b6,0xb7b1a4,0xd8dcdc];
 const metal=[0x788f9e,0x68818a,0x869ba0,0x657985];
 const canvas=[0xc8202a,0x2f8f4a,0x2f5fa8,0xd8a02a];
 const enamel=[0x315146,0x833633,0x3c5168,0xaf5a37,0x245954,0x542e3f];
 const ivory=0xf1ede2,iron=0x293437,brass=0xc49b58;
 const pick=(a,s)=>a[s%a.length];
 function linear(c){
  const q=c/255;
  return q<.04045?q/12.92:Math.pow((q+.055)/1.055,2.4)
 }
 function apply(style,use,h,area){
  const {x,z,seed}=style,retail=use==='shop'||use==='mixed';
  // S 9th centerline 6753–6983. The corridor picks the awning design,
  // never the building use. Houses next to stalls keep their own fronts.
  const market=retail&&z>1403&&z<1906&&Math.abs(x-504.3+.167*(z-1403.31))<25;
  const passyunk=retail&&z>2382&&z<2943&&Math.abs(x+(.91*(z-2504))-8)<28;
  style.south=true;
  style.southUse=use;
  if(use==='house'||use==='unknown')return style;
  const s=seed>>>0;
  let kit,bay,palette,trim=ivory,accent=pick(enamel,s);
  if(retail){
   // Preserve taller mixed-use towers. Keep narrow brick shops on closely
   // spaced bays and use the wider glazing rhythm of the strip shop model.
   const broad=area>550&&use==='shop';
   kit=h>40?5:broad?0:7;
   bay=broad?3.1:market?1.95:2.12;
   style.shopFront=market?'market':passyunk?'blade':broad?'arcade':pick(['enamel','blade','awning'],(s>>>4));
   if(market)accent=pick(canvas,s);
   palette=kit===0?stone:kit===5?metal:brick;
  }else if(use==='industrial'){
   kit=6;bay=3.78;palette=brick;trim=iron;accent=pick([0x624338,0x3d555b,0x53585a],s);
  }else if(use==='office'){
   kit=h>30||area>800&&s%3===0?5:0;
   bay=kit===5?2.15:3.36;palette=kit===5?metal:stone;
   trim=0x596567;accent=iron;
  }else if(use==='civic'){
   kit=s%4===0?0:7;
   bay=3.12;palette=kit===0?stone:brick;
   trim=0xdbcbaa;accent=0x463d34;
  }else if(use==='apartment'){
   kit=h>40?5:7;bay=kit===5?2.15:2.61;palette=kit===5?metal:brick;
   trim=0xd6c7ad;accent=iron;
  }else return style;
  const rgb=pick(palette,s>>>3),ref=base[kit];
  const ratio=shift=>linear(rgb>>shift&255)/linear(ref>>shift&255);
  style.tint.r=ratio(16);style.tint.g=ratio(8);style.tint.b=ratio(0);
  Object.assign(style,{k:kit,bay,trim,accent});
  return style
 }
 function detail(place,style,len,ground,top,n,door,store){
  const {southUse:use,shopFront:front,seed,trim,accent}=style;
  if(!use||use==='unknown'||use==='house'||use==='industrial')return false;
  if(n<1||len<2.05||top-ground<2.95)return false;
  const center=len*.5,bay=len/n,H=top-ground;
  const story=H/Math.max(1,Math.round(H/3.2));
  const head=Math.max(2.44,Math.min(story*.85,3.4,H-.37));
  const y=ground+head,hasDoor=door>=0&&door<n;
  const entry=(door+.5)*bay;
  // The facade datum is raised by 32 cm. Tie shop thresholds back to the
  // actual pavement with a stone sill and step, inside their own door bay.
  function threshold(width){
   place(entry,ground-.08,.112,width,.16,.244,0xb8b2a6);
   place(entry,ground-.245,.205,width+.045,.17,.43,0x9f9d95);
  }
  // Do not put the fallback rowhouse stoop on secondary commercial faces.
  place(center,top-.09,.09,len,.17,.22,trim);
  if(use==='mixed'||use==='civic'){
   place(center,top-.23,.067,len,.11,.16,accent);
  }
  if(use==='shop'||use==='mixed'){
   if(!store)return true;
   // Painted bulkhead, display window surrounds and recessed glass entrance.
   const frame=front==='market'||front==='enamel'?accent:iron;
   const posts=Math.max(1,Math.ceil(n/11));
   for(let i=0;i<=n;i+=posts){
    place(Math.min(len-.06,Math.max(.06,bay*i)),ground+head/2,.05,.12,head,.13,frame);
   }
   if(hasDoor){
    for(const dir of [-1,1]){
     place(entry+dir*bay*.293,ground+head/2,.054,.085,head,.13,frame);
    }
    threshold(bay*.69);
    place(entry,ground+head*.46,.058,bay*.54,head*.91,.09,0x29404b);
    place(entry,ground+head*.78,.122,bay*.54,.055,.047,frame);
    place(entry,ground+head*.24,.127,bay*.54,.075,.046,frame);
    place(entry+bay*.19,ground+head*.42,.145,.035,.4,.054,brass);
   }
   // Merchandise and placards sit flat against the display glazing.
   // The two shelf arrangements leave the doorway and transom free.
   if(hasDoor&&n>1&&n<=9){
    const mid=(door===0?1.5:door-.5)*bay;
    if(seed%3===0){
     place(mid,ground+.55,.06,bay*.81,.055,.14,0x96734e);
     for(let j=0;j<4;j++){
      const h=.16+.043*((seed+j*3)%5);
      place(mid+bay*.19*(j-1.5),ground+.578+h/2,.054,bay*.15,h,.092,pick(enamel,seed+j));
     }
    }else if(seed%3===1){
     place(mid+bay*.24,ground+head*.45,.045,.37,.49,.045,ivory);
     place(mid+bay*.24,ground+head*.45+.11,.075,.29,.09,.025,accent);
    }
   }
   const walk=hasDoor?door:-1;
   // Split the base rail at the entrance.
   for(const [l,r] of walk<0?[[0,n]]:[[0,walk],[walk+1,n]]){
    if(r>l)place((l+r)*bay/2,ground+.14,.056,(r-l)*bay,.28,.13,frame);
   }
   if(front==='market'||front==='awning'){
    // Original alternating canvas and a hanging valance, fitted to each
    // exposed frontage so corner shops turn onto the second street.
    const count=Math.min(14,Math.max(4,2*Math.round(len/1.08)));
    const width=len/count,depth=front==='market'?1.08:.71;
    for(let i=0;i<count;i++){
     const color=i%2?ivory:accent,u=width*(i+.5);
     place(u,y,depth*.5,width,.076,depth,color);
     place(u,y-.105,depth,width,.19,.046,color);
    }
    place(center,y+.115,.086,len,.14,.16,frame);
   }else if(front==='arcade'){
    // Original 6 m lease bays, grouped when a facade spans a whole block.
    const units=Math.min(9,Math.max(1,Math.round(len/6)));
    const width=len/units;
    place(center,y,.37,len,.16,.8,trim);
    for(let j=0;j<units;j++){
     place((j+.5)*width,y-.09,.782,width-.09,.32,.085,pick(enamel,seed+j));
    }
   }else{
    place(center,y-.03,.11,len,.38,.245,accent);
    place(center,y+.17,.14,len,.055,.32,brass);
    // Thin inset panels on painted fascias. No invented tenant lettering.
    const inset=Math.min(2.4,len*.41);
    for(const side of [-1,1]){
     place(center+side*len*.29,y-.03,.244,inset,.03,.017,ivory);
    }
    place(center,y-.03,.249,.185,.185,.029,brass);
    place(center,y-.03,.27,.122,.122,.022,accent);
    if(front==='blade'&&len>3.2&&H>3.9){
     const u=hasDoor&&door>=n/2?len-.24:.24;
     place(u,y+.37,.405,.072,.07,.84,iron);
     place(u,y-.036,.49,.117,.72,.58,accent);
     place(u,y-.36,.49,.129,.04,.6,brass);
     place(u,y-.036,.49,.127,.36,.36,ivory);
     place(u,y-.036,.49,.137,.23,.23,accent);
    }
   }
   return true;
  }
  if(use==='civic'){
   // Brick schoolhouse piers and a limestone lintel as in come85.school.
   const step=Math.max(1,Math.ceil(n/10));
   for(let j=0;j<=n;j+=step){
    const u=Math.min(len-.13,Math.max(.13,j*bay));
    place(u,ground+H*.48,.058,.24,H*.96,.155,trim);
   }
   if(hasDoor){
    threshold(bay*.8);
    place(entry,y,.21,bay*.88,.26,.46,trim);
    for(const dir of [-1,1])place(entry+dir*bay*.37,ground+head/2,.115,.135,head,.25,trim);
   }
  }else if(use==='office'||use==='apartment'){
   if(!hasDoor)return true;
   threshold(bay*.72);
   const wide=bay*.84;
   place(entry,y,.385,wide,.12,.81,accent);
   place(entry,y-.066,.79,wide,.105,.055,trim);
   for(const dir of [-1,1])place(entry+dir*wide*.41,ground+head/2,.055,.093,head,.13,accent);
   if(use==='office'){
    place(entry,ground+head*.47,.047,wide*.755,head*.94,.095,0x455c66);
    place(entry,ground+head*.47,.104,.06,head*.94,.052,trim);
    place(entry,ground+head*.4,.118,wide*.755,.074,.035,trim);
   }
  }else return false;
  return true
 }
 return {apply,detail}
})();
