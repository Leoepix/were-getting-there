/* Old City. Reuse the game's Elfreth's Alley masonry and shutter colors
   (sights.js) and the loft window rhythm (Town.B). All horizontal locations
   are measured along the actual street wall, including each corner return. */
'use strict';
const OldKit=(()=>{
 const alley=[0x9a4c38,0x8d4633,0xa5583f,0x7f3f30,0x9c5037,0x924632];
 const shutters=[0x1f4f7a,0x88282b,0x2f5a3a,0x34443e,0x4a2f5a,0x1c1d20,0x7a2430,0x296266];
 const iron=[0x20423d,0x293d45,0x493c36,0x6f332c,0x304137,0x34343d];
 const loft=[0x874532,0x90503c,0x6f4336,0xa15c42,0x805346,0xa66a48];
 const limestone=[0xc9b99f,0xe2d7bf,0xb6aa97,0xceb697];
 const ivory=0xefe9da,stone=0xc9c0ac,brass=0xc2a169;
 // Base swatches from the existing facade atlas. Shader tint multiplies
 // linear RGB, so ratios must be computed after sRGB conversion.
 const base={0:0xc3b49d,3:0x98472f,6:0x834c3a,7:0x99523f};
 function apply(style,use,h,area){
  const seed=style.seed>>>0;
  if(h>40||style.k===5||area<12||h<3)return style;
  const pick=(palette,s=0)=>palette[(seed>>>s)%palette.length];
  const merchant=use==='shop'||use==='mixed';
  const mill=use==='industrial'||!merchant&&use!=='civic'&&use!=='house'&&area>=470&&h<30;
  const home=use==='house'||(use==='apartment'||use==='unknown')&&area<210&&h<16;
  let paint;
  if(mill){
   style.oldFrame='loft';style.k=6;style.bay=3.42;
   style.trim=pick([0xb99f84,0xc2ad94,0x997d66],4);style.accent=pick(iron,7);paint=pick(loft)
  }else if(home){
   style.oldFrame='georgian';style.k=3;style.bay=1.92+(seed%4)*.075;
   style.trim=ivory;style.accent=pick(shutters,4);paint=pick(alley)
  }else if(merchant){
   style.oldFrame='merchant';style.k=seed%5===0?0:7;style.bay=2.56+(seed%3)*.14;
   style.trim=pick([0xe2d5bd,0xb5ac95,0xceb797],4);style.accent=pick(iron,6);
   paint=style.k===0?pick(limestone):pick(alley)
  }else{
   style.oldFrame='masonry';style.k=use==='civic'||h>24?0:7;style.bay=style.k===0?3.25:2.67;
   style.trim=style.k===0?0xe5dac4:stone;style.accent=pick(iron,6);
   paint=style.k===0?pick(limestone):pick(loft)
  }
  const ref=style.tint.clone().set(base[style.k]);
  style.tint.set(paint);
  style.tint.r/=ref.r;style.tint.g/=ref.g;style.tint.b/=ref.b;
  return style
 }
 function detail(place,style,len,ground,top,n,door,store){
  const {oldFrame:frame,trim,accent,seed}=style;
  const height=top-ground;
  if(!frame||len<2.05||height<2.95||n<1)return false;
  const floors=Math.max(1,Math.round(height/3.2)),pitch=height/floors,bay=len/n;
  const dwelling=frame==='georgian',loft=frame==='loft';
  const shop=store||frame==='merchant';
  const cap=dwelling?ivory:loft?trim:accent;
  // Three layers of a projecting cornice. Keep the crest at the actual roof.
  place(len/2,top-.29,.072,len,.16,.16,cap);
  place(len/2,top-.15,.148,len,.12,.31,cap);
  place(len/2,top-.046,.165,len,.092,.35,loft?accent:trim);
  if(!loft&&len<=26){
   const count=Math.min(16,Math.max(3,Math.round(len/(dwelling?.41:.68))));
   for(let i=0;i<count;i++)place((i+.5)*len/count,top-.252,.176,.106,.15,.094,trim)
  }
  // Align trim with the shader's repeated window cells, without covering
  // the wall's blank party faces. The library calls us on street faces only.
  if(dwelling){
   const pane=bay*.4766;
   if(len<16)for(let j=0;j<Math.min(floors,4);j++)for(let i=0;i<n;i++){
    if(!j&&(i===door||shop))continue;
    const x=(i+.5)*bay,y=ground+(j+.518)*pitch;
    place(x,y-.33*pitch,.083,pane+.21,.078,.185,stone);
    if(j===0||seed%3!==1){
     const width=bay*.157;
     for(const side of [-1,1])
      place(x+side*(pane/2+.071+width/2),y,.048,width,.629*pitch,.076,accent)
    }
   }
  }else{
   // Heavy warehouse piers or smaller fluted storefront pilasters.
   const stride=Math.max(1,Math.ceil(n/18));
   for(let i=0;i<=n;i+=stride){
    const x=Math.max(.112,Math.min(len-.112,i*bay));
    const low=shop?ground+pitch*.91:ground;
    if(top-low>.48)place(x,(top+low-.33)/2,.065,loft?.24:.15,top-low-.33,.16,loft?0x733e30:trim)
   }
   if(!loft){
    for(let j=1;j<Math.min(floors,9);j++)
     place(len/2,ground+j*pitch,.067,len,.116,.155,trim)
   }else if(n<=12){
    for(let j=1;j<Math.min(floors,5);j++)for(let i=0;i<n;i++){
     // Projecting stone sills and an iron anchor plate on alternate piers.
     const x=(i+.5)*bay,y=ground+j*pitch;
     place(x,y+.283*pitch,.092,.81*bay,.108,.20,trim);
     if(i%2===0&&i>0)place(i*bay,y,.164,.18,.18,.045,accent)
    }
   }
  }
  if(shop){
   // Cast-iron fronts have dark shafts, stepped capitals, display plinths,
   // transom bars and narrow brass lines above the windows.
   const band=ground+.877*pitch;
   place(len/2,band,.11,len,.16*pitch,.24,accent);
   place(len/2,band+.073*pitch,.185,len,.04,.15,brass);
   place(len/2,band-.068*pitch,.16,len,.04,.13,trim);
   for(let i=0;i<=n&&n<=20;i++){
    const x=Math.max(.102,Math.min(len-.102,i*bay));
    place(x,ground+.401*pitch,.089,.153,.802*pitch,.188,accent);
    place(x,ground+.18,.134,.201,.36,.273,accent);
    place(x,ground+.77*pitch,.14,.204,.119,.298,trim);
    if(i===door||i===n||!store)continue;
    place((i+.5)*bay,ground+.05*pitch,.063,bay-.153,.1*pitch,.147,accent);
    place((i+.5)*bay,ground+.641*pitch,.036,bay-.153,.073,.087,accent)
   }
  }else if(loft){
   const lintel=ground+.844*pitch;
   place(len/2,lintel,.159,len,.19,.372,accent);
   place(len/2,lintel+.123,.198,len,.07,.438,trim)
  }
  if(door>=0&&door<n){
   const x=(door+.5)*bay,w=Math.min(bay*.79,bay*.51+.218);
   const casing=shop?accent:trim;
   for(const side of [-1,1])place(x+side*w*.5,ground+.403*pitch,.082,.105,.806*pitch,.173,casing);
   place(x,ground+.812*pitch,.106,w+.17,.142,.234,casing);
   if(dwelling&&!shop){
    // Painted paneled door, with the atlas fanlight left exposed.
    const leaf=.414*bay;
    place(x,ground+.317*pitch,.03,leaf,.634*pitch,.066,accent);
    for(const side of [-1,1])for(const j of [0,1,2])
     place(x+side*leaf*.232,ground+(.115+j*.19)*pitch,.073,.175*leaf,.144*pitch,.037,accent);
    place(x+.14*bay,ground+.309*pitch,.115,.054,.119,.05,brass);
    place(x,ground+.848*pitch,.17,w+.32,.1,.365,ivory)
   }
   if(!shop&&!loft){
    const stair=Math.min(bay*.88,w+.26);
    for(let j=0;j<3;j++)place(x,ground-.063-j*.107,.118+.225*j,stair,.125,.24,stone)
   }
  }
  return true
 }
 return {apply,detail}
})();
