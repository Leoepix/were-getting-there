/* Original first-person knife models and frame-based animation.
   Hinges and wrist poses are stylized game animation, not physical instructions. */
'use strict';
const KnifeAnim = (() => {
  const PI=Math.PI;
  const data={
    karambit:{name:'Karambit',rate:.48,draw:.48,inspect:1.45,range:1.65,damage:[25,25,36]},
    butterfly:{name:'Butterfly knife',rate:.43,draw:.72,inspect:1.85,range:1.7,damage:[22,22,34]}
  };
  const is=w=>Object.hasOwn(data,w);
  const ease=t=>t*t*(3-2*t);
  // [normalized time, hand x/y/z offset, wrist rx/ry/rz, hinge A/B]
  const poses={
    idle:[[0,0,0,0,0,0,0,0,0],[1,0,0,0,0,0,0,0,0]],
    karambitDraw:[[0,.13,-.47,.13,-.9,.2,.9,0,0],[.62,-.035,.035,-.03,.2,-.2,-.2,0,0],[1,0,0,0,0,0,0,0,0]],
    butterflyDraw:[[0,.14,-.42,.13,-.8,.3,.7,2.85,-2.85],[.3,-.03,.05,-.04,.1,.5,-.65,2.4,-.15],[.62,-.045,.065,-.055,-.3,-.6,.6,.1,-2.1],[.84,0,.02,-.02,.1,.1,-.1,0,.12],[1,0,0,0,0,0,0,0,0]],
    karambitInspect:[[0,0,0,0,0,0,0,0,0],[.18,-.18,.105,-.1,-.2,-.45,.4,0,0],[.48,-.16,.13,-.11,.15,.5,2.9,0,0],[.72,-.2,.075,-.06,-.2,-.2,6.05,0,0],[1,0,0,0,0,0,2*PI,0,0]],
    butterflyInspect:[[0,0,0,0,0,0,0,0,0],[.18,-.17,.095,-.1,-.2,-.45,.35,.7,-.2],[.37,-.19,.12,-.08,.05,.6,-.85,2.55,-2.6],[.58,-.17,.08,-.1,.3,-.5,1.2,.1,-2.55],[.77,-.09,.025,-.02,-.2,.2,-.3,1.35,-.2],[1,0,0,0,0,0,0,0,0]],
    slash:[[0,0,0,0,0,0,0,0,0],[.2,.09,.045,.06,-.25,.45,-.55,0,0],[.46,-.38,.08,-.22,.25,-.9,1.25,0,0],[.72,-.14,.035,-.09,.12,-.2,.4,0,0],[1,0,0,0,0,0,0,0,0]]
  };
  function sample(w,kind,t,side=1){
    const key=kind==='draw'?w+'Draw':kind==='inspect'?w+'Inspect':kind;
    const a=poses[key]||poses.idle, x=Math.max(0,Math.min(1,t));
    let i=1;while(i<a.length-1&&x>a[i][0])i++;
    const lo=a[i-1],hi=a[i],f=ease((x-lo[0])/(hi[0]-lo[0]));
    const v=lo.slice(1).map((n,j)=>n+(hi[j+1]-n)*f);
    if(kind==='slash'){v[0]*=side;v[4]*=side;v[5]*=side;}
    return v;
  }
  function blade(points,thick,material){
    const shape=new T3.Shape();shape.moveTo(...points[0]);for(const p of points.slice(1))shape.lineTo(...p);shape.closePath();
    const geo=new T3.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.0025,bevelThickness:.002});
    geo.translate(0,0,-thick/2);
    const mesh=new T3.Mesh(geo,material);if(typeof Gfx!=='undefined')Gfx.adopt(mesh,'metal');mesh.castShadow=mesh.receiveShadow=false;return mesh;
  }
  function build(w){
    const root=new T3.Group(), knife=new T3.Group(), hand=new GB(), skin='#d9a07a', sleeve='#294b76';
    hand.rod(V3(.11,-.3,.24),V3(.012,-.045,.028),.047,sleeve);
    hand.add('sph',0,-.016,.008,.043,.044,.048,skin);
    for(let i=0;i<4;i++){hand.add('sph',.025,-.032+i*.013,-.026,.027,.012,.021,skin);}
    hand.rod(V3(-.026,.002,.021),V3(-.025,.032,-.018),.016,skin);
    root.add(hand.mesh(MAT.vc,false));root.add(knife);
    knife.position.set(0,.035,-.022);knife.rotation.set(.14,.08,-.15);
    const metal=new T3.MeshStandardMaterial({color:'#adb9c2',metalness:.88,roughness:.29});
    const dark='#202932', trim='#919da7', accent=w==='karambit'?'#314957':'#455a67';
    const g=new GB(), arms=[];
    if(w==='karambit'){
      // Curved blade silhouette, swept cutting edge, textured handle and ring pommel.
      const outline=[[0,.015],[-.039,.023],[-.074,.055],[-.094,.095],[-.096,.133],[-.073,.177],[-.079,.135],[-.061,.105],[-.039,.081],[.017,.056],[.032,.025]];
      knife.add(blade(outline,.009,metal));
      g.box(0,-.065,0,.053,.15,.025,accent,{rz:-.13});
      for(let i=0;i<5;i++)g.box(.003,-.015-i*.024,.015,.042,.006,.006,dark,{rz:-.13});
      g.box(0,.012,0,.074,.013,.038,trim);
      g.add('torus',.016,-.165,0,.04,.04,.45,trim);
      g.add('torus',.016,-.165,0,.032,.032,.44,dark);
      g.sph(.0,-.038,.015,.008,trim);g.sph(.008,-.116,.015,.008,trim);
    }else{
      knife.add(blade([[-.016,0],[-.021,.145],[-.012,.211],[.006,.232],[.017,.181],[.024,.021],[.015,0]],.008,metal));
      // Independent animated halves, visible fasteners and contrasting liners.
      for(const side of [-1,1]){
        const pivot=new T3.Group();pivot.position.x=side*.019;const h=new GB();
        h.box(0,-.075,0,.033,.15,.034,dark);
        h.box(side*.006,-.075,.019,.022,.145,.008,accent);
        for(let j=0;j<4;j++){h.box(side*.006,-.035-j*.028,.025,.013,.012,.003,'#17212c');}
        h.sph(0,0,.019,.01,trim);h.sph(0,-.137,.019,.006,trim);
        pivot.add(h.mesh(MAT.vc,false));knife.add(pivot);arms.push(pivot);
      }
      g.box(0,0,0,.063,.017,.026,trim);g.sph(0,0,.018,.011,dark);
    }
    if(g.p.length)knife.add(g.mesh(MAT.vc,false));
    root.userData.hinges=arms;root.userData.knife=knife;root.visible=false;return root;
  }
  function state(w){return {w,kind:'draw',t:0,side:1,hit:false};}
  function advance(s,dt,{attack=false,inspect=false,canHit=false}={}){
    const spec=data[s.w], duration=spec[s.kind]|| (s.kind==='slash'?spec.rate:1);
    s.t+=Math.max(0,dt);
    let hit=false;
    if(s.kind==='slash'&&!s.hit&&s.t>=duration*.38){s.hit=true;hit=canHit;}
    if(s.kind!=='idle'&&s.t>=duration){s.kind='idle';s.t=0;}
    if(attack&&(s.kind==='idle'||s.kind==='inspect')){s.kind='slash';s.t=0;s.side=-s.side;s.hit=false;}
    else if(inspect&&s.kind==='idle'){s.kind='inspect';s.t=0;}
    return {hit,pose:sample(s.w,s.kind,s.t/(spec[s.kind]||(s.kind==='slash'?spec.rate:1)),s.side)};
  }
  function update(G,w,dt,arm,block,fight,pw){
    if(!is(w)||!arm||G.veh){G.knifeState=null;return;}
    if(!G.knifeState||G.knifeState.w!==w){G.knifeState=state(w);Snd.play('swish');}
    const s=G.knifeState, was=s.kind, result=advance(s,dt,{attack:!block&&(Inp.hit||Inp.down)&&G.cd<=0,inspect:!block&&Inp.t.has('r'),canHit:!block&&fight});
    if(was!=='slash'&&s.kind==='slash'){G.cd=data[w].rate;Snd.nz(.1,900,{v:.12,to:1800});}
    if(result.hit&&G.arms()[G.wpn]===w){G.combo=G.comboT>0?(G.combo+1)%3:0;G.comboT=1.1;G.swing(w,G.combo,pw);}
    const [x,y,z,rx,ry,rz,a,b]=result.pose;
    G.hand.position.set(.32+x,-.28+y+Math.sin(G.P.bob)*.007,-.48+z);G.hand.rotation.set(rx,ry,rz);
    const hinges=G.hands[w]?.userData.hinges||[];
    if(hinges.length){hinges[0].rotation.z=a;hinges[1].rotation.z=b;}
    if(block)G.hand.visible=false;
  }
  return {data,is,build,sample,state,advance,update};
})();
{
  if(typeof UI!=='undefined') { const controls=UI.keys; UI.keys=function(){return controls.call(this).replace('<kbd>R</kbd> reload','<kbd>R</kbd> reload / inspect knife');}; }
  const build=Game.buildHand;
  Game.buildHand=function(){build.call(this);for(const w of Object.keys(KnifeAnim.data)){const model=KnifeAnim.build(w);this.hand.add(model);this.hands[w]=model;}};
  const arms=Game.arms;
  Game.arms=function(){return [...arms.call(this),...Object.keys(KnifeAnim.data).filter(w=>this.save.items[w])];};
  Object.assign(Loadout.names,{karambit:'Karambit',butterfly:'Butterfly knife'});
  Object.assign(Loadout.paths,{
    karambit:'M8 25C3 20 7 15 12 18L23 12Q32 3 34 2Q39 16 22 20L12 26Q8 30 8 25Z M10 23h.1',
    butterfly:'M8 28L17 14L19 3L25 1L24 14L32 27L26 29L20 19L13 29Z M17 15h7'
  });
  Object.assign(ITEMS,{
    karambit:['Karambit',45,'Curved blade. Equip in the weapon wheel, R to inspect.'],
    butterfly:['Butterfly knife',65,'Articulated handles and unique draw. Equip in the weapon wheel, R to inspect.']
  });
  // Use one existing counter rather than adding display shelves beyond the
  // shop's bounds. Purchases stay in the normal inventory and bank system.
  INTER.push((add,a,mode)=>{
    if(mode!=='street'||Game.veh||Combat.on)return;
    const store=STORES.find(s=>s.id==='hardware'), P=store?.P;
    if(!P?.B?.counter)return;
    const q=L2W(P,...P.B.counter);
    add(q.x,q.z,2.1,'Knife collection',()=>{
      UI.card(`<h2>Knife collection</h2><div class="list">${Object.keys(KnifeAnim.data).map(w=>`<button data-knife="${w}" ${Game.save.items[w]?'disabled':''}><span>${Loadout.icon(w)} ${ITEMS[w][0]}</span><em>${Game.save.items[w]?'Owned':'$'+ITEMS[w][1]}</em></button>`).join('')}</div><div class="row"><button id="kn-close">Close</button></div>`);
      $('card').querySelectorAll('[data-knife]').forEach(b=>b.onclick=()=>{UI.card(null);Game.buy(b.dataset.knife);});
      $('kn-close').onclick=()=>UI.card(null);
    });
  });
}
