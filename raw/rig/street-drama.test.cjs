'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8');
function setup(){
  const s=src('street-drama'),c=vm.createContext({console,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),
    damp:(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),U:{time:{value:0}},V3:(x,y,z)=>({x,y,z}),oneWay:r=>!!r.ow1,Under:()=>null,Miss:{},Combat:{}});
  vm.runInContext(`let green=true,light={},wall=()=>false;const dice=[];Math.random=()=>dice.length?dice.shift():.5;
    const StreetLights={at:()=>light,state:()=>green?0:2},Heat={n:1,cops:[]},solidAt=(x,z)=>wall(x,z),BusForce={out:()=>0},RightOfWay={brake:g=>Math.sqrt(8*g)};
    const Around={cars:[],visit(x,z,r,f){return this.cars.find(f)}};`+s.slice(s.indexOf('const Dare'),s.indexOf('\n{\n'))+`
    // A street along +z, eight units to the kerb, traffic keeping right of the middle.
    const road={c:3,w:8,len:200,pos:(s,o=0)=>({x:o,z:s}),ang:()=>0};
    const car=(z,o)=>({r:road,s:z,d:1,x:2,y:0,z,a:0,v:6,f:1,L6:0,...o});
    const cop=(z,o)=>({x:2,y:0,z,a:0,v:9,...o});
    const kerb=o=>({x:0,z:4,a:0,w:4,len:8,t:0,ck:0,...o});`,c);
  return q=>vm.runInContext(q,c);
}
test('one person in a hundred steps out on green, and the dice are thrown once per crossing',()=>{
  const run=setup();
  run('let n=0;for(let i=0;i<10000;i++){dice.push(i/10000);const c=kerb(),p={x:0,y:0,z:0,sp:1};let out=false;for(let k=0;k<400&&!out;k++)out=Dare.go(p,c,.1);if(out)n++}');
  assert.equal(run('n'),100);
  run('green=false;dice.length=0;dice.push(0);const w=kerb(),q={x:0,y:0,z:0,sp:1}');
  assert.equal(run('Dare.go(q,w,20)'),false,'not a dare while the cars have red');
  assert.equal(run('w.dare'),undefined);
  run('green=true;light=null');assert.equal(run('Dare.go(q,w,20)'),false,'nor where there is no light');
});
test('whoever dares goes when a car will be there, and stays on course for it',()=>{
  const run=setup();
  // They walk along +x from the kerb; the car comes along +z in their way.
  run('const p={x:-3,y:0,z:0,sp:1.3},c=kerb({x:3,z:0,dare:true,brave:0});Around.cars=[car(-60)]');
  assert.equal(run('Dare.go(p,c,.1)'),false,'too far off yet');
  run('Around.cars=[car(-25)]');assert.equal(run('Dare.go(p,c,.1)'),true);
  assert.equal(run('p.dare'),1);
  for(const v of [5,6,7.5]){
    run(`{p.x=-3;const o=p.doom.o;o.z=-25;let hit=0;for(let t=0;t<9&&!hit;t+=.02){o.v=${v};o.z+=o.v*.02;p.x+=Dare.pace(p)*.02;if(Math.abs(p.x-o.x)<.95&&p.z-o.z<2.3&&p.z-o.z>-2)hit=1}p.hit=hit}`);
    assert.equal(run('p.hit'),1,'the car does '+v);
  }
});
test('cars pull over for a police car behind them, and only for one that is after somebody',()=>{
  const run=setup();
  run('const c=car(60);for(let i=0;i<60;i++){Sirens.scan();c.go=Sirens.give(c,6,0,2,.05)}');assert(!run('c.pull'),'no police');
  run('Heat.cops=[cop(40)];for(let i=0;i<60;i++){Sirens.scan();c.go=Sirens.give(c,6,0,2,.05)}');
  assert(run('c.pull')>3,'moved over '+run('c.pull'));assert(run('c.go')>0,'still rolling while it moves over');
  run('c.x=2+c.pull;c.go=Sirens.give(c,6,0,2,.05)');assert.equal(run('c.go'),0,'stands at the kerb');
  run('Heat.cops=[cop(80)];for(let i=0;i<120;i++){Sirens.scan();c.go=Sirens.give(c,6,0,2,.05)}');
  assert.equal(run('c.pull'),0,'back in its lane once it is past');assert.equal(run('c.go'),6);
  for(const o of ['bye:1','dead:1','men:1']){run(`Heat.cops=[cop(40,{${o}})];Sirens.scan()`);assert.equal(run('Sirens.a.length'),0,o);}
  run('wall=x=>x>2;Heat.cops=[cop(40)];const d=car(60);for(let i=0;i<60;i++){Sirens.scan();d.go=Sirens.give(d,6,0,2,.05)}');
  assert(run('d.pull')<.05,'parked cars at the kerb');assert(run('d.go')>6,'so it drives on ahead of it');
});
test('cross traffic waits short of the police car’s path',()=>{
  const run=setup();
  run('Heat.cops=[cop(0)];Sirens.scan();const far=car(20,{x:-14,a:Math.PI/2}),near=car(20,{x:-6,a:Math.PI/2}),gone=car(20,{x:12,a:Math.PI/2})');
  assert(run('Sirens.give(near,9,Math.PI/2,2,.05)')<run('Sirens.give(far,9,Math.PI/2,2,.05)'));
  assert(run('Sirens.give(near,9,Math.PI/2,2,.05)')<6);
  assert.equal(run('Sirens.give(gone,9,Math.PI/2,2,.05)'),9,'already through');
});
test('police steer round a car that is in the way, and one of two units goes first',()=>{
  const run=setup();
  run('const k=cop(0);Around.cars=[car(12,{x:2.6,y:0})]');assert(run('Sirens.steer(k,0)')<-.1,'to the side with more room');
  run('Around.cars=[car(12,{x:6})]');assert.equal(run('Sirens.steer(k,0)'),0,'nothing in front');
  run('Around.cars=[car(12,{x:2})];wall=x=>x<0||x>4');assert.equal(run('Sirens.steer(k,0)'),0,'no room either side');
  run('const a=cop(0),b=cop(6,{a:Math.PI});Heat.cops=[a,b]');assert.equal(run('Sirens.first(a,b)'),true);assert.equal(run('Sirens.first(b,a)'),false);
  run('b.a=0');assert.equal(run('Sirens.first(a,b)'),false,'a queue stays a queue');
});
test('the knife comes out in one five-minute window in twenty',()=>{
  const run=setup();
  run('let n=0;Knife.start=()=>{n++;return true};for(let w=0;w<400;w++){dice.push((w%20)/20+.001);if(!(w%20))dice.push(.3);for(let t=0;t<300;t++)Knife.update(1,{})}');
  assert.equal(run('n'),20);
  run('Miss.on=1;n=0;for(let t=0;t<9000;t++){dice.length=0;dice.push(0);Knife.update(1,{})}');assert.equal(run('n'),0,'not during a mission');
});
