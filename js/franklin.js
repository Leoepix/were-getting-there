/* Applied after scale conversion, before the final road, collision and grade
   indices. Only the Philadelphia landing, bridge and Camden landing change. */
function joinFranklinBridge() {
  const b=ROADS.find(r=>r.bfb);
  if(!b) return;
  // Resolve by landing instead of relying on generated road IDs.
  const landing=(name,p)=>ROADS.find(r=>!r.gone && r.n===name &&
    Math.hypot(r.p[0][0]-p[0],r.p[0][1]-p[1])<2);
  const west=landing('Vine Street Expressway',b.p[0]);
  const east=landing('North–South Freeway',b.p.at(-1));
  if(!west || !east) return;
  // The source stub used a rail offset of 18 at 0.3 scale. Keep clearance
  // for the two PATCO tracks without multiplying vehicle widths by 5/3.
  const oldLen=b.len;
  const heights=Array.from({length:b.Y.length},(_,i)=>b.hs(Math.min(oldLen,i*RS)));
  const path=b.cum.map(s=>{
    const p=b.pos(s,10*smooth(0,190,Math.min(s,oldLen-s)));
    return [p.x,p.z];
  });
  path[0]=west.p[0].slice();
  path[path.length-1]=east.p[0].slice();
  // Ease into the Camden bend and match the highway tangent at each end.
  for(const [i,r] of [[1,west],[path.length-2,east]]) {
    const p=r.pos(-15);
    path[i]=[p.x,p.z];
  }
  const shape=new Road(b.n,b.c,path);
  for(const key of ['p','cum','M','len']) b[key]=shape[key];
  b.w=9.1;
  const n=Math.ceil(b.len/RS)+1;
  b.K=new Uint8Array(n).fill(3);
  b.Y=new Float32Array(n);
  for(let i=0;i<n;i++){
    const s=Math.min(b.len,i*RS), u=s/b.len*oldLen/RS, j=Math.floor(u);
    const h=lerp(heights[j],heights[Math.min(j+1,heights.length-1)],u-j);
    // Keep the western crossing above I-95 and the Camden viaduct
    // above Delaware Avenue and Third until the descent to the plaza.
    const clearance=Math.min(16,west.hs(0)+s*.098,7.8+Math.max(0,780-s)*.046);
    b.Y[i]=lerp(Math.max(h,clearance),east.hs(0),smooth(935,b.len-RS,s));
    if(s>935) b.K[i]=4;
  }
  b.Y[0]=west.hs(0);
  b.lk=[[west,0,1],[east,0,1]];
  for(const [r,d] of [[west,1],[east,-1]]) {
    r.lk=r.lk||[null,null]; r.lk[0]=[b,d<0?1:0,d];
  }
  // Fifth is a surface junction. Preserve the depressed expressway west
  // of Franklin Square and the separate I-95 carriageways below the span.
  const fifth=ROADS.find(r=>r.n==='North 5th Street' && !r.gone &&
    Math.hypot(r.p[0][0]-633,r.p[0][1]+14)<3);
  if(!fifth) return;
  const a=fifth.hs(nearS(fifth,V3(683,0,-154)));
  for(let i=1;i<west.Y.length && i*RS<240;i++){
    const s=i*RS;
    west.Y[i]=lerp(lerp(b.Y[0],a,smooth(0,100,s)),west.Y[i],clamp((s-154)/86));
    if(s<155) west.K[i]=4;
  }
  // Sixth at Race sweeps northeast past Franklin Square into the
  // eastbound carriageway. Approximate aerial control points in half-scale city units.
  const join=west.pos(104,-4.3);
  const ramp=new Road('Benjamin Franklin Bridge eastbound',0,[
    [601.7,-129],[610,-128.4],[618,-129],[625,-131.5],[634,-137],
    [645,-144],[654,-149],[663,-152],[672,-153.5],[682,-154],
    [694,-153.5],[join.x,join.z]
  ]);
  Object.assign(ramp,{ramp:1,ow:1,w:4.1,h:west.i,to:west.n,franklin:true});
  const count=Math.ceil(ramp.len/RS)+1;
  ramp.K=new Uint8Array(count).fill(4);
  ramp.Y=Float32Array.from({length:count},(_,i)=>lerp(3.25,a,smooth(0,58,i*RS)));
  ROADS.push(ramp);
}

