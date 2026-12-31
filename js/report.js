/* Press R to report what you are looking at. Saves a picture and a log entry
   through play.py: where the camera is, what is under the marked spot, and a
   link that opens the same view. Without play.py the two files download. */
const Report=(()=>{
 const T=T3,round=v=>Math.round(v*100)/100,ray=new T.Raycaster();
 let dialog,picture,note,status,saveButton,mark,shot=null,busy=false,toastTimer;
 const latlon=(x,z)=>CityScale.inverse(x,z).map(v=>v.toFixed(5)).join(', ');
 const spot=p=>[p.x,p.y,p.z].map(round).join(', ');
 // Merged meshes hold a whole tile, so the name and tile say what it is.
 function describe(o){
  const names=[];
  for(let q=o;q&&q!==W.scene;q=q.parent)if(q.name)names.push(q.name);
  if(names.length)return names.join(' in ');
  const c=[].concat(o.material)[0]?.color;
  return 'unnamed '+(o.isInstancedMesh?'repeated ':'')+'mesh'+(c?' #'+c.getHexString():'')
 }
 // u, v: 0 to 1 from the top left of the picture.
 function look(u,v){
  ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),shot.cam);ray.far=1500;
  let seen=[];
  try{seen=ray.intersectObject(W.city,true)}catch(e){console.warn('Report:',e)}
  const list=[];
  for(const h of seen){
   if(!h.object.visible)continue;
   const object=describe(h.object);
   if(list.at(-1)?.object===object)continue;
   const y=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld).y:null;
   list.push({object,distance:round(h.distance),position:spot(h.point),latlon:latlon(h.point.x,h.point.z),
    tile:Math.floor(h.point.x/128)+', '+Math.floor(h.point.z/128),facingUp:y===null?null:round(y)});
   if(list.length===4)break
  }
  return list
 }
 function street(x,z){
  let best=null,d=60;
  for(const row of Geography.graph?.street||[]){
   const p=row.at(-1);
   if(!row[1]||!Array.isArray(p))continue;
   for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],u=p[i][0]-a,v=p[i][1]-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1)),q=Math.hypot(a+u*t-x,b+v*t-z);
    if(q<d){d=q;best=row[1]}
   }
  }
  return best
 }
 function place(u,v){
  shot.u=u;shot.v=v;mark.style.left=u*100+'%';mark.style.top=v*100+'%';shot.hits=look(u,v);
  status.textContent=shot.hits.length?'Marked: '+shot.hits[0].object+', '+shot.hits[0].distance+' m away':'Marked: nothing within 1.5 km'
 }
 function open(){
  if(busy||document.querySelector('dialog[open]'))return;
  // The drawing buffer is only readable right after a frame is drawn.
  renderFrame();
  const gl=W.r.domElement,k=Math.min(1,2400/gl.width),c=document.createElement('canvas');
  c.width=Math.round(gl.width*k);c.height=Math.round(gl.height*k);c.getContext('2d').drawImage(gl,0,0,c.width,c.height);
  const cam=W.cam.clone(false);W.cam.updateMatrixWorld();cam.matrixWorld.copy(W.cam.matrixWorld);cam.matrixWorldInverse.copy(W.cam.matrixWorldInverse);
  const e=new T.Euler().setFromRotationMatrix(cam.matrixWorld,'YXZ'),p=new T.Vector3().setFromMatrixPosition(cam.matrixWorld);
  shot={canvas:c,cam,p,yaw:e.y,pitch:e.x,mode:Rebuild.mode(),time:new Date()};
  picture.width=c.width;picture.height=c.height;picture.getContext('2d').drawImage(c,0,0);
  note.value='';saveButton.disabled=false;dialog.showModal();place(.5,.5);note.focus()
 }
 function log(){
  const {p,yaw,pitch,hits}=shot,u=new URL(location.pathname,location.origin);
  u.search='?cam='+[p.x,p.y,p.z].map(round).concat(yaw.toFixed(3),pitch.toFixed(3)).join(',');
  const at=hits[0]?hits[0].position.split(', ').map(Number):[p.x,0,p.z];
  return {note:note.value.trim(),taken:shot.time.toISOString(),mode:shot.mode,street:street(at[0],at[2])||street(p.x,p.z),
   camera:{position:spot(p),latlon:latlon(p.x,p.z),height:round(p.y),yaw:round(yaw),pitch:round(pitch),fov:shot.cam.fov},
   target:hits[0]||null,behind:hits.slice(1),marked:[round(shot.u),round(shot.v)],view:u.href,
   picture:[shot.canvas.width,shot.canvas.height],browser:navigator.userAgent}
 }
 // The picture carries its own caption, in case it is shared by itself.
 function print(entry){
  const s=shot.canvas,c=document.createElement('canvas'),g=c.getContext('2d'),f=Math.max(13,Math.round(s.width/90)),bar=Math.round(f*3.6);
  c.width=s.width;c.height=s.height+bar;g.drawImage(s,0,0);
  const x=shot.u*s.width,y=shot.v*s.height;
  for(const [w,col] of [[f*.32,'#000a'],[f*.14,'#ff3b30']]){g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.arc(x,y,f*1.3,0,7);g.stroke()}
  g.fillStyle='#111';g.fillRect(0,s.height,c.width,bar);g.fillStyle='#fff';g.font=`600 ${f}px system-ui,sans-serif`;
  g.fillText(entry.note||'No note',f*.8,s.height+f*1.45,c.width-f*1.6);
  g.fillStyle='#bbb';g.font=`${f*.86}px system-ui,sans-serif`;
  g.fillText([entry.street,entry.camera.latlon,entry.camera.height+' m',entry.target&&entry.target.object+' at '+entry.target.position].filter(Boolean).join('   ·   '),f*.8,s.height+f*2.9,c.width-f*1.6);
  return c.toDataURL('image/jpeg',.9)
 }
 function download(name,href){const a=document.createElement('a');a.download=name;a.href=href;document.body.append(a);a.click();a.remove()}
 function toast(text){
  let t=document.querySelector('#report-toast');
  if(!t){t=document.createElement('div');t.id='report-toast';t.setAttribute('role','status');document.body.append(t)}
  t.textContent=text;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,4500)
 }
 async function save(){
  if(busy)return;
  busy=true;saveButton.disabled=true;status.textContent='Saving…';
  const entry=log(),image=print(entry);
  try{
   const r=await fetch('/report',{method:'POST',headers:{'content-type':'application/json','x-philly':'report'},body:JSON.stringify({image,log:entry})});
   if(!r.ok)throw Error('status '+r.status);
   const {id}=await r.json();toast('Saved report '+id+' to issue-reports')
  }catch(e){
   console.warn('Report not saved to the folder:',e);
   const name='philly-report-'+shot.time.toISOString().slice(0,19).replace(/[:T]/g,'-');
   download(name+'.jpg',image);
   const url=URL.createObjectURL(new Blob([JSON.stringify(entry,null,1)],{type:'application/json'}));
   setTimeout(()=>{download(name+'.json',url);setTimeout(()=>URL.revokeObjectURL(url),9e3)},400);
   toast('Start the game with play.py to use the folder. Downloaded instead.')
  }finally{busy=false;dialog.close()}
 }
 function init(){
  const style=document.createElement('style');
  style.textContent=`#report{margin:auto;width:min(880px,94vw);max-height:94vh;box-sizing:border-box;padding:16px;border:0;border-radius:14px;background:var(--u-panel);color:var(--u-text);font:400 15px/1.45 var(--d)}
#report::backdrop{background:#0009}#report .shot{position:relative;cursor:crosshair;line-height:0}#report canvas{width:100%;max-height:60vh;border-radius:6px}
#report i{position:absolute;width:26px;height:26px;margin:-16px;border:3px solid #ff3b30;border-radius:50%;box-shadow:0 0 0 1px #0008,inset 0 0 0 1px #0008;pointer-events:none}
#report output{display:block;margin:8px 0;color:var(--u-dim);overflow-wrap:anywhere}#report form{display:flex;gap:8px}#report input{flex:1;min-width:0;padding:9px 11px;border:0;border-radius:9px;background:var(--u-raise);color:inherit;font:inherit}
#report button{padding:9px 15px;border:0;border-radius:9px;background:var(--u-raise);color:var(--u-text);font:500 15px var(--d)}#report button[type=submit]{background:var(--u-key);color:#1b1c1e}
#report-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:99;padding:10px 16px;border-radius:8px;background:#15181ce0;color:var(--u-text);font:400 15px var(--d);pointer-events:none}#report-toast[hidden]{display:none}`;
  document.head.append(style);
  dialog=document.createElement('dialog');dialog.id='report';dialog.setAttribute('aria-label','Report an issue');
  dialog.innerHTML='<div class="shot"><canvas></canvas><i></i></div><output></output><form><input aria-label="What is wrong?" placeholder="What is wrong here? (optional)" maxlength="400"><button type="submit">Save</button><button type="button">Cancel</button></form>';
  document.body.append(dialog);
  picture=dialog.querySelector('canvas');mark=dialog.querySelector('i');status=dialog.querySelector('output');note=dialog.querySelector('input');
  saveButton=dialog.querySelector('[type=submit]');
  // The box around the picture shrinks to it, so the mark stays on the spot.
  picture.style.width='auto';picture.style.maxWidth='100%';dialog.querySelector('.shot').style.cssText='width:fit-content;margin:auto';
  picture.onclick=e=>{const b=picture.getBoundingClientRect();place(clamp((e.clientX-b.left)/b.width),clamp((e.clientY-b.top)/b.height));note.focus()};
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();save()};
  dialog.querySelector('[type=button]').onclick=()=>dialog.close();
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  addEventListener('keydown',e=>{
   if(!['KeyR','KeyB'].includes(e.code)||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
   e.preventDefault();open()
  });
  const b=document.createElement('button');b.textContent='Report · B';b.onclick=()=>{b.blur();open()};
  document.querySelector('#navigator section')?.append(b)
 }
 return {init,open}
})();
