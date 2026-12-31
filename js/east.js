/* East bank approach from City street feature 13644, terminating at the city
   limit. Elevation controls use class-17 returns every 50 metres. The last
   over-water section is an estimated crest beyond the lidar coverage. */
const East=(()=>{
 const y=[14.8,16.5,18.3,19.9,21.5,23.2,24.8,26.5,28.1,29.8,31.4,33.1,34.8,36.5,38.3,40];
 let path,landing;
 function center(x){
  const [a,b,c]=path,[p,q]=x<=b[0]?[a,b]:[b,c];
  return lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]))
 }
 function height(x){
  if(x<1400)return lerp(y[0],landing,clamp((1400-x)/(1400-path[0][0])));
  if(x>=2150){const t=clamp((x-2150)/364);return 40+6.2*t*(2-t)}
  const d=(x-1400)/50,i=Math.floor(d);return lerp(y[i],y[i+1],d-i)
 }
 function floor(x,z,cur){
  if(x<path[0][0]||x>path[2][0]||Math.abs(z-center(x))>12.25)return null;
  const h=height(x);
  return Math.abs(cur-h)<.46?h:null
 }
 function build(){
  path=Geography.graph.street.find(r=>r[0]===13644)[6].slice().reverse();
  landing=Rebuild.surface(...path[0]);
  const g=new GB(),blue='#49789d',light='#82acc5',pier='#958e80';
  function p(x,o,h=0){return [x,height(x)+h,center(x)+o]}
  const rod=(a,b,r,color)=>g.rod(V3(...a),V3(...b),r,color);
  const tower=2242,top=114;
  const cable=x=>x<tower?52+62*Math.pow(clamp((x-1890)/352),2):53+61*Math.pow((2514-x)/272,2);
  const nodes=[path[0][0],path[1][0],path[2][0]];
  for(let x=1352;x<2514;x+=4)nodes.push(x);
  nodes.sort((a,b)=>a-b);
  // Four lanes west and three east, as raw/rebuild/lanes.py lays the other half.
  // The dashes keep its beat: 12.2 m along the road from x 2506.9.
  const SPLIT=1.59,white='#f2eee1',yellow='#efb431';let shut=false;
  const lines=[1,2,3].map(j=>-11.83+j*13/4).concat([1,2].map(j=>2.01+j*9.82/3)),last=nodes.at(-1);
  for(let q=1,x;(x=2507.12-q*12.2/1.0251)>nodes[0];q++)for(const o of lines){const X=Math.min(last,x+3.05/1.0251);g.quad(p(x,o-.075,.024),p(x,o+.075,.024),p(X,o+.075,.024),p(X,o-.075,.024),white)}
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],b=nodes[i];
   const strip=(o,u,h,color)=>g.quad(p(a,o,h),p(a,u,h),p(b,u,h),p(b,o,h),color);
   strip(-12.25,12.25,0,'#4a4d54');strip(12.25,-12.25,-.8,blue);
   for(const o of [-11.83,11.83])strip(o-.075,o+.075,.024,white);
   if(a<1396||a>2505)for(const q of [-.135,.135])strip(SPLIT+q-.057,SPLIT+q+.057,.024,yellow);
   else{
    for(const q of [-1,1]){
     const l=SPLIT+q*.27,r=q*.18,at=(x,o,h)=>p(x,l+o,h),col='#b9b6aa';
     strip(SPLIT+q*.72-.075,SPLIT+q*.72+.075,.024,yellow);
     g.quad(at(a,-.27,0),at(a,-.09,.85),at(b,-.09,.85),at(b,-.27,0),col);g.quad(at(a,.09,.85),at(a,.27,0),at(b,.27,0),at(b,.09,.85),col);
     strip(l-.09,l+.09,.85,'#cfcbbf');
     if(!shut){g.quad(at(a,-.27,0),at(a,.27,0),at(a,.09,.85),at(a,-.09,.85),col)}
    }
    shut=true;
    const A=p(a,SPLIT),B=p(b,SPLIT),wall=addCol((a+b)/2,(A[2]+B[2])/2,Math.hypot(b-a,B[2]-A[2])/2,.5,Math.atan2(A[2]-B[2],b-a),'barrier');
    wall.y0=Math.min(A[1],B[1]);wall.y1=Math.max(A[1],B[1])+.85
   }
   for(const side of [-1,1]){
    const o=side*12.25;
    const A=p(a,o),B=p(b,o);
    rod(p(a,o,.85),p(b,o,.85),.12,light);
    rod(p(a,o,-.55),p(b,o,-.55),.73,blue);
    rod(A,p(a,o,.85),.06,blue);
    if(a>=1890){
     const high=x=>[x,cable(x),center(x)+o];
     rod(high(a),high(b),.38,blue);
     if(i%3===0)rod(A,high(a),.084,light)
    }
    if(a>1510&&a<2020&&i%16===0)rod(p(a,o*.7,-.5),[a,-2,center(a)+o*.7],1.05,pier);
    const wall=addCol((a+b)/2,(A[2]+B[2])/2,Math.hypot(b-a,B[2]-A[2])/2,.16,Math.atan2(A[2]-B[2],b-a),'bridge');
    wall.y0=A[1]-.4;wall.y1=B[1]+1.2
   }
  }
  const at=(o,h)=>[tower,h,center(tower)+o];
  for(const s of [-1,1])rod(at(15*s,-4),at(15*s,top),2.35,blue);
  for(let h=56;h<110;h+=14){
   rod(at(-15,h),at(15,h),1,blue);
   for(const s of [-1,1])rod(at(15*s,h),at(-15*s,h+14),.52,light)
  }
  const mesh=g.mesh();mesh.name='Ben Franklin Bridge · Philadelphia';W.city.add(mesh)
 }
 return {build,floor,center,height}
})();
