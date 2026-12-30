/* The atlas and geometry share projected coordinates. Pick the closest
   actual street segment, including along long sparse roads near the port. */
function cityPicker(panel,visit,starts){
 const dialog=document.createElement('dialog');dialog.id='phl-atlas';
 dialog.innerHTML='<section><strong>PHILADELPHIA</strong><p>Choose a street, enter coordinates or jump to a region.</p><form><input aria-label="Latitude and longitude" placeholder="39.95501, -75.14769"><button>Go</button></form><output></output><h4>Regions</h4><nav id="regions"></nav><h4>Quick stops</h4><nav id="quick"></nav><button type="button">Close · Esc</button></section><figure><div class="extent"><img alt="Philadelphia street map" src="map/atlas.png"><i class="pin person"></i><i class="pin camera"></i></div><div id="layers"></div><figcaption><span>● Player</span> &nbsp; <span>● Freecam</span></figcaption></figure>';
 document.body.append(dialog);
 const info=dialog.querySelector('output'),img=dialog.querySelector('img');
 const layers=[],extent=dialog.querySelector('.extent');
 let zoom=1;
 function scale(){
  const player=Game.P;
  const u=clamp((player.x+10752)/28672,.5/zoom,1-.5/zoom);
  const v=clamp((player.z+21120)/31360,.5/zoom,1-.5/zoom);
  extent.style.transform='translate('+(50-100*zoom*u)+'%, '+(50-100*zoom*v)+'%) scale('+zoom+')';
 }
 function control(label,action){
  const b=document.createElement('button');b.textContent=label;b.onclick=action;
  dialog.querySelector('#layers').append(b);return b
 }
 for(const [id,label,color] of [['cycling','Bike lanes','#54efbc'],['elevated','Road bridges','#ff9459'],['railways','Rail','#f2aafa'],['uses','Building use','#ffc353'],['zones','OPA zoning','#73d993']]){
  const layer=new Image();layer.src='map/'+id+'.png';layer.alt='';
  layer.hidden=true;layer.className='overlay';extent.insertBefore(layer,extent.querySelector('i'));layers.push(layer);
  const legend=document.createElement('div');
  if(id==='uses'||id==='zones'){
   const labels=id==='uses'?['House','Apartment','Mixed','Shop','Office','Industrial','Civic']:['Residential','','Special','Commercial','','Industrial'];
   const colors=['73d993','4aa6f8','ed91f7','ffc353','4de5ed','fa8064','fff4d6'];
   legend.innerHTML=labels.map((v,i)=>v?'<b style="color:#'+colors[i]+'">■ '+v+'</b> ':'').join('');
   legend.style.cssText='font-size:11px;max-width:310px;line-height:1.5';
   legend.hidden=true;dialog.querySelector('figcaption').append(legend)
  }
  const b=control(label,()=>{if(legend.isConnected&&layer.hidden)for(const other of layers)if(other!==layer&&!other.hidden&&other.legend?.isConnected)other.toggle.click();
   layer.hidden=!layer.hidden;legend.hidden=layer.hidden;b.setAttribute('aria-pressed',String(!layer.hidden))});layer.legend=legend;layer.toggle=b;
  b.style.setProperty('--tint',color);b.setAttribute('aria-pressed','false')
 }
 const zoomButton=control('Zoom to player',()=>{zoom=zoom===1?4:1;scale();zoomButton.textContent=zoom===1?'Zoom to player':'Whole city'});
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
  if(!place){info.textContent='Choose a spot closer to a city street.';return}
  info.textContent=place[0];
  visit(-1,place).then(()=>dialog.close()).catch(e=>info.textContent=e.message)
 }
 img.onclick=e=>{
  const r=img.getBoundingClientRect();
  select((e.clientX-r.x)/r.width*28672-10752,(e.clientY-r.y)/r.height*31360-21120)
 };
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault();const q=dialog.querySelector('input').value.trim().split(/[,\s]+/).map(Number);
  if(q.length===2&&q.every(Number.isFinite))select(...CityScale.project(...q));
  else info.textContent='Enter two coordinates.'
 };
 dialog.querySelector('section > button').onclick=()=>dialog.close();
 const regions=[
  ['Center City',-178,-215],['North',1054,-6314],['South',-6.3,2812],
  ['West',-4475,-176],['Old City',1357.8,-289.7],['Southwest',-6287.91,4900.15],
  ['Roxborough',-5247.01,-10046.71],['Germantown',-949.5,-9259.9],
  ['Port Richmond',5675.13,-4729.64],['Kensington',3941.16,-5478.31],
  ['Northeast',9297.3,-10239.3],['Far Northeast',14841.42,-17832.77],
  ['Stadiums',-89.19,5343.84]
 ];
 for(const [name,x,z] of regions){
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>visit(-1,[name,x,z,0,-.16]).then(()=>dialog.close()).catch(e=>info.textContent=e.message);
  dialog.querySelector('#regions').append(b)
 }
 starts.forEach(([name],i)=>{
  const b=document.createElement('button');b.textContent=(i<10?((i+1)%10)+'  ':'')+name;
  b.onclick=()=>visit(i).then(()=>dialog.close()).catch(e=>info.textContent=e.message);dialog.querySelector('#quick').append(b)
 });
 const mini=document.createElement('canvas');mini.width=mini.height=360;mini.id='mini-city';
 mini.setAttribute('aria-label','Open Philadelphia map');mini.onclick=()=>show();document.body.append(mini);
 const ctx=mini.getContext('2d'),person=dialog.querySelector('.person'),camera=dialog.querySelector('.camera');
 const show=()=>{scale();dialog.showModal()},button=document.createElement('button');button.textContent='Open city map  ·  G';button.onclick=show;panel.querySelector('section').append(button);
 addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&e.target.tagName!=='INPUT')dialog.open?dialog.close():show()})
 return function update(player,view){
  function pin(el,p){
   el.style.left=((p.x+10752)/28672*100)+'%';el.style.top=((p.z+21120)/31360*100)+'%';
   el.style.transform='translate(-50%,-50%) rotate('+(-p.yaw)+'rad) scale('+(1/zoom)+')'
  }
  if(dialog.open){pin(person,player);pin(camera,view);camera.hidden=view===player}
  if(!img.naturalWidth)return;
  const x=180-view.x*.16,z=180-view.z*.16;
  ctx.fillStyle='#132833';ctx.fillRect(0,0,360,360);
  ctx.drawImage(img,x-10752*.16,z-21120*.16,28672*.16,31360*.16);
  for(const layer of layers)if(!layer.hidden&&layer.naturalWidth)
   ctx.drawImage(layer,x-10752*.16,z-21120*.16,28672*.16,31360*.16);
  function dot(p,col){
   ctx.save();ctx.translate(x+p.x*.16,z+p.z*.16);ctx.rotate(-p.yaw);
   ctx.fillStyle=col;ctx.strokeStyle='#0a2635';ctx.lineWidth=5;
   ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(15,16);ctx.lineTo(0,10);ctx.lineTo(-15,16);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
  }
  dot(player,'#ffce68');if(view!==player)dot(view,'#5ef4ed');
  ctx.fillStyle='#fff';ctx.font='bold 26px system-ui';ctx.fillText('N',171,37)
 }
}
