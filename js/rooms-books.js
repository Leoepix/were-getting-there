/* rooms-books.js: two Free Library branches, two bookshops and the library of Friends'
   Central School. The Friends stories and who is in which shop are the first game's
   (airport-library.js: PhillyBooks, cultureLocations); the rooms are new and built from
   RoomKit (rooms-museums.js). See docs/museums-libraries.md. */
'use strict';
(()=>{
 const K=RoomKit,H=K.H,PI=Math.PI,{T}=K,loc=id=>cultureLocations.find(l=>l[0]===id),sig=id=>s85().inn[id]?.sig;
 // Which of the stories you have read, kept between visits.
 Ride.FIELDS.reading=v=>Object.fromEntries(Object.keys(PhillyBooks.books).filter(k=>v?.[k]).map(k=>[k,1]));
 const left=ids=>ids.filter(k=>!Game.save.reading?.[k]).length;
 /* the Friends shelf: a lit case of its own with their books face out, a sign and the reading */
 function friends(B,ids,x,z,ry,o={}){
  const y=o.y||0,g=B.g,w=2.4;K.shelf(B,x,z,ry,w,2.1,{y,col:o.col||'#5e3f28',sign:'FRIENDS OF PHILADELPHIA',bg:'#7d2f33',rows:5});
  K.frame(g,x,y,z,ry,q=>{ids.forEach((id,i)=>{const u=(i-(ids.length-1)/2)*.42,c=K.SPINE[(i*5+2)%12];q.box(u,1.27,.24,.32,.44,.045,c,{rx:-.14});q.box(u,1.34,.268,.24,.1,.01,'#f0e2ba',{rx:-.14});q.box(u,1.16,.246,.18,.14,.01,shade(c,1.5),{rx:-.14})});q.box(0,1.02,.25,w,.04,.16,'#8a6a42')});
  const s=Math.sin(ry),c=Math.cos(ry);B.use(x+s*1.2,z+c*1.2,1.8,'Read the Friends stories',()=>PhillyBooks.shelf(ids),{y});B.light(x+s*1.4,y+2.7,z+c*1.4,30);
  const was=left(ids);B.I.task=was&&!sig(B.I.k)?`<b>${esc(INNAME(B))}</b>: Read the <b>Friends stories</b>, ${was} to go.`:null;let n=was;
  B.I.tick.push(()=>{const k=left(ids);if(k===n)return;n=k;if(!sig(B.I.k)){B.I.task=k?`<b>${esc(INNAME(B))}</b>: ${k} of the Friends stories to go.`:null;B.I.tell()}});
  // Everything here was read before the shelf could count it: in another branch, say.
  B.I.tick.push(()=>{if(!left(ids)&&!sig(B.I.k)&&!UI.fading&&!FriendKit.open())B.I.sig('Local reader','You’ve read everything on this shelf.',50)})
 }
 const INNAME=B=>Indoors.by[B.I.k].n;
 const set=(id,o)=>{const l=loc(id);Indoors.add(id,{n:l[1],hood:l[2],ll:l[3].slice(0,2),ids:l[4],hi:'Readable stories about the Friends.',aim:'Read the <b>Friends stories</b>.',...o})};
 const reader=(B,x,z,ry,o={})=>B.npc(x,z,ry,{pose:'sit',ghost:1,...o});
 /* a long reading table with lamps, chairs and a reader or two */
 function readingTable(B,x,z,ry,w,o={}){
  const y=o.y||0,c=Math.cos(ry),s=Math.sin(ry),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];K.table(B,x,z,ry,w,1.2,{y,col:o.col||'#6b4426'});const n=Math.max(1,Math.round(w/1.5));
  for(let i=0;i<n;i++){const u=(i+.5)*w/n-w/2;K.lamp(B,...((p)=>[p[0],y+.79,p[1]])(at(u,0)),{col:o.lamp});for(const e of[-1,1]){const p=at(u,e*.95);K.chair(B,p[0],p[1],ry+(e>0?PI:0),{y,col:o.chair||'#4a2f1c'});const r=hash2(i+Math.round(x*3+z),e+5);if(r>.68)reader(B,p[0],p[1],ry+(e>0?PI:0),{y,seed:i+e});if(r>.35){const q=at(u+.1,e*.36);K.frame(B.g,q[0],y+.8,q[1],ry,g=>{g.box(-.1,.01,0,.2,.03,.27,'#f2ead6',{rz:.1});g.box(.1,.01,0,.2,.03,.27,'#f2ead6',{rz:-.1})})}}}
 }
 /* a service desk you can't walk through, with somebody behind it */
 function desk(B,x,z,ry,w,o={}){
  const y=o.y||0;K.frame(B.g,x,y,z,ry,g=>{g.bx(0,0,0,w,1.02,.7,o.col||'#5e3f28');for(let i=0;i<Math.round(w/.8);i++)g.box((i+.5)*w/Math.round(w/.8)-w/2,.55,.36,.62,.7,.03,shade(o.col||'#5e3f28',1.18));g.box(0,1.05,.04,w+.12,.06,.86,o.top||'#c9b48c');g.box(-w*.28,1.3,-.05,.5,.34,.04,'#17191c');g.box(-w*.28,1.3,-.075,.46,.3,.01,'#9cc4dc',{glow:.9});g.bx(-w*.28,1.07,-.03,.14,.08,.12,'#17191c');for(let i=0;i<4;i++)g.box(w*.25,1.1+i*.045,0,.22,.04,.3,K.SPINE[(i*3+1)%12],{ry:.2*i})});
  B.hit(x,z,w/2,.38,ry,{low:1,y0:y,y1:y+1.1});if(o.who)B.npc(x-Math.sin(ry)*.75,z-Math.cos(ry)*.75,ry,{shirt:o.shirt||'#3a5a78',ghost:1,t:o.t,y});
  if(o.lines){let i=0;B.use(x+Math.sin(ry)*1.15,z+Math.cos(ry)*1.15,1.5,o.t||'Talk',()=>{UI.say(o.who,o.lines[i++%o.lines.length]);Snd.play('ui')},{y,pr:-.2})}
 }

 /* ================= Free Library, Parkway Central ================= */
 set('parkwaylibrary',{ll:[39.9592,-75.1710],start:[0,-2.2,0],hi:'Four floors of books, one stuffed raven, and a shelf about your friends.',sky:1.3,hue:'#fff5e6',
  build(B){
   const g=B.g,st='#ddd0b6',tr='#efe6d2',oak='#5f3f26',Y=6,ids=Indoors.by.parkwaylibrary.ids;
   /* entrance hall, 24 by 13, under the reading room */
   K.floor(B,'marble',-12,-13,12,0,0,'#d6c9ae');K.run(B,'travertine','x',-12.4,12.4,.2,Y-.4,st,[[0,4,3.8]],{trim:tr,dado:'#b9a888'});for(const s of[-1,1])K.run(B,'travertine','z',-13,0,s*12.2,Y-.4,st,[[-6.5,3.4,3.4]],{trim:tr,dado:'#b9a888'});K.door(B,4,3.8,{frame:'#5a4526'});K.ceil(B,'plaster',-12,-13,12,0,Y-.52,tr);
   for(let i=-5;i<6;i++)for(let j=0;j<6;j++)if((i+j)%2)g.box(i*2.1,.006,-1.4-j*2.1,1.5,.012,1.5,'#9c6a52',{ry:PI/4});
   for(const x of[-8.6,-3.9,3.9,8.6]){B.col(x,-12.3,Y-.5,0,6);B.col(x,-1.2,Y-.5,0,6)}for(let i=0;i<4;i++)g.box(0,Y-.64,-2-i*3,24,.24,.4,st);
   desk(B,-7.2,-6.6,H,4.4,{col:oak,who:'Librarian',t:'Ask the librarian',lines:['The Friends stories? Through there on the left, in Philbrick Hall. Five of them. You’re allowed to sit down.','Up the grand staircase for Pepper Hall. Keep going if you want to meet a raven.','The building opened in 1927. It looks like the courthouse next door on purpose: the two of them were copied from a pair in Paris.']});B.sign('INFORMATION',-7.2,3.1,-6.6,H,2.8,.4,{bg:'#1f3a5a'});
   B.sign('PHILBRICK HALL',-11.97,4.1,-6.5,H,4,.55,{bg:'#1f3a5a',ink:'#f2e6c4'});B.sign('CHILDREN’S DEPARTMENT',11.97,4.1,-6.5,-H,4.4,.55,{bg:'#b0522c',ink:'#fff'});for(const s of[-1,1])B.light(s*7,4.2,-6.5,55);B.light(0,4.4,-4,55);B.m('i_waitbench',7.6,0,-11.4,PI,.9);
   /* the grand staircase: up the middle to the landing, then back along both walls */
   K.floor(B,'marble',-10,-27,10,-13,0,'#d6c9ae');const hh=13;for(const s of[-1,1])K.run(B,'travertine','z',-27,-13,s*10.2,hh,st,[],{trim:tr,dado:'#b9a888'});K.run(B,'travertine','x',-10.4,10.4,-27.2,hh,st,[],{trim:tr,dado:'#b9a888'});for(const s of[-1,1])K.run(B,'travertine','x',s<0?-12.4:10,s<0?-10:12.4,-13.2,Y-.4,st,[],{trim:tr});K.ceil(B,'plaster',-10,-27,10,-13,hh,tr);
   K.steps(B,-3.2,-22,3.2,-15,3,0,'#e6dcc6');K.floor(B,'marble',-10,-27,10,-22,3,'#d9ccb2',.4);B.hit(0,-22.3,10,.2,0,{y0:-1,y1:2.7});T(B,'travertine').bx(0,0,-22.2,20,2.7,.3,st);
   for(const s of[-1,1]){const a=s<0?-9.95:6.2,b=s<0?-6.2:9.95;K.steps(B,a,-22,b,-15,3,Y,'#e6dcc6');T(B,'travertine').bx((a+b)/2,0,-18.5,3.75,2.98,7,st);B.hit((a+b)/2,-18.5,1.9,3.5,0,{y0:-1,y1:2.75});
    for(let i=0;i<7;i++){const z=-21.5+i,y0=3-i*3/7,y1=3+(i+1)*3/7;for(const [x,y] of[[s*3.35,y0],[s*6.05,y1]]){T(B,'travertine').bx(x,0,z,.3,y+.8,1.01,st);g.bx(x,y+.8,z,.42,.12,1.01,tr);B.hit(x,z,.15,.5,0,{y0:-1,y1:y+1.05,low:0})}}}
   K.floor(B,'marble',-12,-15,12,-13,Y,'#d9ccb2',.4);
   /* William Pepper, seated, on the landing */
   K.frame(g,0,3,-25.4,0,q=>{const b='#5a4a34',d='#463926';q.bx(0,0,0,2.4,1.3,2.4,'#cfc2a6');q.bx(0,1.3,0,2.6,.12,2.6,tr);q.bx(0,1.42,-.2,1.1,.75,1,d);q.bx(0,2.1,-.68,1.15,1.1,.14,d);for(const e of[-1,1]){q.bx(e*.55,2.1,-.15,.13,.42,1,d);q.rod(V3(e*.24,2.3,-.2),V3(e*.3,2.24,.55),.17,b);q.rod(V3(e*.3,2.24,.55),V3(e*.3,1.5,.62),.13,b);q.box(e*.3,1.47,.74,.2,.12,.42,d);q.rod(V3(e*.42,3.02,-.3),V3(e*.52,2.55,-.05),.12,b);q.rod(V3(e*.52,2.55,-.05),V3(e*.34,2.5,.32),.1,b)}q.add('sph',0,2.72,-.32,.42,.56,.3,b);q.sph(0,3.5,-.26,.22,b);q.add('sph',0,3.38,-.1,.13,.15,.1,d);q.box(.1,2.56,.36,.34,.05,.26,d)});B.hit(0,-25.4,1.3,1.3,0,{y0:3,y1:6});
   B.plaque('pepper',2.3,-23.4,0,'Dr. William Pepper','He ran the University of Pennsylvania, and he founded the Free Library in 1891 with the money his uncle left. Karl Bitter made the statue. There’s another cast of it at Penn. This one sees more people.',{y:3});
   for(const x of[-6.4,0,6.4])K.window(B,x,8.9,-26.98,0,2.8,4.6,{arch:1});for(const s of[-1,1]){g.cyl(s*3.35,3.9,-22.2,.08,1.5,'#8a6a2c');g.sph(s*3.35,5.6,-22.2,.26,'#fff2d0',{glow:1.9});B.light(s*3.4,6.4,-21,60)}B.light(0,11,-20,110);B.light(-8,9.5,-18,40);B.light(8,9.5,-18,40);B.m('i_chandelier',0,hh-1.6,-19,0,1.3);
   /* Pepper Hall, upstairs over the entrance: the great reading room */
   {const h=8;K.floor(B,'herringbone',-16,-13,16,0,Y,'#a87c50',.4);K.floor(B,'marble',-16,-15,-12,-13,Y,'#d9ccb2',.4);K.floor(B,'marble',12,-15,16,-13,Y,'#d9ccb2',.4);
    K.run(B,'plaster','x',-16.4,16.4,.2,h,'#dccfae',[],{y:Y,trim:tr});for(const s of[-1,1])K.run(B,'plaster','z',-15.4,0,s*16.2,h,'#dccfae',s>0?[[-9.5,2.6,3]]:[],{y:Y,trim:tr});for(const s of[-1,1])K.run(B,'plaster','x',s<0?-16.4:10,s<0?-10:16.4,-15.2,h,'#dccfae',[],{y:Y,trim:tr});T(B,'plaster').bx(0,hh,-13.6,20.4,Y+h-hh,.5,'#dccfae');K.ceil(B,'plaster',-16,-15.2,16,0,Y+h,tr);
    for(let i=0;i<9;i++)g.box(-16+i*4,Y+h-.15,-7.5,.3,.3,15,'#b08a3c');for(let j=0;j<4;j++)g.box(0,Y+h-.15,-1.5-j*4,32,.3,.3,'#b08a3c');for(let i=0;i<6;i++)K.window(B,-13.4+i*5.36,Y+4.6,-.02,PI,2.9,4.2,{arch:1});
    for(let i=0;i<6;i++)K.shelf(B,-13.4+i*5.36,-.28,PI,3.4,2.1,{y:Y,col:oak});for(let i=0;i<3;i++)K.shelf(B,-15.75,-3.2-i*3.6,H,3.3,3,{y:Y,col:oak,sign:['POETRY','PLAYS','NOVELS A–Z'][i]});K.shelf(B,15.75,-4,-H,4.4,3,{y:Y,col:oak,sign:'PHILADELPHIA'});for(const x of[-10.5,-3.5,3.5,10.5])readingTable(B,x,-5.4,0,4.6,{y:Y,lamp:'#1f6b48'});for(const x of[-10.5,10.5])readingTable(B,x,-10.4,0,4.6,{y:Y});
    for(const x of[-10.5,-3.5,3.5,10.5])K.pendant(B,x,Y+5.2,-7,Y+h,60);B.sign('PEPPER HALL',0,Y+3.7,-.42,PI,4.2,.5,{bg:'#1f3a5a',ink:'#f2e6c4'});for(const e of[-1,1])B.rail(e*3.2,-15,e*6.05,-15,Y,'#c9a227','#d9caa4');B.rail(-3.2,-15,3.2,-15,Y,'#c9a227','#d9caa4');
    /* the rare books, and Grip */
    K.floor(B,'carpet',16,-15,25,-4,Y,'#4a2a2c',.4);const c='#4f3423';K.run(B,'wood','x',16.4,25.4,-15.2,4.4,c,[],{y:Y,trim:'#b08a3c'});K.run(B,'wood','x',16.4,25.4,-3.8,4.4,c,[],{y:Y,trim:'#b08a3c'});K.run(B,'wood','z',-15,-4,25.2,4.4,c,[],{y:Y,trim:'#b08a3c'});K.ceil(B,'plaster',16.4,-15,25,-4,Y+4.4,'#d8ccb0');B.sign('RARE BOOKS',15.97,Y+3.5,-9.5,-H,2.8,.42,{bg:'#1f3a5a'});
    const old=['#5a3222','#6d4428','#3e2a1e','#7a5a32','#4a2424','#2e3426'];for(const x of[18.6,22.4])K.shelf(B,x,-14.8,0,3.4,2.9,{y:Y,col:'#3e2818',pal:old});for(const x of[18.6,22.4])K.shelf(B,x,-4.25,PI,3.4,2.9,{y:Y,col:'#3e2818',pal:old});
    K.vitrine(B,23.4,-9.5,-H,1.5,1,{y:Y,h:1.25,felt:'#26402f',col:'#3e2818',in:q=>{const k='#15161c';q.cyl(0,.88,0,.03,.34,'#5a4028');q.rod(V3(-.35,1.22,0),V3(.35,1.22,0),.03,'#5a4028');q.add('sph',0,1.46,-.02,.13,.15,.24,k,{rx:-.5});q.sph(0,1.68,.13,.095,k);q.cone(0,1.62,.27,.035,.17,'#0c0c10',{rx:H});q.box(0,1.34,-.3,.13,.03,.3,k,{rx:.5});for(const e of[-1,1]){q.add('sph',e*.11,1.45,-.06,.04,.12,.24,'#20222c',{rx:-.5});q.sph(e*.06,1.71,.19,.016,'#e8d8a0',{glow:.6});q.rod(V3(e*.05,1.33,.02),V3(e*.05,1.24,.03),.013,'#3a3430')}}});
    B.plaque('grip',21.9,-7.9,-H,'Grip','Charles Dickens’s pet raven. He talked, he bit, and he died in 1841. Dickens had him stuffed and put him in Barnaby Rudge. Edgar Allan Poe reviewed the book in Philadelphia, thought the bird could have been used for more, and a few years later wrote a poem about that. Upstairs on the real third floor, he still isn’t saying anything.',{y:Y});
    B.npc(18.4,-11.8,.9,{shirt:'#4a3a52',y:Y},'Rare books librarian',['Don’t ask him to say it. Everybody asks him to say it.','We have letters in Dickens’s own hand, and medieval books with gold in them. The bird gets the visitors.']);B.light(20.5,Y+3.5,-9.5,50);B.light(23,Y+3.2,-9.5,24)}
   /* Philbrick Hall: fiction, and the Friends */
   {const h=5.6,x0=-32,x1=-12.4,z0=-16,z1=0;K.floor(B,'wood',x0,z0,-12,z1,0,'#a5794c');K.run(B,'plaster','x',x0-.4,x1,z0-.2,h,'#e8dfca',[],{trim:tr});K.run(B,'plaster','x',x0-.4,x1,.2,h,'#e8dfca',[],{trim:tr});K.run(B,'plaster','z',z0,z1,x0-.2,h,'#e8dfca',[],{trim:tr});K.run(B,'plaster','z',z0,-13.4,x1+.2,h,'#e8dfca',[],{trim:tr});K.ceil(B,'plaster',x0,z0,x1,z1,h-.12,'#f4eee0');
    for(let i=0;i<4;i++){K.window(B,-29.5+i*4.9,3.6,-.02,PI,2.6,2.7);K.shelf(B,-29.5+i*4.9,-.3,PI,4,1.5,{col:oak})}for(let i=0;i<4;i++)K.shelf(B,-29.6+i*4.6,z0+.3,0,4.2,2.3,{col:oak,sign:['MYSTERY','SCIENCE FICTION','ROMANCE','NEW AND GOOD'][i]});
    for(let i=0;i<4;i++)K.shelf(B,-28.4+i*3.4,-11.4,H,4.4,1.9,{col:oak,both:1,d:.62});friends(B,ids,x0+.35,-5.2,H,{col:oak});for(const z of[-3.1,-7.2])K.armchair(B,x0+2.2,z,H+(z>-5?-.5:.5)+PI*0,'#6a3432');readingTable(B,-25.4,-5.2,H,4.4);readingTable(B,-20.4,-5.2,H,4.4);for(const x of[-28,-22,-16])for(const z of[-4.5,-11])K.pendant(B,x,4.2,z,h-.12,50);B.npc(-15.4,-8.6,-.6,{shirt:'#7a5a2c'},'A man with nine books',['You can take out fifty. I asked. She said it like she’d been asked before.','It’s quiet, it’s warm, it’s free, and they have bathrooms. Name another building like that.']);B.crowd([[-26.7,-13.4,PI]])}
   /* the children's room */
   {const h=5.6,x0=12.4,x1=27,z0=-13;K.floor(B,'carpet',12,z0,x1,0,0,'#5a8a8c');const c='#f0e2b8';K.run(B,'plaster','x',x0,x1+.4,z0-.2,h,c,[],{trim:'#d8703a'});K.run(B,'plaster','x',x0,x1+.4,.2,h,c,[],{trim:'#d8703a'});K.run(B,'plaster','z',z0,0,x1+.2,h,c,[],{trim:'#d8703a'});K.ceil(B,'plaster',x0,z0,x1,0,h-.12,'#f8f2e2');for(let i=0;i<3;i++)K.window(B,15.4+i*4.4,3.5,-.02,PI,2.6,2.7);
    const pal=['#e0503a','#f0b030','#4a9ad0','#58b060','#a060b0','#f08a3a'];for(let i=0;i<3;i++)K.shelf(B,15.4+i*4.4,-.3,PI,3.6,1.3,{col:'#d8b070',pal});for(let i=0;i<3;i++)K.shelf(B,15.4+i*4.4,z0+.3,0,3.6,1.7,{col:'#d8b070',pal,sign:['PICTURE BOOKS','DINOSAURS, MOSTLY','CHAPTER BOOKS'][i],bg:'#b0522c'});
    for(let r=5;r>0;r--)g.cyl(20,.0+(5-r)*.004,-6.6,r*.55,.012,pal[r%6],{hi:1});for(let i=0;i<7;i++){const a=i/7*TAU+.3;if(i===3)continue;g.add('sph',20+Math.sin(a)*2.1,.16,-6.6+Math.cos(a)*2.1,.34,.2,.34,pal[(i+2)%6])}K.armchair(B,20,-10.2,0,'#3a7a9a');B.npc(20,-10.12,0,{pose:'sit',ghost:1,shirt:'#d8703a',t:'Listen to the story'},'Story time',['“…and the trolley said, I’m not late. I’m exactly as late as I meant to be.”','One more page. Then one more after that. That’s how it always goes.']);for(const a of[.3,1.2,2.1,4.8])B.npc(20+Math.sin(a)*2.1,-6.6+Math.cos(a)*2.1,a+PI,{pose:'sit',h:.6,y:-.1,ghost:1,seed:a*10|0});
    for(const x of[16.5,23])K.pendant(B,x,4.1,-6.5,h-.12,60)}
   B.crowd([[4.6,-4.2,-1],[-2.6,-10,.5]]);B.walker([[2,-3],[2,-13.8],[4.6,-14,3],[-4.6,-13.9],[-2.4,-3,3]]);B.walker([[-9,-14],[9,-14,4],[13.4,-12.6,5]],{y:Y})
  }});

 /* ================= Free Library, Fishtown ================= */
 set('fishtownlibrary',{ll:[39.97385,-75.1287],start:[0,-2,0],hi:'First horses, then fire engines pulled by horses, then books.',sky:1.45,hue:'#ffeacb',
  build(B){
   const g=B.g,W=5.6,D=-21,h=7.2,Y=3.4,br='#a8614a',tr='#e6dcc4',oak='#a87848',ids=Indoors.by.fishtownlibrary.ids;
   K.floor(B,'wood',-W,D,W,0,0,'#b08a5c');K.run(B,'brick','x',-W-.4,W+.4,.2,h,br,[[0,3,3.2]],{trim:tr});for(const s of[-1,1])K.run(B,'brick','z',D,0,s*(W+.2),h,br,[],{trim:tr});K.run(B,'brick','x',-W-.4,W+.4,D-.2,h,br,[],{trim:tr});K.ceil(B,'wood',-W,D,W,0,h,'#8a6844');K.door(B,3,3.2,{frame:'#8d2a22'});
   for(let i=0;i<7;i++)g.box(0,h-.2,-1.5-i*3,W*2,.34,.22,'#5e4028');for(const s of[-1,1])K.window(B,s*3.7,2.6,-.02,PI,1.7,2.8);for(const x of[-3.4,0,3.4])K.window(B,x,5.5,-.02,PI,1.7,1.9,{arch:1});
   /* the balcony of 1989 */
   K.floor(B,'wood',-W,D,W,-12.5,Y,'#b08a5c',.3);K.steps(B,3.9,-12.5,5.5,-5.6,Y,0,'#8a6844');for(let i=0;i<7;i++){const y=Y*(1-(i+.5)/7);B.hit(3.8,-12+i,.06,.5,0,{y0:-1,y1:y+1.05});g.box(3.8,y+1,-12+i,.06,.06,1.13,'#2f6a5a',{rx:Math.atan2(Y,6.9)});g.bx(3.8,y-.1,-12+i,.04,1.1,.04,'#2f6a5a')}B.rail(-W,-12.5,3.8,-12.5,Y,'#2f6a5a','#dfd6c0');for(const x of[-5,0,3.5])g.bx(x,0,-12.7,.24,Y-.3,.24,'#e6dcc4');
   for(const z of[-3.4,-7,-10.4])K.shelf(B,-W+.3,z,H,3.1,2.3,{col:oak,sign:z===-3.4?'NEW THIS WEEK':z===-7?'FICTION':'MYSTERIES'});for(const z of[-3])K.shelf(B,W-.3,z,-H,3.4,2.3,{col:oak,sign:'NEIGHBORHOOD HISTORY'});
   desk(B,0,-10.6,0,3.4,{col:'#2f6a5a',who:'Branch librarian',t:'Talk to the librarian',lines:['Mind the floor by the front. That’s where the engines rolled out, and it never forgot.','The Friends shelf is up on the balcony. Dox, Jameo and Bryce. Good light up there.','It opened as a library in 1950. Before that it smelled of horse, and on a wet day it still has opinions.']});
   K.table(B,-1.2,-5.2,0,2.4,1.1,{col:oak});for(const [x,z,a] of[[-1.8,-4.3,PI],[-.6,-4.3,PI],[-1.8,-6.1,0],[-.6,-6.1,0]])K.chair(B,x,z,a,{col:'#2f6a5a'});reader(B,-1.8,-6.1,0);for(let i=0;i<5;i++)g.box(-1.9+i*.34,.82,-5.2+hash2(i,2)*.3,.24,.04,.32,K.SPINE[i*2],{ry:i});
   /* under the balcony: computers on one side, little kids on the other */
   K.table(B,-W+.6,-16.4,H,4.6,.8,{col:oak});for(let i=0;i<3;i++){const z=-18+i*1.6;g.box(-W+.42,1.12,z,.04,.38,.58,'#17191c');g.box(-W+.445,1.12,z,.01,.33,.53,'#8cc0e0',{glow:1});g.bx(-W+.42,.79,z,.14,.16,.14,'#17191c');g.box(-W+.8,.8,z,.18,.02,.46,'#33373c');K.chair(B,-W+1.5,z,-H,{col:'#33373c'})}reader(B,-W+1.5,-16.4,-H);B.sign('COMPUTERS · ONE HOUR',-W+.03,2.3,-16.4,H,3,.36,{bg:'#2f6a5a'});
   g.cyl(2.8,.0,-17.2,2,.014,'#d8703a',{hi:1});g.cyl(2.8,.004,-17.2,1.4,.014,'#f0c050',{hi:1});K.shelf(B,W-.3,-17.2,-H,4,1.3,{col:'#d8b070',pal:['#e0503a','#f0b030','#4a9ad0','#58b060','#a060b0'],sign:'KIDS'});for(const [x,z,c] of[[1.6,-16,'#4a9ad0'],[1.5,-18.2,'#58b060'],[3.6,-18.9,'#e0503a']])g.add('sph',x,.16,z,.36,.22,.36,c);B.npc(1.6,-16,1.9,{pose:'sit',h:.62,ghost:1,y:-.1});
   K.shelf(B,-1.4,D+.3,0,5,2.3,{col:oak,sign:'LIBROS EN ESPAÑOL'});B.sign('FRIENDS STORIES  ·  UPSTAIRS',1.2,Y-.18,-12.33,0,3,.3,{bg:'#7d2f33'});
   /* on the balcony */
   friends(B,ids,-1.4,D+.32,0,{y:Y,col:oak});for(const z of[-15,-18])K.shelf(B,-W+.3,z,H,2.7,2.1,{y:Y,col:oak});for(const s of[-1,1])K.armchair(B,s*1.5-1.4,-17.6,PI-s*.3,'#3a6a72',{y:Y});K.window(B,3.6,Y+2,D+.02,0,1.7,2.1);B.plaque('firehouse',1.9,-14.2,PI,'1217 East Montgomery Avenue','Built in 1895 as a stable. Later the fire department kept its horse-drawn wagons here. The Community League of Kensington got the city to give it to the library, and it opened on March 31, 1950. The balcony you’re standing on came in 1989, with an elevator for people who’ve had enough of stairs.',{y:Y});
   g.bx(4.6,0,-20.2,1.6,2.3,1.5,'#8a9096');for(const e of[-1,1])g.bx(4.6+e*.36,.02,-19.43,.7,2.05,.04,'#b4babf');B.hit(4.6,-20.2,.8,.75,0,{y0:0,y1:3});
   /* a leather fire bucket and a horseshoe, for luck */
   g.add('torus',4.6,4.9,-.06,.2,.24,.3,'#8a8f94');g.cyl(-4.7,1.9,-.35,.17,.34,'#8d2a22');B.sign('ENGINE CO.',0,4.05,-.03,PI,2.2,.34,{bg:'#8d2a22'});
   for(const z of[-3.4,-8.4])K.pendant(B,-1,5,z,h,60);for(const x of[-2.6,2.6])B.light(x,2.7,-16.6,44);B.light(-1,6.2,-16.5,60);B.light(3,5.4,-5,30);B.crowd([[2.2,-3.6,H]]);B.walker([[1.6,-2.6],[1.8,-9.2,4],[-2.9,-8.9,5],[-3.3,-3]],{})
  }});

 /* ================= Head House Books ================= */
 set('headhousebooks',{ll:[39.9406,-75.14567],wall:'W',ll:[39.9412,-75.1447],start:[0,-1.8,0],hi:'A real shop, here since 2005. The stories at the back are ours.',sky:1.55,hue:'#ffe8c6',
  build(B){
   const g=B.g,W=3.9,D=-21,h=3.7,wd='#e9e2d0',c='#dfe6dc',ids=Indoors.by.headhousebooks.ids;
   K.floor(B,'wood',-W,D,W,0,0,'#a87646');K.run(B,'plaster','x',-W-.4,W+.4,.2,h,c,[[0,1.5,2.5]],{trim:wd});for(const s of[-1,1])K.run(B,s<0?'brick':'plaster','z',D,0,s*(W+.2),h,s<0?'#a8634a':c,[],{trim:wd});K.run(B,'plaster','x',-W-.4,W+.4,D-.2,h,c,[],{trim:wd});K.ceil(B,'plaster',-W,D,W,0,h,'#f4efe2');K.door(B,1.5,2.5,{frame:'#2f4a44'});
   for(const s of[-1,1]){K.window(B,s*2.35,1.75,-.02,PI,2.3,2.2,{n:2,frame:'#2f4a44'});g.bx(s*2.35,0,-.42,2.5,.62,.7,'#2f4a44');B.hit(s*2.35,-.42,1.25,.35,0,{low:1,y0:0,y1:1.1});for(let i=0;i<5;i++)g.box(s*2.35-.9+i*.45,.84,-.38+hash2(i,s+3)*.1,.27,.4,.05,K.SPINE[(i*5+(s>0?3:0))%12],{rx:.15})}
   /* wall cases all the way back */
   const L=['FICTION','FICTION, CONTINUED','MYSTERY','COOKBOOKS'],R=['STAFF PICKS','PHILADELPHIA','HISTORY','POETRY'];for(let i=0;i<4;i++){K.shelf(B,-W+.25,-2.6-i*3.1,H,2.9,2.7,{col:wd,d:.32,sign:L[i],bg:'#2f4a44'});if(i!==1)K.shelf(B,W-.25,-2.6-i*3.1,-H,2.9,2.7,{col:wd,d:.32,sign:R[i],bg:'#2f4a44'})}
   /* the tables, stacks and faces */
   for(const [z,w] of[[-3.6,1.5],[-9.6,1.5]]){K.table(B,-.35,z,0,w,2,{col:'#8a5c34',h:.78});let n=0;for(let i=0;i<4;i++)for(let j=0;j<5;j++){const k=1+Math.floor(hash2(i+z,j)*5),x=-.9+i*.37,y=z-.8+j*.4;for(let q=0;q<k;q++)g.box(x+hash2(q,n)*.02,.83+q*.038,y,.24,.034,.33,K.SPINE[(n*3+Math.floor(hash2(n,8)*4))%12],{ry:(hash2(q,n+3)-.5)*.1});g.box(x,.83+k*.038-.01,y,.16,.008,.1,'#f2e8cc');n++}}
   desk(B,2.5,-5.6,-H,2.6,{col:'#2f4a44',who:'Bookseller',t:'Talk to the bookseller',lines:['The stories about the Friends are at the back, next to the kids’ corner. People come in for those now. I don’t ask.','A good shop should be narrow. You can’t avoid anything.','We open the door on Sundays and the whole farmers’ market comes in to get warm and smell of peaches.']});
   /* the back: kids, a little stage, and the Friends */
   K.run(B,'plaster','x',-W,W,-14.4,h,c,[[0,3.6,2.9]],{trim:wd,t:.24});g.box(0,.008,-17.6,6.6,.016,5.2,'#7a98a8');g.box(0,.014,-17.6,6,.016,4.6,'#9ab4bc');g.bx(-2.6,0,D+1.1,2.4,.3,2.1,'#b0804a');B.hit(-2.6,D+1.1,1.2,1.05,0,{low:1,y0:0,y1:.9});for(const s of[-1,1])for(let i=0;i<5;i++)g.cyl(-2.6+s*(1.15-i*.1),.3,D+.2,.07,2.5,i%2?'#a8323a':'#8c2630');g.box(-2.6,2.86,D+.22,2.6,.34,.2,'#a8323a');B.sign('SMALL PLAYS DAILY',-2.6,2.86,D+.34,0,2,.24,{bg:'#a8323a',ink:'#fff'});
   friends(B,ids,1.5,D+.25,0,{col:wd});const pal=['#e0503a','#f0b030','#4a9ad0','#58b060','#a060b0','#f08a3a'];K.shelf(B,-W+.25,-16.8,H,3.4,1.4,{col:wd,d:.32,pal});K.shelf(B,W-.25,-16.8,-H,3.4,1.4,{col:wd,d:.32,pal});K.armchair(B,2.7,-18.9,-2.2,'#c8923a');for(const [x,z,k] of[[-1.2,-17,'#e0503a'],[-.2,-16.2,'#58b060']])g.add('sph',x,.17,z,.36,.22,.36,k);B.npc(-1.2,-17,2.6,{pose:'sit',h:.62,ghost:1,y:-.1});
   B.plaque('headhouse',-W+.52,-13.4,H,'Head House Square','The shop is named for the building up the street: a little brick headhouse from 1804 at the top of a covered market from 1745. Firemen kept their engines in it. The market still sells peaches.',{wall:1});
   for(const z of[-3.5,-8,-12.4,-17.6])for(const x of[-1.6,1.6]){g.cyl(x,h-.7,z,.012,.7,'#2b2a28');g.cone(x,h-.95,z,.22,.26,'#2f4a44');g.sph(x,h-.96,z,.08,'#fff0c8',{glow:2.4});B.light(x,h-1.1,z,26)}
   B.crowd([[-2.5,-6,-H],[-1.9,-11.6,-H+.4]]);B.npc(1.5,-12.6,H,{seed:4},'Customer',['I came in for a birthday card. That was at noon.'])
  }});

 /* ================= West Philly Book Nook ================= */
 set('westphillybooks',{start:[0,-1.7,0],hi:'The parlor floor of somebody’s rowhouse, and no more room on the shelves.',sky:1.4,hue:'#ffdcae',
  build(B){
   const g=B.g,W=3.1,D=-14.5,h=3.5,wd='#4f3220',c='#5d6e58',tr='#e0d4b8',ids=Indoors.by.westphillybooks.ids;
   K.floor(B,'wood',-W,D,W,0,0,'#9a6a40');K.run(B,'plaster','x',-W-.4,W+.4,.2,h,c,[[0,1.2,2.4]],{trim:tr});for(const s of[-1,1])K.run(B,'plaster','z',D,0,s*(W+.2),h,c,[],{trim:tr});K.run(B,'plaster','x',-W-.4,W+.4,D-.2,h,c,[],{trim:tr});K.ceil(B,'plaster',-W,D,W,0,h,'#efe6d0');K.door(B,1.2,2.4,{frame:wd});
   for(const s of[-1,1])K.window(B,s*1.95,1.95,-.02,PI,1.5,2,{n:2,frame:wd});g.bx(1.95,0,-.4,1.7,.5,.7,wd);g.bx(1.95,.5,-.4,1.6,.12,.62,'#a8553a');B.hit(1.95,-.4,.85,.35,0,{low:1,y0:0,y1:.9});
   /* pocket doorway between the two parlors */
   K.run(B,'plaster','x',-W,W,-7.4,h,c,[[0,2.6,2.7]],{trim:wd,t:.26});
   const w={col:wd,rows:7};for(const z of[-2.3,-5.2])K.shelf(B,-W+.22,z,H,2.7,3,{...w,d:.3});K.shelf(B,W-.22,-5.9,-H,2.2,3,{...w,d:.3});K.shelf(B,W-.22,-12.4,-H,3.4,3,{...w,d:.3});K.shelf(B,-W+.22,-9,H,2.4,3,{...w,d:.3});
   /* the fireplace */
   g.bx(W-.2,0,-3.2,.42,1.25,1.9,'#d6cdb8');g.bx(W-.3,0,-3.2,.32,.86,1,'#15110e');g.box(W-.26,1.3,-3.2,.6,.09,2.2,'#efe6d2');g.box(W-.06,2.3,-3.2,.06,1.3,1.5,'#b08a3c');g.box(W-.1,2.3,-3.2,.03,1.14,1.34,'#a9bcc0',{glow:.2});B.hit(W-.25,-3.2,.3,1.1,0,{low:1,y0:0,y1:1.35});for(let i=0;i<3;i++)g.cyl(W-.42,.08,-3.45+i*.25,.05,.16,'#5a3a22');const fl=B.part(q=>{for(let i=0;i<5;i++)q.cone(W-.42,.14,-3.5+i*.15,.07,.22+.1*(i%2),['#ff9a30','#ffc850'][i%2],{glow:2.4})});B.I.tick.push(()=>{fl.scale.y=1+.18*Math.sin(U.time.value*9)*Math.sin(U.time.value*5.3)});for(const [z,k] of[[-3.9,'#b0522c'],[-2.5,'#3a5a78']])g.cyl(W-.24,1.34,z,.06,.24,k);
   K.armchair(B,.9,-2.5,1.15,'#7a3a34');K.armchair(B,.9,-4.2,1.95,'#3f5a4a');reader(B,.95,-4.18,1.95,{seed:3});g.cyl(.2,0,-3.35,.26,.5,wd);B.hit(.2,-3.35,.26,.26,0,{low:1,y0:0,y1:.6});K.lamp(B,.2,.5,-3.35,{col:'#a8432c'});g.box(.4,.01,-3.4,2.9,.016,3.4,'#7d2f33');g.box(.4,.016,-3.4,2.5,.016,3,'#b98a4a');g.box(.4,.022,-3.4,2.1,.016,2.6,'#6d2a30');
   /* stacks that gave up on shelves */
   [[-1.9,-1,9],[-2.5,-7,0],[2.6,-7.0,8],[-2.1,-10.9,14],[-1.7,-11.4,8],[-2.6,-10.6,17],[1.2,-13.9,12],[.8,-14,7]].forEach(([x,z,n],i)=>{for(let q=0;q<n;q++)g.box(x+(hash2(q,i)-.5)*.06,.03+q*.055,z,.26+hash2(q,i+9)*.08,.05,.34,K.SPINE[(q*5+i)%12],{ry:(hash2(q,i+4)-.5)*.5});if(n)B.hit(x,z,.17,.2,0,{low:1,y0:0,y1:n*.055})});
   /* the till is a kitchen table */
   K.table(B,1.5,-9.4,H,2,.8,{col:'#8a5c34'});g.bx(1.5,.79,-9.9,.34,.22,.3,'#2f5a4a');g.box(1.44,1.06,-9.9,.2,.12,.24,'#d8cfae',{rz:.5});g.cyl(1.55,.79,-8.8,.05,.1,'#e6dcc4');B.npc(2.3,-9.3,-H,{shirt:'#7a4a6a',ghost:1,t:'Talk to the owner'},'Owner',['The Friends stories are in the back room on the far wall. Three of them. Sit anywhere that isn’t a book.','I had a system. Then I bought somebody’s grandfather’s library, and now I have a memory.','The cat’s name is Overdue. He isn’t for sale. Everybody asks.']);
   friends(B,ids,-.9,D+.24,0,{col:wd});
   /* Overdue, in the window seat, breathing */
   const cat=B.part(q=>{const k='#c8813a';q.add('sph',0,.13,0,.27,.13,.18,k);q.sph(.24,.19,.07,.095,k);for(const e of[-1,1])q.cone(.25+e*.045,.26,.06,.035,.07,k);q.add('torus',-.08,.07,.1,.2,.14,.3,'#b0702e',{rx:H});for(let i=0;i<4;i++)q.box(-.14+i*.09,.245,0,.025,.03,.2,'#9a5c24')});cat.position.set(1.9,.62,-.42);B.I.tick.push(()=>{cat.scale.y=1+.04*Math.sin(U.time.value*1.6)});let pet=0;B.use(1.7,-1.3,1.2,'Pet Overdue',()=>{Snd.tone(74,1.1,{v:.14});UI.say('Overdue',['Purrs like the El going over.','One eye. Then the other. Then neither.','That’s enough, apparently.'][pet++%3])});
   for(const [x,z] of[[0,-3.6],[0,-10.6]])K.pendant(B,x,2.6,z,h,56,'#ffd08a');B.light(2,.9,-3.2,16,'#ff9a40');B.light(-1.6,2.6,-13,26,'#ffd8a0');B.light(1.4,2.6,-9.2,24,'#ffd8a0');
   B.sign('CASH, CHECK OR TRADE',W-.03,2.5,-9.4,-H,1.7,.28,{bg:'#4f3220'});B.crowd([[-2,-6.1,-H]])
  }});

 /* ================= Friends' Central School ================= */
 const SHELF=[['History','#8c303d'],['Art','#287666'],['Transit','#1a428a'],['Science','#6a4a92'],['Cooking','#b0642a']];
 const BOOK=[['A Hundred Years on Market Street',0],['Who Was William Penn’s Hat?',0],['Murals in Watercolor',1],['How to Draw a Rowhouse',1],['Philadelphia Streetcars',2],['Why the El Is Loud',2],['What Lives in the Schuylkill',3],['Lightning, Kites and Keys',3],['Water Ice at Home',4],['The Long Roll: A Hoagie History',4]];
 Indoors.add('friendscentral',{start:[0,-1.9,0],aim:'Sort the <b>library returns</b>.',sky:1.6,hue:'#fff4e0',
  build(B){
   const g=B.g,I=B.I,W=8.5,D=-19,h=5.6,c='#ece2cb',tr='#f8f0de',oak='#a8733e';
   K.floor(B,'wood',-W,D,W,0,0,'#b58a5a');K.run(B,'plaster','x',-W-.4,W+.4,.2,h,c,[[0,2.6,2.9]],{trim:tr,dado:'#405863'});for(const s of[-1,1])K.run(B,'plaster','z',D,0,s*(W+.2),h,c,[],{trim:tr,dado:'#405863'});K.run(B,'plaster','x',-W-.4,W+.4,D-.2,h,c,[],{trim:tr,dado:'#405863'});K.ceil(B,'wood',-W,D,W,0,h,'#c49a68');K.door(B,2.6,2.9,{frame:'#284048'});
   for(let i=0;i<5;i++){g.box(0,h-.24,-2-i*3.9,W*2,.42,.26,'#8a5c34');for(const s of[-1,1])g.rod(V3(s*(W-.1),h-1.6,-2-i*3.9),V3(s*(W-1.5),h-.3,-2-i*3.9),.1,'#8a5c34')}for(const s of[-1,1])for(let i=0;i<4;i++){K.window(B,s*(W-.02),3.5,-3-i*4.3,-s*H,2.5,2.6);K.shelf(B,s*(W-.3),-3-i*4.3,-s*H,3.4,1.3,{col:oak})}
   B.sign('BLACKBURN LIBRARY',0,4.6,D+.03,0,6.5,.7,{bg:'#182039',ink:'#f4e3c4'});
   for(const s of[-1,1]){readingTable(B,s*4.3,-5.2,0,4.4,{col:oak,chair:'#405863',lamp:'#284048'});readingTable(B,s*4.3,-9.8,0,4.4,{col:oak,chair:'#405863',lamp:'#284048'})}for(const x of[-4.3,4.3])for(const z of[-5.2,-9.8,-15])K.pendant(B,x,4,z,h,50);B.light(0,4,-3,40);B.light(0,4,-12.6,50);
   /* the cart of returns: take one, read its title, find its shelf */
   K.frame(g,0,0,-8,0,q=>{for(const y of[.25,.72]){q.box(0,y,0,1.3,.04,.5,oak)}for(const a of[-1,1]){q.bx(a*.64,.12,0,.04,.98,.52,shade(oak,.85));for(const b of[-1,1])q.add('cyl',a*.55,.06,b*.2,.06,.04,.06,'#17191c',{rx:H})}K.books(q,-.6,.6,.27,.2,.34,5)});B.hit(0,-8,.66,.28,0,{low:1,y0:0,y1:1.1});B.sign('RETURNS',0,.5,-7.72,0,.8,.18,{bg:'#8c303d'});
   const order=SHELF.map((_,i)=>pick(BOOK.filter(b=>b[1]===i))),stack=shuffle(order),top=stack.map((b,i)=>{const p=B.part(q=>{q.box(0,0,0,.06,.32,.24,K.SPINE[(i*5+1)%12]);q.box(0,.06,.122,.045,.12,.005,'#f0e2ba')});p.position.set(-.3+i*.15,.91,-7.96);return p});
   const placed=SHELF.map((s,i)=>{const p=B.part(q=>{q.box(0,0,0,.26,.36,.05,s[1],{rx:-.12});q.box(0,.06,.03,.18,.08,.01,'#f0e2ba',{rx:-.12})});p.visible=false;p.position.set((i-2)*3.2,1.52,D+.66);return p});
   let n=0,held=null,on=!sig('friendscentral');const say=()=>{I.task=on?`<b>Returns · ${n}/5</b> `+(held?`Find the shelf for “${esc(held[0])}”.`:'Take a book from the <b>cart</b>.'):null;I.tell()};
   B.use(0,-7.1,1.7,'Take the next return',()=>{held=stack[n];top[n].visible=false;Snd.play('ui');UI.toast('The spine says',held[0],3);say()},{off:()=>!on||held||n===5});
   B.use(0,-7.1,1.7,'Sort another cart',()=>{on=true;n=0;held=null;for(const p of top)p.visible=true;for(const p of placed)p.visible=false;say()},{off:()=>on});
   SHELF.forEach(([name,col],i)=>{const x=(i-2)*3.2;K.shelf(B,x,D+.34,0,2.9,2.5,{col:oak,sign:name.toUpperCase(),bg:col,pal:[col,shade(col,1.35),shade(col,.7),'#d9ad60','#d8cbb0']});
    B.use(x,D+1.6,1.5,'Shelve it in '+name,()=>{if(held[1]!==i){Snd.play('bad');UI.toast('Check the spine',`“${held[0]}” isn’t ${name.toLowerCase()}.`,2.4);return}placed[i].visible=true;held=null;n++;Snd.play('stamp');if(n===5){on=false;I.sig('All caught up','The last one is back on its shelf. Nobody will ever know how good you were at this.',85);Finds.earn?.('friendscentral')}else say()},{off:()=>!held})});
   if(on)say();
   desk(B,-5.6,-1.5,PI*.5+.0,2.2,{col:'#405863',top:oak});B.npc(-3.4,-2.9,.8,{pose:'wave',t:'Ask about returns'},'Volunteer',['Five returns, one for each shelf at the back. Take one off the cart, read the title and put it where it belongs.','If the spine says streetcars, you want Transit. I promise the next one is harder.']);
   B.plaque('fcs',3.2,-2.3,0,'Friends’ Central','A Quaker school that started in 1845 in the middle of the city and moved out here to City Avenue in 1925. In Meeting for Worship everybody sits quietly until somebody has something worth saying. The library works the same way.');B.crowd([[1.6,-14.6,2.8]]);B.walker([[-1.6,-4],[-1.4,-13,4],[1.6,-12.4],[1.6,-4,3]],{h:.9})
  }});
})();
