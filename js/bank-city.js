/* bank-city.js: the Broad Street Credit Union on the 1:1 map. The accounts, stocks,
   401(k) and screens are banking.js, as in the first game. This file says where its
   machines stand: seven ATMs and the exchange, as places in quests.js at the first
   game's addresses, and the counter of every bank you can walk into (store-kinds.js, k).
   Bank.payroll is called by city-jobs.js, Ride.pay(n, item) pays by card when that is on.
   Saved in Game.save.bank. See docs/bank-homes-cars.md. */
'use strict';
const BankCity=(()=>{
 const P=Game.P,OPEN='#5ff0c1',DARK='#123046',BRASS='#c1a26e';let out=null;
 Ride.FIELDS.bank=Bank.check;
 Quests.KIND.bank=['Bank',OPEN];
 const near=s=>!!s&&!Hero.down&&!Driver.on&&Math.hypot(P.x-s.x,P.z-s.z)<4&&Math.abs(Hero.floor-s.y)<2;
 function open(site,tab){if(PhoneCity.hold())Bank.open(site,tab)}
 const teller=U=>{Snd.play('ui');open({k:'atm',name:U.name,x:P.x,y:Hero.floor,z:P.z})};
 /* The exchange: two desks and a ticker on the sidewalk. */
 function exchange(){
  const g=new GB(),G=new T3.Group();
  for(const s of[-1,1]){
   g.bx(s*.95,0,0,1.3,1.02,.6,DARK);g.box(s*.95,1.05,0,1.42,.08,.7,BRASS);g.bx(s*.95,1.09,-.08,.07,.22,.07,'#161e22');g.box(s*.95,1.5,-.08,.82,.5,.07,'#162c37');
   for(let j=0;j<7;j++)g.bx(s*.95+.1*(j-3),1.3,-.03,.07,.08+((j*3+(s>0?3:1))%5)*.06,.02,s>0?OPEN:'#fa9584',{glow:.75});
   g.cyl(s*1.68,0,-.3,.05,3.5,'#3a3f45')
  }
  g.box(0,2.75,-.34,3.5,1,.08,'#091c2b');g.box(0,3.48,-.3,3.5,.5,.12,DARK);
  neon(G,'BROAD STREET EXCHANGE',0,3.48,-.22,3.3,.4,OPEN,{bg:DARK,ink:OPEN,glow:1});
  const t=panel(Bank.ticker(),3.4,.85,.86);t.position.set(0,2.75,-.28);G.add(t);
  const who=kitPerson({seed:90,plain:1,shirt:DARK});who.position.set(0,0,-.35);G.add(who,g.mesh());Gfx.adopt(G);return{m:[G],col:[1.7,.45]}
 }
 function add(id,name,ll,k){
  const [x,z]=CityScale.project(...ll),q=Quests.add({id,kind:'bank',n:name,area:hoodAt(x,z)?.n||'',say:'',x,z,plain:1,over:()=>false,
   act:k==='atm'?'Use the ATM':'Trade shares',hint:()=>k==='atm'?'Deposit or withdraw cash':'Buy and sell shares from your checking account',
   build:()=>{if(k!=='atm')return exchange();const m=Bank.kiosk();Gfx.adopt(m);return{m:[m],col:[.62,.42]}},run:()=>open(site)});
  // Where it really stands is known once you come near.
  const site={k,name,get x(){return(q.spot||q).x},get z(){return(q.spot||q).z},get y(){return q.spot?.y??Hero.floor}};Bank.sites.push(site)
 }
 function init(){
  for(const b of Object.values(BANKS))add('atm_'+b.n.toLowerCase().replace(/\W+/g,'_'),'ATM · '+b.hood,b.ll,'atm');
  const t=SITES.tower?.ll||SITES.tower?.ex;if(t)add('atm_69th','ATM · 69th Street',t,'atm');
  add('atm_exchange','ATM · Exchange',[39.94985,-75.15735],'atm');add('exchange','Broad Street Exchange',[39.9496,-75.1576],'exchange')
 }
 function update(dt){if(dt>0&&!Dev.on&&!document.hidden)Bank.tick(dt)}
 return{init,update,near,teller,open}
})();
