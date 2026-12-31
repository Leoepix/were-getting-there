/* The atlas and geometry share projected coordinates. Pick the closest
   actual street segment, including along long sparse roads near the port. */
function cityPicker(panel,visit,starts){
 const dialog=document.createElement('dialog');dialog.id='phl-atlas';
 dialog.setAttribute('aria-label','City map');
 dialog.innerHTML='<section><header><h2>City map</h2><button type="button">Close <kbd>G</kbd></button></header><form><input aria-label="Search the city" placeholder="Street, station or place" autocomplete="off" spellcheck="false"><button>Go</button></form><output aria-live="polite"></output><div class="lists"><nav id="found" hidden></nav><div><h4>Areas</h4><nav id="regions"></nav><h4>Places</h4><nav id="quick"></nav></div></div></section><figure><canvas id="city-map" tabindex="0" aria-label="Philadelphia street map"></canvas><div id="layers"></div><div id="map-zoom"><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button><button type="button">Me</button><button type="button">All</button></div><figcaption></figcaption></figure>';
 document.body.append(dialog);
 const TIP='Click a street or a station to go there.',info=dialog.querySelector('output'),img=new Image();img.src='map/atlas.png';
 const layers=CityMap.layers;
 const lines=s=>s.lines.map(l=>l==='L'?'El':l).join(', ');
 CityMap.init(dialog.querySelector('#city-map'),img,{
  hover:s=>info.textContent=s?s.name+', '+lines(s):TIP,
  pick(s,x,z){
   if(s?.quest)return info.textContent=Quests.track(s.quest);
   if(!s||s.stop)return select(s?s.x:x,s?s.z:z);
   visit(-1,CityMap.platform(s)).then(()=>dialog.close()).catch(e=>info.textContent=e.message)
  }
 });
 {const [a,b,c,d]=dialog.querySelectorAll('#map-zoom button');a.onclick=()=>CityMap.zoom(1.6);b.onclick=()=>CityMap.zoom(1/1.6);c.onclick=()=>CityMap.me(Math.max(.8,CityMap.view.k));d.onclick=()=>CityMap.whole()}
 dialog.addEventListener('keydown',e=>{if(e.target.tagName!=='INPUT')CityMap.key(e)});
 function control(label,action){
  const b=document.createElement('button');b.textContent=label;b.onclick=action;
  dialog.querySelector('#layers').append(b);return b
 }
 {
  const b=control('Transit',()=>{CityMap.transit=!CityMap.transit;key.hidden=!CityMap.transit;b.setAttribute('aria-pressed',String(CityMap.transit))}),key=document.createElement('div');
  b.setAttribute('aria-pressed','true');b.style.setProperty('--tint','#7fd0ff');key.id='transit-key';
  key.className='u-dots';key.innerHTML=Object.entries(CityMap.NAMES).map(([k,v])=>'<b style="--c:'+CityMap.COLOR[k]+'">'+v+'</b>').join('');dialog.querySelector('figcaption').append(key)
 }
 for(const [id,label,color] of [['cycling','Bike lanes','#54efbc'],['elevated','Road bridges','#ff9459'],['railways','All tracks','#f2aafa'],['uses','Building use','#ffc353'],['zones','OPA zoning','#73d993']]){
  const layer=new Image();layer.src='map/'+id+'.png';layer.alt='';
  layer.hidden=true;layer.onload=CityMap.ask;layers.push(layer);
  const legend=document.createElement('div');
  if(id==='uses'||id==='zones'){
   const labels=id==='uses'?['House','Apartment','Mixed','Shop','Office','Industrial','Civic']:['Residential','','Special','Commercial','','Industrial'];
   const colors=['73d993','4aa6f8','ed91f7','ffc353','4de5ed','fa8064','fff4d6'];
   legend.className='u-dots';legend.innerHTML=labels.map((v,i)=>v?'<b style="--c:#'+colors[i]+'">'+v+'</b>':'').join('');
   legend.hidden=true;dialog.querySelector('figcaption').append(legend)
  }
  const b=control(label,()=>{if(legend.isConnected&&layer.hidden)for(const other of layers)if(other!==layer&&!other.hidden&&other.legend?.isConnected)other.toggle.click();
   layer.hidden=!layer.hidden;legend.hidden=layer.hidden;CityMap.ask();b.setAttribute('aria-pressed',String(!layer.hidden))});layer.legend=legend;layer.toggle=b;
  b.style.setProperty('--tint',color);b.setAttribute('aria-pressed','false')
 }
 function select(x,z){
  let best=550,place;
  for(const [,name,,,,kind,p] of Geography.graph.street){
   if(kind==='EXPY'||kind==='RAMP')continue;
   for(let j=1;j<p.length;j++){
    const [a,b]=p[j-1],dx=p[j][0]-a,dz=p[j][1]-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));
    const u=a+t*dx,v=b+t*dz,d=Math.hypot(x-u,z-v);
    if(d<best){best=d;place=[name,u,v,0,Math.atan2(-dx,-dz)]}
   }
  }
  const past=OuterMap.nearest(x,z,best);if(past){const [,name,u,v,yaw]=past;place=[name,u,v,0,yaw]}
  if(!place){info.textContent='Choose a spot closer to a street.';return}
  info.textContent=place[0];
  visit(-1,place).then(()=>dialog.close()).catch(e=>info.textContent=e.message)
 }
 /* Search: areas, stations, landmarks, towns and streets, or two coordinates. The
    list of places is the one dev mode uses. */
 const field=dialog.querySelector('input'),found=dialog.querySelector('#found'),rest=found.nextElementSibling;
 const spot=()=>{const q=field.value.trim().split(/[,\s]+/).map(Number);return q.length===2&&q.every(Number.isFinite)?q:null};
 const leave=go=>go.then(ok=>ok===false?info.textContent='There is nowhere to stand there.':dialog.close()).catch(e=>info.textContent=e.message);
 function search(){
  const q=field.value.trim().toLowerCase();found.hidden=!q;rest.hidden=!!q;found.replaceChildren();info.textContent=q?'':TIP;if(!q)return;
  const add=(name,kind,go)=>{const b=document.createElement('button'),n=document.createElement('span'),k=document.createElement('em');b.type='button';n.textContent=name;k.textContent=kind;b.append(n,k);b.onclick=go;found.append(b)};
  const c=spot();if(c)return add('Go to '+c.join(', '),'Coordinates',()=>select(...CityScale.project(...c)));
  if(q.length<2)return;
  const rank={Landmarks:0,Neighborhoods:1,Towns:1,Parks:1,Stations:2,Spots:2,Streets:3},hits=[],words=q.split(/\s+/);
  for(const p of DevUI.places()){
   if(p.c==='Bus stops'||p.c==='Indego stations')continue;const n=p.n.toLowerCase();if(!words.every(w=>n.includes(w)))continue;
   hits.push([(n===q?0:n.startsWith(q)?10:words.every(w=>(' '+n).includes(' '+w))?20:30)+(rank[p.c]??2.5)+n.length/100,p])
  }
  hits.sort((a,b)=>a[0]-b[0]);const KIND={Landmarks:'Landmark',Neighborhoods:'Neighborhood',Towns:'Town',Parks:'Park',Stations:'Station',Streets:'Street',Homes:'Homes','Trolley stops':'Trolley stop',Work:'Port or industry',Spots:'Place','Shops and blocks':'Shops'};
  for(const [,p] of hits.slice(0,40))add(p.n,p.c==='Stations'?p.s:p.c==='Streets'?p.s.replace('Highway, ',''):KIND[p.c]||p.c,()=>leave(DevUI.jump(p)));
  if(!hits.length)info.textContent='Nothing by that name.'
 }
 field.oninput=search;
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();search();found.querySelector('button')?.click()};
 field.onkeydown=e=>{if(e.code==='ArrowDown'){e.preventDefault();(found.hidden?rest:found).querySelector('button')?.focus()}};
 dialog.querySelector('section button').onclick=()=>dialog.close();
 const regions=[
  ['Center City',-178,-215],['North',1054,-6314],['South',-6.3,2812],
  ['West',-4475,-176],['Old City',1357.8,-289.7],['Southwest',-6287.91,4900.15],
  ['Roxborough',-5247.01,-10046.71],['Germantown',-949.5,-9259.9],
  ['Port Richmond',5675.13,-4729.64],['Kensington',3941.16,-5478.31],
  ['Northeast',9297.3,-10239.3],['Far Northeast',14841.42,-17832.77],
  ['Stadiums',-89.19,5343.84],
  // Past the city line: middles of the towns, on a street
  ['Upper Darby',-8172,-1031],['Main Line',-10793,-6252],['Radnor',-19178,-10170],['King of Prussia',-19245,-14950],['Norristown',-15393,-18138],
  ['Conshohocken',-11962,-13748],['Media',-19489,3711],['Swarthmore',-16213,5310],['Jenkintown',3237.5,-15768],['Camden',3767,782],['Haddonfield',11384,5953.5]
 ];
 CityMap.areas=regions;for(const [name,x,z] of regions){
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>visit(-1,[name,x,z,0,-.16]).then(()=>dialog.close()).catch(e=>info.textContent=e.message);
  dialog.querySelector('#regions').append(b)
 }
 starts.forEach(([name],i)=>{
  const b=document.createElement('button');const n=document.createElement('span');n.textContent=name;b.append(n);if(i<10){const k=document.createElement('kbd');k.textContent=(i+1)%10;b.append(k)}
  b.onclick=()=>visit(i).then(()=>dialog.close()).catch(e=>info.textContent=e.message);dialog.querySelector('#quick').append(b)
 });
 let pins=[];
 const mini=document.createElement('canvas');mini.width=mini.height=360;mini.id='mini-city';
 mini.setAttribute('aria-label','Open Philadelphia map');mini.onclick=()=>{if(!document.querySelector('dialog[open]'))show()};document.body.append(mini);
 const ctx=mini.getContext('2d');
 const show=()=>{field.value='';search();OuterMap.load().then(CityMap.ask);CityMap.mark(pins);dialog.showModal();CityMap.open();dialog.querySelector('#city-map').focus()},button=document.createElement('button');button.textContent='Open city map  ·  G';button.onclick=show;panel.querySelector('section').append(button);
 addEventListener('keydown',e=>{if(Live.want)return;if(e.code==='KeyG'&&!e.repeat&&e.target.tagName!=='INPUT')dialog.open?dialog.close():document.querySelector('dialog[open]')||show()})
 setTimeout(OuterMap.load,4000);
 return function update(player,view){
  pins=[{x:player.x,z:player.z,yaw:player.yaw,color:'#ffce68'}];if(view!==player)pins.push({x:view.x,z:view.z,yaw:view.yaw,color:'#5ef4ed'});
  if(dialog.open)CityMap.mark(pins);
  if(!img.naturalWidth)return;
  const x=180-view.x*.16,z=180-view.z*.16;
  ctx.fillStyle='#132833';ctx.fillRect(0,0,360,360);
  ctx.drawImage(CityMap.bright(),x-10752*.16,z-21120*.16,28672*.16,31360*.16);
  const past=OuterMap.mini(view.x,view.z);if(past)ctx.drawImage(past.c,x+past.x*.16,z+past.z*.16);
  for(const layer of layers)if(!layer.hidden&&layer.naturalWidth)
   ctx.drawImage(layer,x-10752*.16,z-21120*.16,28672*.16,31360*.16);
  ctx.save();ctx.setTransform(.16,0,0,.16,x,z);CityMap.lanes(ctx,view.x,view.z,1150);ctx.restore();
  if(CityMap.transit)ctx.drawImage(CityMap.small(),x-10752*.16,z-21120*.16,28672*.16,31360*.16);
  CityMap.captions(ctx,view.x,view.z,.16,180);
  function dot(p,col){
   ctx.save();ctx.translate(x+p.x*.16,z+p.z*.16);ctx.rotate(-p.yaw);
   ctx.fillStyle=col;ctx.strokeStyle='#0a2635';ctx.lineWidth=5;
   ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(15,16);ctx.lineTo(0,10);ctx.lineTo(-15,16);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
  }
  Quests.mini(ctx,view.x,view.z,.16,180);
  dot(player,'#ffce68');if(view!==player)dot(view,'#5ef4ed');
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font='600 26px "Barlow UI",system-ui';ctx.shadowColor='#0008';ctx.shadowBlur=6;ctx.fillText('N',180,36);ctx.shadowBlur=0
 }
}
