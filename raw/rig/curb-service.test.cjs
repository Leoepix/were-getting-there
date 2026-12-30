'use strict';
// Buses and trolleys at street stops: every line comes, nobody waits for ever, and the shelter stands beside the road.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f+'.js','utf8');
const section=(f,a,b)=>{const s=src(f),i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,f+': '+a);return s.slice(i,j);};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

/* the game's own kerb service, with vehicles that are only a place along a straight street */
function corner(lines){
  let seen=true;const c=vm.createContext({clamp,Math,U:{time:{value:0}},V3:(x=0,y=0,z=0)=>({x,y,z}),rnd:(a,b)=>(a+b)/2,damp:(a,b)=>b,inView:()=>seen,dim:()=>({L:12.5,fl:.7}),railLeadS:(l,d,s)=>s,
    Snd:{play(){}},setDoors(T,v){T.doors=v;},placeTrain(T){T.car.root.position.x=T.s;},fillRiders(){},ledText(){},ledTick(){},panel:()=>({position:{set(){}},rotation:{}}),signTex:()=>0,disposeTree(){},Cars:{a:[]}});
  vm.runInContext(`
    const Game={P:{x:200,y:0,z:4},save:{items:{}},guide:null,killed:0,kill(T){T.dead=1;this.killed++;}};
    const makeTrain=(l,d)=>({line:l,dir:d,v:0,s:0,doors:0,car:{parts:{},root:{parent:1,position:{x:0,y:0,z:0},add(){}}}});
    let block=()=>null;const busBlock=(l,s,d,self)=>block(l,s,d,self);
    const busClear=(l,s,d,self)=>!busBlock(l,s,d,self);
    const busAdvance=(T,by)=>{T.by=busBlock(T.line,T.s+by,T.dir,T);if(T.by){T.v=0;return false;}T.s+=by;return true;};
    const LN={},STOPS=[];const nearbyStops=(x,z,R)=>STOPS.filter(s=>Math.hypot(s.x-x,s.z-z)<R);
    for(let n=0;n<${lines};n++){const l={id:String(n),kind:'bus',off:()=>0,street:true,len:400,vmax:14,ends:['a','b'],st:[],pos:(s,o,v)=>{v=v||{};v.x=s;v.z=-o;return v;}};LN[n]=l;[20,200,380].forEach((s,i)=>l.st.push({line:l,i,s,x:s,z:0,curb:true,sp:[{x:s,z:-4},{x:s,z:4}]}));STOPS.push(...l.st);}
  `,c);
  vm.runInContext(section('play','const Schedule = {','\n};\nconst Hail')+'\n};'+section('play','const Hail = {','\n};')+'\n};',c);
  const run=s=>vm.runInContext(s,c);
  return {run,look(v){seen=v;},go(sec,each){for(let t=0;t<sec;t+=.1){run('Hail.update(.1)');if(each)each(t);}}};
}
test('where many lines share a corner every one of them comes, both ways, three at a time',()=>{
  const k=corner(10),seen=new Map();let most=0;
  k.go(420,t=>{const a=k.run("Hail.a.filter(h=>h.T).map(h=>[h.l.id+(h.d>0?'+':'-'),h.ph])");most=Math.max(most,k.run("Hail.a.filter(h=>h.T&&!(h.ph==='out'&&Math.abs(h.T.s-200)>45)).length"));for(const [id,ph] of a)if(ph==='dock'&&!seen.has(id))seen.set(id,t);});
  assert.equal(seen.size,20,'lines that came: '+[...seen.keys()].join(' '));assert(most<=3,'at once: '+most);
  assert(Math.max(...seen.values())<300,'the last came after '+Math.max(...seen.values()).toFixed(0)+' s');
});
test('the ride the route guide sends you to comes first',()=>{
  const k=corner(10);k.run('Game.guide={line:LN[9],dir:-1}');let first=0;
  k.go(90,t=>{if(!first&&k.run("Hail.a.some(h=>h.l===LN[9]&&h.d===-1&&h.ph==='dock')"))first=t;});
  assert(first>0&&first<45,'after '+first.toFixed(0)+' s');
});
test('two lines board together with a full vehicle length and a gap',()=>{
  const k=corner(2);
  k.run('Hail.a=[0,1].map(i=>Hail.entry(LN[i].st[1],1,{t:0}));Hail.t=30');
  k.go(14);
  const [first,second]=k.run('Hail.a');
  assert.equal(first.ph,'dock');
  assert.equal(second.ph,'dock');
  assert(Math.abs(first.T.s+6.25-200)<.5);
  assert(first.T.s-second.T.s>=14);
  assert(first.T.doors>.5 && second.T.doors>.5);
});
test('of two buses that wait for each other one rolls back until the other is through, and neither vanishes',()=>{
  const k=corner(2);
  // Head to head at 107. A turns off the street at 115, which it can only reach once B has made room.
  k.run(`const A=Hail.entry(LN[0].st[1],1,{ph:'in',T:makeTrain(LN[0],1)}),B=Hail.entry(LN[1].st[1],-1,{ph:'in',T:makeTrain(LN[1],-1)});
    A.T.s=100;B.T.s=114;B.s=20;Hail.a=[A,B];let off=false,close=99,back=0;
    block=(l,s,d,self)=>{const o=self===A.T?B.T:A.T;return !off&&(o.s-self.s)*d>0&&Math.abs(o.s-s)<13.2?{bus:o}:null};`);
  for(let t=0;t<60;t+=.1)k.run('U.time.value+=.1;if(A.T)Hail.go(A,.6,.1);if(B.T)Hail.go(B,-.6,.1);for(const h of [A,B])if(h.T)h.T.car.root.position.x=h.T.s;if(A.T.s>115)off=true;else close=Math.min(close,B.T.s-A.T.s);back=Math.max(back,B.T.s)');
  assert.equal(k.run('Game.killed'),0);assert.equal(k.run('off'),true,'A got through');
  assert(k.run('close')>13,'they never touched: '+k.run('close'));assert(k.run('back')>120,'B made room: '+k.run('back'));assert(k.run('B.T.s')<100,'and drove on after');
});
test('a bus held up right before its stop opens its doors where it stands; one in a shut street waits, and is only taken off out of sight',()=>{
  const k=corner(1);k.run("const A={ph:'in',l:LN[0],st:LN[0].st[1],d:1,s:200,T:makeTrain(LN[0],1)};A.T.s=198;Hail.a=[A];block=()=>({});");
  for(let t=0;t<2;t+=.1)k.run('Hail.go(A,.5,.1)');assert.equal(k.run('A.s'),198);
  k.run("A.ph='in';A.s=200;A.T.s=120;A.T.held=0;");for(let t=0;t<200;t+=.1)k.run('Hail.go(A,.5,.1)');
  assert(k.run('!!A.T'),'still there while somebody looks');k.look(false);k.run('A.T.car.root.position.x=120;Hail.go(A,.5,.1)');
  assert.equal(k.run('A.T'),null);assert.equal(k.run('A.ph'),'wait');
});

