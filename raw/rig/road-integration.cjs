const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../../lib/three.min.js');
const ctx=vm.createContext({THREE,console,assert});
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f,'utf8');
const stub=`
const MOTORS={},K2M={},DEALERS=[{id:'mainline',stock:['a','b','c','d','stoga']}],VEH={car:{max:25,brk:17,turn:1.55,r:1,eye:1.12,L:2.2}};
const W={city:new T3.Group(),cam:new T3.PerspectiveCamera(70,1,.1,500),weather:'clear'};
const Game={P:{x:0,y:0,z:0,pitch:0,look:0},save:{chase:true,sens:1,items:{}},sh:0,wet:()=>false,shake(){},hurt(){},veh:null};
const Inp={k:new Set(),dx:0,dy:0,stick:{x:0,y:0}};
let wall=false, ramp=false, fx=0, crashes=0;
function roadAt(){return {d:0,r:{w:4}}}
function groundY(x,z){const u=-z;return !ramp?0:u<8?0:u<16?(u-8)*.35:u<27?2.8-(u-16)*.24:.16;}
function collide(q,r){if(wall&&q.z<-40+r){q.z=-40+r;return true;}return false;}
function collideLive(){return false;}function solidAt(){return false;}
const Motor={crash(){crashes++;}},Snd={train(){},play(){},nz(){}},FX8={emit(n){fx+=n;}};
function cockpit(){return new T3.Group();}
const Drive={on(type,x,z,h,o={}){const m=new T3.Group(),c=cockpit(type,o.col,MOTORS[o.mot]);W.city.add(m);W.cam.add(c);Game.P.x=x;Game.P.z=z;Game.P.y=groundY(x,z);Game.veh={type,m,c,h,v:0,st:0,t:0,L:2.34,K:MOTORS[o.mot],mot:o.mot,col:o.col,hp:100};},update(dt){RoadDrive.update(Game.veh,dt)}};
`;
const test=`
MAT.car=paintMat({roughness:.32,metalness:.35});F80.install();
let p=F80.detail(0,true);let full=F80.detail(0);assert.equal(p.wheels.length,4);
assert.equal(p.body.nv+p.wheels.reduce((n,w)=>n+w.m.nv,0),full.nv);
for(const w of p.wheels){assert(w.m.p.every(Number.isFinite));}
Drive.on('car',0,0,0,{mot:F80.id,col:'#c8ccd0'});let v=Game.veh;
assert.equal(v.m.userData.roadWheels.length,4);
assert(v.c.userData.f80);
Inp.k.add('w');Inp.k.add('s');for(let i=0;i<100;i++)Drive.update(1/75);
let rear=v.m.userData.roadWheels.find(w=>!w.front),front=v.m.userData.roadWheels.find(w=>w.front);
assert(Math.abs(v.v)<.1);assert(Math.abs(rear.spin.rotation.x-front.spin.rotation.x)>.2);
assert(fx>0);console.log('Animated rear wheel burnout + smoke PASS');
Inp.k.delete('s');wall=true;for(let i=0;i<900;i++)Drive.update(1/75);
assert(Game.P.z>-40);assert(crashes>0);assert(Number.isFinite(W.cam.position.y));console.log('Live controller: collision damage and wall stop PASS',Game.P.z.toFixed(2),crashes);
wall=false;ramp=true;Drive.on('car',0,0,0,{mot:F80.id,col:'#c8ccd0'});v=Game.veh;v.v=21;
let max=0,air=false,land=false;
for(let i=0;i<260;i++){Drive.update(1/75);if(v.airborne)air=true;else if(air)land=true;max=Math.max(max,Game.P.y-groundY(Game.P.x,Game.P.z));}
console.log({air,land,max,z:Game.P.z,y:Game.P.y,vy:v.rd.vy});assert(air&&land&&max>.1);assert(v.m.position.y>0);console.log('Live controller: crest jump / landing',max.toFixed(2),'PASS');
Game.save.chase=false;Inp.k.add('a');Drive.update(1/75);
assert(v.c.visible&&!v.m.visible);assert(Number.isFinite(v.c.userData.f80.needles[1].rotation.z));assert(Number.isFinite(W.cam.rotation.x));
console.log('First-person camera + gauge integration PASS');
`;
vm.runInContext(src('util.js')+'\n'+src('kit.js')+'\n'+stub+'\n'+src('drive-physics.js')+'\n'+src('m3.js')+'\n'+test,ctx);
