/* The Vehicles tab of dev mode: every car, bike and truck, ready to drive with
   its real speeds (car-specs.js) or parked in front of you. Driving is driver.js. */
'use strict';
(()=>{
 const GROUPS=[
  ['Real models',['corvette_c8','trackhawk','challenger20','charger20','bmw_m3_f80','altima18','slingshot']],
  ['Fast',['comet','gt','kelpius','rose','muscle','roadster','wiss']],
  ['Everyday',['commuter','pip','micro','wagon','taxi','minivan','stoga','ridge']],
  ['Work',['patrol','hauler','mail','boxtruck','icecream','schoolbus','trash']],
  ['Bikes and small ones',['bandit','yz450','crf450','raptor700','trx450','scoot','cart']]];
 const rest=()=>Driver.kinds().map(k=>k[0]).filter(id=>!GROUPS.some(g=>g[1].includes(id)));
 const figures=id=>{const d=CarSpecs.DATA[id];return d?`${d[0]} mph, 0 to ${d[3]||60} in ${d[1]} s`:''};
 // After Dev's own "Go back" has a place in it, the driver's height is the car's.
 const here=Dev.here;Dev.here=function(n){const h=here.call(this,n);if(Driver.on&&!Rebuild.flight)h.y=P.y;return h};
 const P=Game.P;
 async function get(id,drive){
  if(DevUI.busy()||Hero.down)return;
  if(Hero.riding()){UI.toast('Not on the train','Get off first, then pick a car.',2.4);return}
  if(Rebuild.flight)await Dev.setFly(0);
  if(Rebuild.flight||Rebuild.loading)return;
  if(drive&&Driver.on){Driver.swap(id);return done(id)}
  const v=Driver.on?Driver.call(id):Driver.place(id);
  if(!v){UI.toast('No room for it here','Stand on a street, or go somewhere wider.',2.6);return}
  if(drive){Driver.enter(v);done(id)}else UI.toast(MOTORS[id].n,'Parked close by. E gets in.',2.2);
  if(DevUI.on)DevUI.draw()
 }
 const done=id=>{UI.toast(MOTORS[id].n,figures(id),2.6);if(DevUI.on)DevUI.draw()};
 DevUI.TABS.splice(2,0,['cars','Vehicles']);
 DevUI.cars=function(){
  const v=Driver.on,row=id=>`<div class="r m ${v?.id===id?'got':''}"><span>${esc(MOTORS[id].n)}<em>${esc(figures(id))}</em></span>${this.b('Park',()=>get(id,0))}${this.b('Drive',()=>get(id,1),v?.id===id,'g')}</div>`;
  const other=rest();
  return this.h('Your car',v?v.name:'on foot')+this.seg([this.b(v?'Get out':'Call a car',()=>{if(v)Driver.key('KeyE');else if(!Hero.inside())Driver.call()}),this.b('Endless boost',()=>{Driver.endless=!Driver.endless},Driver.endless),this.b('Remove other cars',()=>{for(const c of [...Driver.cars])if(c!==Driver.on)Driver.remove(c)})])
   +(v&&v.K.cols.length>1?this.h('Paint')+this.seg(v.K.cols.map(c=>this.b(`<i style="display:inline-block;width:26px;height:14px;border-radius:3px;background:${c}"></i>`,()=>Driver.swap(v.id,c),v.col0===c))):'')
   +'<p>Drive puts you at the wheel, also when you are already driving. E gets out and in, V changes the view, Shift is the boost.</p>'
   +[...GROUPS,...other.length?[['More',other]]:[]].map(([n,l])=>this.h(n)+l.filter(id=>MOTORS[id]).map(row).join('')).join('')
 };
})();
