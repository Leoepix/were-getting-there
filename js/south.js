/* South Philadelphia. The incoming polygon, its wall directions and its roof
   elevation stay authoritative. Districts here only guide material choices. */
'use strict';
function southStyle(x,z,h,area,seed) {
  const sports=z>4700 && z<5980 && x>-1050 && x<150;
  const port=z>6020 || x>1500 && z>2150 || x< -2250 && z>2900;
  if(sports && area>6000)return 7;
  if(port && area>=420 && h<=36)return 6;
  if(h>40)return 5;
  // Keep small brick fronts on both sides of the commercial corridors.
  if(area<230 && h<16.5)return 3;
  if(z<960 || h>24)return 0;
  if(area>=1100 && h<13 && z>2700)return 6;
  return area>730 || seed%4===0 ? 7 : 0;
}

// Return true if the face has its own entrance treatment. Other faces still
// receive the kit's regular steps, shop canopy and roof cap.
function southDetail(place,style,len,ground,top,n,door,store) {
  const {k,seed,trim,accent}=style;
  if(n<1 || len<2.05 || top-ground<2.95)return false;
  const bay=len/n;
  const height=top-ground;
  const floor=height/Math.max(1,Math.round(height/3.2));
  if(k===6){
    // A single run of metal flashing over loading doors. Scale supports by
    // the drawn bay spacing, skipping bays on very long waterfront sheds.
    const steel=0x475254,edge=0x9ba8a4;
    const head=ground+Math.min(floor*.86,height-.54);
    place(len*.5,top-.11,.065,len,.21,.2,steel);
    place(len*.5,head,.18,len,.15,.42,edge);
    const stride=Math.max(2,Math.ceil(n/10));
    for(let i=stride;i<n;i+=stride){
      place(i*bay,ground+(height-.24)*.5,.066,.17,height-.24,.18,steel);
    }
    if(door>=0 && door<n && bay>2.3){
      const mid=(door+.5)*bay;
      place(mid,head-.18,.11,bay*.64,.13,.24,accent);
      for(const side of [-1,1]){
        const x=mid+side*bay*.32;
        place(x,ground+.46,.09,.135,.92,.18,0xd59c37);
        place(x,ground+.73,.19,.135,.1,.025,steel);
      }
    }
    return true;
  }
  if(k!==3 || n<2 || door<0 || door>=n || height<5.3)return false;

  // Use the trim palette of the original Town.fronts. Keep the brackets clear
  // of the top windows and vary their spacing with the measured wall length.
  const paint=[0xe9e2d0,0x3d5a50,0x6d4034,0x2f4152,0xd8c79a,0x5b3b4c,0x8f8a7c][seed%7];
  if(seed%5!==0 && len<14){
    const count=Math.min(7,n*2+1);
    for(let j=0;j<count;j++){
      place(.24+(len-.48)*j/(count-1),top-.3,.155,.105,.23,.215,paint);
    }
  }
  if(store){
    // Striped valance on a subset of neighborhood shops.
    if(seed%3===1 && n<=7){
      for(let i=0;i<n;i++)place((i+.5)*bay,ground+2.51,1.066,bay*.4,.21,.018,trim);
    }
    return false;
  }
  const slot=door===0?1:door-1,mid=(slot+.5)*bay;
  if(seed%4===1 && bay>=1.65 && height>=floor*2){
    // Project a shallow wood-framed upper bay. Its lower edge stays above
    // head height so no decorative collision object narrows the sidewalk.
    const w=bay*.86,y=ground+1.5*floor;
    const h=Math.min(2.32,floor*.74);
    place(mid,y,.14,w,h,.31,paint);
    place(mid,y,.31,w*.84,h*.84,.035,0x415766);
    place(mid,y,.335,.06,h*.84,.035,trim);
    place(mid,y,.336,w*.84,.055,.036,trim);
    place(mid,y-h*.5,.18,w+.08,.115,.39,paint);
    place(mid,y+h*.5,.18,w+.08,.105,.39,trim);
  }else if(seed%5===2 && floor>=2.9){
    // Compact awning over the first window. Stay within its own bay.
    const y=ground+floor*.805,w=bay*.7;
    place(mid,y,.18,w,.065,.38,paint);
    place(mid,y-.07,.365,w,.11,.04,paint);
  }
  return false;
}
