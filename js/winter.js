/* City centerlines orient the two decks. The municipal curb polygons end
   at the approaches and include portions of the depressed ramps. Never
   carry their disconnected pavement onto the lip of the upper walk. */
const Winter=(()=>{
 const asphalt='#43444a',sidewalk='#c8bfb0',white='#f1eee0';
 let cache;
 function init(){
  const ids=[10986,12236,12356];
  return new Map(Geography.graph.street.filter(r=>ids.includes(r[0])).map(r=>[r[0],r[6]]))
 }
 // The curb polygons close across both deck throats in the survey.
 // Those short transverse edges are artificial, not raised curbs.
 function skipCurb(x,z){
  if(z< -840||z> -739||x< -1098||x> -849)return false;
  if(z> -813&&z< -744&&Math.abs(x+883.21+.176*(z+733.92))<9.5)return true;
  if(z> -840&&z< -764&&Math.abs(x+1018.85+.165*(z+754.85))<11.5)return true;
  return x> -1008&&x< -885&&Math.abs(z+832.33-.356*(x+1006.07))<5.6
 }
 function paint(t,D,g,line){
  const x=t.i*128,z=t.j*128;
  if(x> -842||x+128< -1096||z> -715||z+128< -850)return;
  cache??=init();
  g.save();g.lineCap='butt';g.lineJoin='round';
  // Paint beneath the opening as pedestrian verge. A 6 m road surface
  // stops precisely where ramp B descends onto its dedicated triangles.
  const b=cache.get(12356).slice().reverse();
  g.save();g.beginPath();g.rect(-996,-855,115,87);g.clip();
  line(b,11.5,sidewalk);
  g.restore();
  const B=[b[0],[-996,-829]];
  line(B,6,asphalt);
  // Ramp D is entirely below grade here. The fork cut and the 22nd St
  // cover have their own geometry. Ramp C stays on the Winter approach.
  g.save();g.beginPath();g.rect(-1096,-800,81,33);g.clip();
  line(Rebuild.vine.fork,12.8,sidewalk);g.restore();

  // Use uncut chainage for the strip and its markings, including at the
  // x=-1024 and z=-768 canvas boundaries. Positive offset points east.
  function crossing(id,start,end,edges,stop){
   const path=cache.get(id),chain=[0];
   for(let i=1;i<path.length;i++)chain.push(chain[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
   function pt(s,o){
    let i=1;while(i+1<path.length&&s>chain[i])i++;
    const a=path[i-1],b=path[i],len=chain[i]-chain[i-1];
    const u=(b[0]-a[0])/len,v=(b[1]-a[1])/len;
    return [a[0]+(s-chain[i-1])*u-o*v,a[1]+(s-chain[i-1])*v+o*u]
   }
   const stations=[start,...chain.filter(s=>s>start&&s<end),end];
   for(let s=start+1;s<end;s++)stations.push(s);
   stations.sort((a,b)=>a-b);
   const left=[],right=[];
   for(const s of stations){
    const [l,r]=edges(s);
    left.push(pt(s,-l));right.push(pt(s,r))
   }
   function ribbon(a,b,color){
    g.fillStyle=color;g.beginPath();
    const pts=[...a,...b.slice().reverse()];
    g.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);
    g.closePath();g.fill()
   }
   const walk=s=>1.85*smooth(start,start+4,s)*(1-smooth(end-5,end,s));
   ribbon(stations.map(s=>pt(s,-edges(s)[0]-walk(s))),stations.map(s=>pt(s,edges(s)[1]+walk(s))),sidewalk);
   ribbon(left,right,asphalt);
   line(left,.21,'#efe6d8');line(right,.21,'#efe6d8');
   // One-way lanes share a white divider and a crosswalk approaching the
   // intersection. The separate bike layer handles the east curb on 22nd.
   const divider=id===10986?1.1:-1.55;
   for(let s=start+4;s<end-5;s+=11.5)line([pt(s,divider),pt(s+3,divider)],.18,white);
   const [l,r]=edges(stop);
   for(let u=-l+.65;u<r-.35;u+=.82)line([pt(stop-.8,u),pt(stop+.8,u)],.39,white)
  }
  // Median outside-intersection approach widths from Curbs polygons.
  crossing(10986,11,81,s=>{
   const k=smooth(11,24,s)*(1-smooth(60,80,s));
   return [lerp(7.45,6.83,k),lerp(5.08,5.42,k)]
  },13.4);
  crossing(12236,11,68,s=>{
   const k=smooth(11,25,s)*(1-smooth(58,68,s));
   return [lerp(9.82,7.05,k),lerp(7.5,7.35,k)]
  },65.6);
  g.restore()
 }
 return {paint,skipCurb}
})();
