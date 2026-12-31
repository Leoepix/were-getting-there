// Sample normal vehicle simulation on every installed service in a clean profile.
Game.hold=true;Game.noSave=1;
Gfx.set('lite',true);
Snd.play=()=>{};
const result={};
for(const [id,l] of Object.entries(LN)){
  if(!l.X||!l.len || window.retryLines && !['150','411'].includes(id))continue;
  try{
    const s=l.len*.4;
    TT.ride(id,s,1,0,0,0,.52);
    const t=Game.T;
    if(!t||t.line!==l)throw Error('board');
    const next=l.st.find(q=>!q.closed&&q.s>s+40);
    if(next)t.next=next;
    const initial=t.s,origin=l.pos(initial);
    let jump=0,last=t.car.root.position.clone();
    for(let i=0;i<120;i++){
      Game.step(.05);
      if(Game.T!==t)throw Error('left service');
      const p=t.car.root.position;
      if(!Number.isFinite(p.x+p.y+p.z+t.s))throw Error('invalid position');
      if(i>0)jump=Math.max(jump,Math.hypot(p.x-last.x,p.z-last.z)-Math.abs(t.v)*.05);
      last.copy(p);
    }
    result[id]={...(window.retryLines?{x:origin.x,z:origin.z,local:!!District.near(origin.x,origin.z,6),name:l.name}:{}),travel:+Math.abs(t.s-initial).toFixed(2),extraStep:+jump.toFixed(2)};
  }catch(e){result[id]={error:e.message}}
}
return result;