function franklinSpan(g) {
  const road=ROADS.find(r=>r.bfb), L=road.len;
  // DRPA tower spacing 1,750 ft. Midpoint from the Delaware aerial.
  const [x,z]=geoXZ(39.95285,-75.1343), mid=nearS(road,V3(x,0,z));
  const half=1750*.3048*CityScale.units/2;
  const T=[mid-half,mid+half], start=T[0]-174, end=T[1]+174;
  const blue='#5088b7', dark='#365b80', pale='#91b9d8', top=58;
  const P=(s,o,h=0)=>{
    const p=road.pos(s,o);
    return [p.x,surfY(road,s,p.x,p.z)+.065+h,p.z];
  };
  const rod=(a,b,r,c)=>g.rod(V3(...a),V3(...b),r,c);
  const strip=(s,e,o,u,h,k,c)=>g.quad(P(s,o,h),P(e,o,h),P(e,u,k),P(s,u,k),c);
  const width=road.w+SW-.1;
  for(let s=0;s<L;s+=4){
    const e=Math.min(s+4,L);
    strip(s,e,-width,width,0,0,'#505258');
    for(let i=-2.5;i<=2.5;i++) {
      const o=i*2.6;
      if(s%12===0 || Math.abs(i)===.5)
        strip(s,e,o-.075,o+.075,.035,.035,Math.abs(i)===.5?'#f7c758':'#faf6ed');
    }
    for(const d of [-1,1]){
      strip(s,e,d*9.1,d*9.24,.04,.04,'#f7f4ec');
      strip(s,e,d*9.4,d*width,.07,.07,'#999795');
      strip(s,e,d*width,d*width,.93,-.32,blue);
      rod(P(s,d*width,1.12),P(e,d*width,1.12),.098,pale);
      if(s>25 && s<L-135){
        const o=d*(width-.3);
        rod(P(s,o,-2.8),P(e,o,-2.8),.23,dark);
        rod(P(s,o,s%8?-.2:-2.8),P(e,o,s%8?-2.8:-.2),.17,blue);
      }
    }
  }
  function pier(s,o,w,d,tower){
    const p=road.pos(s,o), ry=road.ang(s);
    const base=isWater(p.x,p.z)?waterY(p.x,p.z)-2:terr(p.x,p.z)-1;
    const roof=tower?6:road.hs(s)-2.65;
    const q=roadAt(p.x,p.z,14,road.i);
    if(!tower && (roof-base<3 || q && q.d<q.r.w+w)) return;
    g.bx(p.x,base,p.z,w,roof-base,d,'#aaa69a',{ry});
  }
  for(let s=40;s<L-140;s+=32) if(Math.abs(s-mid)>half+14)
    for(const d of [-1,1]) pier(s,d*8,2.1,3,false);
  for(const s of T){
    const ry=road.ang(s),at=(o,y)=>{const p=road.pos(s,o);return [p.x,y,p.z]};
    for(const d of [-1,1]){
      const o=13*d,[x,,z]=at(o,0);
      pier(s,o,7,11,true);
      g.bx(x,6,z,2.8,top-5,5,blue,{ry});
      g.bx(x,top,z,3.4,1.6,5.6,pale,{ry});
      g.box(x,top+2,z,.46,.7,.46,'#ff4030',{glow:-6});
      for(const u of [-1,1]) rod(at(o+u,7),at(o+u,top),.21,pale);
    }
    for(const y of [8,15,33,45,56]) rod(at(-13,y),at(13,y),.85,blue);
    for(const [lo,hi] of [[8,15],[33,45],[45,56]])
      for(const d of [-1,1]) rod(at(d*13,lo),at(-d*13,hi),.39,blue);
  }
  for(const d of [-1,1]){
    const o=d*13;
    const cable=s=>{
      const p=P(s,o), t=Math.abs(s-mid)/half;
      p[1]=t<=1?24+(top-24)*t*t:lerp(top,road.hs(s)+1,1-Math.pow(clamp(1-(Math.abs(s-mid)-half)/174),1.6));
      return p;
    };
    for(const [a,b] of [[start,T[0]],[T[0],T[1]],[T[1],end]]){
      const count=Math.ceil((b-a)/6);
      for(let i=0;i<count;i++){
        const s=lerp(a,b,i/count),e=lerp(a,b,(i+1)/count);
        rod(cable(s),cable(e),.43,blue);
        rod(cable(s),P(s,o),.085,pale);
        rod(P(s,o),P(s,d*width),.17,blue);
      }
    }
  }
  // Carry the PATCO deck on the suspension structure across the channel.
  // Leave rail alignment and schedules untouched.
  for(let s=start;s<end;s+=8) {
    const track=LN.P.pos(770*CityScale.factor+s);
    rod(P(s,width,-2.75),[track.x,LN.P.y(770*CityScale.factor+s)-1.45,track.z],.32,dark);
  }
  W.bridge={mid,T,road,start,end};
}
