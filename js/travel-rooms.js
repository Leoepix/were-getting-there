/* travel-rooms.js: inside PHL's terminals and the King of Prussia mall, on the 1:1 map.

   The places, their tasks and the words on the counters are the first game's
   (airport-library.js, landmarks85.js). The rooms are new and at real size. They
   stand in the shared indoor scene (indoors.js): door at z 0, building towards -z,
   metres. Where each door is outside was read off the airport and mall outlines.

   phla   ticket hall: check-in, security, and a gallery upstairs over the airfield
   phlb   baggage claim: three belts that turn, low concrete coffers
   phlcd  the walkway between two terminals: art cases and moving walks
   phlef  the big checkpoint: fourteen lanes you can walk through, and a food hall
   kop    the mall: two floors, 32 shops to walk into, food court upstairs at the end

   The transit boards show the trains and buses that really run in the game. */
'use strict';
const TravelRooms=(()=>{
 const DAY='#bfe0f2',STEEL='#aeb4ba',DARK='#23282d',BLUE='#1d3f63',PI=Math.PI;
 const wait=(a,b)=>a+Math.random()*(b-a);
 /* ---------- shared pieces ---------- */
 /* a wall of glass to the street. doors: [x, words, number of the door outside] */
 function front(B,x0,x1,h,doors,o={}){
  const g=B.g,w=x1-x0,m=(x0+x1)/2,fr=o.frame||'#d9dee2';
  g.box(m,h/2,.5,w,h,.05,o.sky||DAY,{glow:.8});g.box(m,.5,.44,w,1,.05,'#6f7a80',{glow:.3});g.box(m,1.25,.45,w,.5,.05,'#93a3aa',{glow:.45});
  for(let x=x0+3,i=0;x<x1-3;x+=5.5,i++)if(i%3)g.box(x,.95,.42,4.2,.62,.04,['#c9a227','#4a5a66','#8a3030','#dfe3e6'][i%4],{glow:.25});
  const n=Math.round(w/2);for(let i=0;i<=n;i++){const x=x0+i*w/n;if(!doors.some(d=>Math.abs(d[0]-x)<1.7))g.bx(x,0,.3,.09,h,.22,fr);else g.bx(x,3.1,.3,.09,h-3.1,.22,fr)}
  for(const y of[3.1,...(h>7?[h*.62]:[]),h-.1])g.box(m,y,.3,w,.14,.24,fr);g.bx(m,0,.3,w,.16,.24,fr);
  B.hit(m,.35,w/2,.25,0,{y0:-1,y1:h+1});
  for(const [x,say,k] of doors){
   g.box(x,1.55,.3,3.3,3.1,.06,DAY,{glow:.95});for(const s of[-1.68,0,1.68])g.bx(x+s,0,.26,.1,3.1,.2,DARK);g.box(x,3.08,.24,3.5,.2,.26,DARK);for(const s of[-.14,.14])g.box(x+s,1.1,.16,.04,.9,.05,STEEL);
   B.tex('carpet').box(x,.012,-1.4,3.6,.024,2.4,'#4a5258');B.sign(say[1]||'EXIT',x,3.62,.1,PI,3.2,.5,{bg:BLUE,glow:.9});B.exit(x,-1,say[0],k)
  }
 }
 const wall=(B,...a)=>B.wall(...a);
 /* a check-in bank facing +z: desks, screens, belts going back into the wall */
 function checkin(B,x0,x1,z,names,o={}){
  const g=B.g,n=Math.round((x1-x0)/3.2),p=(x1-x0)/n;
  for(let i=0;i<n;i++){
   const x=x0+(i+.5)*p;B.tex('wood').bx(x-.55,0,z,1.7,1.08,.62,o.desk||'#cdbfae');g.bx(x-.55,1.08,z+.04,1.8,.05,.8,'#e9ecee');g.box(x-.55,1.4,z-.1,.62,.4,.05,DARK);g.box(x-.55,1.4,z-.07,.56,.33,.01,'#6fb0d8',{glow:.8});
   g.bx(x+.8,0,z-.3,.95,.32,1.9,'#6a7177');g.bx(x+.8,.32,z-.3,.8,.03,1.9,DARK);g.box(x+.8,.37,z+.68,.95,.1,.06,'#e0b02a');
   g.box(x,2.95,z-1.3,p-.16,.72,.1,DARK);g.box(x,2.95,z-1.24,p-.3,.58,.02,['#0d3c66','#0d3c66','#115a4a'][i%3],{glow:.5});
   if(i%2===0)B.sign(names[(i>>1)%names.length],x+p/2,2.95,z-1.2,0,p*1.5,.46,{bg:'#0d3c66',glow:.9})
  }
  B.hit((x0+x1)/2,z-.3,(x1-x0)/2,1.25,0,{low:1,y1:1.3});
  return[x0+p*.5-.55,x0+p*(n-.5)-.55]
 }
 /* the line in front of it */
 function ropes(B,x0,x1,z0,z1){
  const g=B.g;const post=(x,z)=>{g.cyl(x,0,z,.17,.03,DARK);g.cyl(x,0,z,.03,1,STEEL)};
  for(let z=z0,i=0;z<=z1+.01;z+=1.5,i++){const a=i%2?x0+1.3:x0,b=i%2?x1:x1-1.3,n=Math.max(1,Math.round((b-a)/2));for(let k=0;k<=n;k++)post(lerp(a,b,k/n),z);g.box((a+b)/2,.93,z,b-a,.06,.02,BLUE);B.hit((a+b)/2,z,(b-a)/2,.06,0,{low:1,y1:1.1})}
 }
 function seats(B,x,z,ry,n=4,y=0,col='#2c3e50'){
  const g=B.g,c=Math.cos(ry),s=Math.sin(ry),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c],w=n*.62;
  for(let i=0;i<n;i++){const u=(i-(n-1)/2)*.62,[a,b]=at(u,0),[p,q]=at(u,-.27);g.box(a,y+.43,b,.54,.08,.5,col,{ry});g.box(p,y+.74,q,.54,.56,.07,col,{ry,rx:-.14,order:'YXZ'})}
  for(let i=0;i<=n;i++){const[a,b]=at((i-n/2)*.62,-.02);g.box(a,y+.58,b,.05,.05,.5,STEEL,{ry})}
  const[a,b]=at(0,-.05);g.box(a,y+.34,b,w,.08,.1,STEEL,{ry});for(const u of[-w/2+.3,w/2-.3]){const[p,q]=at(u,-.05);g.bx(p,y,q,.08,.34,.5,STEEL,{ry})}
  B.hit(a,b,w/2,.3,ry,{low:1,y0:y,y1:y+1})
 }
 const BAG=['#1f2a36','#7a2230','#2f5d46','#394a86','#c08a1a','#5b2a6d','#24292d','#b0392a'];
 function bag(g,x,y,z,ry=0,i=0,flat){const c=BAG[i%BAG.length],h=.52+(i%3)*.09,w=.38+(i%2)*.07;if(flat){g.bx(x,y,z,h,.24,w,c,{ry});return}g.bx(x,y+.05,z,w,h,.25,c,{ry});for(const s of[-.12,.12])g.bx(x+s*Math.cos(ry),y+.05+h,z-s*Math.sin(ry),.02,.3,.02,STEEL);g.box(x,y+.36+h,z,.28,.03,.03,DARK,{ry})}
 const bags=(B,L,y=0)=>L.forEach(([x,z],i)=>{bag(B.g,x,y,z,i*1.3,i);B.hit(x,z,.2,.15,i*1.3,{low:1,y0:y,y1:y+.6})});
 function bin(B,x,z,y=0){B.g.bx(x,y,z,.95,1,.5,'#59636a');B.g.box(x-.23,y+.8,z+.26,.3,.16,.02,'#2f8f5a');B.g.box(x+.23,y+.8,z+.26,.3,.16,.02,DARK);B.hit(x,z,.48,.25,0,{low:1,y0:y,y1:y+1})}
 /* a canvas that is drawn again every few seconds */
 function live(B,x,y,z,ry,w,h,px,draw,every=5,two){
  const t=canvasTex(px,Math.round(px*h/w),draw),p=panel(t,w,h,.95);p.position.set(x,y,z);p.rotation.y=ry;p.userData.live=1;B.G.add(p);let k=every;
  if(two){const q=panel(t,w,h,.95);q.position.set(x-Math.sin(ry)*.14,y,z-Math.cos(ry)*.14);q.rotation.y=ry+PI;q.userData.live=1;B.G.add(q)}
  B.I.tick.push(dt=>{if((k-=dt)>0)return;k=every;const c=t.image,g=c.getContext('2d');draw(g,c.width,c.height);t.needsUpdate=true});
  B.g.box(x-Math.sin(ry)*.07,y,z-Math.cos(ry)*.07,w+.16,h+.16,.1,DARK,{ry});return p
 }
 const type=(g,s,x,y,px,c,a='left',w=700)=>{g.font=`${w} ${px}px ${FONT}`;g.fillStyle=c;g.textAlign=a;g.textBaseline='middle';g.fillText(s,x,y)};
 const now=()=>{const m=Math.floor(W.day*1440)%1440;return m};
 const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;const h=Math.floor(m/60);return(h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?'a':'p')};
 /* invented flights: no airline is named */
 const TOWN={w:['London','Dublin','Lisbon','Rome','Paris','Montego Bay','Punta Cana','Amsterdam','San Juan','Cancun'],d:['Boston','Chicago','Charlotte','Denver','Atlanta','Dallas','Phoenix','Orlando','Nashville','Miami'],r:['Scranton','Harrisburg','State College','Erie','Ithaca','Portland, Maine','Burlington','Norfolk','Albany','Providence']};
 const SAY=['On time','On time','Boarding','On time','Delayed','On time','Last call','Delayed, sorry','On time','On time'];
 const flights=(towns,gate,come)=>(g,w,h)=>{
  const t=now(),n=8,u=h/(n+1.6);g.fillStyle='#0a1016';g.fillRect(0,0,w,h);g.fillStyle=come?'#1b5a3d':'#14497a';g.fillRect(0,0,w,u*1.4);type(g,come?'ARRIVALS':'DEPARTURES',w*.02,u*.74,u*.9,'#fff','left',800);type(g,hm(t),w*.98,u*.74,u*.8,'#ffd23f','right');
  for(let i=0;i<n;i++){const k=Math.floor(t/12)+i,y=u*(2+i),at=k*12+((k*7)%5),s=come?['Landed','On belt '+(1+k%3),'On time','Delayed'][k%4]:SAY[(k*3)%10];if(i%2){g.fillStyle='#121b24';g.fillRect(0,y-u/2,w,u)}type(g,hm(at),w*.02,y,u*.6,'#ffd23f');type(g,towns[k%towns.length],w*.18,y,u*.64,'#f2f5f7');type(g,'PH '+(100+(k*37)%890),w*.53,y,u*.55,'#9fb3c2');type(g,come?'':gate+(1+(k*5)%22),w*.69,y,u*.62,'#fff');type(g,s,w*.98,y,u*.56,/Del/.test(s)?'#ff8a5c':/Board|Last/.test(s)?'#7affc4':'#9fd7a8','right')}
 };
 /* ---------- the transit board ---------- */
 const station=key=>Stations.list.find(s=>s.n.startsWith('Airport Terminal')&&s.n.endsWith(key)&&s.P.length);
 function trains(key){const s=station(key);if(!s)return[];try{return Trains.arrivals(s.id).slice(0,4).map(a=>({tag:'AIR',to:String(a.to).trim(),say:a.say}))}catch(e){return[]}}
 const BUS=[['37','South Philadelphia, or Chester the other way'],['108','69th Street, by way of the UPS hub'],['115','Darby and Delaware County Community College']];
 const boardDraw=key=>(g,w,h)=>{
  const L=trains(key),u=h/9.4;g.fillStyle='#0b1420';g.fillRect(0,0,w,h);g.fillStyle='#1f3f8f';g.fillRect(0,0,w,u*1.5);type(g,'TRAINS & BUSES',w*.03,u*.8,u*.9,'#fff','left',800);type(g,hm(now()),w*.97,u*.8,u*.8,'#ffd23f','right');
  let y=u*2.2;if(!L.length)type(g,'No trains at this hour',w*.03,y,u*.62,'#9fb3c2');for(const t of L){g.fillStyle='#4b6f9e';g.fillRect(w*.03,y-u*.36,w*.1,u*.72);type(g,t.tag,w*.08,y+1,u*.5,'#fff','center',800);type(g,t.to,w*.16,y,u*.62,'#f2f5f7');type(g,t.say,w*.97,y,u*.6,'#7affc4','right');y+=u}
  y=Math.max(y+u*.1,u*6);g.fillStyle='#22384f';g.fillRect(w*.03,y-u*.6,w*.94,2);for(const[n,to]of BUS){g.fillStyle='#2f63b8';g.fillRect(w*.03,y-u*.36,w*.1,u*.72);type(g,n,w*.08,y+1,u*.56,'#fff','center',800);type(g,to,w*.16,y,u*.5,'#cfd9e2');y+=u*.95}
 };
 function read(B,key,label,sig){
  const I=B.I,L=trains(key);
  UI.card(`<h2>Trains and buses</h2><p class="lead">${esc(label)}</p><div class="list">${(L.length?L.map(t=>`<button disabled><span>${esc(t.to)}<br><small>Airport Line</small></span><em>${esc(t.say)}</em></button>`).join(''):'<p>No trains at this hour.</p>')}</div><p>The Airport Line stops at all four terminal stations, then Penn Medicine, 30th Street, Suburban, Jefferson and Temple. Buses: ${BUS.map(b=>'<b>'+b[0]+'</b> to '+esc(b[1])).join('; ')}.</p><div class="row"><button class="big" id="mx">Got it</button></div>`);
  $('mx').onclick=()=>{UI.card(null);if(!s85().inn[I.k]?.sig)I.sig(...sig,70)}
 }
 function transit(B,key,label,x,y,z,ry,sig){
  const f=y||0,s=Math.sin(ry),c=Math.cos(ry);live(B,x,f+2.25,z,ry,3.6,2.1,720,boardDraw(key),4);B.sign('SEPTA TO THE CITY',x+s*.02,f+3.62,z+c*.02,ry,3.6,.42,{bg:'#1f3f8f',glow:.9});
  for(const k of[-1.5,1.5])B.g.bx(x+k*c-s*.07,f,z-k*s-c*.07,.1,1.15,.1,STEEL);B.hit(x-s*.07,z-c*.07,1.9,.12,ry,{y0:f,y1:f+3});
  B.use(x+s*1.5,z+c*1.5,2.4,'Read the transit board',()=>read(B,key,label,sig),{y:f})
 }
 /* down to the real platform */
 function platform(key){const s=station(key);if(!s)return;SideRoom.leave(()=>{const a=Stations.spot(s.n,0,0,s.m);return Rebuild.start(0,['the platform',a.x,a.z,0,a.yaw,a.y])},esc(s.n))}
 const toTrain=(B,key,x,z,y=0)=>B.use(x,z,2.1,'Go down to the train platform',()=>platform(key),{y,out:1});
 /* the airfield through a big window: painted, as far off as it would be */
 const field=seed=>(g,w,h)=>{
  const R=new RNG(seed*31+7),sky=g.createLinearGradient(0,0,0,h*.55);sky.addColorStop(0,'#6fa8d0');sky.addColorStop(1,'#d8e8ee');g.fillStyle=sky;g.fillRect(0,0,w,h);
  g.fillStyle='#ffffffb0';for(let i=0;i<9;i++){const x=R.r(0,w),y=R.r(h*.08,h*.36);for(let k=0;k<7;k++){g.beginPath();g.ellipse(x+R.r(-50,50),y+R.r(-6,6),R.r(18,46),R.r(5,11),0,0,7);g.fill()}}
  g.fillStyle='#7d8f88';g.fillRect(0,h*.5,w,h*.05);g.fillStyle='#8a9a68';g.fillRect(0,h*.545,w,h*.07);g.fillStyle='#8b8f90';g.fillRect(0,h*.6,w,h*.4);g.fillStyle='#9ea2a2';g.fillRect(0,h*.68,w,h*.32);
  g.strokeStyle='#d8b02a';g.lineWidth=3;for(const x of[.16,.5,.84]){g.beginPath();g.moveTo(w*x,h);g.quadraticCurveTo(w*x,h*.78,w*(x+.12),h*.66);g.stroke()}
  const jet=(x,y,s,c,d)=>{g.save();g.translate(x,y);g.scale(s*d,s);g.fillStyle='#00000030';g.beginPath();g.ellipse(0,17,86,5,0,0,7);g.fill();g.fillStyle='#eef1f3';g.beginPath();g.moveTo(-88,-5);g.quadraticCurveTo(-60,-14,-20,-14);g.lineTo(62,-14);g.quadraticCurveTo(88,-12,92,0);g.quadraticCurveTo(84,8,60,9);g.lineTo(-40,9);g.quadraticCurveTo(-70,7,-88,-5);g.fill();g.fillStyle=c;g.beginPath();g.moveTo(-88,-5);g.lineTo(-96,-46);g.lineTo(-76,-46);g.lineTo(-52,-12);g.fill();g.fillRect(-60,2,128,3);g.fillStyle='#22303a';for(let i=-44;i<62;i+=7)g.fillRect(i,-8,3.4,4.4);g.beginPath();g.moveTo(74,-9);g.lineTo(85,-7);g.lineTo(82,-3);g.lineTo(73,-4);g.fill();g.fillStyle='#b9c0c5';g.beginPath();g.moveTo(14,3);g.lineTo(-34,21);g.lineTo(-18,21);g.lineTo(36,4);g.fill();g.fillStyle='#70797f';g.beginPath();g.ellipse(4,13,13,6,0,0,7);g.fill();g.fillStyle='#1b1e20';for(const q of[-12,-4,66]){g.beginPath();g.arc(q,18,3.6,0,7);g.fill()}g.restore()};
  jet(w*.72,h*.56,h/900,'#2a5a86',-1);jet(w*.2,h*.74,h/420,'#8a2430',1);jet(w*.55,h*.78,h/380,'#23684e',-1);jet(w*.9,h*.75,h/430,'#c98a1f',1);
  g.fillStyle='#d8b02a';for(let i=0;i<5;i++){const x=R.r(0,w),y=h*R.r(.86,.94);g.fillRect(x,y,26,10);g.fillStyle='#e9ecee';g.fillRect(x+30,y+1,20,9);g.fillStyle='#d8b02a'}
  g.fillStyle='#b9bcb8';g.fillRect(w*.405,h*.2,10,h*.33);g.fillStyle='#2c3a44';g.fillRect(w*.405-11,h*.165,32,h*.045);g.fillStyle='#dfe3e4';g.fillRect(w*.405-14,h*.15,38,h*.016)
 };
 function outlook(B,x0,x1,y0,y1,z,ry,seed){
  const horiz=Math.abs(Math.cos(ry))>.5,m=(x0+x1)/2,w=x1-x0,h=y1-y0,g=B.g;
  B.pic(horiz?m:z,(y0+y1)/2,horiz?z:m,ry,w,h,field(seed),{px:1600,glow:.85,bare:1});
  const d=.16*(horiz?Math.cos(ry):Math.sin(ry)),n=Math.round(w/3);for(let i=0;i<=n;i++){const u=x0+i*w/n;horiz?g.box(u,(y0+y1)/2,z+d,.1,h,.14,'#e3e7ea'):g.box(z+d,(y0+y1)/2,u,.14,h,.1,'#e3e7ea')}for(const y of[y0,y0+1.1,y1])horiz?g.box(m,y,z+d,w,.09,.14,'#e3e7ea'):g.box(z+d,y,m,.14,.09,w,'#e3e7ea')
 }
 /* a food counter against something, facing ry. L as for I.menu */
 function counter(B,x,z,ry,name,c,lead,L,o={}){
  const g=B.g,y=o.y||0,w=o.w||4.4,C=Math.cos(ry),S=Math.sin(ry),at=(u,v)=>[x+u*C+v*S,z-u*S+v*C],box=(u,h,v,a,b,d,col,q={})=>{const[p,r]=at(u,v);g.box(p,y+h,r,a,b,d,col,{ry,...q})};
  const [p,q]=at(0,0);B.tex('wood').box(p,y+.5,q,w,1,.7,o.desk||'#a89a8c',{ry});box(0,1.03,0,w+.14,.07,.84,'#eceae4');
  box(w*.24,1.3,.06,w*.44,.46,.5,'#cfe2ea',{glow:.15});for(let i=0;i<6;i++)box(w*.07+i*w*.068,1.16,.06,w*.05,.13,.3,['#d9a441','#b5652f','#e8c98a','#8a4a2a','#dcd0a8','#c9483a'][i]);
  box(-w*.3,1.32,-.1,.5,.5,.45,DARK);box(-w*.3,1.36,.14,.36,.26,.01,'#7affc4',{glow:.5});
  box(0,1.5,-2.1,w,3,.12,c);for(let i=0;i<3;i++){box((i-1)*w*.32,2.35,-2,w*.29,.9,.06,'#15181b');for(let k=0;k<5;k++)box((i-1)*w*.32-w*.03,2.65-k*.15,-1.96,w*(.13+.06*((k*3+i)%3)),.045,.01,k?'#e8e2d2':'#ffd23f',{glow:.8})}
  box(0,1,-1.75,w,.07,.5,'#c9cdd0');box(0,.5,-1.75,w,.95,.46,'#7c858b');for(let i=0;i<4;i++)box(-w*.38+i*w*.25,1.2,-1.75,.3,.34,.3,['#d9dde0','#3a3f45','#b8312f','#d9dde0'][i]);
  box(0,3.25,.1,w+.3,.62,.16,c);const[a,b]=at(0,.2);B.sign(name,a,y+3.25,b,ry,w,.5,{bg:c,glow:1});for(const s of[-1,1])box(s*(w/2+.08),1.6,-1,.1,3.2,2.2,c);
  B.hit(p,q,w/2+.05,.42,ry,{low:1,y0:y,y1:y+1.3});{const[a,b]=at(0,-1.9);B.hit(a,b,w/2+.1,.35,ry,{y0:y,y1:y+3})}for(const s of[-1,1]){const[a,b]=at(s*(w/2+.08),-1);B.hit(a,b,.06,1.1,ry,{y0:y,y1:y+3})}
  const[n,r]=at(-w*.05,-.85);B.npc(n,r,ry,{y,ghost:1,hat:'cap',shirt:c});B.light(...[at(0,.6)[0],y+2.9,at(0,.6)[1]],16,'#ffe3b8');
  const[u,v]=at(0,1.15);B.use(u,v,1.9,o.say||name[0]+name.slice(1).toLowerCase(),()=>{B.I.menu(name[0]+name.slice(1).toLowerCase(),lead,L);o.then?.()},{y})
 }
 function table(B,x,z,y=0,n=3,top='#e8e4da'){const g=B.g;g.cyl(x,y,z,.24,.03,DARK);g.cyl(x,y,z,.045,.72,DARK);g.cyl(x,y+.72,z,.46,.04,top,{hi:1});B.hit(x,z,.4,.4,0,{low:1,y0:y,y1:y+1});for(let i=0;i<n;i++){const a=i*TAU/n+x,s=x+Math.sin(a)*.86,t=z+Math.cos(a)*.86;g.cyl(s,y,t,.17,.03,STEEL);g.cyl(s,y,t,.03,.45,STEEL);g.cyl(s,y+.44,t,.2,.05,'#a5562f',{hi:1})}}
 function planter(B,x,z,y=0,s=1,long=0){const g=B.g,w=long||1.1*s;B.tex('stone').bx(x,y,z,w,.55,1.1*s,'#c9c4b6');g.bx(x,y+.55,z,w-.14,.03,1.1*s-.14,'#3f3326');const n=Math.max(1,Math.round(w/.9));for(let i=0;i<n;i++)B.m('i_palm',x+(i-(n-1)/2)*.9,y+.35,z,x+i*2,.85*s,null,0);B.hit(x,z,w/2,.55*s,0,{low:1,y0:y,y1:y+1})}
 /* strips of light in a ceiling, and the light they give */
 function tubes(B,x0,x1,z0,z1,y,nx,nz,k=34,c='#fff4e2',len=2.6){for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=lerp(x0,x1,(i+.5)/nx),z=lerp(z0,z1,(j+.5)/nz);B.g.box(x,y-.03,z,len,.05,.28,'#fff7e8',{glow:2});B.light(x,y-.7,z,k,c)}}
 const talk=(B,x,z,ry,look,who,L,y=0)=>B.npc(x,z,ry,{y,...look},who,L);
 const GUARD={hat:'cap',shirt:'#1f3a6a',pants:'#1a2230'};
 const sigs=B=>['Airport navigator','You know how to get out of here without a cab.'];

 /* ================= Terminal A: the ticket hall ================= */
 function A(B){
  const g=B.g,I=B.I,X=31,L=40,H=10.4,U=5.2,w='#d3d8da';
  const fl=B.tex('terrazzo');fl.box(0,-.1,-L/2,2*X,.2,L,'#d9d5ca');I.fl.push({x0:-X,x1:X,z0:-L,z1:0,y:0});for(let z=-4;z>-L;z-=6)g.box(0,.006,z,2*X,.012,.12,'#8d98a0');for(const x of[-9.4,9.4])g.box(x,.007,-L/2,.35,.012,L,BLUE);
  front(B,-X,X,H,[[0,['Out to the departures road','DOORS 1 – 4']],[20,['Out to the departures road','DOORS 5 – 8'],1]]);
  wall(B,-X-.4,-L,-X,0,H+.3,w);wall(B,X,-L,X+.4,0,H+.3,w);wall(B,-X,-L-.4,X,-L,H+1.7,w);g.box(0,H+.8,.4,2*X,1.8,.1,DAY,{glow:.7});
  // ceiling: shallow vaults across the hall, white ribs between
  for(let i=0;i<8;i++){const c=-X+(i+.5)*2*X/8,r=2*X/8;for(let k=0;k<6;k++){const a0=PI*(k/6),a1=PI*((k+1)/6),x0=c-Math.cos(a0)*r/2,x1=c-Math.cos(a1)*r/2,y0=H+Math.sin(a0)*1.5,y1=H+Math.sin(a1)*1.5;g.box((x0+x1)/2,(y0+y1)/2,-L/2,Math.hypot(x1-x0,y1-y0)+.04,.12,L,k%2?'#dfe2e1':'#d3d8d8',{rz:Math.atan2(y1-y0,x1-x0)})}g.box(c-r/2,H-.1,-L/2,.35,.5,L,'#ffffff');for(let z=-4;z>-L;z-=6.4){g.box(c,H+1.36,z,2.2,.05,3.4,'#eef8ff',{glow:.9})}}
  for(let i=0;i<4;i++)for(let j=0;j<5;j++)B.light(-23+i*15.4,H-1.4,-4-j*8,70,'#fff6ea');
  // slim columns
  for(const x of[-23.2,-9.4,9.4,23.2])for(const z of[-7,-22]){g.cyl(x,0,z,.34,H,'#f2f3f1',{hi:1});g.cyl(x,0,z,.42,.5,STEEL,{hi:1});for(const s of[-1,1])g.rod(V3(x,H-2.6,z),V3(x+s*2.4,H-.1,z),.1,'#f2f3f1');B.hit(x,z,.34,.34)}
  // check-in, left and right, with the belts going back through the wall
  for(const s of[-1,1]){const a=s<0?-29.5:11.5,b=a+18;checkin(B,a,b,-14,s<0?['CHECK-IN 1 – 20','BAG DROP','DOCUMENTS']:['CHECK-IN 21 – 40','GROUPS','BAG DROP']);wall(B,a-1.5,-16.2,b+1.5,-15.8,4.2,'#dfe3e4');g.box((a+b)/2,4.25,-16,21.2,.14,.7,STEEL);ropes(B,a+3,b-3,-11.2,-8.2);
   [0,2,5].forEach(k=>B.npc(a+1.05+k*3.2,-14.75,0,{ghost:1,shirt:'#1d3f63',seed:k+s*9}))}
  bags(B,[[-26,-8.8],[-25.4,-9.1],[14.2,-7],[27.4,-10],[-12,-5]]);
  // scales that weigh what you carry
  g.bx(-10.9,0,-10.2,1.1,.22,.9,'#5b656c');g.bx(-10.9,0,-10.75,.12,1.5,.12,STEEL);g.box(-10.9,1.55,-10.7,.6,.34,.1,DARK);g.box(-10.9,1.55,-10.64,.5,.24,.01,'#ff8a3c',{glow:1});B.hit(-10.9,-10.5,.55,.35,0,{low:1,y1:1});
  B.use(-10.9,-9,1.7,'Weigh your bag',()=>{const n=Object.values(Game.save.bag||{}).reduce((a,b)=>a+(Number(b)||0),0)+GUNS.filter(k=>Game.save.items[k]).length*3+9;Snd.play('ui');UI.toast(n+' pounds',n>50?'Over fifty. That’ll be forty dollars, or wear the coats.':n>25?'It’s allowed. Nobody said it’s light.':'Carry it on. You’ve been carrying it all day.',3.4)});
  // clocks
  ['PHILADELPHIA','LONDON','ROME','TOKYO'].forEach((n,i)=>{const x=-6+i*4;live(B,x,8.35,-27.72,0,1.5,1.5,160,(c,w,h)=>{const m=now()+[0,300,360,840][i],r=w/2;c.fillStyle='#f6f4ec';c.fillRect(0,0,w,h);c.strokeStyle='#23282d';c.lineWidth=7;c.beginPath();c.arc(r,r,r-6,0,7);c.stroke();c.lineWidth=4;for(let k=0;k<12;k++){const a=k*TAU/12;c.beginPath();c.moveTo(r+Math.sin(a)*(r-18),r-Math.cos(a)*(r-18));c.lineTo(r+Math.sin(a)*(r-10),r-Math.cos(a)*(r-10));c.stroke()}for(const[a,l,t]of[[m/720*TAU,r*.48,8],[m/60*TAU,r*.72,5]]){c.lineWidth=t;c.beginPath();c.moveTo(r,r);c.lineTo(r+Math.sin(a)*l,r-Math.cos(a)*l);c.stroke()}},6,1);B.sign(n,x,7.3,-27.72,0,2.6,.36,{bg:DARK,glow:.6})});
  // departures board, hung over the middle
  live(B,0,5.1,-12.6,0,7.4,3.4,1024,flights(TOWN.w,'A'),7,1);for(const s of[-3,3])g.rod(V3(s,6.9,-12.67),V3(s,H,-12.67),.04,STEEL);
  // upstairs: the whole back of the hall
  B.floor(-X,-L,X,-28,U,'#d5d8d6',['#c6cbca',2],.45);g.box(0,U-.35,-27.9,2*X,.75,.24,'#f4f5f3');
  B.escalator(-1.25,-17.2,-28.1,0,U,1);B.escalator(1.25,-17.2,-28.1,0,U,0);
  for(const[a,b]of[[-X,-2.2],[2.2,X]])B.rail(a,-28,b,-28,U,'#dfe5e8','#b9d0d8');
  B.sign('▲ TRAINS · GALLERY',-3.7,3.4,-27.7,0,3.2,.5,{bg:'#1f3f8f',glow:1});B.sign('UP',-1.25,2.9,-16.9,0,.9,.34,{bg:'#2f8f5a',glow:1});B.sign('DOWN',1.25,2.9,-16.9,0,.9,.34,{bg:'#b8312f',glow:1});for(const x of[-2.2,2.2])g.bx(x,0,-16.95,.08,3.2,.08,STEEL);g.box(0,3.15,-16.95,4.5,.08,.08,STEEL);
  outlook(B,-24,24,U+.5,H-.3,-L+.06,0,3);transit(B,'A','Terminal A – international',-10,U,-33.4,0,sigs(B));
  toTrain(B,'A',-27.6,-34,U);g.box(-X+.06,U+1.5,-34,.1,3,3.4,'#24455c');g.box(-X+.13,U+1.3,-34,.04,2.6,2.8,DAY,{glow:.7});B.sign('TO THE TRAIN PLATFORM',-X+.2,U+3.3,-34,PI/2,3.4,.5,{bg:'#1f3f8f',glow:1});
  for(const x of[-18,-3,8,18])seats(B,x,-36.6,PI,5,U);for(const x of[6,15])seats(B,x,-31,0,4,U);planter(B,-20,-30,U,1,3);planter(B,24,-30,U,1,3);
  // art cases
  [[13,-33.6],[21,-34]].forEach(([x,z],i)=>{B.tex('wood').bx(x,U,z,1.4,.9,1.4,'#6d645c');g.box(x,U+1.55,z,1.3,1.3,1.3,'#dcebf0',{glow:.02});B.hit(x,z,.7,.7,0,{y0:U,y1:U+2});B.sign(['“LAYOVER”','“CAROUSEL”'][i],x,U+.55,z+.72,0,1,.24,{bg:'#f2efe6',ink:'#22262b'});B.use(x,z+1.4,1.6,'Look at the sculpture',()=>UI.toast(['Layover','Carousel'][i],['A bench made of boarding passes. Nobody has sat on it. Everybody has thought about it.','Forty small suitcases going round. One of them is yours and you’ve missed it twice.'][i],3.6),{y:U})});
  // behind the check-in walls
  counter(B,-20,-20.3,0,'COFFEE','#5a3a24','It’s five dollars, but it’s awake.',[['Coffee',5,20,'Hot. Aggressively.'],['Soft pretzel',4,25,'Airport price, Philly shape.'],['A hoagie for the plane',13,45,'Your row will have opinions.']],{w:5});for(const[x,z]of[[-25,-25],[-19.8,-25.2],[-14.6,-24.8]])table(B,x,z);
  B.g.box(20.5,3.2,-27.6,19,.7,.16,BLUE);B.sign('SECURITY · TICKETED PASSENGERS ONLY',20.5,3.2,-27.5,0,12,.5,{bg:BLUE,glow:.9});for(let i=0;i<4;i++)lane(B,13.5+i*4.7,-24.4,i);wall(B,11,-28.4,X,-28,U-.5,'#e2e6e6');
  talk(B,13,-19.6,0,GUARD,'Security officer',['Ticketed passengers only past here. Laptops out. No, the big one too.','We found a whole roast pork once. It was declared. It was beautiful.','Shoes? Leave them on. It’s a good day.']);
  talk(B,6.4,-6.5,-.8,{shirt:'#7a2230',hat:'cap'},'Airport volunteer',['Train’s upstairs, then over the bridge. Everybody looks for it down here.','A-West is that way, and it’s a hike. They opened it in 2003 and I’m still walking there.','Rental cars? Baggage claim, outside, Zone 2. Bring patience.']);
  B.plaque('a',-6.2,-4.4,0,'Terminal A','The first part of Terminal A opened in March 1991 for international flights. A-West followed in 2003: 800,000 square feet on four levels, with 60 ticket counters and 13 gates of its own.');
  bin(B,-9.4,-24);bin(B,10.4,-4);B.crowd([[-22,-7.2],[-18.6,-9.6],[19,-9.4],[23.4,-7],[3,-9]]);B.crowd([[-4,-35.2],[9,-34.6]],{y:U});
  const ride=[[-1.25,-15.6],[-1.25,-29.2],[-5,-31,4],[5,-31.6,3],[1.25,-29.3],[1.25,-15.8],[5,-13.6],[4.5,-3,3],[-4.5,-3,2],[-5,-13.6]];for(const k of[0,2,6,8])B.walker(ride,{from:k,y:k===2?U:0,x:['pack']});
  B.walker([[-28,-3],[28,-3.4,3],[28,-5.4],[-28,-5,4]],{x:['pack']})
 }
 /* a checkpoint lane: the belt, the X-ray box and an arch to walk through, looking at +z */
 function lane(B,x,z,i,beep){
  const g=B.g;g.bx(x-.95,0,z,.8,.75,5.2,'#8b9399');g.bx(x-.95,.75,z,.7,.04,5.2,DARK);g.bx(x-.95,0,z-.2,1.15,1.6,1.9,'#dfe3e6');g.box(x-.95,1.05,z-.2,.72,.5,1.94,'#15181b');g.box(x-.95,1.9,z+.2,.5,.36,.06,DARK);g.box(x-.95,1.9,z+.24,.44,.3,.01,'#ff9a4a',{glow:.7});B.hit(x-.95,z,.5,2.6,0,{low:1,y1:1.2});
  for(let k=0;k<3;k++)g.bx(x-.95,.79,z+1.2+k*.55,.5,.14,.42,['#c8ccd0','#c8ccd0','#9fb3c2'][k]);
  for(const s of[-.5,.5]){g.bx(x+.45+s,0,z-.2,.14,2.2,.6,'#e9ecee');g.box(x+.45+s*.84,1.2,z+.11,.03,1.6,.02,'#7affc4',{glow:1});B.hit(x+.45+s,z-.2,.07,.3)}g.bx(x+.45,2.2,z-.2,1.14,.26,.6,'#e9ecee');B.sign(String(i+1),x+.45,2.34,z+.12,0,.4,.22,{bg:BLUE,glow:1});
  if(beep){let was=false;B.I.tick.push(()=>{const P=Game.P,on=Math.abs(P.x-IX-x-.45)<.5&&Math.abs(P.z-z+.2)<.35&&Math.abs(P.y-IY)<1;if(on&&!was)beep(i);was=on})}
 }

 /* ================= Terminal B: baggage claim ================= */
 function belt(B,x,z,a,b,name){
  // a long oval on the floor, a x b metres, with a belt that turns and a post in the middle
  const g=B.g,r=b/2,st=a-b,len=2*st+TAU*r,at=s=>{s=((s%len)+len)%len;if(s<st)return[x-st/2+s,z+r,0];s-=st;if(s<PI*r){const t=s/r;return[x+st/2+Math.sin(t)*r,z+Math.cos(t)*r,t]}s-=PI*r;if(s<st)return[x+st/2-s,z-r,PI];s-=st;const t=s/r;return[x-st/2-Math.sin(t)*r,z-Math.cos(t)*r,PI+t]};
  const n=Math.round(len/.8),p=len/n,q=new T3.InstancedMesh(new T3.BoxGeometry(p*1.02,.05,1),new T3.MeshStandardMaterial({color:'#24282c',roughness:.9}),n),M=new T3.Matrix4(),Q=new T3.Quaternion(),Y=V3(0,1,0),one=V3(1,1,1);q.userData.live=1;q.frustumCulled=false;B.G.add(q);
  const num=Math.round(len/3.1),L=[];for(let i=0;i<num;i++){const e=new GB();bag(e,0,0,0,0,i*3+x|0,1);const m=e.mesh(MAT.vc);m.userData.live=1;B.G.add(m);L.push([m,i*len/num+(i%3)*.5])}
  let t=0;const go=dt=>{t+=dt*.55;for(let i=0;i<n;i++){const[a,c,y]=at(i*p+t%p);M.compose(V3(a,.5,c),Q.setFromAxisAngle(Y,y),one);q.setMatrixAt(i,M)}q.instanceMatrix.needsUpdate=true;for(const[m,o]of L){const[a,c,y]=at(o+t);m.position.set(a,.53,c);m.rotation.y=y+.3*Math.sin(o*5)}};go(0);B.I.tick.push(go);
  // plinth, outer rim, the island in the middle
  for(let i=0;i<n;i++){const[a,c,y]=at(i*p);g.box(a+Math.sin(y)*.05,.24,c+Math.cos(y)*.05,p*1.1,.46,.94,'#9aa2a7',{ry:y});g.box(a+Math.sin(y)*.55,.27,c+Math.cos(y)*.55,p*1.12,.54,.1,STEEL,{ry:y})}
  g.bx(x,0,z,st,.95,b-1.1,'#c6ccd0');for(const s of[-1,1])g.cyl(x+s*st/2,0,z,(b-1.1)/2,.95,'#c6ccd0',{hi:1});g.bx(x,.95,z,1.5,2.1,.5,DARK);for(const s of[1,-1])B.sign(name,x,2.55,z+s*.27,s>0?0:PI,1.4,.7,{bg:'#ffd23f',ink:'#15181b',glow:.9});
  B.hit(x,z,st/2+r*.72+.3,r+.5,0,{low:1,y1:1.2});for(const s of[-1,1])B.hit(x+s*(st/2+.1),z,r+.35,r*.62,0,{low:1,y1:1.2})
 }
 function Bt(B){
  const g=B.g,I=B.I,X=33,L=30,H=5.6,w='#b9ab97';
  B.tex('carpet').box(0,-.1,-L/2,2*X,.2,L,'#8f99a0');I.fl.push({x0:-X,x1:X,z0:-L,z1:0,y:0});B.tex('terrazzo').box(0,.004,-3.1,2*X,.03,6.2,'#cfc8ba');for(const x of[-20,0,20])B.tex('terrazzo').box(x,.004,-15,2.4,.03,L,'#cfc8ba');
  front(B,-X,X,H,[[0,['Out to the arrivals road','ZONE 2']],[-22,['Out to the arrivals road','ZONE 1'],1],[22,['Out to the arrivals road','ZONE 3'],2]],{frame:'#5a4b3e'});
  const br=B.tex('concrete');for(const[a,b,c,d]of[[-X-.4,-L,-X,0],[X,-L,X+.4,0],[-X,-L-.4,X,-L]]){br.bx((a+c)/2,0,(b+d)/2,c-a,H,d-b,w);B.hit((a+c)/2,(b+d)/2,(c-a)/2,(d-b)/2)}
  // coffers: the 1977 building's concrete ceiling
  B.ceil(-X,-L,X,0,H+.55,'#a39a8b');const cf=B.tex('concrete');for(let x=-X;x<=X+.1;x+=3.3)cf.box(x,H+.25,-L/2,.5,.62,L,'#c9bfae');for(let z=0;z>=-L-.1;z-=3)cf.box(0,H+.25,z,2*X,.6,.5,'#c9bfae');
  for(let i=0;i<10;i++)for(let j=0;j<5;j++){const x=-X+1.65+i*6.6,z=-1.5-j*6;g.box(x,H+.42,z,1.4,.06,1.4,'#fff3da',{glow:2});B.light(x,H-.5,z,24,'#ffeccc')}
  for(const x of[-27,-13.2,13.2,27])for(const z of[-6.6,-23]){B.tex('concrete').bx(x,0,z,1,H+.2,1,'#c4b9a7');g.bx(x,0,z,1.04,.3,1.04,DARK);B.hit(x,z,.52,.52);B.sign(z<-9?'B':'← TAXI · TRAIN →',x,2.6,z+.53,0,z<-9?.7:.98,z<-9?.7:.3,{bg:BLUE,glow:.8})}
  belt(B,-20,-15,13,5,'1');belt(B,0,-15,13,5,'2');belt(B,20,-15,13,5,'3');
  [[-20,1],[0,2],[20,3]].forEach(([x,n])=>{live(B,x,3.75,-9.9,0,3.8,1.2,512,(c,w,h)=>{const k=Math.floor(now()/9)+n*3,t=TOWN.d[k%10];c.fillStyle='#0a1016';c.fillRect(0,0,w,h);c.fillStyle='#ffd23f';c.fillRect(0,0,h*.62,h);type(c,String(n),h*.31,h*.52,h*.7,'#15181b','center',800);type(c,t,h*.78,h*.32,h*.36,'#fff');type(c,['First bag soon','Bags on belt','Last bag','Bags on belt'][k%4],h*.78,h*.72,h*.27,'#7affc4')},8,1);for(const s of[-1.6,1.6])g.rod(V3(x+s,4.35,-9.97),V3(x+s,H,-9.97),.03,STEEL)});
  B.use(0,-11.4,1.9,'Wait for a bag',()=>UI.toast(...pick([['Black suitcase','Everybody steps forward. Everybody steps back.'],['Black suitcase','With a ribbon on it. Every ribbon is red.'],['A single ski','It’s been round four times. Nobody has the other one.'],['A cooler, taped shut','It says CRABS. It’s moving, but so is everything here.']]),3));
  // back wall: offices, lost bags, ground transport
  B.sign('BAGGAGE SERVICE',-24,2.9,-L+.08,0,6,.6,{bg:BLUE,glow:.9});B.tex('wood').bx(-24,0,-L+2,6,1.1,.7,'#a3968a');g.bx(-24,1.1,-L+2,6.2,.06,.9,'#e9e4d8');B.hit(-24,-L+2,3.05,.45,0,{low:1,y1:1.3});
  for(let i=0;i<7;i++)bag(g,-28.6+(i%4)*.62,0,-L+4.6+(i>>2)*.6,.2*i,i+2);B.hit(-27.7,-L+4.9,1.2,.7,0,{low:1});
  talk(B,-24,-L+1.2,0,{shirt:'#1d3f63',t:'Ask about a bag'},'Baggage service',['Describe it. Black. Great. With wheels? Great.','It’s in Phoenix. It’s having a better week than you.','We found one from 1998 behind a wall. Still had the sandwich.']);
  counter(B,-8,-L+2.5,0,'PRETZELS & COFFEE','#8a3b1f','Welcome home. Or welcome.',[['Soft pretzel',4,25,'Still attached to four others.'],['Coffee',4,20,'To stay awake on the train.'],['Water ice',6,35,'Cherry. It’s January somewhere.']],{w:6,say:'Pretzels and coffee'});
  transit(B,'B','Terminal B baggage claim',6.4,0,-L+.3,0,sigs(B));
  B.sign('TO THE TRAIN PLATFORM',17,3.9,-L+.1,0,6.4,.6,{bg:'#1f3f8f',glow:1});g.box(17,1.6,-L+.05,4.4,3.2,.1,'#24455c');g.box(17,1.5,-L+.12,3.9,2.9,.04,DAY,{glow:.7});for(const s of[-2,0,2])g.bx(17+s,0,-L+.16,.1,3,.1,STEEL);toTrain(B,'B',17,-L+1.3);
  // a wall of hotel phones
  for(let i=0;i<5;i++){g.box(25+i*1.3,1.55,-L+.12,.9,1.1,.14,'#3b2c20');g.box(25+i*1.3,1.5,-L+.24,.2,.44,.1,'#15181b')}B.sign('HOTELS · RENTAL CARS',27.6,2.6,-L+.1,0,5.6,.5,{bg:DARK,glow:.8});B.use(27.6,-L+1.5,2,'Pick up a courtesy phone',()=>{Snd.play('ui');UI.toast(...pick([['“Airport hotel.”','“The shuttle’s five minutes away.” It has been five minutes away since 1994.'],['“Rental cars.”','“We have a red one. We have one red one.”'],['Nobody','You can hear somebody else, on another courtesy phone, also hearing nobody.']]),3.6)});
  for(const[x,r]of[[-10,0],[10,0],[-29.6,PI/2],[29.6,-PI/2]])seats(B,x,r?-12:-23.4,r,r?6:5,0,'#4a3a2e');
  // trolleys for the bags
  for(let i=0;i<6;i++){const x=7+i*.34;for(const s of[-.3,.3])g.box(x,.55,-4.9+s,.04,1,.04,STEEL);g.box(x,.25,-4.9,.3,.05,.62,STEEL);g.box(x-.1,1.02,-4.9,.06,.06,.64,'#b8312f')}B.hit(7.9,-4.9,1.1,.4,0,{low:1});B.sign('CARTS',7.9,1.55,-4.9,0,1,.3,{bg:'#b8312f',glow:.8});B.use(7.9,-3.9,1.5,'Rent a cart',()=>{if(Ride.pay(6))UI.toast('One cart, six dollars','One wheel goes its own way. You let it. You have no bags.',3.2)});
  talk(B,-5,-5.6,.4,{shirt:'#15181b',hat:'flat'},'Driver with a sign',['It says GRIDLEY. He’s late. He says it’s the traffic.','You Mr. Hoagie? It’s what they wrote down. Hoagie, party of two.','I’ve been standing here so long the sign has a tan.']);g.box(-4.8,1.35,-5.15,.6,.4,.03,'#f6f4ec',{ry:.4});
  B.plaque('b',-3.4,-3,0,'Terminals B to E','In the spring of 1977 a $300 million rebuilding turned one central terminal into four separate ones: B, C, D and E. B and C were joined into one building in June 1998.');
  bin(B,-13.2,-3);bin(B,13.2,-27);bags(B,[[-25,-8],[-15.4,-20],[5.6,-20.4],[14.4,-10],[25.8,-20.2],[3.2,-7.6]]);B.crowd([[-24.6,-8.9],[-17,-10.8],[-4,-10.9],[3.6,-10.7],[16.4,-10.8],[24.6,-19.6],[-16,-19.8],[2,-19.6]]);
  for(const k of[0,3,5])B.walker([[-29,-7.6],[-11,-7.8],[-10.4,-21.6],[9.8,-21.6,3],[10.2,-7.8],[29,-7.6,2],[29,-4],[-29,-4,3]],{from:k,x:['pack']})
 }

 /* ================= Terminals C & D: the walkway ================= */
 function CD(B){
  const g=B.g,I=B.I,X=9,L=96,H=5.4;
  B.tex('terrazzo').box(0,-.1,-L/2,2*X,.2,L,'#dcd9d2');I.fl.push({x0:-X,x1:X,z0:-L,z1:0,y:0});for(let z=-7;z>-L;z-=8)g.box(0,.006,z,2*X,.012,.5,(z/8|0)%2?'#4a86a8':'#d98a3a');
  front(B,-X,X,H,[[0,['Out to the departures road','DEPARTURES ROAD']]]);wall(B,X,-L,X+.4,0,H+1.3,'#eceae4');wall(B,-X-.4,-L,-X,-L+24,H+1.3,'#eceae4');wall(B,-X-.4,-10,-X,0,H+1.3,'#eceae4');g.bx(-X-.2,0,-41,.4,.7,62,'#eceae4');g.box(-X-.2,H+.35,-41,.4,2,62,'#eceae4');g.box(0,H+.65,.36,2*X,1.4,.1,'#eceae4');B.hit(-X-.2,-41,.2,31);
  for(let i=0;i<3;i++)outlook(B,-72+i*20.67,-51.33+i*20.67,.7,H-.6,-X-.24,PI/2,11+i);
  // a wave of slats for a ceiling, lit from above
  B.ceil(-X,-L,X,0,H+1.2,'#d9e2e6');for(let z=-.8;z>-L;z-=1.2){const y=H+.35+Math.sin(z*.21)*.32;g.box(0,y,z,2*X,.34,.09,'#f6f2e6')}for(const s of[-1,1])g.box(s*(X-.5),H+.9,-L/2,.3,.1,L,'#fff3da',{glow:2});
  for(let z=-5;z>-L;z-=8)for(const x of[-5,5])B.light(x,H-.4,z,34,'#fff3e0');
  // moving walks, one each way, in two stretches
  for(const[a,b]of[[-14,-42],[-52,-80]]){B.escalator(-1.3,a,b,0,0,1,1.5);B.escalator(1.3,a,b,0,0,0,1.5);B.sign('KEEP RIGHT. PLEASE.',0,2.75,a+.9,0,3.4,.42,{bg:'#ffd23f',ink:'#15181b',glow:.9});for(const s of[-2.3,2.3]){g.bx(s,0,a+.85,.08,3,.08,STEEL);B.hit(s,a+.85,.05,.05)}g.box(0,3,a+.85,4.7,.08,.08,STEEL)}
  // the art along the wall: our own, by nobody real
  const ART=[['“Delay No. 4”','Blue, then more blue. The artist was at Gate D9 for eleven hours.'],['“Broad and Snyder, Raining”','You can tell it’s Snyder because of the double parking.'],['“Portrait of a Man Who Was Told Row 12”','He’s in Row 31.'],['“Water Ice, 4 p.m.”','It’s smaller than when they started painting it.'],['“Two Gulls”','There’s one gull. The plate says that’s the point.'],['“I-95, Northbound, Mostly”','The cars were added later. They hadn’t moved.'],['“Lost and Found”','A glove, painted so well that three people have claimed it.'],['“Home”','It’s a rowhouse with the porch light on. You look at it longer than the others.']];
  ART.forEach(([t,s],i)=>{const z=-15-i*9.4;B.pic(X-.08,2.35,z,-PI/2,3,2.1,paint85(i+3),{px:384,glow:.35});g.box(X-.55,4.7,z,.16,.16,1.6,DARK);g.box(X-.55,4.6,z,.1,.03,1.5,'#fff3da',{glow:2});B.light(X-1.2,4.1,z,20,'#ffe9c8');B.sign(t,X-.03,1,z,-PI/2,2,.24,{bg:'#f6f4ec',ink:'#22262b',glow:.3});B.use(X-1.5,z,1.7,'Look at '+t,()=>{UI.toast(t,s,3.8);(I.st.art??=new Set()).add(i);if(I.st.art.size===8){I.st.art.add(9);Snd.play('good');UI.toast('The whole wall','Eight pictures. Nobody has ever missed a flight more thoroughly.',4)}})});
  for(const z of[-19.7,-38.5,-57.3,-76]){const b=B.tex('wood');b.bx(6.9,0,z,.5,.42,2.6,'#b9aa9a');B.hit(6.9,z,.25,1.3,0,{low:1,y1:.6})}
  // rocking chairs by the windows
  for(let i=0;i<9;i++){const z=-16-i*6.6,x=-7.3;if(i===4)continue;const c=B.tex('wood'),k='#f2efe6';for(const s of[-.27,.27]){c.box(x,.09,z+s,1,.06,.06,k);for(const q of[-.25,.25])c.box(x+q,.3,z+s,.05,.42,.05,k);c.box(x+.02,.68,z+s,.6,.05,.08,k)}c.box(x,.46,z,.56,.05,.6,k);for(let q=0;q<5;q++)c.box(x+.33,.85,z-.22+q*.11,.04,.8,.06,k,{rz:-.16});B.hit(x,z,.45,.35,0,{low:1})}
  B.use(-5.9,-29,2,'Sit in a rocking chair',()=>{Game.heal?.(15);UI.toast('Rocking',pick(['A plane leaves. You don’t. It’s fine.','You’re not waiting for anything. It’s the first time all year.']),3.4)});
  // middle: a bar of departures and a counter
  live(B,0,3.9,-47,0,6,2.6,1024,flights(TOWN.d,'C'),7);live(B,0,3.9,-47.3,PI,6,2.6,1024,flights(TOWN.d,'D'),7);for(const s of[-2.6,2.6])g.rod(V3(s,5.2,-47.15),V3(s,H+1,-47.15),.04,STEEL);
  B.sign('← C GATES',-5.9,3.7,-46,0,2.8,.5,{bg:BLUE,glow:.9});B.sign('D GATES →',5.9,3.7,-46,0,2.8,.5,{bg:BLUE,glow:.9});
  counter(B,-5,-L+14,PI/2,'HOAGIES','#2f5d46','What’re you getting?',[['Turkey',12,40,'On a seeded roll. They asked. You said yes.'],['Italian',13,45,'With everything. It weighs what a bag weighs.'],['Iced tea',4,15,'Lemon. In the carton, like school.']],{w:5});for(const[x,z]of[[-1,-87],[2.6,-85.4],[2.4,-90]])table(B,x,z);
  wall(B,-X,-L-.4,X,-L,H+1.2,'#dfe3e2');transit(B,'C & D','Terminals C & D',0,0,-L+.3,0,sigs(B));toTrain(B,'C & D',5.8,-L+1.4);g.box(5.8,1.5,-L+.08,3,3,.08,'#24455c');g.box(5.8,1.4,-L+.14,2.6,2.7,.03,DAY,{glow:.7});B.sign('TRAIN PLATFORM',5.8,3.3,-L+.16,0,3,.44,{bg:'#1f3f8f',glow:1});
  planter(B,-6.6,-11.4,0,.9);planter(B,6.6,-11,0,.9);bin(B,-7.6,-5);seats(B,6.8,-6,-PI/2,5);bags(B,[[5.6,-4.6],[-6.4,-22],[-6.2,-48.4],[4,-83.4]]);
  talk(B,4.6,-9.4,-2.4,{shirt:'#5b2a6d'},'Gallery guard',['You can touch the wall. You can’t touch what’s on the wall. People get that backwards.','The airport has had an art program for decades. I’ve had this chair for most of it.','The train’s at the far end. Take the moving walk. Or don’t, and win.']);
  talk(B,-5.6,-50,.9,{x:['pack']},'Traveler',['I walked next to the moving walk and beat a guy. He knows. We both know.','I’m connecting from C to D. I’ve been connecting since breakfast.','My gate’s changed twice. I think it’s following me.']);
  B.plaque('cd',3.8,-44.6,0,'Between the terminals','C and D were two of the four unit terminals finished in 1977. A walkway past security now ties them together, with art along it. Trains have stopped underneath since SEPTA opened the Airport Line in 1985.');
  const r=[[-1.3,-12.4],[-1.3,-43.6],[-1.3,-50.4],[-1.3,-81.6],[-2.4,-83.4,3],[1.3,-81.8],[1.3,-50.4],[1.3,-43.8],[1.3,-12.2],[3.6,-8,4],[-3.6,-8,2]];for(const k of[0,2,5,7])B.walker(r,{from:k,x:['pack']});B.walker([[-4.6,-12],[-4.6,-44,2],[-4.6,-79,4],[-4.6,-47,2]]);B.walker([[5.2,-80],[5.2,-50,4],[5.2,-13,3],[5.2,-32,5]]);B.crowd([[5.6,-24.4,PI/2],[6,-62,PI/2],[-5.8,-19.4,-PI/2]])
 }

 /* ================= Terminals E & F: the checkpoint ================= */
 function EF(B){
  const g=B.g,I=B.I,X=36,L=44,H=8.6;
  B.tex('terrazzo').box(0,-.1,-L/2,2*X,.2,L,'#cdd3d2');I.fl.push({x0:-X,x1:X,z0:-L,z1:0,y:0});
  front(B,-X,X,H,[[0,['Out to the departures road','TERMINAL E']],[-23,['Out to the departures road','TERMINAL F'],1]],{sky:'#b9dccb',frame:'#e8ecec'});wall(B,-X-.4,-L,-X,0,H+2,'#c9d2cf');wall(B,X,-L,X+.4,0,H+2,'#c9d2cf');wall(B,-X,-L-.4,X,-L,H+2,'#c9d2cf');
  // sawtooth roof: white slopes, glass faces north
  for(let i=0;i<6;i++){const z=-i*L/6,d=L/6;g.box(0,H+1,z-d/2,2*X,.14,Math.hypot(d,2)+.05,'#d6dbd8',{rx:Math.atan2(2,d)});g.box(0,H+1,z-d,2*X,2,.08,'#bcdcec',{glow:.5});for(let x=-X;x<=X;x+=6)g.box(x,H+1,z-d+.06,.1,2,.1,STEEL);g.box(0,H-.05,z-d,2*X,.34,.34,'#dfe4e4')}
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)B.light(-29+i*14.5,H-1,-5-j*8.6,64,'#f6f9ff');
  for(const x of[-27,-9,9,27])for(const z of[-7.33,-29.33]){g.cyl(x,0,z,.28,H,'#f2f4f3',{hi:1});B.hit(x,z,.28,.28);for(const s of[-1,1])for(const t of[-1,1])g.rod(V3(x,H-2,z),V3(x+s*2,H-.1,z+t*2),.07,'#f2f4f3')}
  live(B,13.5,4.6,-9.2,0,6.6,2.9,1024,flights(TOWN.d,'E'),7,1);live(B,-13.5,4.6,-9.2,0,6.6,2.9,1024,flights(TOWN.r,'F'),7,1);for(const x of[13.5,-13.5])for(const s of[-2.8,2.8])g.rod(V3(x+s,6.1,-9.27),V3(x+s,H,-9.27),.04,STEEL);
  // fourteen lanes
  const line=-20;let n=0;const beep=i=>{const armed=GUNS.includes(Game.arms()[Game.wpn]);n++;Snd.tone(armed?620:1240,armed?.5:.12,{v:.08,type:'square'});if(n===1||n%3===0)UI.toast(armed?'Beep':'Ding',armed?pick(['He looks at what you’re carrying. He looks at the line. He waves you on.','“Is that a cannon?” It’s a cannon. “Put it in the gray bin.”']):pick(['Clear. You feel strangely proud.','Lane '+(i+1)+'. They’re all the same lane.','Nobody checked anything. You took your belt off anyway.']),3)};
  for(let i=0;i<14;i++)lane(B,-31.5+i*4.75,line,i,beep);g.box(0,4.2,line-.2,70,.9,.24,BLUE);B.sign('SECURITY · LANES 1 – 7',-16,4.2,line-.05,0,13,.66,{bg:BLUE,glow:1});B.sign('SECURITY · LANES 8 – 14',16,4.2,line-.05,0,13,.66,{bg:BLUE,glow:1});for(const x of[-35,-18,0,18,35]){g.bx(x,0,line-.9,.2,4.7,.2,STEEL);B.hit(x,line-.9,.12,.12)}
  ropes(B,-20,-8,-16,-13);ropes(B,8,20,-16,-13);
  for(const i of[1,4,8,11])B.npc(-31.5+i*4.75+1.5,line-1.6,0,{...GUARD,seed:i,ghost:1});
  talk(B,-1.5,-16.8,0,GUARD,'Checkpoint officer',['Fourteen lanes. Three are open. Don’t look at me.','Walk through any arch you like. It’s slow today.','Water? You can finish it here. I’ll watch. It’s policy.']);
  // past it: the food hall
  const Z=-L+3;counter(B,-29,Z,0,'CHEESESTEAKS','#8d1f22','Wit or witout. It’s an airport, but still.',[['Cheesesteak',14,50,'Better than it has any right to be at an airport.'],['Fries',6,25,'In a cup holder shape.']],{w:6});counter(B,-20.5,Z,0,'PRETZELS','#8a5a1a','Hot ones in two minutes.',[['Pretzel rivets',7,30,'A cup of them. They’re gone before the gate.'],['Plain pretzel',4,25,'Correct.']],{w:6});counter(B,-12,Z,0,'TACOS','#c8641a','Two or three?',[['Two tacos',9,35,'Messy. You have a layover’s worth of napkins.'],['Three tacos',12,45,'The right answer.']],{w:6});
  for(const[x,z]of[[-31,-36],[-27,-34.4],[-23,-36.2],[-19,-34.4],[-15,-36],[-29,-31.6],[-21,-31],[-13,-31.6]])table(B,x,z,0,4);
  outlook(B,-7,X-1,.8,6.6,-L+.06,0,8);for(const x of[12,18,24,30])for(const z of[-39.4,-35.6])seats(B,x,z,z<-37?PI:0,6,0,'#2f5d6a');planter(B,7,-33,0,1,3.6);
  transit(B,'E & F','Terminals E & F',-2.2,0,-34,0,sigs(B));toTrain(B,'E & F',X-1.4,-26);g.box(X-.05,1.5,-26,.1,3,3.4,'#24455c');g.box(X-.12,1.4,-26,.04,2.7,3,DAY,{glow:.7});B.sign('TRAIN PLATFORM',X-.16,3.4,-26,-PI/2,3.4,.5,{bg:'#1f3f8f',glow:1});
  // the quiet room
  g.bx(28.5,0,-10,.16,3,6,'#3b5a52');g.bx(32.2,0,-13,7.5,3,.16,'#3b5a52');B.hit(28.5,-10,.08,3);B.hit(32.2,-13,3.75,.08);B.sign('QUIET ROOM',28.39,2.4,-10,-PI/2,2.6,.44,{bg:'#3b5a52',glow:.6});seats(B,32.2,-12.3,0,5,0,'#6a5a7a');B.use(32,-10.6,1.9,'Sit down for a minute',()=>{Game.heal?.(20);UI.toast('Quiet','A man is whispering into his phone that he’s in the quiet room.',3.4)});
  talk(B,4.6,-5,-.5,{shirt:'#2f5d46'},'Gate agent, off shift',['F is the small planes. Scranton. Erie. You can wave at people you know.','The train’s past security on the right. Last stop for it is here, so it’ll wait. A little.','If they say it’s on time, sit down. If they say it’s delayed, run.']);
  B.plaque('ef',-4,-4,0,'Terminals D, E and F','Terminal F opened in June 2001 for regional flights, with 38 gates. In 2008 a new building joined D and E, with one checkpoint of fourteen lanes for both.');
  bin(B,-27,-25);bin(B,9,-41);bags(B,[[13,-37.6],[19,-37.4],[-17,-12],[-9,-5],[25,-7]]);B.crowd([[-16,-14.5],[-12,-14.4],[12,-14.5],[15.6,-14.6],[10,-7.6],[-27.8,-36.9],[21,-37.5]]);
  const p=[[-7.27,-12],[-7.27,-25],[-4.5,-28,2],[2,-29,4],[2.23,-25],[2.23,-12],[3,-8.5,3],[-6,-8.5]];for(const k of[0,2,5])B.walker(p,{from:k,x:['pack']});for(const k of[0,2])B.walker([[-10,-27.4],[30,-28,4],[30,-33],[10.8,-33,3],[10.4,-29]],{from:k,x:['pack']});B.walker([[-32,-4.5],[26,-4.2,3],[26,-6.4],[-32,-6.2,2]],{x:['pack']})
 }

 /* ================= King of Prussia ================= */
 const fast=n=>()=>{Game.buff.speed=Math.max(Game.buff.speed||0,n)};
 const SHOPS=[ // name, colour, fittings, [lead, goods] or a line
  ['SNEAKERS','#1a1a1c','boxes',['Two walls of them.',[['Runners',60,0,'Quick feet for ten minutes.',()=>{fast(600)();UI.toast('New shoes','You’re faster. It’s mostly confidence.',3)}],['Laces',6,0,'White. For eleven minutes.']]]],
  ['CANDLES','#7a5a8a','jars','You smelled eleven things. You left with none.'],
  ['TOYS','#c8202a','toys',['Everything beeps.',[['A little trolley',18,15,'Green and cream. It goes under the couch by itself.'],['Stress pretzel',9,20,'Squeeze it. Better.']]]],
  ['WATCHES','#24324a','cases','They cost what your car costs. They tell the same time it does.'],
  ['FURNITURE','#5a3a24','sofa',1],
  ['SUNGLASSES','#c08a1a','jars','You tried on nine pairs. In every one you were a cop.'],
  ['PRETZELS','#8a5a1a','food',['They hand you a sample before you’ve said a word.',[['Cinnamon sticks',7,35,'With the frosting.'],['Pretzel dog',8,40,'A hot dog in a sleeping bag.']]]],
  ['T-SHIRTS','#004c54','rails',['Officially licensed. Mostly.',[['Something green',28,10,'You’ll get nods all day.'],['Something from 1983',34,10,'Vintage, printed Tuesday.']]]],
  ['PHONES','#24508a','cases','Eleven people in matching shirts asked if you’d been helped. You have now been helped.'],
  ['SHOES','#7a2a4a','boxes','He measured your foot. You’ve been wrong about your foot.'],
  ['LOTIONS','#4a8a6a','jars','Your left hand smells like a beach. Your right hand smells like a different beach.'],
  ['BOOKS','#5a4632','books',['You can sit on the floor. Everybody does.',[['A paperback about trains',12,20,'It’s about a man, really.']]]],
  ['VIDEO GAMES','#5a2a8a','games',2],
  ['JEWELRY','#1f3a3a','cases','Just looking, you said. The guard is also just looking.'],
  ['SOAP','#c05a7a','jars','It looks like cake. There’s a sign that says it isn’t cake.'],
  ['HATS','#2f5d46','jars',['They steam them for you.',[['A knit one with a ball on top',22,15,'Warm to twelve degrees.']]]],
  ['COOKIES','#a5562f','food',['Still warm. They’re always still warm.',[['Chocolate chip',4,25,'The size of a hubcap.'],['A whole box',18,70,'You said it was for the office.']]]],
  ['RECORDS','#22262b','books','You flipped through the whole jazz section. You don’t own a record player.'],
  ['LUGGAGE','#3a4a5a','boxes','Four wheels that turn every way. Like a shopping cart, but on purpose.'],
  ['KITCHENWARE','#b8312f','toys','A pan that nothing sticks to, including your money.'],
  ['PERFUME','#8a6a9a','jars','Somebody sprayed you. It was two stores ago and it’s still happening.'],
  ['JEANS','#24406a','rails','They come torn. You have torn ones at home. Those were cheaper.'],
  ['TEA','#3f6a3a','jars',['Try this one. Now try this one.',[['Iced tea, large',6,25,'Peach. Unsweet. Nobody believes you.']]]],
  ['CARDS & GIFTS','#c8641a','books','There’s a card for “sorry about your parking.”'],
  ['EYEGLASSES','#2c5a6a','cases','One or two. Two or three. You guessed.'],
  ['SPORTS','#8a1f2a','rails','A treadmill facing a wall. It costs nine hundred dollars more than the wall.'],
  ['PETS','#4a7a8a','toys',['No animals. Just their things.',[['A squeaky hoagie',11,10,'For a dog. You don’t have a dog. It’s already squeaking.']]]],
  ['COATS','#5b2a3a','rails','Seventy percent off. It’s January. They know what they’re doing.'],
  ['MATTRESSES','#4a5a8a','sofa',3],
  ['HAIRCUTS','#1b1e20','chairs','“Just a trim,” you said, and then you both looked at the mirror for a while.'],
  ['BABY CLOTHES','#d08a9a','rails','Shoes for somebody who can’t walk. Forty dollars.'],
  ['CAMERAS','#3a3a3a','cases','You asked which one is best. He said the one in your pocket, and sighed.']
 ];
 const TINT=['#c8202a','#24508a','#d9ab22','#2f8f5a','#e8e4da','#5b2a6d','#e2570a','#3a3f45'];
 /* the inside of one shop: 8 m deep behind x = 9, z across. e: -1 left, 1 right */
 function shop(B,[name,c,kind,what],i,e,zc,y){
  const g=B.g,I=B.I,X=u=>e*(9+u),w=12.2,box=(u,h,v,du,dh,dv,col,o)=>g.box(X(u),y+h,zc+v,du,dh,dv,col,o),solid=(u,v,a,b,h=1.1)=>B.hit(X(u),zc+v,a,b,0,{low:h<1.5?1:0,y0:y,y1:y+h}),T=k=>TINT[(i*5+k)%8],ry=-e*PI/2,pale=['#f1eee6','#ece7dc','#e7ebec','#f3efe8'][i%4];
  B.tex(['wood','tile','carpet','herringbone'][i%4]).box(X(4),y+.012,zc,8,.024,w,['#c9bfb2','#d8d6d0','#8a8f98','#a07850'][i%4]);
  // back wall, side walls, ceiling, front
  box(7.95,2.1,0,.1,4.2,w,c);box(4,4.25,0,8,.1,w,pale);for(const s of[-1,1]){box(4,2.1,s*(w/2+.1),8,4.2,.2,pale)}
  box(.1,4.2,0,.3,1.1,w+.8,c);B.sign(name,X(-.08),y+4.2,zc,ry,Math.min(8,name.length*.62+1.4),.74,{bg:c,glow:1});for(const s of[-1,1]){(B.glass??=[]).push([X(.05),y+1.85,zc+s*4.1]);box(.05,.14,s*4.1,.14,.28,4,DARK);box(.05,3.6,s*4.1,.14,.14,4,DARK);for(const q of[2.1,6.05])box(.05,1.85,s*q,.14,3.7,.14,DARK);solid(.05,s*4.1,.08,2,4)}
  for(const s of[-1,1])solid(4,s*(w/2+.1),4,.12,4);solid(8,0,.15,w/2,4);
  for(const v of[-3.6,0,3.6]){box(4,4.18,v,5,.05,.24,'#fff6e4',{glow:2});B.light(X(4),y+3.5,zc+v,15,'#fff0dc')}
  // the window
  for(const s of[-1,1])for(const q of[3,5]){const v=s*q;if(kind==='rails'||kind==='boxes'&&q===3)B.m('i_mannequin',X(.95),y,zc+v,ry,1,T(q+s),0);else{box(.9,.3,v,.7,.6,.9,'#f6f4ec');for(let k=0;k<3;k++)box(.9,.68+k*.13,v-.2+k*.16,.24,.26,.2,T(k+q))}solid(.9,v,.36,.46)}
  // the counter
  B.tex('wood').box(X(6.4),y+.52,zc+3.6,.75,1.04,3.2,'#8d8075');box(6.4,1.07,3.6,.9,.06,3.4,'#ece8de');box(6.4,1.28,2.9,.36,.36,.36,DARK);solid(6.4,3.6,.42,1.65);
  const put=(u,v)=>[u,v];
  if(kind==='boxes'||kind==='books'||kind==='jars'||kind==='games'){ // shelves on the back and one side
   for(const [u,v,du,dv] of[[7.55,-2.4,.6,6.6],[3.9,-5.85,5.4,.5]]){const along=dv>du,n=Math.round((along?dv:du)/(kind==='books'?.34:.52));for(let r=0;r<4;r++){const h=.35+r*.62;box(u,h,v,du,.05,dv,'#b99a72');for(let k=0;k<n;k++){const q=(k+.5)/n-.5,a=hash2(i*31+k,r*7+(along?1:0)),H=kind==='books'?.36+.1*a:kind==='jars'?.2+.14*a:.28;if(a<.08)continue;box(u+(along?0:q*du),h+.03+H/2,v+(along?q*dv:0),along?.34:du/n*.82,H,along?dv/n*.82:.34,kind==='boxes'?(k%3?'#d9cdb4':T(r)):T(k+r*3))}}box(u,1.4,v,along?.05:du,2.8,along?dv:.05,'#8a6f50');solid(u,v,du/2,dv/2,2.6)}
   box(3.6,.42,-.4,1.5,.84,2.2,'#f2efe6');for(let k=0;k<6;k++)box(3.3+(k%2)*.6,.98,-1.1+(k>>1)*.7,.34,.26,.3,T(k+2));solid(3.6,-.4,.75,1.1)
  }
  if(kind==='games'){for(const v of[-3,-1.2]){/* demo units */box(2.2,.55,v,.5,1.1,.7,DARK);box(2.2,1.45,v,.1,.7,1,'#15181b');box(2.13,1.45,v,.02,.6,.9,'#9a5aff',{glow:1});box(2.27,1.45,v,.02,.6,.9,'#9a5aff',{glow:1});solid(2.2,v,.25,.4)}}
  if(kind==='rails')for(const[u,v]of[[2.9,-3.9],[5.1,-3.9],[2.9,-.9],[5.1,-.9]]){for(const s of[-.75,.75]){box(u,.65,v+s,.5,.05,.05,STEEL);box(u,.65,v+s,.05,1.3,.05,STEEL)}box(u,1.32,v,.05,.05,1.6,STEEL);for(let k=0;k<11;k++)box(u,.95,v-.68+k*.136,.44,.66,.07,T((k>>1)+(u|0)));solid(u,v,.26,.8)}
  if(kind==='cases')for(const[u,v,a,b]of[[3.3,-3.4,.6,3.6],[3.3,1.2,.6,2.6],[6.3,-2.6,.6,5]]){B.tex('wood').box(X(u),y+.42,zc+v,a,.84,b,'#5a524c');box(u,1,v,a,.32,b,'#d7e8ee',{glow:.2});for(let k=0;k<b/.4;k++)box(u,.9,v-b/2+.25+k*.4,.14,.07,.14,k%3?'#e8cf7a':'#dfe5ea',{glow:.5});solid(u,v,a/2+.05,b/2+.05)}
  if(kind==='toys'){for(const[u,v]of[[3,-3.8],[5.4,-3.8],[3.4,-.2]]){box(u,.35,v,1.4,.7,1.4,'#f6f4ec');for(let k=0;k<4;k++)box(u,.9+k*.34,v,1.1-k*.26,.34,1.1-k*.26,T(k));g.sph(X(u),y+2.3,zc+v,.16,T(5));solid(u,v,.72,.72,2)}for(let r=0;r<4;r++)for(let k=0;k<8;k++)if(hash2(k+i,r)>.15)box(7.6,.5+r*.62,-5.4+k*.8,.36,.38,.5,T(k*3+r))}
  if(kind==='sofa'){for(const[u,v,l]of[[3,-3.6,2.2],[5.6,-3.6,2.2],[3.2,.2,1.5]]){box(u,.25,v,.95,.3,l,T(1));box(u,.47,v,.9,.2,l-.3,name==='MATTRESSES'?'#f6f4ec':T(1));if(name==='MATTRESSES')box(u,.62,v-l/2+.3,.6,.14,.4,'#fff');else{box(u+.4,.6,v,.2,.6,l,T(1));for(const s of[-1,1])box(u,.5,v+s*l/2,.95,.4,.16,T(1))}solid(u,v,.5,l/2+.1)}box(4.3,.2,-3.6,.5,.4,.9,'#a89a8c');solid(4.3,-3.6,.25,.45);box(7.4,.9,-3,.1,1.8,.1,DARK);g.cone(X(7.4),y+1.7,zc-3,.3,.35,'#f2e2b8',{glow:.8})}
  if(kind==='food'){box(3.3,.55,0,.8,1.1,7.4,c);box(3.3,1.32,0,.5,.44,7.2,'#d7e8ee',{glow:.15});box(3.3,1.13,0,.95,.05,7.5,'#eceae4');for(let k=0;k<16;k++)g.cyl(X(3.3),y+1.16,zc-3.4+k*.45,.15,.09,k%2?'#b5652f':'#d9a441');solid(3.3,0,.5,3.75);for(let k=0;k<3;k++)box(7.5,1,-4+k*2,.8,2,1.5,STEEL)}
  if(kind==='chairs')for(const v of[-4,-2,0]){box(7.85,1.6,v,.04,1.3,1.1,'#cfe2ea',{glow:.25});box(7.6,.85,v,.4,.06,1.3,'#e8e4da');g.cyl(X(6),y,zc+v,.3,.05,STEEL);g.cyl(X(6),y,zc+v,.06,.5,STEEL);box(6,.55,v,.6,.14,.56,'#7a2230');box(5.72,.95,v,.12,.75,.54,'#7a2230');solid(6,v,.35,.3)}
  const[cu,cv]=kind==='food'?[4.6,0]:[7.2,3.6],say=name[0]+name.slice(1).toLowerCase();B.npc(X(cu),zc+cv,ry,{y,ghost:1,seed:i*13,shirt:i%3?c:undefined});
  const f=what===1?()=>I.shopFor():what===2?()=>I.play('pinball','The demo unit',st=>{if(st)UI.toast('A crowd formed','Of children. They were not impressed.',3)}):what===3?()=>{Game.heal(25);UI.toast('You lay down','Just to try it. It’s forty minutes later. Nobody woke you.',3.4)}:Array.isArray(what)?()=>I.menu(say,...what):()=>UI.toast(say,what,3.4);
  const[uu,uv]=kind==='food'?[1.9,0]:[5,3.6];B.use(X(uu),zc+uv,1.9,say,f,{y})
 }
 function mall(B){
  const g=B.g,I=B.I,L=124,U=5.4,H=11.6,P=13,N=8,w='#efece4',zs=k=>-10.6-k*P,END=-10.6-(N-1)*P-P/2;
  const st=B.tex('marble');st.box(0,-.1,-L/2,18,.2,L,'#e6e0d4');I.fl.push({x0:-17.4,x1:17.4,z0:-L,z1:0,y:0});g.box(0,-.14,-L/2,35,.2,L,'#cfc8ba');for(let z=-6;z>-L;z-=6.5){B.tex('marble').box(0,.006,z,9,.012,.8,'#a98d6a')}for(const s of[-1,1])B.tex('marble').box(s*4.9,.007,-L/2,.7,.014,L,'#8a6f58');
  front(B,-9,9,H,[[0,['Out to the parking lot','GREEN LOT · PROBABLY']],[-6,['Out to the other lot','RED LOT'],1]]);
  for(const s of[-1,1]){wall(B,s<0?-17.8:9,-3.9,s<0?-9:17.8,-.0,H,w);wall(B,s<0?-17.8:17.4,-L,s<0?-17.4:17.8,-3.9,H,w)}wall(B,-17.8,-L-.4,17.8,-L,H,w);
  // upstairs
  const up=B.tex('marble');const slab=(a,b,c,d)=>{I.fl.push({x0:a,x1:c,z0:b,z1:d,y:U});up.box((a+c)/2,U-.02,(b+d)/2,c-a,.04,d-b,'#e9e4da');g.box((a+c)/2,U-.27,(b+d)/2,c-a,.46,d-b,'#f4f1ea')};
  const V=5,MID=[[-43,-48.5],[-86,-91.5]];slab(-17.4,END,-V,0);slab(V,END,17.4,0);slab(-V,-5,V,0);for(const[a,b]of MID)slab(-V,b,V,a);slab(-17.4,-L,17.4,END);
  const R=(a,b,c,d)=>B.rail(a,b,c,d,U,'#8a6f58','#b9d0d8');const cuts=[-5,...MID.flat(),END];for(let i=0;i<cuts.length;i+=2)for(const s of[-1,1])R(s*V,cuts[i],s*V,cuts[i+1]);R(-V,-5,V,-5);R(-V,END,V,END);
  for(const[a,b]of MID){R(-V,a,-2.1,a);R(2.1,a,V,a);R(-V,b,V,b)}
  for(const[a]of MID){B.escalator(-1.15,a+11.2,a-.1,0,U,1);B.escalator(1.15,a+11.2,a-.1,0,U,0);B.sign('UP',-1.15,2.7,a+11.6,0,.9,.34,{bg:'#2f8f5a',glow:1});B.sign('DOWN',1.15,2.7,a+11.6,0,.9,.34,{bg:'#b8312f',glow:1});for(const s of[-2.05,2.05]){g.bx(s,0,a+11.55,.08,2.95,.08,STEEL);B.hit(s,a+11.55,.05,.05)}g.box(0,2.95,a+11.55,4.2,.08,.08,STEEL);B.sign('FOOD COURT ↑',0,U-.27,a+.06,0,3.6,.42,{bg:BLUE,glow:1})}
  // the roof: a glass vault down the middle, white ceilings at the sides
  for(const s of[-1,1]){g.box(s*13,H+.06,-L/2,9.6,.14,L,w);g.box(s*8.1,H-.35,-L/2,.3,.9,L,w)}for(let k=0;k<6;k++){const a=PI*(k/6),b=PI*((k+1)/6),r=8.2,x0=-Math.cos(a)*r,x1=-Math.cos(b)*r,y0=H+Math.sin(a)*3.4,y1=H+Math.sin(b)*3.4;g.box((x0+x1)/2,(y0+y1)/2,-L/2,Math.hypot(x1-x0,y1-y0),.06,L,'#8fbfdc',{rz:Math.atan2(y1-y0,x1-x0),glow:.45});for(let z=-1;z>=-L;z-=4.1)g.box((x0+x1)/2,(y0+y1)/2-.08,z,Math.hypot(x1-x0,y1-y0)+.1,.14,.16,'#ffffff',{rz:Math.atan2(y1-y0,x1-x0)})}g.box(0,H+1.7,-L,16.4,3.5,.1,'#8fbfdc',{glow:.45});g.box(0,H+1.7,0,16.4,3.5,.1,'#8fbfdc',{glow:.45});
  for(let z=-4;z>-L;z-=8){B.light(0,H-.6,z,70,'#f4f9ff');for(const s of[-1,1]){B.light(s*7.2,U-.8,z,22,'#fff2dc');g.cyl(s*7.2,U-.53,z,.16,.05,'#fff6e4',{glow:2})}}
  for(let k=0;k<2*N;k++)for(const s of[-1,1]){const kk=k%N,y=k<N?0:U,i=(k<N?0:16)+kk*2+(s>0?1:0);if(SHOPS[i])shop(B,SHOPS[i],i,s,zs(kk),y)}
  {const q=new T3.InstancedMesh(new T3.BoxGeometry(.04,3.5,3.9),new T3.MeshStandardMaterial({color:'#dff0f6',roughness:.08,transparent:true,opacity:.16,depthWrite:false}),B.glass.length),M=new T3.Matrix4();B.glass.forEach((a,i)=>q.setMatrixAt(i,M.makeTranslation(...a)));q.userData.live=1;q.frustumCulled=false;B.G.add(q)}
  // piers between the shops, the strip over the fronts
  for(const s of[-1,1]){for(let k=0;k<=N;k++){const z=-4.1-k*P;B.tex('marble').box(s*9,H/2,z,.5,H,.7,'#d8cdbb');for(const y of[0,U])B.hit(s*9,z,.25,.38,0,{y0:y,y1:y+4})}g.box(s*9.1,U-.3,-L/2,.3,.9,L,'#f4f1ea');g.box(s*9.1,H-.4,(END-3.9)/2,.3,1.5,-END-3.9,'#f4f1ea')}
  // the court in the middle: a fountain under banners
  const F=-67;for(const[r,h,c]of[[4,.5,'#d8cdbb'],[3.7,.52,'#8fc4d6'],[1.5,1,'#d8cdbb'],[1.3,1.02,'#8fc4d6'],[.4,2,'#d8cdbb']])g.cyl(0,0,F,r,h,c,{hi:1,glow:c==='#8fc4d6'?.25:0});for(const[a,b,c]of[[4,1.7,0],[1.7,4,0],[3,3,PI/4]])B.hit(0,F,a,b,c,{low:1,y1:1});
  I.tick.push(()=>{if(Math.random()<.35&&Math.hypot(Game.P.x-IX,Game.P.z-F)<26&&typeof FX8!=='undefined')FX8.emit?.(2,V3(IX,IY+2.3,F),{c:'#cfeaff',sp:1.6,life:1,s:.05,g:6,up:1})});
  B.use(0,F+5.2,2.2,'Throw a penny in',()=>{Snd.play('coin');UI.toast(pick(['Plink','Plonk']),pick(['You wished for a parking spot.','You wished the fountain was still the old fountain.','There’s a wedding ring in there. It’s none of your business.']),2.6)});
  for(let i=0;i<9;i++){const a=i*TAU/9,x=Math.cos(a)*2.9,z=F+Math.sin(a)*2.9,h=7+Math.sin(i*2.1)*1.2;g.box(x,h,z,.9,1.9,.04,TINT[i%7],{ry:a+PI/2,glow:.15});g.rod(V3(x,h+.95,z),V3(x,H+2,z),.015,STEEL)}
  for(const[x,z]of[[-3,-10],[3,-10],[-3,-58],[3,-58],[-3,-76.5],[3,-76.5]])planter(B,x,z,0,1.1,1.6);for(const z of[-15.5,-20,-53,-80.4,-98])for(const s of[-1,1]){B.tex('wood').bx(s*3,0,z,.6,.45,2.2,'#b9aa9a');B.hit(s*3,z,.3,1.1,0,{low:1,y1:.6})}
  // kiosks
  const kiosk=(x,z,n,c,t,f)=>{B.tex('wood').bx(x,0,z,2.4,1.05,1.5,c);g.bx(x,1.05,z,2.5,.05,1.6,'#eceae4');for(let k=0;k<8;k++)g.bx(x-1+k*.29,1.1,z+.3,.2,.3+.1*(k%2),.12,TINT[k]);for(const s of[-1.15,1.15])g.bx(x+s,1.05,z-.6,.07,1.4,.07,DARK);g.box(x,2.5,z-.6,2.5,.5,.12,c);B.sign(n,x,2.5,z-.52,0,2.3,.4,{bg:c,glow:1});B.hit(x,z,1.25,.8,0,{low:1,y1:1.3});B.npc(x,z-1.15,0,{ghost:1});B.use(x,z+1.7,1.7,t,f)};
  kiosk(0,-24.5,'PHONE CASES','#24508a','Phone cases',()=>UI.toast('He’s got yours','He looked at your phone from thirty feet away and he’s got yours.',2.8));kiosk(0,-102.5,'MASSAGE','#3b5a52','Sit in a massage chair',()=>{if(Ride.pay(2)){Game.heal(10);UI.toast('Two dollars','It found a knot from 2019. It’s not letting go.',3.2)}});
  // directory
  g.bx(-4.1,0,-6.6,1.9,2.2,.2,DARK);B.sign('YOU ARE HERE. PROBABLY.',-4.1,1.85,-6.48,0,1.7,.3,{bg:BLUE,glow:.9});B.pic(-4.1,1.05,-6.49,0,1.7,1.2,(c,a,b)=>{c.fillStyle='#f6f4ec';c.fillRect(0,0,a,b);c.strokeStyle='#8a6f58';c.lineWidth=3;for(let k=0;k<2;k++)for(let i=0;i<8;i++)for(const s of[0,1]){c.fillStyle=TINT[(i+k*3+s)%8]+'66';const x=10+i*(a-60)/8,y=10+k*b*.48+s*b*.26;c.fillRect(x,y,(a-60)/8-2,b*.14);c.strokeRect(x,y,(a-60)/8-2,b*.14)}c.fillStyle='#e2570a';c.fillRect(a-46,10,38,b*.4);c.fillStyle='#b8312f';c.beginPath();c.arc(14,b*.74,6,0,7);c.fill()},{bare:1,glow:.7,px:320});B.hit(-4.1,-6.6,.95,.12);
  B.use(-4.1,-5.2,1.6,'Read the directory',()=>UI.toast('You are here','The food court is the orange one. Upstairs, all the way at the far end.',3.6));
  // the store at the end, downstairs: shut
  g.box(0,2.2,-L+.1,14,4.4,.2,'#3a3f45');for(let k=0;k<22;k++)g.box(0,.2+k*.19,-L+.24,11,.05,.05,'#8b9399');B.sign('COMING SOON',0,4.55,-L+.28,0,6,.7,{bg:'#e8e4da',ink:'#22262b',glow:.7});B.use(0,-L+2,2.2,'Look through the shutter',()=>UI.toast('Coming soon','It has said that since before the sign was printed.',3));
  for(const s of[-1,1]){wall(B,s<0?-17.4:9,END-.2,s<0?-9:17.4,END+.2,U-.5,w);B.hit(s*13,END-5,4.3,.1)}for(const s of[-1,1])wall(B,s<0?-9.4:9,-L,s<0?-9:9.4,END,U-.5,w);
  // the food court
  const Z=-L+3.1;let told=false;const found=()=>{if(s85().inn.kop?.sig)return;setTimeout(()=>I.on&&I.k==='kop'&&I.sig('You found the food court','There are two. You found one. That’s more than most.',130),1200)};
  [['CHEESESTEAKS','#8d1f22',[['Mall cheesesteak',13,45,'It’s fine. It’s warm. It’s FINE.']]],['NOODLES','#c8641a',[['Orange chicken, on a toothpick',0,5,'A sample. You went round three times.'],['The plate',12,50,'Two sides. Both noodles.']]],['SMOOTHIES','#2f8f5a',[['A large',8,30,'It has a name like a cruise ship.']]],['PIZZA','#24508a',[['A slice',5,35,'They reheated it. You watched them decide to.']]],['FRIED DOUGH','#8a5a1a',[['Funnel cake',9,35,'You’re wearing the sugar now.']]]].forEach(([n,c,f],i)=>counter(B,-13.6+i*6.8,Z,0,n,c,'Next!',f,{y:U,w:5.9,then:found}));
  B.sign('FOOD COURT',0,U+4.9,END-.4,0,7,.9,{bg:'#e2570a',glow:1});for(const s of[-3.2,3.2])g.rod(V3(s,U+5.3,END-.45),V3(s,H+2.6,END-.45),.04,STEEL);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++)if((i+j)%5!==4)table(B,-13.8+i*5.5,END-3.2-j*3.1,U,4,['#e8e4da','#e2570a','#2f8f5a'][(i+j)%3]);for(const x of[-16.4,16.4])bin(B,x,END-4,U);for(let i=0;i<4;i++)B.light(-12+i*8,H-1,END-7,44,'#ffe8c8');
  B.plaque('kop',5.6,-7.4,0,'The mall','The first stores opened in the early 1960s around an open-air plaza, and the Court was built across the street in 1981. For years you crossed between them by footbridge. Since August 2016 a 155,000-square-foot connector has made them one building, with about 2.8 million square feet and more than 450 stores.');
  talk(B,5.9,-14,-1.2,{hat:'cap',shirt:'#1b2a44',pants:'#1b2a44'},'Mall security',['No running. No, that’s not running. That’s Delco walking.','The food court’s up the escalator and all the way back. No, the OTHER all the way back.','I’ve been lost in here on the clock. Twice.']);
  talk(B,-6.4,-60,1.1,{x:['pack']},'Mall walker',['Forty laps before the stores open. I’ve never bought anything. I’ve never been happier.','You go up at the escalators in the middle. I take the long way. That’s the sport.']);
  B.crowd([[-6.6,-28],[6.4,-37],[-3.4,-63,PI/2],[5.8,-73,-PI/2],[-6.2,-97]]);B.crowd([[-7,-20],[8.35,-54.5,-PI/2],[-6.6,-79],[3,END-8.6],[-9,END-5.8]],{y:U});
  const E=MID[0][0],ride=[[-1.15,E+12.6],[-1.15,E-1.4],[-3.4,E-2.6,4],[3.4,E-3,3],[1.15,E-1.4],[1.15,E+12.8],[4,E+13.4],[4,-12,3],[-4,-12,4],[-4,E+13.4]];for(const k of[0,2,4,7])B.walker(ride,{from:k,y:k===2||k===4?U:0});for(const s of[-1,1]){B.walker([[s*7,-5],[s*7,-50,4],[s*7,-104],[s*6.2,-72,3]]);B.walker([[s*7.4,-3],[s*7.4,-88,3],[s*6.6,-40,4]],{y:U})}
 }

 /* ---------- where they are ---------- */
 /* Doors outside: where the terminals' doors are (Airport.doors), 1.7 m out; a is the
    way the wall faces. The mall's are two of its real entrances. */
 const D=(x,z,a,o={})=>({x,z,a,...o}),SW='Southwest Philadelphia';
 /* Standing still on an escalator: the steps carry P.z, this carries the feet. */
 const lifts=()=>{const P=Game.P,x=P.x-IX,e=Inn.esc.find(e=>Math.abs(e.x-x)<.8&&P.z>Math.min(e.z0,e.z1)-.3&&P.z<Math.max(e.z0,e.z1)+.3);if(!e||P.y<IY-.5)return;const y=Inn.floor(P.x,P.z,P.y+.5);if(Math.abs(y-P.y)<.62&&P.y-y<.2)P.y=y};
 const LIST={
  phla:{n:'PHL Terminal A – international',hood:SW,hi:'Departures, arrivals, and a train hiding upstairs.',aim:'go upstairs and read the <b>transit board</b>.',sky:1.05,hue:'#f6f8ff',hue2:'#a8a399',shine:1,cell:2,build:A,
   door:D(-7091.6,8517.4,-2.88),doors:[{door:D(-7120.7,8525.3,-2.88),in:[20,-3,0]}]},
  phlb:{n:'PHL Terminal B',hood:SW,hi:'Baggage claim. Yours is the black one.',aim:'read the <b>transit board</b> at the back.',sky:1.35,hue:'#fff1dc',hue2:'#a09484',build:Bt,
   door:D(-6908.5,8405.3,0.28),doors:[{door:D(-6935.4,8413.1,0.28),in:[-22,-3,0]},{door:D(-6882.2,8398,0.26),in:[22,-3,0]}]},
  phlcd:{n:'PHL Terminals C & D',hood:SW,hi:'A long walk with pictures.',aim:'read the <b>transit board</b> at the far end.',sky:1.15,hue:'#f8fafc',hue2:'#aca89c',shine:1,cell:1.8,build:CD,
   door:D(-6659.6,8410.9,1.84)},
  phlef:{n:'PHL Terminals E & F',hood:SW,hi:'Fourteen lanes. Three open.',aim:'get through security and read the <b>transit board</b>.',sky:1.05,hue:'#f4fbf8',hue2:'#9fa8a4',shine:1,cell:2,build:EF,
   door:D(-6513.4,8243.5,-2.09),doors:[{door:D(-6517.6,7953.7,-1.38),in:[-23,-3,0]}]},
  kop:{n:'King of Prussia mall',hood:'King of Prussia',hi:'You parked in Green. Remember that. You won’t.',aim:'find your way <b>upstairs</b> to the food court.',sky:1.2,hue:'#fbfdff',hue2:'#a89f92',shine:1,cell:2.2,build:mall,
   door:D(-19648,-15102.5,-2.62),doors:[{door:D(-19659.3,-14974,0.65),in:[-6,-3,0]}]}
 };
 for(const id in LIST)Indoors.add(id,{...LIST[id],tick:lifts});
 /* A door whose part of the map isn't loaded yet (in at E, out at F): right there, not on the nearest street. */
 SideStories.parts.push({init(){for(const id in LIST)[LIST[id],...LIST[id].doors||[]].forEach(({door:d},n)=>{const q=Quests.by['in-'+id+(n?'-'+n:'')];if(q)Object.assign(q,{exact:true,x:d.x+Math.sin(d.a)*1.8,z:d.z+Math.cos(d.a)*1.8})})}});
 return{LIST,station,platform,now}
})();
