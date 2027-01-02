/* Robbing stores on the 1:1 map (js/stickup.js), with "python3 play.py PORT" running:
     node raw/rig/stickup.cjs [PORT] [rob,away,armed,clerk,kinds] [PICTURE FOLDER]
   Parts don't depend on each other, so they can run at once. */
const rig=require('./page.cjs'),[,,port=8172,what='rob,away,armed,clerk,kinds',shots='']=process.argv,has=w=>what.split(',').includes(w);
rig(port,shots,async({p,step,pic})=>{
 await p.evaluate(async()=>{
  Hero.god=0;Crowd.amount=.5;for(let i=0;i<400&&!Stores.ready;i++){tick(1);await rest(25)}
  window.asks=()=>[...document.querySelectorAll('.ask')].filter(e=>e.style.display!=='none').map(e=>e.textContent).join(' | ');
  window.out=()=>{const U=window.U_,[x,z]=U.at(0,-2.5);Object.assign(Game.P,{x,z,y:U.v.gy})};
  // into the nearest shop of a kind, a few steps from the clerk and facing them, gun in hand
  window.shop=async(k,skip=0)=>{Game.save.rob.done={};for(let i=0;i<40&&Rebuild.loading;i++)await rest(50);const n=await Stores.go(k,skip);for(let i=0;i<60&&![...Stores.live].some(u=>u.name===n);i++){tick(1);await rest(10)}const U=window.U_=[...Stores.live].find(u=>u.name===n);if(!U)return null;
   Guns.equip('pistol');Game.save.hp=100;const c=U.clerk,v=Math.max(.6,c.v-3.4),[x,z]=U.at(c.x,v);Object.assign(Game.P,{x,z,y:U.F,pitch:-.05,yaw:Math.atan2(U.n[0],U.n[1])});tick(6);point(c);return n};
  // the crosshair onto somebody in the shop, over the shoulder as it is
  window.point=f=>{for(let i=0;i<6;i++){const q=Stickup.targets.find(q=>q.f===f);if(!q)return;const c=W.cam.position,e=new T3.Euler().copy(W.cam.rotation);Game.P.yaw+=angDiff(e.y,Math.atan2(c.x-q.x,c.z-q.z));Game.P.pitch+=Math.atan2(q.y+1.2-c.y,Math.hypot(q.x-c.x,q.z-c.z))-e.x;tick(2)}};
  window.aim=on=>Guns.press('aim',on);
  window.hold_=()=>{aim(true);for(let i=0;i<60&&!Stickup.job;i++)tick(1);aim(false);return !!Stickup.job};
 });
 // from beside the counter, to look at how they stand
 const close=async n=>{if(!shots)return;await p.evaluate(()=>{window.cam_=Hero.camera;const c=U_.clerk,[X,Z]=U_.at(c.x+.9,c.v-1.9);Hero.camera=()=>{W.cam.position.set(X,U_.F+1.75,Z);W.cam.lookAt(...(([x,z])=>[x,U_.F+1.35,z])(U_.at(c.x,c.v)))}});await pic(n);await p.evaluate(()=>{Hero.camera=cam_})};
 if(has('rob')){
  await step('a deli, all of it',async()=>{const n=await shop('d');if(!n)return{bad:1};tick(4);const hint=asks();Stickup.force=false;const c0=Game.save.cash,ok=hold_(),J=Stickup.job;if(!ok)return{bad:1,n,hint,near:Stores.near?.u.say(U_),in:Stores.inside===U_,t:Stickup.targets.length};J.button=1e9;tick(90);window.mid=J.got;return{bad:!/Aim at the clerk/.test(hint)||!(J.got>5)||U_.clerk.pose!=='hands',n,hint,got:J.got,left:J.left,ask:asks(),c0}});
  await pic('hands-up');await close('hands-close');
  await step('paid after the police lose you',async()=>{const J=Stickup.job,c0=Game.save.cash;Police.on=true;tick(330);const full=J.got,dry=J.left;out();tick(30);const bag=Game.save.rob.bag,st=Police.status.state;let k=0;while(!Police.n&&k++<400)tick(2);const heat=Police.n,mid=Game.save.cash;Police.clear();tick(20);const r={full,dry,bag,st,heat,paid:Game.save.cash-c0,rob:{...Game.save.rob},said:said.slice(-4)};return{bad:dry||!bag||st!=='call'||heat!==2||mid!==c0||r.paid<bag||Game.save.rob.bag,...r}});
  await step('they remember you',async()=>{Police.on=false;const c=U_.clerk,[x,z]=U_.at(c.x,c.v-1.4);U_.fear=0;Object.assign(Game.P,{x,z,y:U_.F});tick(8);const a=asks(),n=Stores.near?.u.say(U_);E();tick(1);const shut=!card();U_.fear=0;const again=hold_();tick(20);const j=Stickup.job;const r={a,n,shut,again,left:j?.left,got:j?.got};out();tick(30);return{bad:n!=='The clerk remembers you'||!shut||j.got>0,...r}});
  await step('kept in the saved game',()=>{const v=Ride.FIELDS.rob({bag:-4,n:'x',take:12.6,done:{a:[1,2],b:[1],c:'z'}});Game.noSave=0;Ride.store();const s=JSON.parse(localStorage[Ride.key]).save.rob;return{bad:v.bag||v.n||v.take!==13||Object.keys(v.done).join()!=='a'||!(s.n>=1),v,s}});
 }
 if(has('away')){
  await step('looking away',async()=>{const n=await shop('c');Stickup.force=false;if(!n||!hold_())return{bad:1,n};const J=Stickup.job;J.button=1e9;tick(40);Police.on=true;Game.P.yaw+=Math.PI;tick(70);const s=Police.status.state,st=J.st;tick(1);const f=U_.fear;out();tick(30);const bag=Game.save.rob.bag;return{bad:st!=='over'||s!=='call'||!f||!bag,n,st,s,f,bag,said:said.slice(-3)}});
  await step('knocked out loses the bag',()=>{const c=Game.save.cash;Hero.hurt(1e4);tick(10);return{bad:Game.save.rob.bag||Game.save.cash>c,said:said.slice(-3)}});
  await step('nobody looks for you',async()=>{for(let i=0;i<60&&Hero.down;i++){tick(10);await rest(20)}Police.clear();Police.on=false;const n=await shop('b');Stickup.force=false;if(!n||!hold_())return{bad:1,n,down:Hero.down};tick(20);out();tick(20);const a=Game.save.rob.bag;tick(200);return{bad:!a||Game.save.rob.bag,a,cash:Game.save.cash}});
  await step('arrested with the bag',async()=>{Hero.god=1;Police.on=true;Game.save.rob.bag=50;const c=Game.save.cash;Police.set(1);const P=Game.P,o=Police.kit.officer(P.x+1.2,P.y,P.z,-Math.PI/2);let k=0;while(Game.save.rob.bag&&Police.n&&k++<400)tick(1);tick(5);return{bad:Game.save.rob.bag||Game.save.cash>c,k,said:said.slice(-3)}})
 }
 if(has('armed')){
  await step('an armed clerk',async()=>{const n=await shop('q');if(!n)return{bad:1};Stickup.force=true;if(!hold_())return{bad:1,n};const J=Stickup.job;J.gun=1;let k=0;while(J.st!=='fight'&&k++<100)tick(1);tick(2);window.h0=Game.save.hp;return{bad:J.st!=='fight'||!U_.clerk.gun,k,ask:asks()}});await pic('armed');await close('armed-close');
  await step('they shoot, and can be shot',async()=>{const J=Stickup.job;let k=0;while(Game.save.hp>=h0&&k++<600)tick(1);const hp=Game.save.hp,c=Stickup.targets.find(q=>q.f===U_.clerk);Hero.god=1;for(let i=0;i<4&&c.hp>0;i++)Guns.hurt(c,40,'chest',V3(0,0,1),3,'pistol');tick(5);return{bad:hp>=h0||!U_.clerk.gone||U_.clerk.m.visible,k,hp,st:J.st}});
  await step('the register after that',async()=>{const c=U_.clerk,[x,z]=U_.at(c.x,c.v-1.4);Object.assign(Game.P,{x,z,y:U_.F});tick(4);const a=asks();E();tick(260);const J=Stickup.job,b=asks(),got=J?.got;out();tick(30);return{bad:!/Empty the register/.test(a)||!(got>20)||Stickup.job||!Game.save.rob.bag,a,b,got,bag:Game.save.rob.bag}})
 }
 if(has('clerk'))await step('a real bullet, real police',async()=>{
  const n=await shop('s');if(!n)return{bad:1};Hero.god=1;Police.on=true;const c=Stickup.targets.find(q=>q.f===U_.clerk),h=c.hp;tick(2);for(let i=0;i<40&&c.hp===h;i++){Guns.press('fire',true);tick(1);Guns.press('fire',false);tick(10)}const hit=c.hp<h;
  Police.set(2);let k=0,inside=0,near=99;while(k++<1500&&!inside){tick(2);if(k%50===0)await rest(1);for(const o of Police.men){const [x,v]=U_.to(o.x,o.z);near=Math.min(near,Math.hypot(o.x-Game.P.x,o.z-Game.P.z));if(x>U_.L&&x<U_.R&&v>0&&v<U_.D)inside=1}if(Police.status.state==='none')Police.set(2)}
  return{bad:!hit,hit,hp:c.hp,inside,near,k,men:Police.men.length}});
 if(has('kinds'))for(const k of'ajgkpHr')await step('kind '+k,async k=>{const n=await shop(k);if(!n)return{none:k};const safe='HJSk'.includes(U_.k);Stickup.force=k==='g';const ok=hold_();const J=Stickup.job;const r={n,k:U_.k,ok,left:J?.left,gun:J&&J.gun<1e8};if(J){out();tick(30)}tick(200);return{bad:ok===safe||Stickup.job,...r}},k);
});
