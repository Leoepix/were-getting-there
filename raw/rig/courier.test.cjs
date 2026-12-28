const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../../js/courier.js'),'utf8');
function setup(){
 let n=0;
 const Game={save:{items:{},stats:{}},P:{x:0,z:0},playing:()=>true,earn(v){this.save.cash=(this.save.cash||0)+v;},store(){},reguide(){},ko(){}};
 const Miss={on:null,start(m){return this.on=m;},go(m){this.mark=m;},end(){this.on=null;},fail(why){this.on.fail(why);this.end();}};
 const Jobs={j:null,start(){},spotNear(x,z){return {x:x+200,z:z+100,n:'Test street',no:100+(++n)};}};
 const a=vm.createContext({Game,Miss,Jobs,SAVE0_EXTRA:{},outside:()=>true,Home:{},Combat:{},Final:{},Heat:{n:0},UI:{toast(){},hud(){}},Snd:{play(){}},PLACES:[{x:0,z:0,ry:0,B:{},h:{name:'Cafe',food:[['food']],pos:{x:0,z:0}}}],safePlacePoint:p=>p});
 return {Game,Miss,C:vm.runInContext(src+'\nCourier',a)};
}
test('three tiered routes unlock in order and complete only after final delivery',()=>{
 const {Game,Miss,C}=setup();assert.equal(C.start(1),false);
 for(let i=0;i<3;i++){assert.equal(C.start(i),true);assert.ok(!Game.save.courier.done[C.routes[i].id]);Miss.mark.fn();for(let j=0;j<C.routes[i].stops;j++)Miss.mark.fn();assert.equal(Game.save.courier.done[C.routes[i].id],true);}
 assert.equal(Game.save.stats.del,5);assert.equal(Game.save.cash,240);assert.equal(Game.save.courier.orders,5);
});
test('cancel leaves progression unchanged and prevents stale completion',()=>{
 const {Game,Miss,C}=setup();assert.ok(C.start(0));Miss.mark.fn();const stale=Miss.mark.fn;Miss.fail('cancel');stale();assert.equal(Game.save.cash,undefined);assert.equal(Game.save.courier.done.local,undefined);
});