/* a street along z, 4.5 to each side of x = 0, with its pole at x = 5.5 */
function kerb({side=0,ledge=0}={}){
  const roads=[{w:4.5,at:(x,z)=>Math.abs(x)},...(side?[{w:4.5,at:(x,z)=>Math.abs(z-side)}]:[])].map(q=>({...q,gone:0,kd:()=>0,lifted:()=>false}));
  const c=vm.createContext({Math,terr:()=>0,surfY:()=>0,Knit:{near:(skip,x,z,R,f)=>roads.forEach(r=>{const d=r.at(x,z);if(d<R)f(r,d,0);})},nearTrack:()=>null,solidAt:()=>null,isWater:()=>false,overCut:()=>false,groundY:(x,z)=>ledge&&x>ledge?-4:0,Route:{hit:()=>false}});
  vm.runInContext(section('places','function onRoadway(','function stopModel('),c);
  return {spot:()=>vm.runInContext('shelterSpot({x:5.5,z:0},0,-1,0)',c),on:(x,z)=>vm.runInContext(`onRoadway(${x},${z},0,.1)`,c)};
}
test('a bus shelter stands with its whole roof off every roadway, or not at all',()=>{
  const roof=(k,s)=>{const [back,z]=s,o=[];for(const x of [0,.7,1.4])for(const d of [-1.6,0,1.6])o.push(k.on(5.5+back+x,z+d));return o;};
  const plain=kerb(),a=plain.spot();assert(a);assert(roof(plain,a).every(q=>!q));
  const cross=kerb({side:8}),b=cross.spot();assert(b);assert(roof(cross,b).every(q=>!q),'beside a cross street: '+b);assert(b[1]<0,'it moved to the other side of the pole');
  assert.equal(kerb({ledge:5.6}).spot(),null,'no room beside a drop');
});

test('terminal arrivals and departures get reachable poles without moving the shared stop',()=>{
  const k=corner(2);
  k.run(section('places','function terminalPole','function initEnts'));
  k.run(`
    const inTheWay=()=>false,isWater=()=>false,overCut=()=>false,onRoadway=()=>false;
    const stopPos=(st,d)=>({x:st.s,z:-4*d});
    const origin=LN[0].st[0], common=LN[1].st[1];
    LN[0].y=()=>0;
    common.co=[LN[1],LN[0]];
    origin.twin=common;
    origin.sp=common.sp.slice();
    common.sp[0].x=-12;
    terminalPole(origin);
    const last=LN[0].st[2];
    last.sp[0].x=420;
    last.twin=common;
    terminalPole(last);
  `);
  assert(k.run('last.twin===common && last.sp[1].x===380'));
  assert(k.run('Math.abs(Hail.dock(last,1)+6.25-last.sp[0].x)<.5'));
  assert.equal(k.run('common.sp[0].x'),-12);
  assert.equal(k.run('common.co.length'),1);
  assert.equal(k.run('origin.twin'),null);
  assert(k.run('Math.abs(Hail.dock(origin,1)+6.25-origin.sp[0].x)<.5'));
});

test('a sloped approach aligns the projected bumper in either direction',()=>{
  const k=corner(1);
  k.run('LN[0].y=s=>.3*s');
  for(const dir of [1,-1]){
    const centre=k.run('Hail.dock(LN[0].st[1],'+dir+')');
    assert(Math.abs(centre+dir*6.25/Math.hypot(1,.3)-200)<.03);
  }
});

test('a relocated streetcar pole retains the centre stop mark',()=>{
  const k=corner(1);
  k.run("LN[0].kind='tram'; LN[0].st[1].sp[0].x=224");
  assert.equal(k.run('Hail.dock(LN[0].st[1],1)'),224);
});
