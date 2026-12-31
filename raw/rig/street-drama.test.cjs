'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=n=>fs.readFileSync(require.resolve('../../js/'+n+'.js'),'utf8');
function setup(){
  const s=src('street-drama'),c=vm.createContext({console,Net:{},clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),
    damp:(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),U:{time:{value:0}},V3:(x,y,z)=>({x,y,z}),oneWay:r=>!!r.ow1,Under:()=>null,Miss:{},Combat:{}});
  vm.runInContext(`let green=true,light={},wall=()=>false;const dice=[];Math.random=()=>dice.length?dice.shift():.5;
    const Posse={cars:[],d:1e9,near(){return this.d}};var Game;const StreetLights={at:()=>light,state:()=>green?0:2},Heat={n:1,cops:[]},solidAt=(x,z)=>wall(x,z),BusForce={out:()=>0},RightOfWay={brake:g=>Math.sqrt(8*g)};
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
test('the knife comes out in three five-minute windows out of ten',()=>{
  const run=setup();
  run('let n=0;Knife.start=()=>{n++;return true};for(let w=0;w<400;w++){dice.push((w%20)/20+.001);if(w%20<6)dice.push(.3);for(let t=0;t<300;t++)Knife.update(1,{})}');
  assert.equal(run('n'),120);
  run('Miss.on=1;n=0;for(let t=0;t<9000;t++){dice.length=0;dice.push(0);Knife.update(1,{})}');assert.equal(run('n'),0,'not during a mission');
  run('Miss.on=0;Posse.cars=[1];for(let t=0;t<900;t++){dice.length=0;dice.push(0);Knife.update(1,{})}');assert.equal(run('n'),0,'nor before the police have left');
});
test('mostly one victim, now and then a spree of one to a hundred',()=>{
  const run=setup();
  run('let one=0,lo=99,hi=0;for(let i=0;i<100;i++)for(let k=0;k<100;k++){dice.push(i/100,k/100);const n=Knife.plan();dice.length=0;if(i>=30)one+=n===1;else{lo=Math.min(lo,n);hi=Math.max(hi,n)}}');
  assert.equal(run('one'),7000);assert.equal(run('lo'),1);assert.equal(run('hi'),100);
  run('lo=999;hi=0;for(let k=0;k<100;k++){dice.push(k/100);const n=Knife.spree(50);lo=Math.min(lo,n);hi=Math.max(hi,n)}');
  assert.equal(run('lo'),50);assert.equal(run('hi'),100);
});
test('they come after you only after the first stabbing, close up, on foot and with no police about',()=>{
  const run=setup();
  run('Heat.see=()=>true;Game={};var riding=false,Aboard={on:()=>riding};let other=null;Knife.next=()=>other;const e={n:1,calm:0,a:{x:0,y:0,z:0}},P={x:5,y:0,z:0}');
  assert.equal(run('Knife.sees(e,P)'),true);
  for(const [set,undo,why] of [['e.n=0','e.n=1','nobody hurt yet'],['e.calm=5','e.calm=0','just gave up on you'],['P.x=9','P.x=5','too far'],['Game.veh={}','Game.veh=null','in a car'],['Posse.d=10','Posse.d=1e9','police close by'],['Heat.see=()=>false','Heat.see=()=>true','a wall between'],['riding=true','riding=false','on a bus'],['other={}','other=null','somebody else is closer']]){
    run(set);assert.equal(run('Knife.sees(e,P)'),false,why);run(undo);
  }
  assert.equal(run('Knife.sees(e,P)'),true);
});
test('on the way to you they take whoever stands in between, and nobody off to the side or behind you',()=>{
  const run=setup();
  run('Heat.see=()=>true;const p={r:1,x:0,y:0,z:0},P={x:0,y:0,z:8},at=(x,z,o)=>({r:1,x,y:0,z,...o}),Peds={a:[]}');
  run('const near=at(1,3),far=at(0,6);Peds.a=[p,far,near,at(5,3),at(0,10)]');assert.equal(run('Knife.between(p,P)===near'),true);
  run('near.rag=1');assert.equal(run('Knife.between(p,P)===far'),true);run('far.r=null');assert.equal(run('Knife.between(p,P)'),null);
});
test('several attacks can go on at once and end one by one',()=>{
  const run=setup();
  run('const Owners={of:()=>null},W={city:{add(){}}},Snd={play(){}},disposeTree=()=>{};Knife.mesh=()=>({});const who=n=>({r:1,spawnId:n});const [a,b,v]=[1,2,3].map(who);Knife.begin(a,v,1);Knife.begin(b,null,80,true)');
  run('const d=who(4);Knife.begin(d,b,1)');assert.equal(run('!!Knife.same(Knife.of(d))'),false,'attackers leave each other alone');assert.equal(run('!!Knife.same(Knife.of(a))'),true);run('Knife.clear(Knife.of(d));b.stay=1;b.act=()=>1');
  assert.equal(run('Knife.L.length'),2);assert.equal(run('Knife.of(a).left'),1);assert.equal(run('Knife.of(b).high&&Knife.of(b).big'),true);
  run('Knife.clear(Knife.of(a))');assert.equal(run('Knife.L.length'),1);assert.equal(run('Knife.of(b)===Knife.e'),true);assert(!run('a.act||v.stay'));
  run('Knife.clear()');assert.equal(run('Knife.L.length'),0);
});
function police(){
  const c=vm.createContext({console,rnd:(a,b)=>(a+b)/2,clamp:(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),angDiff:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),damp:(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),Net:{},Under:()=>null,oneWay:()=>0});
  vm.runInContext(`let hid=0,calls=[];const sb=()=>({cops:true}),inView=()=>true,groundY=()=>0,collide=()=>false,solidAt=()=>null,pushBox(){},disposeTree(){},drawStreetPed(){},hidePed=p=>{hid++;p.r=null},roadAt=()=>null;
    const Snd={play(){},tone(){}},UI={toast(t){calls.push(t)}},Dispatch={shout(){}},Phys={gone(){}},Hit={car(){}},LocalRouting={waypoint:()=>null};
    const mesh=()=>({position:{set(){}},rotation:{},userData:{walk(){},L:[{},{}]}});
    const Law={a:[],mesh,hurt(){},out(c){for(const s of [-1,1])this.a.push({m:mesh(),x:c.x+s*1.7,y:0,z:c.z,a:c.a,side:s,patrol:c})}};
    const Heat={n:0,cops:[],see:()=>true,route:(c,q)=>q,spawn(P,q,L){L.push({m:mesh(),x:q.x,y:0,z:q.z-90,a:0,v:3,st:0,stk:0})},
      roll(c,x,z,go,dt){c.v=go;c.a=Math.atan2(x-c.x,z-c.z);c.x+=Math.sin(c.a)*go*dt;c.z+=Math.cos(c.a)*go*dt;return true}};
    const Game={P:{x:0,y:0,z:0}},Knife={e:null,get L(){return this.e?[this.e]:[]},of(p){return this.L.find(e=>e.a===p)||null},where:p=>p,release(){},thanks(){},act:(p,dt)=>Posse.held(Knife.e,dt)};`.replace('pushBox(){}','pushBox=()=>{}').replace('disposeTree(){}','disposeTree=()=>{}').replace('drawStreetPed(){}','drawStreetPed=()=>{}')
    +src('posse').replace("'use strict';",'')+`
    const go=(sec,speed,till)=>{let t=0;for(;t<sec;t+=.05){const e=Knife.e;if(e){if(e.phase==='held')e.a.act(e.a,.05);else e.a.z+=speed*.05;Game.P.z=e.a.z;if(!e.a.r)Knife.e=null}Posse.update(.05,Game.P);if(till())break}return t};
    const wanted=()=>{Knife.e={a:{r:1,x:0,y:0,z:0,a:0},n:1,left:0,phase:'run'};Posse.call(Knife.e)};`,c);
  return q=>vm.runInContext(q,c);
}
test('the police come, catch who they can catch, take them to the car and drive off',()=>{
  const run=police();
  run("wanted();go(90,5,()=>Knife.e?.phase==='held')");
  assert.equal(run('Knife.e.phase'),'held');assert.equal(run('Heat.n'),0,'no heat for the player');assert(run("calls.includes('Arrested')"));
  run('go(60,0,()=>!Knife.e)');assert.equal(run('hid'),1,'into the car');
  run('go(60,0,()=>!Posse.cars.length&&!Posse.men.length)');assert.equal(run('Posse.cars.length+Posse.men.length'),0);
});
test('when the one they want is gone, the police leave as well',()=>{
  const run=police();
  run('wanted();go(60,9,()=>Posse.men.length>0);Knife.e=null;go(1,0,()=>false)');assert(run('Posse.cars.length')>0);
  run('go(90,0,()=>!Posse.cars.length&&!Posse.men.length)');assert.equal(run('Posse.cars.length+Posse.men.length'),0);assert.equal(run('hid'),0);
});
test('with a second attack going on nobody drives home after the first',()=>{
  const run=police();
  run("const A={a:{r:1,x:0,y:0,z:0,a:0},n:1,left:0,phase:'run'},B={a:{r:1,x:60,y:0,z:20,a:0},n:1,left:1,phase:'hunt'};let two=[A,B];Object.defineProperty(Knife,'L',{get:()=>two});Knife.act=(p,dt)=>Posse.held(two.find(e=>e.a===p),dt);Posse.call(A);const tick=(sec,till)=>{for(let t=0;t<sec;t+=.05){for(const e of [...two]){if(e.phase==='held')e.a.act(e.a,.05);if(!e.a.r)two=two.filter(q=>q!==e)}Posse.update(.05,Game.P);if(till())break}}");
  run("tick(120,()=>A.phase==='held'||B.phase==='held')");assert.equal(run("two.some(e=>e.phase==='held')"),true);
  run("tick(120,()=>!two.length)");assert.equal(run('two.length'),0,'both were caught');assert.equal(run('hid'),2);
  run('tick(90,()=>!Posse.cars.length&&!Posse.men.length)');assert.equal(run('Posse.cars.length+Posse.men.length'),0,'and then they leave');
});
test('an officer hit often enough is dead, and more police come',()=>{
  const run=police();
  run("var bodies=0;var Impact={hit(){}},Folk={body(){bodies++}},Arms={drop(){}},EYE={p:{x:0,y:0,z:0}};Game.save={items:{}};wanted();go(90,5,()=>Posse.men.length>0);const o=Posse.men[0],w=Knife.e.want;o.hp=90;Posse.hit(o,50,{},Knife.e)");
  assert.equal(run('Posse.men.includes(o)'),true);run('Posse.hit(o,50,{},Knife.e)');assert.equal(run('Posse.men.includes(o)'),false);assert.equal(run('bodies'),1);assert.equal(run('Knife.e.want'),run('w')+1);assert.equal(run('Heat.n'),0);
});
test('attack one of them and they are after you instead',()=>{
  const run=police();
  run('wanted();go(90,5,()=>Posse.men.length>0);Law.hurt(Posse.men[0],10)');
  assert(run('Law.a.length')===2&&run('Heat.cops.length')===1&&run('Posse.cars.length+Posse.men.length')===0);
});
