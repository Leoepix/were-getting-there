/* river-city.js: All Hands on the Schuylkill on the 1:1 map. The battle itself is the
   first game's (river-battle.js, river-models.js, river-hud.js, flight.js) and so are its
   endings (river-finale.js, river-cloud.js, river-skyline.js). This file says where it
   happens: the radio by the stadiums on Pattison Avenue, and the straight stretch of the
   tidal Schuylkill below Passyunk Avenue, in the real city.

   Saved in Game.save.river {phase}: quiet, alert, won or lost. The phase is stored before
   the ending plays. Lost means Citizens Bank Park, Lincoln Financial Field and the arena
   are rubble on this save: Stadiums.ruins leaves the buildings out, wreckage() is what
   lies there. See docs/side-stories.md. */
'use strict';
Ride.FIELDS.river=v=>({phase:['alert','won','lost'].includes(v?.phase)?v.phase:'quiet'});
const RiverQuest=(()=>{
  const P=Game.P,K=FriendKit,title='All Hands on the Schuylkill',PAY=300,XP=500,IDS=['cbp','linc','arena'],SITE={x:-4372,z:5060};
  const state=()=>Game.save.river,ground=(x,z)=>{const y=Rebuild.surface(x,z);return Number.isFinite(y)?y:.15};
  let ruined=false,lots=null,rubble=new T3.Group(),busy=false,film=null,seen=[];
  /* ---- the stadiums, standing or not ---- */
  const pieces=id=>{const o=Stadiums.list[id],l=[];for(const t of Rebuild.tiles.values()){const S=t.specials?.find(s=>s.name===id);if(!S)continue;if(S.far)l.push(S.far);if(S.mesh)l.push(S.mesh);for(const m of t.group.children)if(m.name==='Playing field'||m.name==='Stadium board')if(Stadiums.near(o,m.name==='Playing field'?(o.box[0]+o.box[2])/2:m.position.x,m.name==='Playing field'?(o.box[1]+o.box[3])/2:m.position.z,20))l.push(m)}return l};
  function places(){
    if(!lots)lots=IDS.map(id=>{const b=Stadiums.list[id].box;return{id,x:(b[0]+b[2])/2,z:(b[1]+b[3])/2,w:(b[2]-b[0])/2,d:(b[3]-b[1])/2,y:4,hide(){for(const m of pieces(id))m.visible=false}}});
    return lots
  }
  function monument(g) {
    // The Pretzel Marshal, cast in weathered bronze on two courses of granite.
    const bronze = '#957151', light = '#c79560', patina = '#406e64', dark = '#2d443e', gold = '#f4bc60';
    g.bx(0,-3,0, 13,5,13, '#414248');
    g.bx(0,2,0, 11,1,11, '#a8a096');
    g.bx(0,3,0, 9,5,9, '#504e52');
    g.bx(0,8,0, 10,.51,10, gold);
    g.bx(0,8.51,0, 11,.74,11, '#878079');
    g.box(0,5.5,4.54, 6.8,2.8,.12, bronze);
    g.box(0,5.5,4.64, 6.39,2.41,.12, dark);
    for (const s of [-1,1]) {
      g.add('sph', s*2.12,10.28,0, 1.6,1.16,2.12, dark);
      g.add('sph', s*2.04,11.92,0, 1.49,2.42,1.67, bronze);
    }
    g.add('sph',0,16,0, 5.37,6.14,4.85, patina);
    g.add('sph',0,16.4,.9, 4.95,5.32,4.19, bronze);
    for (let i = 0; i < 14; i++) {
      const t = i/13, x = 7*t-3.5, y = 20.3-t*7.4;
      const z = .9+4.23*Math.sqrt(Math.max(.01,1-(x/5)**2-((y-16.4)/5.4)**2));
      g.add('sph',x,y,z,.85,.84,.32, dark);
    }
    for (const s of [-1,1]) {
      g.add('sph',s*4.3,17.6,1.4, 1.68,3.51,1.72,patina, { rz: s*.4 });
      g.add('sph',s*4.83,19.94,1.83, 1.78,.61,1.95,gold);
      g.add('sph',s*3.06,15.83,4.13, 1.77,1.37,1.39,bronze);
      g.add('sph',s*2.24,15.86,4.9, 1.14,1.05,.97,dark);
      g.add('torus', s*.68,15.62,5.94, 1.1,1.36,1.7,gold,{rz:-s*.66});
    }
    g.add('sph',0,23.16,.46, 5.48,5.14,4.8,bronze);
    g.add('sph',0,21.92,3.85, 3.22,2.21,2.03,light);
    g.add('sph',0,22.05,5.42, 2.52,1.52,.96,bronze);
    for (const s of [-1,1]) {
      g.add('sph',s*.98,22.15,6.29,.44,.73,.22,dark);
      g.add('sph',s*2.58,24.14,4.43,.61,.58,.45,dark);
      g.sph(s*2.53,24.22,4.83,.17,gold);
      g.add('sph',s*2.67,24.92,4.27,1.33,.34,.56,patina,{rz:s*.29});
      g.add('cone',s*4.27,27.13,.34, 2.36,5.56,1.04,light,{rz:-s*.53});
      g.add('cone',s*4.33,27.05,1.08, 1.22,3.77,.59,patina,{rz:-s*.53});
    }
    g.cyl(0,27.46,.45,3.24,.65,gold,{hi:1});
    for (let k=0;k<9;k++) g.pyr(2.76*Math.cos(k*TAU/9),28,.45+2.76*Math.sin(k*TAU/9),.63,2.45,gold);
  }
  /* Broken concrete over one stadium's whole footprint. */
  function wreckage(p,i){
    const root=new T3.Group(),rng=new RNG(713+i),g=new GB();p.solids=[];
    for(let j=0;j<420;j++){
      // Most of it where the stands were, in a ring.
      const a=rng.f()*TAU,r=j%3?.62+.3*rng.f():Math.sqrt(rng.f())*.9,x=Math.cos(a)*r*p.w,z=Math.sin(a)*r*p.d;
      if(!i&&Math.hypot(x,z)<14)continue;
      const y=ground(p.x+x,p.z+z)-p.y,w=rng.r(1,j%3?9:5),h=rng.r(.3,j%3?2.8:.9),d=rng.r(1,5);
      g.box(x,y+h*.3,z,w,h,d,rng.pick(['#423c3b','#594e49','#726e67','#5f4539']),{ry:a,rx:rng.r(-.3,.3)});
      if(h>1.2&&w>3)p.solids.push([p.x+x,p.z+z,w/2,d/2,a,p.y+y-1,p.y+y+h*.8]);
      if(j%7===0)g.rod(V3(x,y,z),V3(x+rng.r(-7,7),y+rng.r(4,15),z+rng.r(-5,5)),.28,'#413f3f',{t:'box'})
    }
    if(!i){monument(g);Sights.sign(root,'THE PRETZEL MARSHAL',p.x,p.y+5.5,p.z+4.72,6.18,1.16,'#2d443e','#f4bc60');p.solids.push([p.x,p.z,6.5,6.5,0,p.y-1,p.y+31])}
    const m=g.mesh();m.position.set(p.x,p.y,p.z);root.add(m);Gfx.adopt?.(root);return root
  }
  function raise(v){ // put the stadiums back up, or take them down
    if(v===!Stadiums.ruins.size)return;
    for(const id of IDS){v?Stadiums.ruins.delete(id):Stadiums.ruins.add(id);Rebuild.reload(Stadiums.list[id].box)}
  }
  function clear(){for(const p of lots||[]){for(const c of p.cols||[])rmCol(c);p.cols=null}rubble.visible=ruined=false}
  // Each heap is made when the land under it is there.
  const ready=p=>[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]].every(([a,b])=>Survey.at(p.x+a*p.w,p.z+b*p.d));
  function heap(){
    ruined=rubble.visible=true;if(!rubble.parent)W.scene.add(rubble);
    for(const [i,p] of places().entries())if(!p.cols&&ready(p)){
      if(!p.root){p.y=ground(p.x,p.z);rubble.add(p.root=wreckage(p,i))}
      p.cols=p.solids.map(([x,z,w,d,a,y0,y1])=>{const c=addCol(x,z,w,d,a,'tower');c.y0=y0;c.y1=y1;return c})
    }
  }
  const spot=()=>({x:-440,z:5440});
  function sync(){
    if(film||!Stadiums.on)return;const loss=state().phase==='lost';raise(!loss);
    if(!loss){if(ruined)clear();return}
    const d=Math.hypot(P.x-spot().x,P.z-spot().z);rubble.visible=d<1800;if(d<1000&&!Rebuild.loading)heap()
  }
  /* ---- what the radio and the plaque say ---- */
  function resolve(win){
    if(state().phase!=='alert')return;state().phase=win?'won':'lost';
    if(win){Game.earn(PAY,title,true);Skills.award(XP)}Ride.store()
  }
  function prompt(){
    if(Miss.busy()||busy||Mini.cur)return;const q=state().phase;
    if(q==='won'||q==='lost')return replayCard(q==='won'?'Pennsport':'The Pretzel Marshal',q==='won'?'We’re keeping the radio unplugged for the rest of the season.':'Here stood Citizens Bank Park. The fans have declined to retire the number 1.','Leave');
    if(q==='quiet')K.card('<h2>Tailgate radio</h2><p class="lead">One microphone. Every stadium speaker. Somebody taped over the channel labels.</p><p>The red button says “Send visiting team a challenge.” There’s a little anchor next to it.</p>',
      [['Send the chant',()=>{state().phase='alert';Ride.store();Snd.play('alarm');prompt()}],['Walk away']]);
    else K.card('<h2>'+title+'</h2><p class="lead">You sent “Come get some” over an international marine channel. Russia answered with a fleet. They’re coming up the Schuylkill.</p><p>Call every neighborhood. Keep the <b>Pennsport</b> afloat through three waves. Dodge the red circles, use decoys against missiles and interrupt the flagship’s barrage. The crew can repair your hull once.</p><p class="perk">If the ship sinks, all three stadiums are permanently destroyed on this save.</p><p>Switch stations anytime. Hold Pursue in the jet to follow a target. Both endings include a bright explosion. You can skip them.</p>',
      [['Take command',()=>begin()],['Come back later']],true)
  }
  function replayCard(heading,message,back,stats=''){
    K.card('<h2>'+heading+'</h2><p class="lead">'+message+'</p>'+(stats?'<p class="perk">'+stats+'</p>':'')+'<p class="dim">The replay includes a bright flash. Press Enter or tap Skip to exit.</p>',[[back],['Replay ending',()=>begin(true,stats)]])
  }
  function report(win,S){
    replayCard(win?'Broad & Pattison still stands':'The Sports Complex is gone',win?'The fleet is gone. The stadium lights are still on. After the nuclear launch from Philadelphia, the radio went silent over Moscow.':'The last barrage leveled all three venues. The Pretzel Marshal now stands on the old ballfield. The fans moved the derby to the parking lot.',
      'Back to South Philly',S.replayStats||[S.score+' defeated',S.evaded+' salvos dodged',S.diverted+' missiles diverted',S.intercepts+' barrages stopped'].join(' · '))
  }
  /* ---- out on the water ---- */
  // A minigame puts the city away. This one is fought in it, so what was there comes back.
  const show=()=>{for(const o of seen)if(o.parent)o.visible=true};
  const sortie={
    title,three:true,nohud:true,cursor:'crosshair',how:['Hold the river.'],star:[1,2,3],goal:()=>'',fmt:()=>'',
    init(S){
      show();S.quit=$('mq').onclick;S.quitLabel=$('mq').textContent;$('mq').textContent='Pause';
      $('mq').onclick=()=>{if(S.over)S.skip=true;else Mini.quit()};
      addEventListener('touchmove',RiverHUD.drag,{passive:true});RiverBattle.init(S);RiverModels.volunteers(S);Gfx.adopt?.(S.g)
    },
    update:(...a)=>RiverHUD.update(...a),draw:(...a)=>RiverHUD.draw(...a),touch:(...a)=>RiverHUD.touch(...a),
    still(S,dt){RiverBattle.animate(S,dt)},
    after(S,dt){
      // The stadiums are kilometres away: wait on black until they are there, and standing.
      if(!S.win&&!S.skip&&RiverFinale.duration(false)-S.over>1.35&&!S.there){
        S.fade=1;S.over+=dt;if(!S.coming){S.coming=true;film=S;clear();raise(true);const p=spot();Rebuild.load(p).then(()=>{if(film!==S)return;for(const p of places())p.y=ground(p.x,p.z);heap();rubble.visible=false;S.there=true},()=>{S.skip=true})}
        if(!Inp.t.has('enter'))return
      }
      RiverFinale.tick(S,dt,lots,rubble)
    },
    pause(S){S.buttons.clear();S.fingers.clear();S.action=S.stick=null;S.mouse=false},
    end(S){removeEventListener('touchmove',RiverHUD.drag);$('mq').textContent=S.quitLabel;$('mq').onclick=S.quit;RiverFinale.end(S,rubble);RiverBattle.end(S)}
  };
  Mini.games.schuylkill=sortie;
  const start=Mini.begin,finish=Mini.finish;
  Mini.begin=function(){seen=this.D===sortie?W.scene.children.filter(o=>o.visible):[];start.call(this)};
  // One result per save: no arcade retry after a defeat.
  Mini.finish=function(){
    if(this.cur!==sortie)return finish.call(this);
    const S=this.S,win=S.win;this.stop();this.S=null;Snd.play(win?'win':'lose');this.done({win,S})
  };
  function begin(replay=false,stats=''){
    const q=state().phase;if(busy||Mini.cur||(replay?q!=='won'&&q!=='lost':q!=='alert'))return;
    if(Police.n){UI.toast('Not with company','Lose the police first.',2.4);return}
    busy=true;Guns.holster?.();const god=Hero.god;
    UI.fade(async()=>{
      try{
        await Rebuild.load(SITE);
        Mini.run('schuylkill',title,r=>home(r,god));Mini.begin();
        if(replay){Mini.count=0;Mini.S.win=q==='won';Mini.S.over=RiverFinale.duration(Mini.S.win);Mini.S.replayStats=stats}
      }catch(e){console.error(e);busy=false;await Quests.go('river')}
    },'<small>Below Passyunk Avenue</small>The Schuylkill',.6)
  }
  function home(r,god){
    film=null;seen=[];rubble.visible=ruined;
    UI.fade(async()=>{try{sync();await Quests.go('river');sync()}finally{busy=false;Hero.god=god}if(r?.S)report(r.win,r.S)},'Back at the stadiums',.4)
  }
  /* ---- the radio ---- */
  function build(q){
    const m=RiverModels.radio();Gfx.adopt?.(m);return{m:[m],cols:[{x:q.spot.x,z:q.spot.z,w:1.6,d:.9,a:q.spot.a,y:0}]}
  }
  const status=()=>({quiet:'Try the PA by the stadiums',alert:'Return to the radio to rally the city',won:'The fleet is gone',lost:'The Pretzel Marshal stands in the ruins'})[state().phase];
  function init(){
    Quests.add({id:'river',kind:'side',n:title,area:'Stadium district',say:'Tailgate radio',act:'Use the tailgate radio',x:-560,z:5290,wild:0,plain:0,over:()=>/won|lost/.test(state().phase),hint:status,run:prompt,build});
    K.uses.push(add=>{if(!ruined||Mini.cur)return;const p=lots[0];add(p.x,p.y,p.z+8,3.5,'Read the bronze plaque',prompt)});
    DevUI.add('you',function(){
      const set=v=>async()=>{this.close();state().phase=v;await Quests.go('river');sync()};
      return this.h(title,status())+this.seg([this.b('Go there',async()=>{this.close();await Quests.go('river')}),this.b('Battle',async()=>{this.close();state().phase='alert';await Quests.go('river');sync();begin()}),this.b('Won',set('won'),state().phase==='won'),this.b('Lost',set('lost'),state().phase==='lost'),this.b('Forget it',set('quiet'))])
    })
  }
  function update(){if(!Mini.cur)sync()}
  return{SITE,ground,init,update,begin,prompt,resolve,sync,state,spot,get ruined(){return ruined},get busy(){return busy}}
})();
SideStories.parts.push(RiverQuest);
