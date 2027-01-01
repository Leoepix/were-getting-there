/* skill-map.js: the skill tree as a transit map (K), as in the approved design,
   and the small line in the corner that shows a skill filling up. */
'use strict';
const SkillMap=(()=>{
 const {S,T,by}=Skills,TRANSFER=T.map(t=>S.indexOf(by[t[0]]));
 let dialog,map,names,line,head,foot,button,bar,cur=0,sel='',width=0,hide=0,sure='';
 const q=s=>dialog.querySelector(s);
 function init(section){
  dialog=document.createElement('dialog');dialog.id='skill-map';dialog.setAttribute('aria-label','Skills and perks');
  dialog.innerHTML='<header><div class="lvl"></div><div class="pick"></div><button class="shut" type="button">Close <kbd>K</kbd></button></header><div class="work"><div class="map"><div class="names"></div><svg role="img" aria-label="Skill map. The same perks are listed as text beside it."></svg></div><div class="line"></div></div><footer></footer>';
  document.body.append(dialog);map=q('svg');names=q('.names');line=q('.line');head=q('.lvl');foot=q('footer');
  q('.shut').onclick=()=>dialog.close();
  names.onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i,'')};
  map.onclick=e=>{const g=e.target.closest('[data-i]');if(g)go(+g.dataset.i,g.dataset.s||'')};
  line.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)act(b.dataset)};
  q('.pick').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){Skills.pick(b.dataset.pick);draw()}};
  foot.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(sure!=='all'){sure='all';return tail()}sure='';Skills.clear();draw()};
  new ResizeObserver(()=>{const w=map.clientWidth;if(dialog.open&&w&&w!==width)plot()}).observe(map);
  dialog.addEventListener('close',()=>{sure='';Skills.store()});
  dialog.addEventListener('keydown',e=>{
   if(e.code==='KeyK'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();dialog.close()}
   const d=e.code==='ArrowDown'?1:e.code==='ArrowUp'?-1:0;if(d&&e.target.closest('.names,dialog')&&!e.target.closest('.line')){e.preventDefault();const i=+(e.target.dataset.i??cur);go((i+d+S.length)%S.length,'');names.children[cur].focus()}
   e.stopPropagation()
  });
  addEventListener('keydown',e=>{
   // Nothing in the map has the focus, so the key lands here.
   if(dialog.open&&e.code==='KeyK'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){e.preventDefault();dialog.close();return}
   if(e.code!=='KeyK'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open],#wheel'))return;
   e.preventDefault();open()
  });
  button=document.createElement('button');button.onclick=()=>{button.blur();open()};section.append(button);
  bar=document.createElement('div');bar.id='skill-bar';bar.innerHTML='<b></b><i><u></u></i><span></span>';document.body.append(bar);
  Skills.on('gain',e=>show(e.skill,e.up));
  Skills.on('kill',({out,why})=>{if(out.length)bar.lastChild.textContent=out.map(([k,x])=>'+'+Math.round(x)+(out.length>1?' '+by[k].name:' XP')).join('  ')+(why.length?' · '+why.join(', '):'')});
  Skills.on('change',label);label()
 }
 function label(){const n=Skills.points()+Math.max(0,Skills.picks());button.textContent='Skills · K'+(n>0?' · '+n:'');button.classList.toggle('new',n>0)}
 function show(k,up){
  const s=by[k];bar.style.setProperty('--c',s.color);bar.children[0].textContent=s.name+' '+Skills.level(k);bar.querySelector('u').style.width=Skills.part(k)*100+'%';bar.lastChild.textContent='';
  bar.classList.toggle('up',!!up);bar.classList.add('on');clearTimeout(hide);hide=setTimeout(()=>bar.classList.remove('on'),3200)
 }
 function open(){
  if(dialog.open||document.querySelector('dialog[open]'))return;
  const w=typeof Guns!=='undefined'&&Game.arms()[Game.wpn],k={handgun:'hg',rifle:'ri',smg:'sm',heavy:'he',shotgun:'sh',knife:'kn',blunt:'bl',thrown:'th',bow:'th'}[w&&Guns.kind(w)];if(k)cur=S.indexOf(by[k]);sel='';
  // Let go of every key and the trigger first.
  dispatchEvent(new Event('blur'));dialog.showModal();draw();names.children[cur].focus({preventScroll:true})
 }
 function go(i,s){cur=i;sel=s;sure='';draw();if(s)line.querySelector('.sel')?.scrollIntoView({block:'nearest'})}
 function act({k,b,n,retire}){
  if(retire){if(sure!==retire){sure=retire;return panel()}sure='';Skills.retire(retire);return draw()}
  b=+b;n=+n;const on=k==='t'?Skills.change(n):Skills.has(k,b,n);on?Skills.refund(k,b,n):Skills.buy(k,b,n);sel=k==='t'?'t-'+n:b+'-'+n;sure='';draw()
 }
 function draw(){
  const p=Levels.progress(),n=Skills.points(),free=Skills.picks();
  head.innerHTML=`<strong>Level ${p.level}</strong><i><u style="width:${100*p.current/p.target}%"></u></i><span>${p.current} / ${p.target} XP</span><b class="${n>0?'some':''}">${n} perk point${n===1?'':'s'}</b>`;
  q('.pick').innerHTML=free>0?`<span>${free>1?free+' level picks':'Level pick'}</span><button data-pick="health">+5 health</button><button data-pick="stamina">+5 stamina</button><button data-pick="pockets">Bigger pockets, +10% spare ammo</button>`:'';
  const at=names.contains(document.activeElement);
  names.innerHTML=S.map((s,i)=>`<button data-i="${i}" aria-pressed="${i===cur}" class="${s.on?'':'off'}" style="--c:${s.color};--on:${s.ink}">${s.name}<em>${s.on?Skills.level(s.id):''}</em></button>`).join('')+'<span>Driving</span>';if(at)names.children[cur].focus({preventScroll:true});
  plot();panel();tail();label()
 }
 function tail(){foot.innerHTML=`<span>${Skills.fighting()?'You are in a fight. Perks can’t be refunded for a few seconds.':'Numbers along the top are the skill level a stop needs. Filled stops are bought, white bars are transfers. Refunds are free.'}</span>${Skills.spent()?`<button>${sure==='all'?'Press again to refund everything':'Refund all'}</button>`:''}`}
 const row=(g,k,b,n,p)=>{
  const on=k==='t'?Skills.change(n):Skills.has(k,b,n),why=Skills.lock(k,b,n),id=k==='t'?'t-'+n:b+'-'+n;
  return `<div class="stop ${sel===id?'sel':''} ${on?'have':''}"><b>${g}</b><div><h4>${p[0]}</h4><p>${p[1]}</p></div><button data-k="${k}" data-b="${b}" data-n="${n}" aria-label="${on?'Refund':'Buy'} ${p[0]}${why&&!on?', '+why:''}" ${on?Skills.fighting()?'disabled':'':why?'disabled':''}>${on?'Refund':why||'Buy'}</button></div>`
 };
 /* What the level and the ranks add up to. */
 const now=k=>{const p=n=>Math.round(n*100)+'%';return k==='mo'?`+${p((1+.05*(Skills.perks(k)[0]||0))*(1+.001*(Skills.level(k)-10))-1)} speed, ${Math.round(Moves.max())} stamina`:k==='to'?p(1-Grit.less())+' less damage':k==='hu'?'+'+p(Hustle.rate()-1)+' cash':k==='sn'?p(1-[1,.8,.7,.6][Skills.perks(k)[0]||0]*(1-.004*(Skills.level(k)-10)))+' harder to hear':'+'+p(Skills.power(k)-1)};
 function panel(){
  const s=S[cur],k=s.id,lv=Skills.level(k),top=line.scrollTop,at=dialog.contains(document.activeElement)&&document.activeElement.dataset,ti=T.findIndex(t=>t[0]===k||t[1]===k),t=T[ti],o=by[t[0]===k?t[1]:t[0]],gone=Skills.retired(k);
  line.style.setProperty('--c',s.color);
  line.innerHTML=`<h3>${s.name}${s.on?` ${lv}`:''}${gone?` <small>${gone} number${gone>1?'s':''} retired, +${gone*5}%</small>`:''}</h3>`
  +(s.on?(lv<Skills.TOP?`<i class="fill"><u style="width:${Skills.part(k)*100}%"></u></i>`:`<p><button class="retire" data-retire="${k}">${sure===k?'Press again: back to 10, points back, 5% better for good':'Retire this number'}</button></p>`):'')
  +`<p>${s.learn}.<br>${s.auto}${s.on&&(lv>10||Skills.perks(k)[0]||gone)?`. Now <b>${now(k)}</b> with the ranks below`:''}.</p>`
  +Skills.RANK.map((g,i)=>row(g,k,0,i+1,i?[s.base[0]+', rank '+(i+1),'The same again, stronger.']:s.base)).join('')
  +[s.a,s.b].map((a,b)=>`<h5>${a[0]}</h5>`+Skills.STOP.map((g,i)=>row(g,k,b+1,i+1,a[i+1])).join('')).join('')
  +'<h5>End of the line: finish either direction first</h5>'+row(100,k,3,1,s.end)
  +`<h5>Transfer: needs 50 in ${s.name} and ${o.name}</h5>`+row(50,'t',0,ti,t.slice(2));
  line.scrollTop=top;if(at&&at.k)line.querySelector(`[data-k="${at.k}"][data-b="${at.b}"][data-n="${at.n}"]`)?.focus({preventScroll:true})
 }
 function plot(){
  const w=width=map.clientWidth;if(!w)return;const H=names.children[0].offsetHeight||46,top0=26,h=top0+H*13,x0=20,xe=w-16,X=g=>x0+(xe-x0)*(g-10)/90,y=i=>top0+H*i+H/2,bx=[10,20,40,70,100].map(X);
  let o='<defs>'+S.map((s,i)=>`<clipPath id="lit${i}"><rect x="-10" y="${y(i)-H/2}" width="${X(Skills.level(s.id))+10}" height="${H}"/></clipPath>`).join('')+'</defs>';
  [10,20,40,70,100].forEach((g,i)=>o+=`<text x="${bx[i]}" y="14" text-anchor="${i===4?'end':'middle'}" ${i===4?'dx="10"':''}>${g}</text><path d="M${bx[i]} 20V${h-H}" stroke="#ffffff1f"/>`);
  o+=`<path d="M${bx[0]} ${y(0)}V${y(11)}" stroke="#f3f3f0" stroke-width="16" stroke-linecap="round"/>`;
  let trains='';
  S.forEach((s,i)=>{
   const Y=y(i),d=H*.21,k=s.id,m=Math.min(d,(bx[1]-bx[0])*.6);
   o+=`<rect data-i="${i}" x="-8" y="${Y-H/2}" width="${w+8}" height="${H}" fill="${i===cur?s.color:'transparent'}" opacity="${i===cur?.24:1}"/>`;
   const track=z=>`<path d="M${bx[0]} ${Y}h${m*.35}L${bx[1]-4} ${Y+z*d}H${bx[4]-22}L${bx[4]-8} ${Y}H${bx[4]}" fill="none" stroke="${s.color}" stroke-width="6" stroke-linejoin="round"/>`;
   o+=`<g opacity="${s.on?.38:.22}" pointer-events="none">${track(-1)+track(1)}</g>`;if(s.on)o+=`<g clip-path="url(#lit${i})" pointer-events="none">${track(-1)+track(1)}</g>`;
   const c=(x,Y,b,n,r=6.5)=>{const on=Skills.has(k,b,n),can=s.on&&!on&&!Skills.lock(k,b,n);return`<g class="st" data-i="${i}" data-s="${b}-${n}" ${s.on?'':'opacity=".45"'}><circle cx="${x}" cy="${Y}" r="12" fill="transparent"/>${can?`<circle class="can" cx="${x}" cy="${Y}" r="${r+4}" fill="none" stroke="#ffd23f" stroke-width="2"/>`:''}<circle cx="${x}" cy="${Y}" r="${r}" fill="${on?'#fff':'#15171c'}" stroke="${on?'#15171c':s.color}" stroke-width="2.5"/></g>`};
   const rank=Skills.perks(k)[0];o+=c(bx[0],Y,0,Math.min(3,rank+1),8);if(rank)o+=`<g pointer-events="none"><circle cx="${bx[0]}" cy="${Y}" r="8" fill="${s.color}" stroke="#15171c" stroke-width="2"/><text x="${bx[0]}" y="${Y+4}" text-anchor="middle" style="fill:${s.ink};font-size:11px">${rank}</text></g>`;
   [-1,1].forEach((z,b)=>[1,2,3].forEach(n=>o+=c(bx[n],Y+z*d,b+1,n)));o+=c(bx[4],Y,3,1,9);
   // The train on the line is the skill's level.
   if(s.on&&Skills.level(k)>10&&Skills.level(k)<100){const x=X(Skills.level(k)+Skills.part(k));trains+=`<g pointer-events="none"><rect x="${x-13}" y="${Y-8}" width="26" height="16" rx="5" fill="#f3f3f0" stroke="${s.color}" stroke-width="2.5"/><text x="${x}" y="${Y+4.5}" text-anchor="middle" class="n">${Skills.level(k)}</text></g>`}
  });
  T.forEach((t,i)=>{const r=TRANSFER[i],x=X(52),a=y(r)+H*.21,b=y(r+1)-H*.21,on=Skills.change(i),live=by[t[0]].on&&by[t[1]].on;o+=`<g class="st" data-i="${r}" data-s="t-${i}" ${live?'':'opacity=".4"'}><path d="M${x} ${a}V${b}" stroke="#f3f3f0" stroke-width="15" stroke-linecap="round"/><path d="M${x} ${a}V${b}" stroke="${on?'#f3f3f0':'#15171c'}" stroke-width="10" stroke-linecap="round"/></g>`});
  o+=`<path d="M${bx[0]} ${y(12)}H${bx[4]}" stroke="#a9aeb8" stroke-width="5" stroke-dasharray="9 7" opacity=".4"/>`+trains;
  map.setAttribute('viewBox',`0 0 ${w} ${h}`);map.setAttribute('height',h);map.innerHTML=o
 }
 /* Dev mode's panel, if it is there: levels without the shooting. */
 addEventListener('load',()=>{
  if(typeof DevUI==='undefined'||!DevUI.add)return;
  DevUI.add('you',function(){
   const all=n=>()=>{for(const s of S)if(s.on)Skills.set(s.id,n)};
   return this.h('Skills',`level ${Skills.me()}, ${Skills.points()} points`)+this.seg([this.b('+1 perk point',()=>Skills.gift(1)),this.b('+20 perk points',()=>Skills.gift(20)),this.b('Skill map (K)',()=>{this.close();open()})])
    +this.seg([10,30,50,70,100].map(n=>this.b('All skills to '+n,all(n))))+this.seg([this.b('+50 XP for what’s in hand',()=>{const k={handgun:'hg',rifle:'ri',smg:'sm',heavy:'he',shotgun:'sh',knife:'kn',blunt:'bl',thrown:'th',bow:'th'}[Guns.kind(Game.arms()[Game.wpn])];if(k)Skills.gain(k,50)})])
  })
 });
 return {init,open,draw,get dialog(){return dialog}}
})();
