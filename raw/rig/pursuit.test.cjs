'use strict';
// How officers and police cars find their way.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync(require.resolve('../../js/pursuit.js'),'utf8');
function setup(wall='false',more=''){
  const c=vm.createContext({console,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))});
  vm.runInContext(`const U={time:{value:0}},solidAt=(x,z,r)=>(${wall}),isWater=()=>false,streetBusAt=()=>null,overCut=()=>false,terr=()=>0,groundY=()=>0,Around={visit(){return false}},Heat={cops:[]},Posse={cars:[]};${more}`+s.slice(s.indexOf('const Chase'),s.lastIndexOf('\n{\n')),c);
  // Inside means the middle of the body. A shoulder that brushes a corner is what collide() is for in the game.
  vm.runInContext(`const walk=(o,q,sec)=>{let t=0,inside=0;for(;t<sec&&Math.hypot(q.x-o.x,q.z-o.z)>1;t+=.05){U.time.value=t;Chase.begin();const g=Chase.to(o,q),d=Math.hypot(g.x-o.x,g.z-o.z)||1,st=Math.min(d,.3);o.x+=(g.x-o.x)/d*st;o.z+=(g.z-o.z)/d*st;if(solidAt(o.x,o.z,0))inside++}return{t,inside}}`,c);
  return q=>vm.runInContext(q,c);
}
test('on open ground they go straight there without a search',()=>{
  const run=setup();run('var w=walk({x:0,z:0,y:0},{x:0,z:20,y:0},30)');assert(run('w.t')<3.6);assert.equal(run('Chase.searches'),0);
});
test('round a long wall and out of a pocket, never through',()=>{
  // A U with its open side away from the one they want.
  const run=setup('z>4-r&&z<5+r&&Math.abs(x)<8+r||z>-6-r&&z<5+r&&Math.abs(Math.abs(x)-7.5)<.5+r');
  run('var w=walk({x:0,z:0,y:0},{x:0,z:14,y:0},30)');assert(run('w.t')<14,'took '+run('w.t'));assert.equal(run('w.inside'),0);
});
test('far away behind a block they plan the whole way, and searches stay few',()=>{
  const run=setup('z>10-r&&z<40+r&&Math.abs(x)<30+r');
  run('var w=walk({x:0,z:0,y:0},{x:0,z:55,y:0},60)');assert(run('w.t')<27,'took '+run('w.t'));assert.equal(run('w.inside'),0);assert(run('Chase.searches')<90,'searches '+run('Chase.searches'));
});
test('shut in on all sides they go as near as they can and do not hang',()=>{
  const run=setup('z>4-r&&z<5+r');run('var o={x:0,z:0,y:0},w=walk(o,{x:0,z:14,y:0},6)');assert(run('o.z')>2.5&&run('o.z')<4,'at '+run('o.z'));assert.equal(run('w.inside'),0);
});
/* a block: two streets along z at x 0 and 60, joined by two along x at z 0 and 60 */
const town=`const R=[];const mk=(x,z,a,ow)=>{const r={i:R.length,c:3,w:4,len:80,ow,hs:()=>0,ang:()=>a,pos:(s,o=0)=>({x:x+Math.sin(a)*(s-10)-Math.cos(a)*o,z:z+Math.cos(a)*(s-10)+Math.sin(a)*o})};R.push(r);return r};
  const oneWay=r=>r.ow||0;mk(0,0,0,ONE);mk(60,0,0);mk(0,0,Math.PI/2);mk(0,60,Math.PI/2);
  const on=(r,x,z)=>{const p=r.pos(10),a=r.ang(0),dx=x-p.x,dz=z-p.z;return{s:clamp(dx*Math.sin(a)+dz*Math.cos(a)+10,0,r.len),d:Math.abs(dx*Math.cos(a)-dz*Math.sin(a))}};
  const Knit={near(skip,x,z,m,f){for(const r of R){const q=on(r,x,z);if(q.d<m)f(r,q.d,q.s,r.ang(0))}}};`;
test('a police car plans over the crossings',()=>{
  const run=setup('false',town.replace('ONE','0'));
  run('var L=Chase.streets({x:0,z:30,a:0,v:9},{x:60,z:30})');assert(run('L.length')>15);
  assert(run('L.every((p,i)=>!i||Math.hypot(p.x-L[i-1].x,p.z-L[i-1].z)<12)'),'no leaps across the block');
  assert(run('L.some(p=>p.z>50)'),'on ahead rather than turning round');assert(run('Math.hypot(L.at(-1).x-60,L.at(-1).z-30)')<1);
});
test('and rather turns round than drive down a one-way street the wrong way',()=>{
  const run=setup('false',town.replace('ONE','-1'));run('var L=Chase.streets({x:0,z:30,a:0,v:9},{x:60,z:30})');assert(run('L.some(p=>p.z<8)')&&!run('L.some(p=>p.z>50&&p.x<30)'));
});
