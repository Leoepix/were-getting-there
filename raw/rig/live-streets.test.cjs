'use strict';
// js/live-streets.js: ends of streets that lie on another one, stick out past the corner or stop short of it.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/live-streets.js'),'utf8');
function setup(list){
  const c=vm.createContext({console,Math,Set,Map});
  vm.runInContext(`const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),Live={},Walkways={},Survey={};
  class Road{constructor(n,c,p){this.n=n;this.c=c;this.p=p;this.w=4;this.cum=[0];for(let i=1;i<p.length;i++)this.cum.push(this.cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));this.len=this.cum.at(-1)}
    seg(s){let i=1;while(i<this.cum.length-1&&this.cum[i]<s)i++;return i}
    pos(s){const i=this.seg(s),a=this.p[i-1],b=this.p[i],t=(s-this.cum[i-1])/(this.cum[i]-this.cum[i-1]);return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t}}
    ang(s){const i=this.seg(s),a=this.p[i-1],b=this.p[i];return Math.atan2(b[0]-a[0],b[1]-a[1])} hs(){return 0} kd(){return 0}}
  const ROADS=${JSON.stringify(list)}.map((p,i)=>Object.assign(new Road('r'+i,3,p),{i}));let redone=0;
  const Knit={near(skip,x,z,R,f){for(const r of ROADS){if(r.i===skip)continue;let b=null;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],e=r.p[i],dx=e[0]-a[0],dz=e[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)),d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);if(!b||d<b.d)b={d,s:r.cum[i-1]+t*Math.hypot(dx,dz)}}if(b.d<=R)f(r,b.d,b.s)}}};
  const Fix={recut:(r,L)=>new Road(r.n,r.c,L),dense:(r,a,b)=>[a,...r.cum.filter(c=>c>a+.6&&c<b-.6),b],redo(){redone++}};`+s,c);
  return q=>vm.runInContext(q,c);
}
test('an end that lies on another street is cut off',()=>{
  const r=setup([[[0,0],[0,600]],[[1,470],[1,600],[200,600.1]]]);r('LiveStreets.trim()');assert.equal(r('LiveStreets.trim.did.ends'),1);assert(Math.abs(r('ROADS[0].len+ROADS[1].len')-800)<16,'one of the two gave way');assert.equal(r('redone'),1);
});
test('an end past the last corner goes back to it',()=>{ const r=setup([[[0,0],[0,308]],[[-200,300],[200,300]]]);r('LiveStreets.trim()');assert(Math.abs(r('ROADS[0].len')-300)<1.6,r('ROADS[0].len'));assert.equal(r('LiveStreets.trim.did.short'),1); });
test('an end short of the street it meets is carried on to it',()=>{ const r=setup([[[0,0],[0,294]],[[-200,300],[200,300]]]);r('LiveStreets.trim()');assert(Math.abs(r('ROADS[0].len')-300)<.9,r('ROADS[0].len')); });
test('streets that only cross stay as they are',()=>{ const r=setup([[[0,0],[0,600]],[[-200,300],[200,300]]]);r('LiveStreets.trim()');assert.equal(r('ROADS[0].len'),600);assert.equal(r('ROADS[1].len'),400);assert.equal(r('redone'),0); });
