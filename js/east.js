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
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],b=nodes[i];
   const strip=(o,u,h,color)=>g.quad(p(a,o,h),p(a,u,h),p(b,u,h),p(b,o,h),color);
   strip(-12.25,12.25,0,'#4a4d54');strip(12.25,-12.25,-.8,blue);
   for(let j=-3;j<=3;j++)if(i%3===0||Math.abs(j)===3)strip(j*3.45-.07,j*3.45+.07,.024,'#eee8cd');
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
