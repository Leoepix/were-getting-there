/* finds.js: things to collect on the 1:1 map, what quests leave you, and the corkboard at home.

   tokens     118 lost SEPTA tokens near stations and trolley stops. Walk through one
   gnomes     40 garden gnomes, two in each of twenty neighborhoods. E pockets one
   plaques    16 real places with a marker to read. The words are PLAQUE in sights6.js, all true
   keepsakes  18, from the twelve friends, the musicians' missions and four places to go inside.
              One can be worn. Names and effects are the first game's (gifts in progression.js)
   board      Home.board: who works for him, his banks, the tapes, your own pictures

   The sights to photograph are in phone-city.js (SIGHT) and sights-city.js.
   A token or gnome has a place near which it lies; Quests.settle finds the free bit of sidewalk
   once you are close, so a changed street doesn't bury it.
   A room that gives a keepsake calls Finds.earn('friendscentral' | 'manayunk' | 'velvet' | 'pulse'),
   or sets s85().inn[id].sig as in the first game.

   Saved in Game.save.finds: tok, gn (numbers in the lists below, so only add at the end),
   pl (names), paid (gnome and plaque prizes already given), keep, worn. See docs/collectibles.md. */
'use strict';
const Finds=(()=>{
 const P=Game.P,K=FriendKit,S=()=>Game.save,SEE=130,GONE=170,XP={token:5,gnome:15,plaque:20,all:300};
 const TOKENS=[[298,-7767],[-4790,-2375],[-7041,8475],[1643,268],[13176,10408],[-3962,-7117],[-10106,4517],[3516,-4346],[-2439,-6554],[-1593,-475],[-21135,4953],[-6588,-2050],[6842,-13711],[1980,-905],[10816,6103],[-12947,-6398],[-7633,3910],[-12485,4070],[-1004,-2224],[-18942,3887],[4874,-5314],[-15982,5555],[-4295,1387],[-6684,792],[-2597,-346],[-3841,-13742],[-6457,5875],[5106,-3260],[-5486,514],[-309,-176],[-10924,-3796],[-3945,-1707],[-8276,-1102],[12191,-19476],[-11034,2346],[-5824,-2713],[700,-4976],[-10692,393],[-14495,2619],[-11469,3387],[-6427,2639],[-11789,6770],[3222,-2157],[-9029,-571],[-19176,5149],[882,-389],[-9190,1672],[-11633,408],[-511,3183],[1344,-8010],[-6438,4033],[3837,-20066],[-6943,6738],[3070,-13168],[-19016,-10360],[12997,9123],[488,-2915],[-1234,-7869],[-4216,372],[-5130,2832],[1057,-6309],[-1847,-12260],[1609,-9589],[6785,-7096],[1608,-1974],[-817,5189],[5138,-10981],[-9180,5355],[-10274,-3173],[-13945,-8381],[11927,-8908],[-5479,-5409],[-7074,-3125],[-9339,-5599],[10633,-7866],[-6139,-9076],[-3231,-2449],[-15799,-18275],[-11630,-6827],[8454,4308],[-15394,-9063],[9969,5020],[-5658,1957],[-13017,-7730],[-13526,7979],[-1957,-2506],[-12599,-13438],[-2267,-9977],[-15752,-16927],[264,-1571],[-4301,-694],[3627,750],[6057,-17636],[-491,-17713],[-1735,-18406],[-17888,-10174],[5754,-5945],[-10107,2172],[-9492,-1837],[-7498,-5014],[-16708,-10248],[2564,-2903],[-17754,5400],[-5909,-953],[6107,3275],[-679,-10952],[2222,-15577],[-13472,841],[-11941,-4859],[4209,-21237],[8118,-18216],[-300,1796],[15260,-11293],[645,-3851],[-10452,-13520],[2914,-11810],[-5293,-4265],[-7301,2974]];
 const YARDS=[['Havertown',[[-12377,-2641],[-12432,-2961]]],
  ['Media',[[-18930,3696],[-19294,3947]]],
  ['Springfield',[[-14912,2692],[-14445,2660]]],
  ['Swarthmore',[[-15784,5452],[-15901,5765]]],
  ['Ardmore',[[-10877,-6183],[-10556,-5846]]],
  ['Bryn Mawr',[[-12956,-7450],[-12982,-7763]]],
  ['Wayne',[[-18954,-10404],[-19122,-10026]]],
  ['Drexel Hill',[[-11035,429],[-11309,748]]],
  ['Lansdowne',[[-9089,1456],[-9248,1860]]],
  ['Chestnut Hill',[[-3562,-13567],[-3900,-13559]]],
  ['Mount Airy',[[-2015,-11818],[-2390,-11670]]],
  ['Haddonfield',[[11374,6238],[10932,5911]]],
  ['Collingswood',[[7775,4110],[8023,3933]]],
  ['Cherry Hill',[[13316,4606],[12927,4874]]],
  ['Manayunk',[[-5553,-8150],[-4997,-8374]]],
  ['Fishtown',[[2855,-1881],[2724,-2284]]],
  ['Queen Village',[[1165,1345],[1230,1905]]],
  ['Mayfair',[[9381,-9201],[9819,-9370]]],
  ['West Philadelphia',[[-5498,-1110],[-5100,-1118]]],
  ['East Passyunk',[[136,2943],[-180,2804]]]];
 /* x, z, and for places with a front of their own the way out of it. Without that: the nearest sidewalk. */
 const MARKERS={'Delaware County Courthouse':[-19469.8,3657.4,1,.2],'Media Theatre':[-19087.4,3870.1],'St. Thomas of Villanova':[-15339.4,-9255.5],'Parrish Hall':[-16253.7,5253.5,.8,-.6],'Indian King Tavern':[11367,5930.4],'Haddy the Hadrosaurus':[11310,5975.5],'Scottish Rite Auditorium':[6697.4,4231.4],'Swedish Log Cabin':[-11752,1571.8,1,.1],'Lansdowne Theater':[-9277.5,1450.8],'Anthony Wayne Theater':[-19187.4,-10190.7],'Nitre Hall':[-10683.6,-3749.1,-.6,-.8],'Cliveden':[40.0467,-75.1824],'Sedgwick Theater':[40.0591,-75.1907],'Merion Friends Meeting':[-7745.8,-6348.9,1,-.2],'Penn Treaty Park':[39.9664,-75.1288],'Fleisher Art Memorial':[39.9393,-75.1577]};
 const TOWN={'Delaware County Courthouse':'Media','Media Theatre':'Media','St. Thomas of Villanova':'Villanova','Parrish Hall':'Swarthmore College','Indian King Tavern':'Haddonfield','Haddy the Hadrosaurus':'Haddonfield','Scottish Rite Auditorium':'Collingswood','Swedish Log Cabin':'Drexel Hill','Lansdowne Theater':'Lansdowne','Anthony Wayne Theater':'Wayne','Nitre Hall':'Haverford','Cliveden':'Germantown','Sedgwick Theater':'Mount Airy','Merion Friends Meeting':'Merion','Penn Treaty Park':'Fishtown','Fleisher Art Memorial':'Queen Village'};
 const GNOMES=YARDS.flatMap(([n,l],i)=>l.map((p,j)=>({id:i*2+j,kind:'gn',n,x:p[0],z:p[1]}))),LOST=TOKENS.map(([x,z],id)=>({id,kind:'tok',x,z})),ITEMS_=[...LOST,...GNOMES],NAMES=Object.keys(MARKERS),GIFTS=Career.gifts,SAYS=GNSAY;
 const PAID=['g10','g20','g30','g40','p8','p16','t118'];
 const few=(v,ok)=>Array.isArray(v)?[...new Set(v)].filter(ok):[],below=n=>i=>Number.isInteger(i)&&i>=0&&i<n;
 const clean=v=>{const o={tok:few(v?.tok,below(LOST.length)),gn:few(v?.gn,below(GNOMES.length)),pl:few(v?.pl,k=>NAMES.includes(k)),paid:few(v?.paid,k=>PAID.includes(k)),keep:few(v?.keep,k=>Object.hasOwn(GIFTS,k)),worn:''};o.worn=o.keep.includes(v?.worn)?v.worn:'';return o};
 Ride.FIELDS.finds=clean;
 const me=()=>S().finds??=clean(),has=q=>me()[q.kind].includes(q.id);
 const once=(k,f)=>{if(!me().paid.includes(k)){me().paid.push(k);f()}};
 /* ---- tokens and gnomes ---- */
 function tokenMesh(){const g=new GB();g.add('cyl24',0,0,0,.2,.04,.2,'#ffd34d',{rx:Math.PI/2,glow:.9});g.box(0,0,.03,.16,.04,.02,'#8a5a12');return g.mesh(MAT.vc,false)}
 function gnomeMesh(){const M=new Merge();M.add('y_gnome',0,0,0,.62,.62,.62,0,propCol);return M.mesh(MAT.vc)}
 /* The gnome stands behind the sidewalk if there is ground to stand on, or at its edge. */
 function yard(q){
  const o=q.spot;if(q.kind!=='gn')return;
  for(const r of[2.2,1.6,1.1,.7]){const x=o.x-Math.sin(o.a)*r,z=o.z-Math.cos(o.a)*r,g=Rebuild.ground(x,z,o.y+.3,0);if(g&&Math.abs(g.h-o.y)<.5&&!collide({x,y:g.h+.5,z},.35)&&!Rebuild.indoors(x,z,g.h)&&!Walkways.road(x,z)){Object.assign(o,{x,y:g.h,z});return}}
 }
 function show(q){const o=q.spot,m=q.m=q.kind==='tok'?tokenMesh():gnomeMesh();m.name='Find';m.position.set(o.x,o.y+(q.kind==='tok'?.95:0),o.z);m.rotation.y=o.a;W.scene.add(m)}
 const hide=q=>{if(q.m){disposeTree(q.m);q.m=null}};
 function token(q){
  hide(q);me().tok.push(q.id);const n=me().tok.length;Ride.earn(5,`Lost token ${n} of ${LOST.length}`);Skills.award(XP.token);
  if(n===LOST.length)once('t118',()=>{Skills.award(XP.all);setTimeout(()=>{Snd.play('win');Ride.earn(1000,'',true);UI.toast('Every lost token','$1,000 and the quiet respect of everyone who ever worked a booth.',6)},2400)});
  Ride.store();CityMap.ask()
 }
 const left=n=>GNOMES.filter(q=>q.n===n&&!has(q)).length;
 function gnome(q){
  if(has(q))return;hide(q);me().gn.push(q.id);const n=me().gn.length;Snd.play('stamp');Ride.earn(8,'Gnome',true);Skills.award(XP.gnome);
  UI.toast(`Gnome ${n} of ${GNOMES.length}`,`${q.n}: ${left(q.n)?'one more around here somewhere':'that’s both of them'}. ${SAYS[q.id%SAYS.length]}`,4);
  for(const [k,t,pay] of[[10,'$150 from the Gnome Relocation Society',150],[20,'$400 and a very small medal',400],[30,'$900. They’re getting nervous.',900],[40,'the Golden Gnome for your place, and $2,000',2000]])if(n>=k)once('g'+k,()=>{Ride.earn(pay,'',true);if(k===40)Skills.award(XP.all);setTimeout(()=>{Snd.play('win');UI.toast(`${k} gnomes!`,'You get '+t,5)},2600)});
  gold();Ride.store()
 }
 const gold=()=>{six().ggn=me().paid.includes('g40')?1:0};
 /* ---- plaques ---- */
 Quests.KIND.plaque=['Plaque','#8fa6ff'];
 /* A cast marker on a post, in the style of the state's own. */
 function marker(n){
  const g=new GB();g.cyl(0,0,0,.045,1.5,'#2a2d33');g.box(0,1.95,0,1.06,.94,.06,'#d8b04a');g.box(0,1.95,0,1,.88,.075,'#1d3a72');g.add('cyl24',0,2.5,0,.16,.07,.16,'#d8b04a',{rx:Math.PI/2});
  const t=canvasTex(512,448,(c,w,h)=>{c.fillStyle='#1d3a72';c.fillRect(0,0,w,h);c.fillStyle='#f0cf72';c.textAlign='center';c.textBaseline='middle';const a=n.toUpperCase().split(' '),l=[''];for(const q of a){if((l.at(-1)+' '+q).length>13&&l.at(-1))l.push(q);else l[l.length-1]=(l.at(-1)+' '+q).trim()}l.forEach((s,i)=>{fitText(c,s,w-50,64,800);c.fillText(s,w/2,70+i*66)});c.font=`600 40px ${FONT}`;c.fillText(PLAQUE[n][0],w/2,h-58,w-60)});
  const p=panel(t,.94,.82,.25,{double:false});p.position.set(0,1.95,.042);const b=p.clone();b.position.z=-.042;b.rotation.y=Math.PI;return[g.mesh(MAT.vc),p,b]
 }
 function read(q){
  const n=q.place,L=me().pl,first=!L.includes(n),[w,t]=PLAQUE[n];
  if(first){
   L.push(n);if(S().track===q.id)S().track=null;Snd.play('stamp');Ride.earn(20,'',true);Skills.award(XP.plaque);
   if(L.length>=8)once('p8',()=>Ride.earn(250,'',true));
   if(L.length>=NAMES.length)once('p16',()=>{Ride.earn(1200,'',true);Skills.award(XP.all);Motor.give('wagon','#7a5a34')});Ride.store();CityMap.ask()
  }
  const big=first&&(L.length===8?'<p class="perk">Eight places. +$250 and a tank of gas.</p>':L.length===NAMES.length?'<p class="perk">The whole road trip! $1,200 and a family wagon that has seen things. Garage in your phone brings it.</p>':'');
  K.card(`<h2>${esc(n)}</h2><p class="lead">${esc(w)}</p><p>${esc(t)}</p>${big||''}<p class="dim">${L.length} of ${NAMES.length} plaques${first?' · +$20, +'+XP.plaque+' XP':''}</p>`,[['Move along']])
 }
 function places(){
  for(const n of NAMES){
   const a=MARKERS[n],[x,z]=Math.abs(a[0])<41?CityScale.project(a[0],a[1]):a,out=a.length>2;
   Quests.add({id:'plaque-'+NAMES.indexOf(n),place:n,kind:'plaque',n,area:TOWN[n],say:PLAQUE[n][0],x,z,act:'Read the plaque',run:read,over:()=>me().pl.includes(n),hint:()=>me().pl.includes(n)?'You’ve read it':'There’s a plaque to read',
    build:()=>({m:marker(n),col:[.3,.12]}),
    // Beside the front door where the building stands back from the street.
    ...(out?{find(){
     if(!K.loaded(x,z))return null;const [nx,nz]=[-a[3],a[2]],l=Math.hypot(nx,nz);
     for(const d of[3.5,5,7,10])for(const u of[4,-4,2.5,-2.5,7,-7,0]){const X=x+(nx*d+nz*u)/l,Z=z+(nz*d-nx*u)/l,y=Rebuild.surface(X,Z),o=Number.isFinite(y)&&Rebuild.land(X,y+1,Z);if(o&&Math.hypot(o.x-X,o.z-Z)<.5&&!Rebuild.indoors(o.x,o.z,o.y)&&!Walkways.road(o.x,o.z)&&!collide({x:o.x,y:o.y+.6,z:o.z},.7))return{x:o.x,y:o.y,z:o.z,a:Math.atan2(nx,nz)}}
     return null}}:{})})
  }
 }
 /* ---- keepsakes ---- */
 const worth=k=>GIFTS[me().worn]?.[1][k]||0,told=e=>[e.hp&&`+${e.hp} health`,e.heal&&`food heals ${e.heal}% more`,e.pay&&`jobs pay ${e.pay}% more`,e.ice&&`${e.ice*3} more of each food in the bag`].filter(Boolean).join(', ');
 const done=id=>FRIENDS[id]?S().q[id]>=99:INN[id]?!!S().s85?.inn?.[id]?.sig:S().ms?.[id]>=9;
 const from=id=>FRIENDS[id]?.name||INN[id]?.n||CAST[id]?.name||id,from_=id=>(INN[id]?'Found at ':'From ')+from(id);
 function earn(id,quiet){
  if(!Object.hasOwn(GIFTS,id)||me().keep.includes(id))return false;me().keep.push(id);if(!quiet){Snd.play('good');UI.toast('Keepsake: '+GIFTS[id][0],`${from_(id)}. Wear it from your bag (Tab): ${told(GIFTS[id][1])}.`,5)}Ride.store();return true
 }
 function wear(id){if(id&&!me().keep.includes(id))return false;me().worn=me().worn===id?'':id;GunPerks.apply();Snd.play('sel');Ride.store();return true}
 /* ---- the page in the phone ---- */
 function open(back){
  const m=me(),L=Quests.list.filter(q=>q.kind==='plaque').sort((a,b)=>PhoneCity.dist(a)-PhoneCity.dist(b)),bar=(t,a,b)=>`<div class="bar"><b>${t}</b><em>${a} of ${b}</em><i><u style="width:${a/b*100}%"></u></i></div>`,row=(a,b,c='',d='')=>`<div class="row1 ${d}"><span><b>${esc(a)}</b><small>${esc(b)}</small></span>${c}</div>`;
  UI.card(`<article id="handset" class="social list"><header><button id="apps-back">Apps</button><b>Finds</b><button id="apps-close">Close</button></header>
   ${bar('Photos',Object.keys(S().photos).length,Object.keys(PhoneCity.SIGHT).length)}${bar('Plaques',m.pl.length,NAMES.length)}${bar('Garden gnomes',m.gn.length,GNOMES.length)}${bar('Lost SEPTA tokens',m.tok.length,LOST.length)}${bar('Keepsakes',m.keep.length,Object.keys(GIFTS).length)}
   <p>${S().items.finder?'Lyle’s data is in: every token you haven’t found is a gold dot on your maps.':'Tokens turn up near stations. Somebody in Broomall has been mapping them for years.'}</p>
   <h3>Keepsakes</h3><p class="dim">Wear one at a time.</p>${Object.keys(GIFTS).sort((a,b)=>m.keep.includes(b)-m.keep.includes(a)).map(id=>{const [n,e]=GIFTS[id],h=m.keep.includes(id);return row(h?n:'???',h?`${from_(id)} · ${told(e)}`:INN[id]?`Somewhere inside ${from(id)}`:`Finish ${from(id)}’s story`,h?`<button data-keep="${id}" aria-pressed="${m.worn===id}">${m.worn===id?'Wearing':'Wear'}</button>`:'',h?'':'done')}).join('')}
   <h3>Plaques</h3>${L.map(q=>row(q.n,`${q.area} · ${PhoneCity.far(PhoneCity.dist(q.spot||q))}`,m.pl.includes(q.place)?'<em>✓</em>':`<button data-go="${q.id}" aria-pressed="${S().track===q.id}">${S().track===q.id?'Following':'Follow'}</button>`,m.pl.includes(q.place)?'done':'')).join('')}
   <h3>Garden gnomes</h3><p class="dim">Two in each neighborhood, just behind the sidewalk.</p>${YARDS.map(([n])=>row(n,left(n)?'Still out there':'Both home',`<em>${2-left(n)} of 2</em>`,left(n)?'':'done')).join('')}</article>`);
  const keep=f=>{const c=$('card'),y=c.scrollTop;f();open(back);$('card').scrollTop=y};
  $('apps-back').onclick=back;$('apps-close').onclick=()=>UI.card(null);
  $('handset').querySelectorAll('[data-keep]').forEach(b=>b.onclick=()=>keep(()=>wear(b.dataset.keep)));$('handset').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>keep(()=>Quests.track(b.dataset.go)))
 }
 /* ---- the corkboard. more8.js builds it on the wall; your own pictures go between the faces ---- */
 const extra=Home.extra;Home.extra=function(H,kit){
  extra.call(this,H,kit);if(!H.brd)return;const q=kit.S.findLast(q=>q[2]===.8&&q[3]===.16);if(!q)return;
  const c=Math.cos(q[4]||0),s=Math.sin(q[4]||0);Object.values(S().photos).slice(-4).forEach((src,i)=>{
   const u=i%2?.275:-.275,y=i>1?1.4:1.86,v=-.03+i*.002,t=canvasTex(192,160,g=>{g.fillStyle='#f6f3ea';g.fillRect(0,0,192,160)}),m=panel(t,.24,.2,.15);m.position.set(q[0]+c*u+s*v,y,q[1]-s*u+c*v);m.rotation.set(0,q[4]||0,(i*7%5-2)*.05);kit.G.add(m);
   const p=new Image();p.onload=()=>{t.image.getContext('2d').drawImage(p,10,10,172,120);t.needsUpdate=true};p.src=src})
 };
 Home.board=function(){
  if(!PhoneCity.hold())return;
  const q=s8(),T=q.tapes.slice().sort((a,b)=>a-b),on=k=>S().track===k,li=(a,b,id,d)=>`<button ${id?`data-b="${id}"`:'disabled'}><span>${esc(a)}</span><em>${esc(d?'✓ '+b:b)}</em></button>`;
  const who=[...Object.keys(LTS),'L','B','G','P','M'].map(k=>Quests.by['boss-'+k]),money=q.heard.includes('money')||q.jobs||Object.keys(q.banks).length,keys=Bosses.keys();
  const row=o=>li(o.n,on(o.id)?'Following':o.hint(),Quests.done(o)?'':'q:'+o.id,Quests.done(o));
  UI.card(`<h2>The board</h2><p class="lead">${q.end?'It’s finished. You keep it up anyway.':q.shell?'All the string goes to one place. Down.':'Photos, string, and a lot of question marks.'}</p>
   <h3>Who runs the city for him</h3><p class="dim">${keys} of 11 keys on the shelf.</p><div class="list">${who.map(row).join('')}${q.met.includes('grid')||q.heard.includes('name')||keys>10?row(Quests.by.gridlock):li('???','Somebody gives them orders')}${q.shell?row(Quests.by.under):''}</div>
   <h3>Gridley Holding</h3>${money?`<div class="list">${Object.keys(BANKS).map(id=>{const o=Quests.by['bank-'+id],n=q.banks[id];return li(n?BANKS[id].n:'A bank in '+o.area,n?BANKS[id].box:on(o.id)?'Following':o.hint(),n?'':'q:'+o.id,n)}).join('')}</div>`:'<p class="dim">Somebody pays for all of this.</p>'}
   ${T.length?`<h3>Tapes, ${T.length} of ${TAPES.length}</h3><div class="list">${T.map(i=>li('Tape '+(i+1),TAPES[i][0].split('. ')[0],'t:'+i)).join('')}</div>`:''}<div class="row"><button class="big" id="bx">Done</button></div>`);
  $('bx').onclick=()=>UI.card(null);
  $('card').querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const [k,id]=b.dataset.b.split(':');UI.card(null);if(k==='t'){setTimeout(()=>Talk.run('barn',TAPES[+id].slice()));return}if(S().track!==id)Quests.track(id);UI.toast('Following '+Quests.by[id].n,'It’s on your map.',2.6)})
 };
 /* ---- the maps, once Lyle gave you his data ---- */
 const dots=f=>{if(!S().items.finder)return;for(const q of LOST)if(!has(q))f(q.spot||q)};
 function maps(){
  const over=CityMap.over;CityMap.over=(g,v)=>{
   dots(o=>{const u=v.X(o.x),w=v.Y(o.z);if(u<0||w<0||u>v.w||w>v.h)return;v.disc(u,w,6.6*v.d,'#0c1b23');v.disc(u,w,5*v.d,'#ffd23f');v.disc(u,w,1.8*v.d,'#8a5a12')});over?.(g,v)};
  const mini=Quests.mini;Quests.mini=(g,x,z,k,c)=>{dots(o=>{const u=(o.x-x)*k,w=(o.z-z)*k;if(Math.hypot(u,w)>c-14)return;g.beginPath();g.arc(c+u,c+w,6.5,0,7);g.fillStyle='#0a2635';g.fill();g.beginPath();g.arc(c+u,c+w,4.6,0,7);g.fillStyle='#ffd23f';g.fill()});mini(g,x,z,k,c)}
 }
 /* ---- wiring ---- */
 let wait=0,slow=0;
 function init(){
  me();gold();places();maps();
  K.uses.push(add=>{for(const q of GNOMES)if(q.m)add(q.spot.x,q.spot.y,q.spot.z,2,'Pocket the gnome',()=>gnome(q))});
  // A keepsake pays on top of what a job pays, before the 401(k) takes its share.
  const pay=Bank.payroll;Bank.payroll=n=>{const x=Math.round(n*worth('pay')/100);if(x>0)Ride.earn(x,'',true);return pay(n+x)};
  const room=Bag.room;Bag.room=()=>room()+worth('ice')*3;
  const heal=Game.heal;Game.heal=function(n,q){return heal.call(this,n>0?n*(1+worth('heal')/100):n,q)};
  for(const id in GIFTS)if(done(id))earn(id,true);GunPerks.apply();
  DevUI.add('you',function(){
   const next=L=>{const q=L.filter(q=>!has(q)).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];if(q){this.close();Rebuild.go({n:'Near it',...(q.spot||q),street:1})}};
   return this.h('Finds',`${me().tok.length} tokens, ${me().gn.length} gnomes, ${me().pl.length} plaques, ${me().keep.length} keepsakes`)
    +this.seg([this.b('Nearest token',()=>next(LOST)),this.b('Nearest gnome',()=>next(GNOMES)),this.b('Token finder',()=>{S().items.finder=S().items.finder?0:1;CityMap.ask()}),this.b('All keepsakes',()=>{for(const k in GIFTS)earn(k,true);this.draw?.()}),this.b('Forget all finds',()=>{S().finds=clean();gold();GunPerks.apply();CityMap.ask();this.draw?.()})])
    +this.seg(NAMES.map((n,i)=>this.b(esc(n),()=>{this.close();Quests.go('plaque-'+i)})))
  })
 }
 function update(dt){
  const t=U.time.value;for(const q of LOST)if(q.m){q.m.rotation.y=t*2.5;q.m.position.y=q.spot.y+.95+Math.sin(t*3+q.id)*.05}
  if(!(dt>0))return;
  if((slow-=dt)<0){slow=1;for(const id in GIFTS)if(!me().keep.includes(id)&&done(id)){earn(id);break}}
  if((wait-=dt)>0)return;wait=.12;
  const foot=K.onStreet()&&!Driver.on&&!Hero.down;let todo=null;
  for(const q of ITEMS_){
   const o=q.spot||q,d=Math.hypot(o.x-P.x,o.z-P.z);
   if(q.m){if(d>GONE||has(q))hide(q);else if(q.kind==='tok'&&foot&&d<1.5&&Math.abs(o.y-P.y)<2.2)token(q)}
   else if(d<SEE&&!has(q)){if(q.spot)show(q);else if(!(q.late>40)&&K.loaded(q.x,q.z))todo??=q}
  }
  if(todo&&Quests.settle(todo)){yard(todo);show(todo)}
 }
 /* Something not found yet, for shop owners who know things (hustle.js). */
 function rumor(){const at=q=>q.spot||q,L=ITEMS_.filter(q=>!has(q)&&Math.hypot(at(q).x-P.x,at(q).z-P.z)<1500),q=L[Math.random()*L.length|0];return q?{n:q.kind==='tok'?'A lost token':'A garden gnome',x:at(q).x,z:at(q).z}:null}
 return{rumor,init,update,open,earn,wear,worth,read,told,left,LOST,GNOMES,NAMES,GIFTS,from:from_,get me(){return me()}}
})();
