/* Original game interiors and fiction; public location references in SOURCES.md. */
'use strict';
const PhillyBooks = (() => {
  const books = {
    theo:['The Bridge Test','Theo D','The morning after a storm, Theo took a notebook to Fairmount and counted the footsteps crossing the bridge. A nervous kid asked whether the river could shake the bridge loose. Theo drew three triangles on the back of a receipt.','They spent an hour making tiny bridges out of pretzel sticks. One held a whole quarter. The kid went home convinced engineering was magic. Theo went home convinced pretzels were a structural material.'],
    isaac:['The Last Transfer','Isaac','Isaac planned a ride through North Philly with one rule: never take the same line twice. At Broad and Lehigh he handed a stranger his spare paper map. The stranger knew a shortcut that no app had ever found.','They arrived at the end of the line just before sunset. Isaac wrote down the route, not because it was efficient, but because somebody had made the journey better.'],
    james:['Ninth Inning in Havertown','James','James carried a baseball glove on the train and practiced catching a rolled-up sock while he waited. A rainstorm flooded the field, so the whole team moved the game to a patch of dry grass.','Nobody kept score after the fifth inning. On the last play, James let a younger kid take his position. The kid made the catch. That was the part James remembered.'],
    luca:['A Dollar and a Promise','Luca Sella','On Delancey Place, Luca tried to turn one dollar into enough money for dinner. He repaired a broken lamp, helped a shopkeeper shift a counter and found a buyer for an old wooden chair.','By evening he had dinner and some change. The shopkeeper offered him twice his earnings to stay another hour. Luca kept his promise to meet his friends instead.'],
    lyle:['The Bus Notebook','Lyle','Lyle had a map, a backup map and an emergency snack for his first solo bus journey. He missed the stop because he was trying to read the map upside down.','A passenger showed him where to get off. Back in Broomall he added a new rule to his notebook: ask somebody before assuming you are lost.'],
    dox:['The Gray Cat on the Steps','Dox','Dox found a gray sphynx curled up beneath a wool sweater on a Manayunk stoop. He named the temporary hiding place the Cat Hotel and left a little bowl of water.','The cat emerged only when the neighborhood got quiet. Dox listened to the river, carried the sweater inside and promised to return to the steps every morning.'],
    jameo:['A Beat on 52nd','Jameo','Jameo made a rhythm out of a train bell, a basketball bouncing and the clicking of a bicycle. He wrote the rhythm in a notebook because it felt like the whole block was playing together.','At dusk he tapped it on a park bench. A drummer passing by added a second rhythm. Nobody recorded the song; the two of them simply played until the streetlights came on.'],
    leo:['Where the Footpath Ends','Leo','In the Overbrook woods, Leo followed a path that disappeared under leaves. He wondered if all maps were really just suggestions. A small bird landed on a branch over his head.','He turned back before trampling the spring flowers. On the way home he decided that knowing when not to take a shortcut might be wisdom after all.'],
    gabe:['A Seat by the Window','Gabe','Gabe rode toward University City with a bag full of textbooks and an extra sandwich. He offered the sandwich to a tired passenger and talked about how much he liked seeing the city from a moving train.','When the passenger asked if he ever got scared about the future, Gabe smiled. “Of course. But look at that sky.” For a while, they watched the rooftops together.'],
    trey:['The Sketchbook on the Train','Trey','Trey took his sketchbook from Narberth into town. His first drawing was a commuter who fell asleep with a newspaper folded neatly on his lap; the second was a row of rooftops passing beyond the window.','At the station he traded a sketch for a story from a stranger. By the time he got home he had the beginning of a comic about the journey, not the destination.'],
    charlie:['A Light in the Woods','Charlie','Charlie left a lantern at the end of the lane one evening. A friend had been trying to find the house and had wandered past the same tree three times. Nobody said much when they finally met.','They sat on the porch with two mugs and watched the last daylight disappear. In the morning Charlie moved the lantern a little closer to the turn, just in case someone else needed it.'],
    bryce:['The Lantern Walk','Bryce','Bryce noticed a porch light had gone out in Bryn Mawr. He took a walk with a spare lantern, checking in with the neighbors instead of assuming something had happened.','The bulb was simply burned out. He helped replace it and stayed for a cup of tea. His notebook gained one line: a neighborhood is people, not patrols.']
  };
  const shelf=(ids)=>{UI.card('<h2>Friends of Philadelphia</h2><p>Original stories from around the city.</p><div class="list">'+ids.map(id=>'<button data-book="'+id+'"><span>'+esc(books[id][0])+'<br><small>'+esc(books[id][1])+'</small></span><em>'+(Game.save.reading?.[id]?'Read':'Open')+'</em></button>').join('')+'</div><button id="books-close">Close</button>');$('books-close').onclick=()=>UI.card(null);$('card').querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>read(b.dataset.book,0,ids));};
  function read(id,page,ids){
    const b=books[id];if(!b)return;
    UI.card('<h2>'+esc(b[0])+'</h2><p class="lead">'+esc(b[1])+' • '+(page+1)+' / 2</p><p style="line-height:1.7">'+esc(b[2+page])+'</p><div class="row"><button id="book-back">'+(page?'Previous':'Shelf')+'</button><button id="book-next">'+(page?'Finish reading':'Next page')+'</button></div>');
    $('book-back').onclick=()=>page?read(id,0,ids):shelf(ids);
    $('book-next').onclick=()=>{if(!page)return read(id,1,ids);const seen=Game.save.reading||(Game.save.reading={});const fresh=!seen[id];seen[id]=1;if(fresh){Game.store();UI.toast('Story collected',b[0],3);}if(ids.every(k=>seen[k])&&Inn.on&&!s85().inn[Inn.k]?.sig)Inn.sig('Local reader','You finished this collection.',50);shelf(ids);};
  }
  return {books,shelf};
})();
function cultureFacade(g,G,d,label,h,base,trim){
  g.bx(0,0,-d.d/2,d.w,h,d.d,base);g.box(0,h,-d.d/2,d.w+.3,.25,d.d+.3,trim);
  for(let x=-d.w/2+1.3;x<d.w/2-.5;x+=2.25){if(Math.abs(x)<1.8)continue;g.box(x,2.6,.10,1.7,2.9,.12,trim);g.box(x,2.6,.18,1.45,2.65,.06,'#446578');}
  g.bx(0,0,.12,2.3,2.85,.25,trim);g.box(0,1.4,.29,1.8,2.5,.08,'#42606a');g.box(0,1.4,.37,.07,2.5,.06,trim);
  const p=panel(signTex(label,{bg:trim,ink:'#14222c',center:true,w:1024,h:128}),Math.min(d.w-1,12),.85,.6);p.position.set(0,h-.75,.25);G.add(p);
  return [[0,-d.d/2,d.w/2,d.d/2]];
}
function readingRoom(B,ids,large){
  const g=B.g,w=large?8:5,d=large?17:12;B.shell(-w,w,-d,4.2,'#e4d9c5',{dado:'#65766b',top:'#f7f1e4'});B.floor(-w,-d,w,0,0,'#a88664');B.ceil(-w,-d,w,0,4.2,'#f7f0df');
  for(const side of [-1,1])for(let z=-3;z>-d+1;z-=3){
    const x=side*(w-.6);g.bx(x,0,z,.85,2.5,2.6,'#5e412c');B.hit(x,z,.43,1.3);
    for(let y=.35;y<2.3;y+=.53){g.box(x,y,z,1,.065,2.6,'#9a7250');for(let i=0;i<12;i++)g.box(x-side*.12,y+.23,z-1.1+i*.2,.55,.35+(i%3)*.035,.14,['#8e383d','#ddb56a','#335d6c','#42664b','#503a68'][i%5]);}
  }
  for(const z of [-4,-8]){g.box(0,.8,z,2.4,.14,1.2,'#b68c64');B.hit(0,z,1.2,.6);for(const x of [-.9,.9])for(const dz of [-.43,.43])g.bx(x,0,z+dz,.09,.75,.09,'#654630');B.light(0,3.5,z,24);}
  B.sign('FRIENDS OF PHILADELPHIA',0,3.15,-d+.2,0,5,.65);
  B.use(0,-d+1.3,1.9,'Browse the Friends collection',()=>PhillyBooks.shelf(ids));g.bx(0,0,-d+.55,3.2,1,.65,'#674e38');B.hit(0,-d+.55,1.6,.325);B.light(0,3.5,-d+3,30);B.exit();
}
const cultureLocations=[
 ['parkwaylibrary','Free Library – Parkway Central','Logan Square',[39.9595,-75.1711,/Vine|19th|20th/i],['theo','isaac','leo','gabe','charlie'],true],
 ['fishtownlibrary','Free Library – Fishtown','Fishtown',[39.9732,-75.1309,/Montgomery|Girard|Thompson/i],['dox','jameo','bryce'],false],
 ['headhousebooks','Head House Books','Queen Village',[39.9413,-75.1446,/2nd|South|Bainbridge/i],['luca','lyle','james','trey'],false],
 ['westphillybooks','West Philly Book Nook','West Philadelphia',[39.9524,-75.2116,/Walnut|Chestnut|42nd/i],['gabe','jameo','isaac'],false]
];
for(const [id,n,hood,ll,ids,large] of cultureLocations){
  INN[id]={n,hood,ll,extra:1,hi:'Readable stories about the Friends.',aim:'browse the <b>Friends collection</b>.',ry:0,at:()=>{const [x,z]=geoXZ(ll[0],ll[1]);return {x,z};},sky:1.4,build:B=>readingRoom(B,ids,large)};
}
// Build only on a completely clear candidate; otherwise keep the safe entrance
// at the existing city building. Existing roads, tracks and lots are never moved.
PLACEHOOK.push(()=>{
  for(const [id,n,hood,ll,,large] of cultureLocations){
    const d=INN[id],w=large?16:10,depth=large?12:8,q=siteOnRoad(...ll.slice(0,2),w,depth,ll[2]);
    if(!q||q.cost>=9)continue;
    const [x,z]=geoXZ(ll[0],ll[1]);if(Math.hypot(q.x-x,q.z-z)>65)continue;
    d.w=w;d.d=depth;const G=new T3.Group(),g=new GB(),cols=cultureFacade(g,G,d,n.toUpperCase(),large?8:4.8,large?'#c7c1ad':'#915947','#ded7c4');G.add(g.mesh());
    const p=addPlace({...q,G,w,d:depth,cols,B:{staff:[],mark:[0,1.4]},shop:1,npcs:[],inn:id});
    const e=L2W(p,0,1.5);d.pos={x:e.x,z:e.z,ry:q.ry};
  }
});
const PHLScenery=(()=>{
  const terminals=[['A','Terminal A – international'],['B','Terminal B'],['C & D','Terminals C & D'],['E & F','Terminals E & F']];
  const stops=()=>LN.AIR?.st?.filter(st=>/Airport Terminal/i.test(st.name))||[];
  const stopFor=key=>stops().find(st=>st.name.endsWith(key));
  const aircraft=[];let center=null,clock=0;
  const ids=terminals.map(([key])=>'phl'+key.replace(/[^a-z]/gi,'').toLowerCase());
  function entrance(key){const st=stopFor(key);if(!st){const [x,z]=geoXZ(39.874,-75.242);return {x,z};}const p=st.line.pos(st.s,14);return {x:p.x,z:p.z};}
  function terminal(B,key,label){
    const g=B.g;B.shell(-9,9,-19,4.8,'#c9d5db',{dado:'#516978',top:'#eaf2f4'});B.floor(-9,-19,9,0,0,'#9caab2');B.ceil(-9,-19,9,0,4.8,'#d6e3e9');
    for(const x of [-6,6])for(const z of [-4,-9,-14]){g.bx(x,0,z,3,.45,.85,'#3b5366');g.box(x,.83,z-.38,3,.7,.12,'#203b52');B.hit(x,z,1.5,.55);B.light(x,4,z,27);}
    for(let x=-7;x<=7;x+=2)g.box(x,2.9,-18.68,1.8,2.4,.05,'#638aa3',{glow:.15});
    B.sign('PHL • '+label,0,3.6,-.25,Math.PI,10,.8);
    B.sign('RAIL / BAGGAGE CLAIM',0,3.4,-8,0,7,.6,{bg:'#24455c',ink:'#fff'});
    B.use(0,-16,2.4,'Read airport transit board',()=>{UI.card('<h2>Philadelphia International Airport</h2><p>'+esc(label)+'</p><p>Regional Rail Airport Line: Eastwick, Penn Medicine, 30th Street, Suburban and Jefferson.</p><p>Airport rail stops: A, B, C &amp; D, E &amp; F. Connecting SEPTA buses: 37, 108, 115.</p><button id="airport-board-close">Close</button>');$('airport-board-close').onclick=()=>{UI.card(null);if(!s85().inn[Inn.k]?.sig)Inn.sig('Airport navigator','You explored the airport connections.',70);};});
    B.use(0,-11,2,'Return to Airport Line platform',()=>{const st=stopFor(key);if(st)Inn.leave(()=>Game.toPlatform(st));});B.exit();
  }
  for(let i=0;i<terminals.length;i++){const [key,label]=terminals[i];INN[ids[i]]={n:'PHL '+label,hood:'Southwest Philadelphia',extra:1,ry:0,at:()=>entrance(key),hi:'Departures, arrivals and SEPTA connections.',aim:'read the <b>transit board</b>.',sky:1.6,build:B=>terminal(B,key,label)};}
  function plane(heli){
    const G=new T3.Group(),g=new GB();
    if(heli){g.add('sph',0,0,0,1.9,1.35,3.4,'#e5e9ec');g.add('sph',0,.05,1.15,1.75,1.2,1.5,'#263e4f');g.rod(V3(0,.1,-1),V3(0,.25,-7),.30,'#c6ccd1');g.box(0,.85,-6.5,.18,1.5,1.2,'#d6dce0');for(const x of [-1,1]){g.rod(V3(x,-1,-1.75),V3(x,-1,1.7),.09,'#353c42');for(const z of [-1,1])g.rod(V3(x,-1,z),V3(x*.65,-.3,z),.08,'#353c42');}const r=new T3.Group(),b=new GB();b.box(0,0,0,10,.05,.27,'#333d42');b.box(0,0,0,.27,.05,10,'#333d42');r.add(b.mesh());r.position.y=1.4;G.add(r);G.userData.rotor=r;}
    else{g.rod(V3(0,0,-6.5),V3(0,0,7),1.1,'#e6ecef',{t:'cyl'});g.add('sph',0,0,7,1.1,1.1,1.7,'#e6ecef');g.add('sph',0,0,-6.5,1.1,1.1,1.8,'#e6ecef');g.box(0,.38,7.5,1.7,.45,.6,'#263f51');for(const e of [-1,1]){g.box(e*3.8,-.25,-.4,7.8,.18,2.6,'#c7d2d8',{ry:e*.31});g.rod(V3(e*2.8,-.9,-1),V3(e*2.8,-.9,1.6),.58,'#697d8c');g.box(e*1.5,.23,-6,3.1,.14,1.4,'#cbd4d9',{ry:e*.25});for(let z=-4.5;z<5.8;z+=.75)g.box(e*1.06,.23,z,.09,.30,.33,'#334a61');g.sph(e*7.4,-.1,-1,.14,e>0?'#3aff83':'#ff4243',{glow:2});}g.box(0,1.65,-5.9,.25,3,2.0,'#426b82',{rx:.3});}
    G.add(g.mesh());W.city.add(G);return G;
  }
  PLACEHOOK.push(()=>{
    const ss=stops();if(!ss.length)return;center={x:ss.reduce((n,s)=>n+s.x,0)/ss.length,z:ss.reduce((n,s)=>n+s.z,0)/ss.length};
    // Terminal facades face the real rail corridor. Only add on verified clear land.
    for(let i=0;i<ids.length;i++){
      const d=INN[ids[i]],st=stopFor(terminals[i][0]);if(!st)continue;
      const p=st.line.pos(st.s,24),q=siteOnRoad([p.x,p.z],null,18,10);
      if(!q||q.cost>=9||Math.hypot(q.x-p.x,q.z-p.z)>50)continue;
      const G=new T3.Group(),g=new GB();d.w=18;d.d=10;const cols=cultureFacade(g,G,d,'PHL '+terminals[i][0],5.5,'#88a1ab','#e1e7e8');G.add(g.mesh());
      const b=addPlace({...q,G,w:18,d:10,cols,B:{staff:[],mark:[0,1.4]},shop:1,npcs:[],inn:ids[i]});const e=L2W(b,0,1.5);d.pos={x:e.x,z:e.z,ry:q.ry};
    }
    // Stylized twin east/west airfield strips south of the passenger terminals.
    // Lay only clear, level tiles, so scenery cannot cover streets, tracks or water.
    const g=new GB();
    const clear=(x,z)=>[-4,0,4].every(dz=>[-5,0,5].every(dx=>{
      const X=x+dx,Z=z+dz,r=roadAt(X,Z,12),t=nearTrack(X,Z,12);
      return !isWater(X,Z)&&!solidAt(X,Z,1)&&!(r&&r.d<r.r.w+2)&&!(t&&t.d<9)&&Math.abs(terr(X,Z)-terr(x,z))<.7;
    }));
    for(const offset of [85,146]){
      const z=center.z+offset;
      for(let dx=-240;dx<=240;dx+=10){const x=center.x+dx;if(!clear(x,z))continue;
        const y=terr(x,z)+.11;g.box(x,y,z,10,.10,9,'#41474a');
        g.box(x,y+.06,z-4.1,9.9,.025,.09,'#e2e2d8');g.box(x,y+.06,z+4.1,9.9,.025,.09,'#e2e2d8');
        if(Math.round(dx/10)%2===0)g.box(x,y+.06,z,5,.025,.17,'#e2e2d8');
      }
    }
    W.city.add(g.mesh(undefined,false));
    for(let i=0;i<4;i++)aircraft.push({G:plane(i===3),heli:i===3,phase:i*1.57});
  });
  const old=updateWorld;updateWorld=function(dt){old(dt);if(!center)return;clock+=dt;
    for(const a of aircraft){const t=clock*(a.heli?.022:.036)+a.phase,c=a.heli?{x:0,z:0}:center,rx=a.heli?340:380,rz=a.heli?260:240;
      const x=c.x+Math.cos(t)*rx,z=c.z+Math.sin(t)*rz,y=Math.max(terr(x,z)+120,155)+(a.heli?12:30)*Math.sin(t);
      a.G.position.set(x,y,z);a.G.rotation.y=Math.atan2(-Math.sin(t)*rx,Math.cos(t)*rz);a.G.rotation.z=a.heli?.06:.13;
      if(a.G.userData.rotor)a.G.userData.rotor.rotation.y+=dt*23;
    }
  };
  const platformSigns=new WeakMap();
  INTER.push((add,list,mode)=>{
    if(mode!=='platform'||Game.st?.line?.id!=='AIR')return;
    const i=terminals.findIndex(([key])=>Game.st.name.endsWith(key));if(i<0||!Game.S)return;
    if(!platformSigns.has(Game.S)){
      const g=new GB();g.box(1.2,Game.S.ph+.035,-4.8,1.7,.04,1.4,'#d5c27e');
      const p=panel(signTex('PHL • TERMINAL',{bg:'#24455c',ink:'#fff',center:true,w:512,h:128}),1.8,.5,.8,{double:true});
      p.position.set(1.2,Game.S.ph+2.4,-4.8);Game.S.grp.add(g.mesh(undefined,false),p);platformSigns.set(Game.S,p);
    }
    add(1.2,-4.8,2,'Enter PHL '+terminals[i][1],()=>Inn.enter(ids[i]),-.4);
  });
  return {stops,ids};
})();
