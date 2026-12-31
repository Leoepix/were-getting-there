/* The space a car fills on the track, for fast.cjs and raw/rig/train-gap.cjs. */
const path=require('path'),R=require(path.join(__dirname,'../../js/rail-plan.js'));
// Length, width and truck spacing of the cars, from js/railcars.js.
const CAR={B:[20.6,3.05,7.2],P:[20.68,3.09,7.1],R:[25.9,3.2,9.1],T:[15.24,2.59,4],G:[14.17,2.54,3.5],N:[19.9,3,6.6],K:[16.2,2.7,4]};
/** A car of line q with its middle s metres along run r. Both trucks stand on the track, so on a curve its middle and ends stick out. */
function car(q,r,s){
 const [L,W,truck]=CAR[q.art],k=truck*.93,A=R.at(q.runs[r],s+k),B=R.at(q.runs[r],s-k),x=A[0]-B[0],w=A[2]-B[2],l=Math.hypot(x,w)||1;
 return {x:(A[0]+B[0])/2,y:(A[1]+B[1])/2,z:(A[2]+B[2])/2,u:x/l,v:w/l,h:L/2,w:W/2,id:q.id}}
/** How far two cars reach into each other, m. Below zero they are apart. more: metres added to both ends of each. */
function depth(a,b,more=0){
 if(Math.abs(a.y-b.y)>3.1)return -1;const x=b.x-a.x,z=b.z-a.z,c=Math.abs(a.u*b.u+a.v*b.v),s=Math.abs(a.u*b.v-a.v*b.u);let d=1e9;
 for(const [p,q] of [[a,b],[b,a]])d=Math.min(d,p.h+more+(q.h+more)*c+q.w*s-Math.abs(x*p.u+z*p.v),p.w+(q.h+more)*s+q.w*c-Math.abs(z*p.u-x*p.v));return d}
module.exports={CAR,car,depth};
