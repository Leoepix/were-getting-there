/* store-kinds.js: what each kind of shop looks like inside, who works there and
   what can be bought. The letters are the kinds in map/shops.bin (raw/shops/kinds.py).

   A new kind is a row in KIND:
     size [widest, deepest] in metres    floor, wall, accents: looks
     left, right   what stands along the side walls, repeated until the wall is full
     mid           what fills the middle in rows, or null
     counter, top  the counter's pieces and what stands on them
     back          what stands behind the counter
     say           what the clerk says
     menu          [name, price, healing, 'speed'] eaten there or taken along
     wear          things to wear from ITEMS     guns: which guns     deals: services
   Names starting with @ are arrangements made below. */
'use strict';
const StoreKinds=(()=>{
 const T=T3,E90=Math.PI/2;
 const SNACKS=[['Can of soda',2,8],['Soft pretzel, day old',1.5,10],['Bag of chips',2,10],['Butterscotch krimpets',3,15]];
 const TILE=['tile',0xd9d8d2,0xc3c4c0],CHECK=['tile',0xe6e4dc,0x33373b],WOOD=['wood',0xa8794f],DARK=['wood',0x6a4a35],GREY=['plain',0x8d9093],RUG=['plain',0x5c6470];
 const KIND={
  g:{size:[13,13],floor:DARK,wall:[0xd8cbb0,0x5a4231],accents:['#5a6a3a','#7a3b22'],left:['@guns','@guns','s_ammocans','s_vests'],right:['@guns','@guns','s_safe','s_target'],mid:['@guntable'],counter:['s_case_ammo'],top:['s_register'],back:['@guns'],
   say:['Paper targets are free. Attitude’s extra.','Finger off the trigger till you’re outside, hon.','Everything on the wall is for sale. The deer isn’t.'],guns:'all',wear:['vest']},
  j:{size:[9,10],floor:RUG,wall:[0xe9e2d2,0x6a4b3a],accents:['#2a3c5c','#6a2436'],left:['s_case_jewel'],right:['s_case_jewel'],mid:null,counter:['s_case_jewel'],top:['s_register'],back:['s_wall_book','s_safe','s_guitars'],
   say:['Everything here has a story. Don’t ask which one.','Real gold. I bit it myself.'],guns:n=>/pawn|gold|loan|trad/i.test(n)?['eoka','pistol','revolver']:null},
  d:{size:[9,13],floor:TILE,wall:[0xf0ead8,0xb9c4c0],accents:['#c23a34','#2f7a4a','#d98a1e','#24508a'],left:['s_wall_box','s_wall_jar','s_wall_box'],right:['s_fridge'],mid:['s_gon_box','s_gon_can','s_gon_bottle'],counter:['s_counter','s_case_deli'],top:['s_register','s_candy'],back:['s_wall_box','s_soda','s_grill','s_wall_box'],
   say:['What you need, boss?','Cat’s not for sale. Everything else is.','You want that long or short?'],menu:[['Turkey and cheese hoagie',9,60],['Bacon, egg and cheese',6,45],['Corner store coffee',2,10,'speed'],...SNACKS]},
  a:{size:[24,26],floor:TILE,wall:[0xf4f1e8,0xd5dad3],accents:['#c8242c','#2f8a4a','#1f5fae'],left:['s_produce','s_produce','s_wall_bread','s_wall_box'],right:['s_fridge'],mid:['s_gon_box','s_gon_can','s_gon_jar','s_gon_bottle','s_freezer'],counter:['s_counter'],top:['s_register','s_candy'],back:['s_fridge','s_wall_box'],
   say:['Bags are ten cents. The hug is free.','Paper or tote?','Aisle four. It’s always aisle four.'],menu:[['Rotisserie chicken',8,80],['Apple',1,12],['Loaf of rye',4,30],...SNACKS]},
  p:{size:[15,16],floor:TILE,wall:[0xf3f3ef,0xcddbe4],accents:['#1f5fae','#c23a34','#2c8c8c'],left:['s_wall_jar','s_wall_box'],right:['s_fridge','s_wall_jar'],mid:['s_gon_jar','s_gon_box','s_cards'],counter:['s_counter'],top:['s_register'],back:['s_wall_jar'],
   say:['Date of birth?','That’ll be ready in twenty minutes. Or an hour.','You’re bleeding on the floor, hon.'],menu:[['Box of bandages',8,40,0,1],['Pain relief tablets',12,60,0,1],['First aid kit',24,100,0,1],['Energy shot',4,5,'speed']]},
  q:{size:[13,14],floor:WOOD,wall:[0xe8dcc0,0x7a5a3c],accents:['#6a2436','#2e4b3b','#24508a'],left:['s_wall_bottle'],right:['s_fridge','s_wall_bottle'],mid:['s_gon_bottle','s_gon_can'],counter:['s_counter'],top:['s_register'],back:['s_wall_bottle'],
   say:['State store hours, my rules.','Lager? Good. You’re from here.'],menu:[['Six pack of lager',11,25],['Bag of ice',3,2],['Pickled egg',1,12]]},
  h:{size:[14,16],floor:['plain',0xa39c8f],wall:[0xe6dcc4,0x9a8a6c],accents:['#d9601a','#c23a34','#2f7a4a'],left:['s_toolwall','s_wall_paint'],right:['s_wall_paint','s_toolwall','s_wall_box'],mid:['s_gon_can','s_gon_box'],counter:['s_counter'],top:['s_register'],back:['s_toolwall','s_wall_paint'],
   say:['You ain’t gonna find that at the big box, hon.','Measure twice, come back three times.'],guns:['nailer']},
  z:{size:[14,16],floor:TILE,wall:[0xf6efd8,0x9fc4d2],accents:['#e0287a','#e6bb35','#2f7a4a'],left:['s_wall_toy','s_wall_box'],right:['s_wall_toy','s_cards','s_wall_jar'],mid:['s_gon_toy','s_gon_box'],counter:['s_counter'],top:['s_register','s_candy'],back:['s_wall_toy'],
   say:['Everything’s a dollar, except what isn’t.','Don’t squeeze that one. It never stops.'],menu:SNACKS},
  w:{size:[13,14],floor:TILE,wall:[0xe9efe0,0x8fae8a],accents:['#2f7a4a','#d9601a'],left:['s_tank'],right:['s_kennel'],mid:['s_gon_box','s_gon_can','s_gon_toy'],counter:['s_counter'],top:['s_register'],back:['s_wall_box','s_wall_toy'],
   say:['That one’s name is Gritty. No relation.','He likes you. He likes everybody.']},
  u:{size:[13,13],floor:GREY,wall:[0xd9d6cb,0x4a5560],accents:['#c23a34','#e0b22c','#24508a'],left:['s_tires','s_toolwall'],right:['s_wall_paint','s_tires'],mid:['s_gon_can','s_gon_box'],counter:['s_counter'],top:['s_register'],back:['s_wall_can','s_toolwall','s_wall_paint'],
   say:['You hit a pothole, didn’t you.','It’s the catalytic converter. It’s gone.'],menu:SNACKS.slice(0,3)},
  f:{size:[11,12],floor:WOOD,wall:[0xf0eadf,0x9db39a],accents:['#2e4b3b','#e79bb2'],left:['s_flowers'],right:['s_cards','s_flowers'],mid:['s_flowers','s_plant'],counter:['s_counter'],top:['s_register'],back:['s_wall_toy','s_flowers'],
   say:['Who are we apologizing to?','Roses are up. Carnations never let you down.']},
  x:{size:[10,13],floor:CHECK,wall:[0xf4ead2,0xc23a34],accents:['#c23a34','#2f7a4a','#d98a1e'],left:['@booth'],right:['s_soda','s_fridge','s_art'],mid:['@table'],counter:['s_counter'],top:['s_register'],back:['s_oven','s_grill','s_soda'],
   say:['Whiz wit?','Plain slice or you want something on it?','Order up! Not yours.'],menu:[['Plain slice',3,30],['Cheesesteak, whiz wit',12,80],['Half a hoagie',7,50],['Curly fries',5,35],['Fountain soda',2,10]]},
  c:{size:[10,13],floor:WOOD,wall:[0xeae2d2,0x5c7a6c],accents:['#3f5a48','#7a4a2c','#2a3c5c'],left:['s_sofa','@booth','s_plant'],right:['s_wall_book','s_art','@booth'],mid:['@table'],counter:['s_case_pastry','s_counter'],top:['s_register','s_espresso'],back:['s_wall_bread','s_backbar'],light:'s_pendant',
   say:['Oat, soy, or regular?','Wifi’s down. Talk to somebody.','Name for the cup? I’ll spell it wrong.'],menu:[['Drip coffee',3,10,'speed'],['Double espresso',4,5,'speed'],['Blueberry muffin',4,30],['Avocado toast',11,50]]},
  y:{size:[9,11],floor:TILE,wall:[0xf6ecd6,0xd9b98a],accents:['#c98d50','#e79bb2','#2c8c8c'],left:['s_wall_bread','@booth'],right:['s_wall_bread','s_fridge'],mid:['@table'],counter:['s_case_pastry'],top:['s_register'],back:['s_wall_bread','s_oven'],light:'s_pendant',
   say:['Rolls came out ten minutes ago.','Cannoli get filled when you order. Not before.'],menu:[['Cannoli',4,30],['Seeded roll',1,12],['Tomato pie, one square',3,30],['Box of cookies',8,60]]},
  i:{size:[9,11],floor:CHECK,wall:[0xfbeef0,0x9fd0cf],accents:['#e79bb2','#2c8c8c'],left:['@booth'],right:['@booth','s_soda'],mid:['@table'],counter:['s_icecase'],top:[],back:['s_soda','s_fridge'],light:'s_pendant',
   say:['It’s wooder ice. Say it right.','Jimmies on that?'],menu:[['Cherry wooder ice',3,20],['Cone with jimmies',5,35],['Gelati',6,45]]},
  r:{size:[12,15],floor:DARK,wall:[0xe6d3b0,0x6a2f2b],accents:['#7a2f2b','#2e4b3b','#24344c'],left:['@booth'],right:['@booth','s_art'],mid:['@table'],counter:['s_bar'],top:['s_register'],stools:1,back:['s_backbar'],light:'s_pendant',
   say:['Two of you, or are you eating alone again?','Kitchen’s open till I say so.'],menu:[['Soup of the day',7,40],['Chef’s special',18,100],['Side of greens',6,35],['Birch beer',3,10]]},
  b:{size:[11,15],floor:DARK,wall:[0x6f5a44,0x3b2a20],accents:['#8a2b22','#2e4b3b'],left:['@booth','s_art'],right:['s_tv_','@booth'],mid:['@table'],counter:['s_bar'],top:['s_taps','s_register'],stools:1,back:['s_backbar'],light:'s_pendant',glow:1,
   say:['Citywide? Shot and a beer.','Birds game’s on. Sit down or move.','You’re blocking the screen.'],menu:[['Lager',4,12],['Citywide special',6,20],['Wings, hot',12,70],['Mozzarella sticks',8,45]]},
  s:{size:[13,14],floor:WOOD,wall:[0xf0ece2,0xd8d2c6],accents:['#2b2d33','#7a2f2b','#24508a'],left:['s_wallwear'],right:['s_wallwear','s_mirror'],mid:['s_rail','s_round','s_folded'],counter:['s_counter'],top:['s_register'],back:['s_wallwear','s_booth_fit'],front:['s_man1','s_man2'],
   say:['It’s supposed to fit like that.','Fitting room’s in the back. Four items.'],looks:1,wear:['jacket']},
  t:{size:[13,14],floor:['wood',0x8f7355],wall:[0xe2d8c0,0x8a7a92],accents:['#5b2a6d','#2c8c8c'],left:['s_wallwear','s_wall_book','s_lamp'],right:['s_wall_shoe','s_wallwear','s_mirror'],mid:['s_round','s_rail','s_records','s_sofa'],counter:['s_counter'],top:['s_register'],back:['s_wall_toy','s_wallwear'],front:['s_man2'],
   say:['Everything’s vintage if you wait.','That was somebody’s grandmom’s.'],looks:1,wear:['shoes','jacket']},
  A:{size:[14,16],floor:WOOD,wall:[0xeceae4,0x3f5f7a],accents:['#004c54','#e81828','#f74902'],left:['s_wall_shoe','s_wallwear'],right:['s_wall_shoe','s_bike','s_wall_box'],mid:['s_gon_shoe','s_rail','s_weights'],counter:['s_counter'],top:['s_register'],back:['s_wallwear','s_wall_shoe'],front:['s_man1'],
   say:['Go Birds.','Those run small. So does the league.'],wear:['shoes'],guns:['bow','longbow'],looks:1},
  C:{size:[9,12],floor:CHECK,wall:[0xf0ead8,0x2a3c5c],accents:['#7a1f22','#1d2736'],left:['@barber'],right:['s_chairs','s_art','s_fridge'],mid:null,counter:['s_counter'],top:['s_register'],back:['s_wall_jar','s_mirror'],front:['s_pole'],
   say:['Who’s next?','Little off the top? There’s not a lot up there.'],deals:[['Haircut',25,'You feel brand new: full health',()=>Hero.heal()],['Hot towel shave',15,'+50 health',()=>Hero.heal(Game.save.hp+50)]]},
  n:{size:[9,13],floor:TILE,wall:[0xfbeef0,0xe0c4cc],accents:['#e0709a','#8a5aa0','#2c8c8c'],left:['s_wall_jar','s_dryerchair','s_dryerchair'],right:['s_chairs','s_wall_jar','s_mirror'],mid:['@nails'],counter:['s_counter'],top:['s_register'],back:['s_wall_jar'],
   say:['Pick a color, hon.','Gel or regular?','Your hands. Oh, honey, your hands.'],deals:[['Manicure',20,'+40 health',()=>Hero.heal(Game.save.hp+40)],['The works',45,'Full health',()=>Hero.heal()]]},
  l:{size:[11,15],floor:TILE,wall:[0xe8eef0,0x8fb4c4],accents:['#24508a','#2c8c8c'],left:['s_washer'],right:['s_dryer'],mid:['s_foldtable','s_chairs'],counter:['s_counter'],top:['s_register'],back:['s_soda','s_wall_box'],
   say:['Machine six eats quarters.','Not my socks. Not my problem.'],menu:SNACKS.slice(0,3)},
  v:{size:[15,16],floor:['plain',0x3a3d42],wall:[0xe4e4e0,0x2b2d33],accents:['#e81828','#e0b22c'],left:['s_treadmill'],right:['s_weights','s_mirror'],mid:['s_bench','s_weights'],counter:['s_counter'],top:['s_register'],back:['s_fridge','s_mirror'],
   say:['Wipe it down.','Leg day was yesterday. And tomorrow.'],menu:[['Protein shake',7,30,'speed'],['Coconut water',4,15]]},
  e:{size:[11,12],floor:['plain',0xc9ccce],wall:[0xf4f4f2,0xdadde0],accents:['#e0287a','#1f5fae','#2b2d33'],left:['s_wall_box','s_tv_'],right:['s_wall_box'],mid:['s_phones'],counter:['s_case_phone'],top:['s_register'],back:['s_wall_box'],
   say:['Your screen’s cracked. All screens are cracked.','We can put you on the family plan. Whose family? Doesn’t matter.']},
  m:{size:[11,13],floor:DARK,wall:[0xe2c9a0,0x5b2a6d],accents:['#5b2a6d','#c23a34'],left:['s_guitars','s_records'],right:['s_wall_book','s_guitars'],mid:['s_records'],counter:['s_counter'],top:['s_register'],back:['s_guitars','s_amp'],
   say:['No Stairway.','That pressing’s the good one. Don’t bend it.']},
  B:{size:[11,14],floor:WOOD,wall:[0xe8dfc8,0x5a4231],accents:['#2e4b3b','#7a2f2b'],left:['s_wall_book'],right:['s_wall_book'],mid:['@books'],counter:['s_counter'],top:['s_register'],back:['s_wall_book'],
   say:['Read it here if you want. Put it back where it was.','We don’t have it. I could tell you how it ends.']},
  D:{size:[18,18],floor:WOOD,wall:[0xece6d8,0xcfc4ae],accents:['#6a5a4a','#3f6b8c','#7a2f2b'],left:['s_sofa','s_lamp'],right:['s_wall_book','s_lamp','s_mirror'],mid:['@living','s_bed','@table'],counter:['s_desk'],top:[],back:['s_art','s_plant'],
   say:['Sit down. Go ahead. That’s how they get you.','Delivery’s in six to eight weeks.']},
  E:{size:[13,14],floor:['wood',0xc9ab84],wall:[0xfafaf7,0xfafaf7],accents:['#1d1f22'],left:['s_art'],right:['s_art'],mid:['s_statue'],counter:['s_desk'],top:[],back:['s_art','s_plant'],
   say:['Please don’t lean on the art.','It’s about the Schuylkill. They’re all about the Schuylkill.']},
  k:{size:[15,14],floor:['tile',0xd8cfbd,0xcabfa9],wall:[0xefe8d8,0x4b5a52],accents:['#1f4a3a','#24344c','#7a1f22'],left:['s_desk','s_plant'],right:['s_atm','s_atm','s_chairs'],mid:['s_rope'],counter:['s_teller'],top:[],back:['s_safe','s_wall_book'],
   say:['Next, please.','We had some trouble with the vault. We don’t talk about it.']},
  o:{size:[12,13],floor:RUG,wall:[0xeeece4,0xc4c8c4],accents:['#2a3c5c','#3f5a48','#6a5a4a'],left:['s_chairs','s_plant'],right:['s_wall_book','s_plant'],mid:['@desk'],counter:['s_counter'],top:['s_register'],back:['s_wall_book','s_art'],
   say:['Do you have an appointment?','Have a seat. Somebody will be with you. Eventually.']}
 };
 /* stickup.js: word(U) and counter(U) may answer in place of the shop */
 const hook={};
 const kind=k=>KIND[k]||KIND.o,size=k=>kind(k).size,pick=(l,s)=>l[s%l.length];
 function look(U){
  const K=kind(U.k),q=U.seed;
  return {K,floor:K.floor,wall:K.wall,accent:pick(K.accents,q),trim:pick(['#d8d2c4','#3b2a20','#5a5f63','#efeae0'],q>>2),ceil:K.glow?0x4a3a2c:0xf2f0ea,metal:pick([0x2b2f32,0x9da2a4,0x3b2a20],q>>4)}
 }
 const board=U=>true;

 /* ---------- arrangements ---------- */
 /* w, d: the floor they need; put(...) with free:1 since the whole spot was checked */
 const SET={
  '@table':{w:1.75,d:1.6,at(put,x,v,q){put('s_table',x,v,0,{free:1});for(const [a,b,r] of [[-.6,0,E90],[.6,0,-E90]])put('s_chair',x+a,v+b,r,{free:1,soft:1})}},
  '@desk':{w:1.6,d:1.9,at(put,x,v){put('s_desk',x,v,0,{free:1});put('s_officechair',x,v+.72,0,{free:1,soft:1});put('s_chair',x+.2,v-.72,Math.PI,{free:1,soft:1})}},
  '@nails':{w:1.1,d:1.9,at(put,x,v){put('s_nailtable',x,v,0,{free:1});put('s_officechair',x,v+.6,0,{free:1,soft:1});put('s_officechair',x,v-.6,Math.PI,{free:1,soft:1})}},
  '@books':{w:1.25,d:.86,at(put,x,v){put('s_wall_book',x,v+.01,0,{free:1});put('s_wall_book',x,v-.01,Math.PI,{free:1})}},
  '@living':{w:2.6,d:2.7,at(put,x,v){put('s_mat',x,v,0,{free:1,soft:1,k:1.4});put('s_sofa',x,v+.75,0,{free:1});put('s_lowtable',x,v-.25,0,{free:1});put('s_lamp',x+1.15,v+.7,0,{free:1})}},
  '@guntable':{w:1.65,d:.5,at(put,x,v,U){put('s_rack',x,v,0,{free:1});gunsOn(U,put,x,v,0,1)}}
 };

 /* ---------- guns: the game's own, on the wall and in the racks ---------- */
 const list=w=>ITEMS[w][1]||{smg:240,rifle:380,flare:55}[w]||200,price=w=>Hustle.price(list(w)); // list: on the tag
 const shapes={},boxes={};
 function gunShape(w){
  if(shapes[w])return shapes[w];const g=new GB();GUNM[w](g);const b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(let i=0;i<g.p.length;i++){const a=i%3*2;b[a]=Math.min(b[a],g.p[i]);b[a+1]=Math.max(b[a+1],g.p[i])}
  boxes[w]=b;return shapes[w]=g
 }
 /* w lies flat against a wall that faces a: barrel to the right, middle at x, y, v */
 function hang(U,put,w,x,y,v,a){
  const g=gunShape(w),b=boxes[w],cy=(b[2]+b[3])/2,cz=(b[4]+b[5])/2,ca=Math.cos(a),sa=Math.sin(a),s=put.s;
  // gun -z goes to the panel's +x, gun x to its depth
  const spin=(p,q,r)=>{const X=-r,Z=p;return [X*ca+Z*sa,q,-X*sa+Z*ca]};
  if(GunSkin.has(w)){
   const m=GunSkin.mesh(w),o=spin(0,-cy,-cz);GunSkin.load(w);m.position.set(x+o[0],y+o[1],-v+o[2]);m.rotation.y=a-E90;m.frustumCulled=true;U.G.add(m)
  }else{
   const k=s.p.length/3;for(let i=0;i<g.p.length;i+=3){const p=spin(g.p[i],g.p[i+1]-cy,g.p[i+2]-cz),n=spin(g.n[i],g.n[i+1],g.n[i+2]);s.p.push(x+p[0],y+p[1],-v+p[2]);s.n.push(...n);s.c.push(g.c[i],g.c[i+1],g.c[i+2]);s.g.push(Math.max(.3,g.g[i/3]))}
   for(const i of g.i)s.i.push(k+i)
  }
  U.uses.push({x:x+sa*.55,v:v-ca*.55,r:1.25,f:.35,last:Math.abs(y-U.F-1.35)*.4,say:()=>Game.save.items[w]?GUN[w].n+' · yours':'Buy '+GUN[w].n+' · '+$n(price(w)),act:U=>buyGun(U,w)})
 }
 const long=w=>{gunShape(w);const b=boxes[w];return b[5]-b[4]};
 /* the next guns of this shop's list, as many as fit in `room` metres */
 function row(U,room){
  const out=[];let left=room;
  for(let n=0;n<U.guns.length;n++){const w=U.guns[(U.gi+n)%U.guns.length],l=long(w)+.1;if(l>left&&(out.length||l<room))break;left-=l;out.push(w)}
  U.gi+=out.length;return out
 }
 function rowOf(U,put,x,y,v,a){
  const l=row(U,1.55),all=l.reduce((s,w)=>s+long(w)+.1,0);let u=-all/2;
  for(const w of l){const c=u+(long(w)+.1)/2;hang(U,put,w,x+Math.cos(a)*c,y,v+Math.sin(a)*c,a);u+=long(w)+.1}
 }
 function gunsOn(U,put,x,v,a,rack){
  const out=rack?.0:.075,X=x+Math.sin(a)*out,V=v-Math.cos(a)*out;
  for(const h of rack?[.98]:[.72,1.14,1.56,1.98])rowOf(U,put,X,U.F+h,rack?V-.04:V,a)
 }
 function armoury(U){
  const K=kind(U.k),l=K.guns==='all'?GUNS.filter(w=>w!=='rocket'||U.seed%2===0):typeof K.guns==='function'?K.guns(U.name):K.guns;
  U.guns=l?.filter(w=>GUNM[w])||[];U.gi=0
 }

 /* ---------- filling a room ---------- */
 function* fill(U,put,look){
  if(look.K.build){yield* look.K.build(U,put,look);return} // a kind that does the whole room itself (studio-city.js)
  const {L,R,F,D,C:H}=U,K=look.K,W_=R-L,half=U.v.half,q=U.seed;armoury(U);
  // who works where: the counter runs across the back, the way to it stays open
  const deepBack=Math.max(...K.back.map(n=>n[0]==='@'?.2:dim(n)[1])),cv=Math.max(2.1,D-deepBack-1.35),pieces=Math.max(1,Math.min(Math.floor((W_-.85)/size1(K.counter[0])),W_>14?6:4)),cw=pieces*size1(K.counter[0]),cx=clamp(0,L+cw/2+.02,R-cw/2-.02-(cw/2+.75>R?0:.0));
  put.keep(-half-.15,half+.15,0,1.25);
  let x=cx-cw/2;const deep=dim(K.counter[0])[1];
  for(let i=0;i<pieces;i++){const n=K.counter[i%K.counter.length],w=size1(n);if(put(n,x+w/2,cv,0)){const t=K.top[i];if(t)put(t,x+w/2,cv,0,{y:n==='s_bar'?1.08:n[2]==='c'&&n[3]==='a'?.98:.99,free:1})}x+=w}
  if(K.stools)for(let i=0;i<pieces*2;i++)put('s_stool',cx-cw/2+cw*(i+.5)/(pieces*2),cv-deep/2-.42,0,{free:1,soft:1});
  put.keep(cx-cw/2,cx+cw/2,cv+deep/2,cv+deep/2+.62);const front=cv-deep/2-(K.stools?.65:.05);
  put.keep(clamp(cx,-1e9,1e9)-.6,cx+.6,front-.85,front);yield;
  // behind the counter
  run(put,U,K.back,0,L,R,D);yield;
  // the window
  if(K.front){let i=0;for(const s of [-1,1]){const n=K.front[i++%K.front.length],b=dim(n),e=s<0?L+b[0]/2+.1:R-b[0]/2-.1;if(Math.abs(e)>half+.5)put(n,e,b[1]/2+.18,0)}}
  // the walls. A narrow shop only has something on one side.
  const a=run(put,U,K.left,1,.35,front-.1,L),narrow=W_<4.1,b=narrow?0:run(put,U,K.right,-1,.35,front-.1,R);yield;
  // the middle, in rows, with a straight way in from the door
  if(K.mid&&W_>4.6){
   const fit=n=>{if(SET[n])return [SET[n].w,SET[n].d,0];const [w,d]=dim(n);return /^s_(gon|freezer|folded|rail|records|rack|foldtable|phones)/.test(n)&&K.size[1]>11&&front>4.2?[d,w,E90]:[w,d,0]},gap=1.05,way=.62;
   for(const [x0,x1] of [[L+a+gap,-way],[way,R-b-gap]]){
    const cells=K.mid.map(fit),cwid=Math.max(...cells.map(c=>c[0])),room=x1-x0;if(room<Math.min(...cells.map(c=>c[0])))continue;
    const cols=Math.max(1,Math.floor((room+gap)/(cwid+gap)));
    for(let c=0;c<cols;c++){
     const cx=cols===1?(x0+x1)/2:x0+cwid/2+c*(room-cwid)/(cols-1);let v=1.5,i=(q+c)%K.mid.length,gondola=0;
     for(let guard=0;guard<40&&v<front-1;guard++){
      const n=K.mid[(i+(gondola>>1))%K.mid.length],[w,d,r]=fit(n);gondola++;if(w>room+.02){i++;continue}if(v+d>front-.95)break;
      const box=[cx-w/2,cx+w/2,v,v+d];
      if(!put.hit(box,.02)){if(SET[n]){SET[n].at(put,cx,v+d/2,n==='@guntable'?U:q);put.keep(...box)}else put(n,cx,v+d/2,r)}
      v+=d+(r?(gondola%3?0.01:1.1):n==='@guntable'?1.4:n[0]==='@'?.55:n==='s_rope'?2.4:n==='s_statue'?1.8:.95)
     }
     yield
    }
   }
  }
  // overhead
  const lamp=K.light||'s_light',nx=Math.max(1,Math.round(W_/3.2)),nv=Math.max(1,Math.round(D/3.4));
  for(let i=0;i<nx;i++)for(let j=0;j<nv;j++)put(lamp,L+W_*(i+.5)/nx,D*(j+.5)/nv,0,{y:H-F-.01,free:1,soft:1});
  if(H-F>3.2&&q%3===0)put('s_fan',(L+R)/2,D/2+.8,0,{y:H-F,free:1,soft:1});
  K.extra?.(U,put);
  // an OPEN sign in the window beside the door
  for(const o of U.bays){const c=(Math.max(o.x0,half+.1)+Math.min(o.x1,R))/2;if(o.x1<=half+.9||o.x0>=R-.4||c+.35>R)continue;put('s_open',c,.13,0,{y:Math.min(1.75,U.head-F-.5),free:1,soft:1});break}
  yield;
  // people
  U.folk=[];const clerk=body(U,q*3+5,{plain:1,shirt:look.accent});clerk.position.set(cx,F,-(cv+deep/2+.36));U.clerk={m:clerk,x:cx,v:cv+deep/2+.36,a:0,home:0,y:F};U.folk.push(U.clerk);yield;
  const many=/[kEoDmBj]/.test(U.k)?q%2:W_*D>90?2:q%3?1:0;
  for(let i=0,n=0;i<14&&n<many;i++){const x=L+.6+hash2(q+i,5)*(W_-1.2),v=1.9+hash2(q+i,9)*Math.max(0,front-3);if(put.hit([x-.28,x+.28,v-.28,v+.28])||Math.abs(x-cx)<.7&&v>front-1.6)continue;n++;
   const m=body(U,q*5+i*31),a=hash2(q,i)*TAU;m.position.set(x,F,-v);m.rotation.y=a;U.folk.push({m,x,v,a,home:a,y:F});U.cols.push([x,v,.22,.22,1.7]);put.keep(x-.3,x+.3,v-.3,v+.3);yield}
  U.uses.push({x:cx,v:cv,r:Math.min(2.4,1.25+cw/3),f:-.2,last:.25,say:()=>hook.word?.(U)||(U.fear>0?'The clerk is hiding':word(U)),act:counter});
  // a wide counter can be used anywhere along it
  if(cw>2.6)for(const s of [-1,1])U.uses.push({...U.uses[U.uses.length-1],x:cx+s*cw/3})
 }
 const dim=n=>{const b=KIT.m[n==='s_tv_'?'s_tv':n==='s_wall_can'?'s_wall_box':n].b;return [b[1]-b[0],b[3]-b[2]]},size1=n=>dim(n)[0];
 /* things along a wall. side 1: the left one, -1: the right one, 0: the back. p..e is the stretch, at the wall's place. Returns how far they stand out. */
 function run(put,U,list,side,p,e,at){
  const a=side*E90;let u=p,out=0,i=U.seed>>3,miss=0;
  while(miss<list.length&&u<e-.3){
   let n=list[i++%list.length];const booth=n==='@booth',chair=n==='@barber',guns=n==='@guns';if(n==='s_tv_')n='s_tv';if(n==='s_wall_can')n='s_wall_box';
   const w=booth?1.25:chair?1.65:guns?1.62:dim(n)[0]+(/art|statue|lamp|plant/.test(n)?.5:.03);if(u+w>e){miss++;continue}
   const c=u+w/2,set=(m,off,o={},turn=0)=>{const b=KIT.m[m].b,z=off-b[2]+.02;return side?put(m,at+side*z,c,a+turn,o):put(m,c,at-z,turn,o)};
   let ok;
   if(booth){ /* bench, table, bench: along the wall */
    const box=side?[Math.min(at,at+side*1.25),Math.max(at,at+side*1.25),c-.95,c+.95]:null;if(!side||u+1.95>e||put.hit([box[0],box[1],u,u+1.95],.02)){miss++;continue}
    const m=u+.975;put('s_booth',at+side*.63,m-.68,Math.PI,{free:1});put('s_booth',at+side*.63,m+.68,0,{free:1});put('s_table',at+side*.55,m,0,{free:1});out=Math.max(out,1.25);u+=2;miss=0;continue
   }
   if(chair){ok=set('s_station',0);if(ok){const b=side?put('s_barberchair',at+side*1.15,c,-a,{free:1}):null;out=Math.max(out,1.6)}}
   else if(guns){ok=set('s_slat',0);if(ok){side?gunsOn(U,put,at+side*.06,c,a):gunsOn(U,put,c,at-.06,0);out=Math.max(out,.3)}}
   else{ok=set(n,0);if(ok)out=Math.max(out,side?ok[1]-ok[0]:ok[3]-ok[2])}
   if(ok){u+=w;miss=0}else{u+=.25;if(u>e)break}
  }
  return out
 }
 function body(U,seed,o={}){const who={seed:seed%9973+1,...o},m=kitPerson(who);m.userData.who=who;m.name='In a store';m.userData.at=0;U.G.add(m);return m}

 /* every frame while the room is open: heads toward whoever is close, down when there is shooting */
 function live(U,dt,x,w){
  if(U.fear>0)U.fear-=dt;
  for(const f of U.folk){
   const d=Math.hypot(x-f.x,w-f.v),to=d<(f===U.clerk?5:1.8)&&w>-1.5?Math.atan2(x-f.x,-(w-f.v)):f.home;f.m.rotation.y+=angDiff(f.m.rotation.y,to)*Math.min(1,dt*3.5);
   const down=U.fear>0?f===U.clerk?U.held?0:.95:.55:0,y=f.y-down;f.m.position.y=damp(f.m.position.y,y+Math.sin(U_t()*1.7+f.x*5)*.004,6,dt)
  }
 }
 const U_t=()=>U.time.value;
 /* ---------- buying ---------- */
 const word=U=>{const K=kind(U.k);return K.word?K.word:U.k==='k'?'Bank at the counter':K.menu?/[xrbcyi]/.test(U.k)?'Order at the counter':'Buy something':K.deals?'Get in the chair':K.guns&&U.guns.length&&U.k!=='h'?'Look at the guns':K.wear||K.looks?'See what they have':'Talk to the clerk'};
 function owned(w){return !!Game.save.items[w]}
 function buyGun(U,w){
  if(U.fear>0)return UI.toast('The clerk is hiding','Give it a moment.',2);
  if(owned(w)){Guns.equip(w);return}
  if(!Ride.pay(price(w),GUN[w].n))return;Guns.give(w);Guns.equip(w);UI.toast(GUN[w].n,'Yours. Z opens the weapon wheel.',3);Ride.store()
 }
 function counter(U){
  if(hook.counter?.(U))return;
  if(U.fear>0){Snd.play('bad');return UI.toast('The clerk is hiding','No one buys anything from somebody shooting.',2.4)}
  const K=kind(U.k),line=K.say[Math.floor(Math.random()*K.say.length)];if(U.k==='k')return BankCity.teller(U);if(K.run)return K.run(U);
  if(K.menu)for(const [n,p,h,f,m] of K.menu)Bag.FOOD[n]??={n,price:p,heal:h,fast:f==='speed',med:m};
  const at={id:'store',kind:'store',n:U.name,say:line};
  if(K.menu)at.food=K.menu.map(m=>[m[0]]);
  if(K.wear)at.sell=K.wear;
  if(U.guns.length)at.guns=[...new Set(U.guns)].sort((a,b)=>price(a)-price(b));
  const deals=(K.deals||[]).map(([n,p,t,f,b])=>({n,p,t,f,b}));
  if(K.looks)LOOKS.forEach((l,i)=>deals.push({n:l.n,p:45,t:'A different outfit',f:()=>Hero.dress(i),has:()=>Game.save.look===i}));
  if(U.k==='g')deals.unshift({n:'Attachments',p:0,go:'Look',t:'Sights, suppressors, magazines, grips and lasers for the guns you own',f:()=>{document.querySelector('#inventory').close();GunParts.open(true)}});
  deals.push(...Melee.goods(U.k));Hustle.counter(U,at,deals);
  if(!at.food&&!at.sell&&!at.guns&&!at.deals){Snd.play('ui');UI.say('Clerk',line);clearTimeout(U.hush);U.hush=setTimeout(()=>UI.say('',''),3200);return}
  Bag.stand(at)
 }
 function scare(){const u=Stores.inside;if(u)u.fear=18}
 const NAMES={g:'Gun shop',d:'Deli',a:'Supermarket',x:'Pizza and fast food',r:'Restaurant',b:'Bar',c:'Coffee',y:'Bakery',i:'Water ice',s:'Clothes',t:'Thrift',A:'Sports',p:'Pharmacy',q:'Beer and wine',h:'Hardware',z:'Toys and dollar store',w:'Pets',u:'Auto',f:'Flowers and gifts',C:'Barber',n:'Nails and beauty',l:'Laundromat',v:'Gym',e:'Phones',m:'Music',B:'Books',D:'Furniture',E:'Gallery',j:'Jewelry and pawn',k:'Bank',o:'Office'};
 /* after Quests and dev mode are up: gun shops on the map and the list, and a way to each kind for dev mode */
 function init(){
  if(!Stores.on)return;Guns.on('shot',scare);
  // these two stand on ground too steep for a room behind the door
  const NOT=['Atlantic Tactical','Poppert\'s Gun Parts'];
  for(const [n,x,z] of ShopNames.every('g')){if(NOT.includes(n))continue;const near=HOODS.reduce((a,h)=>{const d=Math.hypot(h.x-x,h.z-z);return d<a[0]?[d,h.n]:a},[1e9,''])[1],id='guns-'+n.toLowerCase().replace(/[^a-z]+/g,'-');
   // `away` keeps the sidewalk stand out: the shop itself is the place
   Quests.add({id,kind:'shop',n,area:near,x,z,away:()=>true,goal(){return Stores.door(this)||this},hint:()=>'Guns and vests, inside'})}
  DevUI.add('you',function(){
   return this.h('Stores','to the nearest one you can walk into')+this.seg(Object.keys(NAMES).map(k=>this.b(NAMES[k],()=>{this.close();Stores.go(k).then(n=>n||UI.toast('None close by','',2))})))+this.seg([this.b('All guns',()=>GUNS.forEach(w=>Guns.give(w)))])
  })
 }
 return {hook,init,NAMES,KIND,size,look,board,fill,live,price,list,buyGun,counter,scare,SET}
})();
