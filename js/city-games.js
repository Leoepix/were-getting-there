/* 200 neighborhood challenges; ten original rule sets, twenty seeded scenarios each.
   All games use the regular Mini lifecycle, best scores, stars and passport credits. */
'use strict';
const CityGames=(()=>{
  const count=200, defs=[], venues=[], clampN=(v,l,h)=>Math.max(l,Math.min(h,v));
  const families=[
    {key:'checkout',name:'Corner store',color:'#e2a74e',titles:['Morning rush','Snack run','Lunch break','Exact change','After school','Rainy day','Dinner rush','Late shift','Federal holiday','Weekend snacks','Bulk order','School supplies','Cold drinks','Fresh produce','Deli counter','Express lane','Night owl','Bus rush','Pantry restock','Last customer'],how:'Calculate the correct change. Click the correct amount or press 1–4.'},
    {key:'memory',name:'Mural studio',color:'#b587e1',titles:['Paint swatches','Brick tones','Block colors','Artist’s study','Alley palette','Sunset mural','Spring flowers','City garden','Window trim','Market signs','Cool tones','Vintage posters','Neon paint','Workshop','River reflections','Festival colors','Transit tiles','Graffiti sketch','Gallery opening','Final coat'],how:'Watch the lit tiles, then repeat the pattern. Click tiles or use 1–4.'},
    {key:'timing',name:'Transit workshop',color:'#55c1c3',titles:['Brake check','Door alignment','Welding bench','Wheel balance','Rail joint','Signal tune','Cable repair','Platform clock','Seat repair','Window fitting','Track gauge','Switch test','Motor tune','Fuse check','Workshop safety','Overhead wire','Night inspection','Brake pressure','Coupler fit','Final inspection'],how:'Click or tap Space when the moving indicator enters the highlighted zone.'},
    {key:'catch',name:'Market stall',color:'#8fce76',titles:['Apple harvest','Pretzel baskets','Tomato delivery','Flower shop','Fresh rolls','Produce truck','Bakery boxes','Book exchange','Tool pickup','Water bottles','Fruit market','Hardware delivery','Street festival','Picnic supplies','Coffee cups','Lunch bags','Plant nursery','Food drive','Magazine rack','Evening cleanup'],how:'Move with A/D or the mouse. Catch green packages, avoid red damaged goods.'},
    {key:'sort',name:'Recycling center',color:'#58b5e4',titles:['Bottle return','Cardboard day','Can collection','Park cleanup','Paper drive','Glass return','Metal pickup','Office recycling','School cleanup','Street cleanup','Warehouse sort','Market cleanup','Apartment move','Library sort','Community garden','Festival cleanup','Repair shop','Train station bins','Neighborhood drive','Zero waste'],how:'Sort incoming items: 1 Paper, 2 Glass, 3 Metal, 4 Compost. Click bins or use number keys.'},
    {key:'grid',name:'Signal planning desk',color:'#f58c77',titles:['First junction','Cross-town link','Local service','School route','Depot access','Late connection','Park loop','River shuttle','Market connector','Suburban loop','University link','Factory loop','Museum line','Commuter rush','Airport feeder','Night service','Broad Street link','Interchange','Festival route','Last connection'],how:'Reach the gold destination via open squares. Arrow keys/WASD move; blue squares are obstacles.'},
    {key:'slalom',name:'Driving course',color:'#e7bf65',three:true,titles:['Cone weave','Depot slalom','Rain test','Tight turns','Warehouse course','Long sweep','Delivery practice','Quick lane','Garage trial','Parking lot sprint','Bus yard','Weekend autocross','Hill practice','Street fair course','Precision pass','Night circuit','Chicane','Traffic cones','Club qualifier','Final slalom'],how:'W accelerates, S brakes, A/D steers. Drive through the golden gates without touching cones.'},
    {key:'collect',name:'Neighborhood cleanup',color:'#70cf99',three:true,titles:['Pocket park','Playground patrol','Riverside walk','Garden tools','Picnic cleanup','Campus courtyard','Trail repair','Alley sweep','Street fair','Library garden','Dog park','School yard','Community garden','Market square','Play court','Bicycle park','Bus stop cleanup','Museum courtyard','Block party','Weekend cleanup'],how:'WASD / arrow keys move. Collect golden objects, avoid crates and return for the next object.'},
    {key:'target',name:'Rec center',color:'#ff986a',three:true,titles:['Ring toss','Beanbag practice','Moving hoops','Target wall','Gym challenge','Carnival rings','Court practice','Team training','Arcade aim','Playground targets','Festival booth','Training wall','Speed targets','Indoor games','Weekend league','Field day','Precision challenge','Moving rings','Night tournament','Champion round'],how:'Aim at the moving gold targets on screen and click to hit. Avoid the red decoys.'},
    {key:'parking',name:'Parking practice',color:'#9ba8ed',three:true,titles:['Parallel basics','Market delivery','Narrow bay','Reverse practice','Garage school','Depot parking','Compact space','Back alley','Courtyard spot','Delivery bay','Suburban driveway','Tight lot','School pickup','Night parking','Warehouse docks','Transit depot','Diagonal approach','Precision bay','Double turn','Final parking test'],how:'W/S drives forward/reverse, A/D steers. Stop completely inside the glowing bay facing its direction.'}
  ];
  const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const rand=(S,n)=>Math.floor(S.random()*n);
  const choose=(S,a)=>a[rand(S,a.length)];
  const input=(I,n)=>I.tap(String(n+1))||(I.hit&&inR(I,150+n*250,525,230,100));
  const keys=(I,a,b)=>Number(I.key(a)||I.key(b));
  const hit=(S,n=1)=>{S.score+=n;Snd.play('coin');};
  const miss=S=>{S.score=Math.max(0,S.score-1);Snd.play('bad');};
  const panel=(S,g,label)=>{g.fillStyle=grad(g,'#243748','#101820');g.fillRect(0,0,1280,720);rr(g,105,125,1070,370,22,'#14222e');tx(g,label,640,175,34,'#eaf2f4','center',800);};
  const choices=(S,g,arr)=>arr.forEach((t,i)=>{rr(g,150+i*250,525,230,100,12,['#315765','#765934','#435c4b','#5b486d'][i]);tx(g,(i+1)+' · '+t,265+i*250,575,26,'#fff','center',800);});
  const money=v=>'$'+(v/100).toFixed(2);
  function checkout(S){const price=(1+rand(S,17))*125+rand(S,4)*25, paid=Math.ceil((price+1)/500)*500;S.question=[price,paid];const answer=paid-price;S.answers=[answer,answer+25,Math.max(0,answer-50),answer+100];for(let i=3;i>0;i--){const j=rand(S,i+1);[S.answers[i],S.answers[j]]=[S.answers[j],S.answers[i]];}S.answer=S.answers.indexOf(answer);}
  const materials=['Newspaper','Cardboard','Jar','Glass bottle','Soda can','Tin can','Apple core','Leaf','Magazine','Glass cup','Aluminum foil','Banana peel'];
  const types=[0,0,1,1,2,2,3,3,0,1,2,3];
  function grid(S){const w=8,h=5;S.board=Array(w*h).fill(0);S.p=0;S.dest=w*h-1;let p=0;const path=new Set([0]);while(p!==S.dest){const right=p%w<w-1,down=p<w*(h-1);p+=right&&(!down||S.random()<.55)?1:w;path.add(p);}for(let i=1;i<S.dest;i++)if(!path.has(i)&&S.random()<.48)S.board[i]=1;}
  const colors=['#e19854','#63c5ad','#5a94ef','#c18de4'];
  const model=(S,x,y,z,w,h,d,c)=>{const b=new GB();b.box(0,0,0,w,h,d,c);const m=b.mesh();m.position.set(x,y,z);S.g.add(m);return m;};
  function arena(S,color){const b=new GB();b.box(0,-.18,0,48,.32,48,'#55666b');for(let i=-20;i<=20;i+=4){b.box(i,0,0,.045,.015,44,'#9ba8a5');b.box(0,0,i,44,.015,.045,'#9ba8a5');}for(const s of [-1,1]){b.box(s*23,.65,0,.35,1.3,46,color);b.box(0,.65,s*23,46,1.3,.35,color);}S.g.add(b.mesh());}
  function collectible(S){S.gift.position.set(-18+rand(S,37),.65,-18+rand(S,37));for(let n=0;n<20&&S.blocks.some(b=>Math.hypot(b.x-S.gift.position.x,b.z-S.gift.position.z)<3);n++)S.gift.position.set(-18+rand(S,37),.65,-18+rand(S,37));}
  function gate(S){S.gx=-12+rand(S,25);S.gz=-24;S.gates[0].position.set(S.gx-3,1,S.gz);S.gates[1].position.set(S.gx+3,1,S.gz);S.gates[2].position.set(S.gx,.06,S.gz);}
  const games={
    checkout:{init:checkout,update(S,dt,I){for(let i=0;i<4;i++)if(input(I,i)){i===S.answer?hit(S):miss(S);checkout(S);break;}},draw(S,g){panel(S,g,'Make the correct change');tx(g,'Price  '+money(S.question[0]),640,285,60,'#fff','center',800);tx(g,'Customer pays  '+money(S.question[1]),640,398,45,'#e7bf65','center',700);choices(S,g,S.answers.map(money));}},
    memory:{init(S){S.seq=[rand(S,4),rand(S,4),rand(S,4)];S.at=0;S.show=0;},update(S,dt,I){S.show+=dt;const period=.52,shown=S.seq.length*period;if(S.show<shown)return;for(let i=0;i<4;i++)if(input(I,i)){if(i!==S.seq[S.at]){miss(S);S.at=0;S.show=0;}else if(++S.at===S.seq.length){hit(S);S.at=0;S.seq.push(rand(S,4));if(S.seq.length>7)S.seq=S.seq.slice(-4);S.show=0;}break;}},draw(S,g){panel(S,g,S.show<S.seq.length*.52?'Watch the pattern':'Repeat the pattern');for(let i=0;i<4;i++){const on=S.show<S.seq.length*.52&&S.seq[Math.floor(S.show/.52)]===i&&S.show%.52<.4;rr(g,180+i*240,250,200,175,18,on?colors[i]:'#2c3845');tx(g,''+(i+1),280+i*240,335,58,on?'#101820':'#ced9db','center',800);}choices(S,g,['Amber','Mint','Blue','Lilac']);}},
    timing:{init(S){S.target=.2+S.random()*.6;S.speed=1.8+S.level*.055;},update(S,dt,I){S.value=.5+.5*Math.sin(S.t*S.speed);if(I.hit||I.tap(' ')){if(Math.abs(S.value-S.target)<.09-S.level*.0015){hit(S);S.target=.14+S.random()*.72;}else miss(S);}},draw(S,g){panel(S,g,'Align the indicator');rr(g,180,315,920,62,12,'#283b4a');rr(g,180+920*(S.target-.075),315,138,62,10,'#53b682');rr(g,180+920*(S.value??.5)-6,295,12,102,5,'#fff');tx(g,'Click / Space',640,550,38,'#fff','center',800);}},
    catch:{init(S){S.x=640;S.ob=[];S.spawn=0;},update(S,dt,I){const d=keys(I,'d','arrowright')-keys(I,'a','arrowleft');S.x=clampN(d?S.x+d*590*dt:I.moved||I.down?I.x:S.x,130,1150);S.spawn-=dt;if(S.spawn<=0){S.spawn=.57-S.level*.009;S.ob.push({x:160+rand(S,960),y:150,b:S.random()<.25});}for(const o of S.ob){o.y+=(230+S.level*6)*dt;if(o.y>=570&&!o.done){o.done=true;if(Math.abs(o.x-S.x)<70)o.b?miss(S):hit(S);}}S.ob=S.ob.filter(o=>!o.done);},draw(S,g){panel(S,g,'Catch good packages');for(const o of S.ob){rr(g,o.x-22,o.y-22,44,44,7,o.b?'#d65c5c':'#66cd9c');tx(g,o.b?'×':'✓',o.x,o.y,28,'#102028','center',800);}rr(g,S.x-70,570,140,46,10,'#e7bf65');}},
    sort:{init(S){S.item=rand(S,materials.length);},update(S,dt,I){for(let i=0;i<4;i++)if(input(I,i)){i===types[S.item]?hit(S):miss(S);S.item=rand(S,materials.length);break;}},draw(S,g){panel(S,g,'Sort the next item');tx(g,materials[S.item],640,340,64,'#f4e9cb','center',800);choices(S,g,['Paper','Glass','Metal','Compost']);}},
    grid:{init:grid,update(S,dt,I){const x=I.tap('d')||I.tap('arrowright')?1:I.tap('a')||I.tap('arrowleft')?-1:0,y=I.tap('s')||I.tap('arrowdown')?1:I.tap('w')||I.tap('arrowup')?-1:0;const nx=S.p%8+x,ny=Math.floor(S.p/8)+y,q=ny*8+nx;if(nx>=0&&nx<8&&ny>=0&&ny<5&&!S.board[q])S.p=q;if(S.p===S.dest){hit(S);grid(S);}},draw(S,g){panel(S,g,'Find an open route');S.board.forEach((v,i)=>{const x=260+i%8*95,y=215+Math.floor(i/8)*77;rr(g,x,y,89,71,8,i===S.p?'#64dbc0':i===S.dest?'#e7bf65':v?'#34496f':'#738586');});}},
    slalom:{init(S){arena(S,'#dec87a');S.x=0;S.speed=0;S.gates=[model(S,0,1,0,.65,2,.65,'#e46e57'),model(S,0,1,0,.65,2,.65,'#e46e57'),model(S,0,.06,0,5.5,.12,1,'#e7bf65')];S.car=model(S,0,.55,9,2,1,3.6,'#54a2cf');gate(S);cam3(0,17,22,0,-.62);},update(S,dt,I){const a=keys(I,'w','arrowup'),b=keys(I,'s','arrowdown');S.speed=clampN(S.speed+(a*15-b*23-3)*dt,0,18+S.level*.24);S.x=clampN(S.x+(keys(I,'d','arrowright')-keys(I,'a','arrowleft'))*dt*(4+S.speed*.3),-20,20);S.gz+=S.speed*dt;for(const g of S.gates)g.position.z=S.gz;S.car.position.x=S.x;if(S.gz>=9){Math.abs(S.x-S.gx)<2.5?hit(S):miss(S);gate(S);}cam3(S.x*.25,17,22,0,-.62);},draw(S,g){tx(g,'Speed '+Math.round(S.speed*5)+'  ·  Gates '+S.score,640,640,32,'#fff','center',800,1);}},
    collect:{init(S){arena(S,'#7dbb89');S.x=0;S.z=0;S.blocks=[];for(let i=0;i<9;i++){const x=-17+rand(S,35),z=-17+rand(S,35);if(Math.hypot(x,z)<4)continue;model(S,x,.9,z,2.5,1.8,2.5,'#6e6554');S.blocks.push({x,z});}S.gift=model(S,0,.65,0,1.1,1.1,1.1,'#f2c84f');S.player=model(S,0,.65,0,.9,1.3,.9,'#55b4df');collectible(S);cam3(0,30,22,0,-.94);},update(S,dt,I){const dx=keys(I,'d','arrowright')-keys(I,'a','arrowleft'),dz=keys(I,'s','arrowdown')-keys(I,'w','arrowup'),m=Math.hypot(dx,dz)||1;const x=clampN(S.x+dx/m*dt*11,-21,21),z=clampN(S.z+dz/m*dt*11,-21,21);if(!S.blocks.some(b=>Math.abs(b.x-x)<1.9&&Math.abs(b.z-z)<1.9)){S.x=x;S.z=z;}S.player.position.set(S.x,.65,S.z);if(Math.hypot(S.x-S.gift.position.x,S.z-S.gift.position.z)<1.5){hit(S);collectible(S);}S.gift.rotation.y+=dt;cam3(S.x*.5,30,S.z*.5+22,0,-.94);},draw(S,g){tx(g,'Collected '+S.score,640,650,32,'#fff','center',800,1);}},
    target:{init(S){arena(S,'#d7a485');S.targets=[];for(let i=0;i<7;i++){const b= new GB();b.sph(0,0,0,.8,i<5?'#f5c54c':'#d95657');const m=b.mesh();S.g.add(m);S.targets.push({m,i,phase:S.random()*6.28});}cam3(0,5,20,0,0);for(const t of S.targets)t.m.position.set((t.i-3)*3,3,-10);},update(S,dt,I){S.targets.forEach(t=>{t.m.position.x=(t.i-3)*3+Math.sin(S.t*(1+S.level*.045)+t.phase)*1.5;t.m.position.y=3+Math.sin(S.t*1.5+t.phase)*1.3;});W.cam.updateMatrixWorld(true);if(I.hit){let b=null,d=40;for(const t of S.targets){const v=t.m.position.clone().project(W.cam),q=Math.hypot(I.x-(v.x+1)*640,I.y-(1-v.y)*360);if(v.z<1&&q<d){d=q;b=t;}}if(b){b.i<5?hit(S):miss(S);b.phase+=2.4;}else miss(S);}},draw(S,g){tx(g,'Gold targets +1  ·  Red decoys −1',640,650,32,'#fff','center',800,1);}},
    parking:{init(S){arena(S,'#a8b6d9');S.x=-14;S.z=12;S.yaw=0;S.v=0;S.station=0;S.bay=model(S,0,.055,0,4.5,.1,6.5,'#e7bf65');S.car=model(S,S.x,.6,S.z,2,1.2,3.9,'#6bb9e6');S.ob=[model(S,-8,.6,-7,3.2,1.2,5.2,'#b75c55'),model(S,8,.6,-7,3.2,1.2,5.2,'#b75c55')];S.park=()=>{let x,z;do{x=-12+rand(S,25);z=-16+rand(S,16);}while(S.ob.some(m=>Math.abs(m.position.x-x)<4.4&&Math.abs(m.position.z-z)<5.9));S.bay.position.set(x,.055,z);};S.park();cam3(0,34,20,0,-1.04);},update(S,dt,I){const a=keys(I,'w','arrowup')-keys(I,'s','arrowdown');S.v=clampN(S.v+a*10*dt,-6,8)*Math.exp(-dt*(a?.3:3));S.yaw+=(keys(I,'a','arrowleft')-keys(I,'d','arrowright'))*S.v*.24*dt;let x=clampN(S.x-Math.sin(S.yaw)*S.v*dt,-20,20),z=clampN(S.z-Math.cos(S.yaw)*S.v*dt,-20,20);if(S.ob.some(m=>Math.abs(m.position.x-x)<2.8&&Math.abs(m.position.z-z)<3.7)){S.v=0;}else {S.x=x;S.z=z;}S.car.position.set(S.x,.6,S.z);S.car.rotation.y=S.yaw;const p=S.bay.position;if(Math.abs(S.x-p.x)<1&&Math.abs(S.z-p.z)<1.1&&Math.abs(Math.sin(S.yaw))<.25&&Math.abs(S.v)<.5){S.station+=dt;if(S.station>.6){hit(S);S.station=0;S.park();}}else S.station=0;},draw(S,g){tx(g,'Park in the gold bay · '+S.score+' completed',640,650,30,'#fff','center',800,1);}}
  };
  function make(f,level,id){
    const m=games[f.key],time=f.key==='memory'?70:f.three?60:45;
    const stars={checkout:[5,11,18],memory:[2,4,6],timing:[5,12,20],catch:[8,17,28],sort:[8,18,28],grid:[1,3,5],slalom:[3,6,9],collect:[4,8,12],target:[5,12,20],parking:[1,3,5]}[f.key];
    return {title:f.name+': '+f.titles[level],three:f.three?1:0,how:[f.how,'Earn up to three stars. Your best score is saved.'],star:stars,time,goal:s=>s+' points',fmt:s=>s+' points',init(S){S.random=rng(1709+id*1973);S.level=level;m.init(S);},update:m.update,draw:m.draw,hud:S=>S.score+' pts'};
  }
  for(let i=0;i<count;i++){const f=families[i%10],level=Math.floor(i/10),id='citygame'+String(i+1).padStart(3,'0');const D=make(f,level,i);MGS[id]=D;defs.push({id,f,level,D});}
  /* Farthest-first coverage, seeded by existing activities. One candidate per 120-unit map cell.
     Real named Overture storefronts are preferred when a store is appropriate. */
  function spread(candidates,anchors,n){
    const dist=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
    const ds=candidates.map(c=>anchors.length?Math.min(...anchors.map(a=>dist(c,a))):dist(c,{x:0,z:0}));
    const out=[];for(let k=0;k<n&&k<candidates.length;k++){let best=-1;for(let i=0;i<ds.length;i++)if(ds[i]>=0&&(best<0||ds[i]>ds[best]))best=i;if(best<0)break;const q=candidates[best];out.push(q);ds[best]=-1;for(let j=0;j<ds.length;j++)if(ds[j]>=0)ds[j]=Math.min(ds[j],dist(candidates[j],q));}return out;
  }
  function init(){
    if(venues.length)return;
    const bins=new Map();
    const candidate=(r,s,side,shop)=>{if(r.kd(s)!==0)return null;
      const p=r.pos(s,side*(r.w+1.5));if(p.x < -6900||p.x>6900||p.z < -6300||p.z>7500||isWater(p.x,p.z)||cutAt(p.x,p.z,.65)||inTheWay(p.x,p.z,.75,1.2)||solidAt(p.x,p.z,.8))return null;
      if(PLACES.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<Math.max(a.w,a.d)+5))return null;
      const park=r.pos(s,side*(r.w+9));
      return {x:p.x,z:p.z,road:r.n,ry:r.ang(s),shop,park:isPark(park.x,park.z),hood:hoodAt(p.x,p.z).n};
    };
    const put=q=>{if(!q)return;const k=Math.floor(q.x/120)+','+Math.floor(q.z/120);if(!bins.has(k)||q.shop&&!bins.get(k).shop)bins.set(k,q);};
    // Decode the actual lot index from blocks.js (planTile uses 22-unit slots).
    if(typeof BLKN!=='undefined')for(const [key,name] of Object.entries(BLKN)){
      if(!/market|deli|grocery|food|mart|store|pizza|cafe|bakery|coffee/i.test(name))continue;
      const [ri,i4]=key.split('.').map(Number),r=ROADS[ri];if(!r||r.gone||!r.c||r.bfb||r.ramp||!r.n)continue;
      const k=Math.floor(i4/8)-1,side=Math.floor(i4/4)%2?1:-1,offset=i4%4===1?-5.6:i4%4===2?5.6:0,s=(k+.5)*22+(r.off||0)+offset;
      if(s<8||s>r.len-8)continue;put(candidate(r,s,side,name));
    }
    for(const r of ROADS){if(!r.n||!r.c||r.c<2||r.c>5||r.gone||r.bfb||r.ramp||r.len<18)continue;
      for(let s=10;s<r.len-7;s+=Math.max(18,Math.min(100,r.len/3)))for(const side of [1,-1]){const q=candidate(r,s,side);if(q){put(q);break;}}
    }
    const a=[...bins.values()],anchors=[...HUBS.filter(h=>h.pos).map(h=>h.pos),...VENUES.filter(v=>v.pos).map(v=>v.pos)];
    const commerce=spread(a.filter(q=>q.shop),anchors,40),selected=new Set(commerce);const chosen=[...commerce,...spread(a.filter(q=>!selected.has(q)),[...anchors,...commerce],count-commerce.length)],remaining=defs.slice();
    // Reserve checkout/market challenges for mapped commercial streets first.
    const assigned=new Map();for(const d of remaining.filter(d=>d.f.key==='checkout'||d.f.key==='catch')){const q=chosen.find(q=>q.shop&&!assigned.has(q));if(q)assigned.set(q,d);}
    const used=new Set(assigned.values());
    for(const d of remaining.filter(d=>d.f.key==='collect'||d.f.key==='target')){const q=chosen.find(q=>q.park&&!assigned.has(q));if(q){assigned.set(q,d);used.add(d);}}
    let pending=remaining.filter(d=>!used.has(d));
    for(const q of chosen){const d=assigned.get(q)||pending.shift();if(!d)break;const name=(q.shop&&['checkout','catch'].includes(d.f.key)?q.shop+' vicinity':q.road)+' · '+d.f.name;venues.push({...q,...d,name,origin:{x:q.x,z:q.z},ready:false});}
    console.info('City challenges: '+venues.length+' / '+count);
  }
  function play(v){Mini.run(v.id,v.name,st=>{Game.afterMini();if(st){Game.store();if(typeof Six!=='undefined')Six.goal('mini');}Inp.lock();});}
  function nearest(p,r=100){return venues.filter(v=>Math.hypot(v.x-p.x,v.z-p.z)<r).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));}
  let marker=null,shown=null,timer=0;
  function update(dt){
    if((timer-=dt)>0)return;timer=.3;
    if(Game.mode!=='street'||Home.in||Game.veh){if(marker)marker.visible=false;return;}
    const v=nearest(Game.P,70)[0];if(!v){if(marker)marker.visible=false;return;}
    const p=safePlacePoint(v.origin,v.ry,12);v.ready=!!p&&!inTheWay(p.x,p.z,.55,1.1);if(!v.ready){if(marker)marker.visible=false;return;}
    v.x=p.x;v.z=p.z;
    if(!marker){const b=new GB();b.add('cyl24',0,.055,0,1.6,.11,1.6,'#ffd23f',{glow:1.4});b.add('cyl24',0,.11,0,1.22,.08,1.22,'#26313d');marker=b.mesh();W.city.add(marker);}
    if(shown!==v||Math.abs(marker.position.x-v.x)>.01||Math.abs(marker.position.z-v.z)>.01){marker.position.set(v.x,groundY(v.x,v.z)+.03,v.z);shown=v;}marker.visible=true;
  }
  return {families,defs,venues,spread,init,update,nearest,play};
})();
PLACEHOOK.push(()=>CityGames.init());
INTER.push((add,a,m,P)=>{if(m!=='street'||Home.in||Game.veh||Miss.on||Combat.on)return;for(const v of CityGames.nearest(P,10))if(v.ready&&!solidAt(v.x,v.z,.7)&&!isWater(v.x,v.z)){const stars=v.D.star.filter(t=>(Game.save.best[v.id]||0)>=t).length;add(v.x,v.z,3.5,v.D.title+' '+ '★'.repeat(stars),()=>CityGames.play(v),-.7);}});
{const street=Game.street;Game.street=function(dt){street.call(this,dt);CityGames.update(dt);};
const cp=cityPins;cityPins=function(all){const a=cp(all);for(const v of CityGames.venues){const n=v.D.star.filter(t=>(Game.save.best[v.id]||0)>=t).length;a.push({name:v.D.title,d:v.name+' · '+v.hood+' · '+(v.f.three?'3D':'2D')+' · '+(n?'★'.repeat(n):'Not played'),x:v.x,z:v.z,b:'G',bg:n>=3?'#2fbf71':'#e8c02a',fg:'#14161a',k:'six'});}return a;};}
