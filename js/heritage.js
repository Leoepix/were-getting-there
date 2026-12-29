/* Historic corridors, not survey-grade track geometry. Stations are approximate geographic waypoints.
   Sources and the distinction between discontinued service and active freight are in docs/heritage.md. */
'use strict';
const HERITAGE = [
  ['h23','23 · Germantown Avenue','PTC / SEPTA','tram','Rail service suspended 1992; historic north–south corridor.',[['Chestnut Hill',40.075,-75.207],['Mount Airy',40.059,-75.188],['Germantown',40.035,-75.174],['North Philadelphia',39.993,-75.150],['Reading Terminal',39.953,-75.159],['South Philadelphia',39.925,-75.163]]],
  ['h56','56 · Erie–Torresdale','PTC / SEPTA','tram','Erie and Torresdale streetcar service suspended 1992.',[['Hunting Park',40.016,-75.153],['Erie & Broad',40.008,-75.151],['Erie & Kensington',40.003,-75.109],['Torresdale Avenue',40.018,-75.079],['Tacony',40.032,-75.043]]],
  ['h71','71 · Media–Folsom','PRT','tram','1936 map: trolley via Rose Valley, Swarthmore and Morton; closed 1938.',[['Media',39.918,-75.389],['Rose Valley',39.895,-75.384],['Swarthmore',39.902,-75.348],['Morton',39.909,-75.324],['Folsom',39.891,-75.326]]],
  ['h72','72 · Folsom–Essington','PRT','tram','1936 map: trolley via Lincoln and Wanamaker avenues; closed 1938.',[['Folsom',39.891,-75.326],['Prospect Park',39.884,-75.308],['Essington',39.861,-75.300]]],
  ['h37','37 · Chester Short Line','PRT / PTC','tram','1936 map: Chester–Eddystone–Essington–Lester–Eastwick; lost rail service.',[['Chester',39.849,-75.355],['Eddystone',39.860,-75.339],['Essington',39.861,-75.300],['Lester',39.871,-75.283],['Eastwick',39.891,-75.242],['Elmwood',39.916,-75.225]]],
  ['h76','76 · MacDade Boulevard','PRT','tram','Converted to buses by 1935; recreate the earlier street railway.',[['Chester',39.855,-75.361],['Ridley Township',39.878,-75.336],['Folsom',39.891,-75.326],['Glenolden',39.902,-75.288],['Collingdale',39.913,-75.276],['Darby',39.919,-75.261]]],
  ['h77','77 · Media–Chester via Brookhaven','PRT','tram','Shown as bus in 1936 after conversion that year.',[['Media',39.918,-75.389],['Middletown',39.906,-75.410],['Brookhaven',39.870,-75.382],['Parkside',39.864,-75.379],['Chester',39.849,-75.355]]],
  ['h78','78 · Darby–Yeadon','PRT','tram','Former Darby–Lansdowne street railway via Union and Wycombe.',[['Darby',39.919,-75.261],['Yeadon',39.931,-75.254],['Lansdowne',39.938,-75.271]]],
  ['hangora','Angora–Media via Baltimore Pike','Southern Pennsylvania Traction','tram','Red corridor on the 1930 map; former street railway.',[['Angora',39.940,-75.226],['Lansdowne',39.938,-75.272],['Clifton Heights',39.930,-75.296],['Springfield',39.921,-75.329],['Media',39.918,-75.389]]],
  ['hgr','Media–Glen Riddle','Southern Pennsylvania Traction','tram','1930 map: via Edgmont area, Middletown Road and Pennell Road.',[['Media',39.918,-75.389],['Elwyn',39.910,-75.414],['Lima',39.926,-75.443],['Glen Riddle',39.895,-75.438]]],
  ['hcm','Chester–Media via Providence Road','Southern Pennsylvania Traction','tram','1930 map: Providence Road through Garden City and Wallingford.',[['Chester',39.849,-75.355],['Garden City',39.875,-75.371],['Wallingford',39.902,-75.370],['Media',39.918,-75.389]]],
  ['hupland','Chester–Upland','Southern Pennsylvania Traction','tram','1930 map: Upland Avenue spur.',[['Chester',39.849,-75.355],['Upland',39.852,-75.380]]],
  ['hmarcus','Chester–Marcus Hook','Southern Pennsylvania Traction','tram','1930 map: southwest Chester streetcar corridor; regional extension toward Wilmington beyond this phase.',[['Chester',39.849,-75.355],['Highland Avenue',39.836,-75.391],['Marcus Hook',39.819,-75.419]]],
  ['hchester','69th Street–West Chester Pike','Red Arrow / P&WCT','tram','In-map phase of the former West Chester trolley; West Chester is beyond the map.',[['69th Street',39.961,-75.259],['Llanerch',39.971,-75.307],['Broomall',39.982,-75.356],['Newtown Square',39.987,-75.401]]],
  ['hardmore','69th Street–Ardmore','Red Arrow / P&WCT','tram','Restores the former Ardmore streetcar corridor.',[['69th Street',39.961,-75.259],['Llanerch',39.971,-75.307],['Oakmont',39.985,-75.309],['Ardmore',40.008,-75.290]]],
  ['hnewtown','Fox Chase–Newtown branch','Reading / SEPTA','rail','Former passenger branch north of Fox Chase; in-map phase ends near Bryn Athyn; Southampton and Newtown are beyond the map.',[['Fox Chase',40.076,-75.085],['Bryn Athyn',40.135,-75.067],['Southampton',40.174,-75.044]]],
  ['hbeth','Bethlehem branch','Reading / SEPTA','rail','Service north of Lansdale ended 1981. Future terrain required north of Lansdale; shown for planning only.',[['Fort Washington',40.138,-75.211],['Ambler',40.153,-75.222],['Penllyn',40.172,-75.239],['Gwynedd Valley',40.185,-75.255]]],
  ['hreading','Reading–Philadelphia corridor','Reading / SEPTA','rail','Existing passenger service to Norristown is not a deleted line. The lost extension west toward Reading is outside the map; planning only.',[['Reading Terminal district',39.953,-75.159],['East Falls',40.008,-75.188],['Manayunk',40.026,-75.225],['Conshohocken',40.072,-75.305],['Norristown',40.112,-75.342],['Reading',40.335,-75.927]]],
  ['hwawa','West Chester branch','PRR / SEPTA','rail','Future terrain required for the currently unserved Wawa–West Chester segment; planning only.',[['Wawa',39.901,-75.459],['Chester Heights',39.890,-75.477]]],
  ['hivy','Cynwyd–Ivy Ridge','PRR / Penn Central / SEPTA','rail','Passenger service beyond Cynwyd ended 1986; modern alignment preserves existing trail rather than removing it.',[['Cynwyd',40.011,-75.239],['Manayunk Bridge district',40.024,-75.232],['Ivy Ridge',40.035,-75.238]]],
  ['hfrank','Philadelphia & Frankford branch','Reading','rail','Former Frankford passenger branch, a modern connection from Crescentville.',[['Crescentville',40.040,-75.109],['Frankford',40.017,-75.091]]],
  ['hbo','B&O · Royal Blue local corridor','Baltimore & Ohio','rail','Former intercity passenger service; not a former SEPTA route. Local phase, no Baltimore service beyond the world.',[['24th & Chestnut',39.951,-75.179],['Southwest Philadelphia',39.919,-75.219],['Eastwick',39.889,-75.252],['Lester',39.871,-75.283],['Chester',39.849,-75.355]]]
].map(([id,name,operator,type,note,stops])=>({id,name,operator,type,note,stops}));
SAVE0_EXTRA.heritage = { supplies: 0 };
const Heritage = {
  byId(id){return HERITAGE.find(r=>r.id===id);},
  state(){return Game.save.heritage ||= {supplies:0};},
  owned(id){return Plus.S.r.find(r=>r.heritage===id);},
  requirement(e,old,l){return e.heritage && !Plus.S.free && l ? Math.max(0,Math.ceil(l.len/300)*2 + e.p.filter(p=>p[2]).length - (old?.materials||0)) : 0;},
  canSpend(n){return this.state().supplies>=n;},
  spend(n){this.state().supplies-=n; Plus.ed.materials=(Plus.old?.materials||0)+n;},
  purchase(n){if(!Plus.can()||!Number.isInteger(n)||n<=0||Game.save.cash<n*25)return false; Game.save.cash-=n*25; this.state().supplies+=n; Game.store(); UI.hud(); return true;},
  available(h){return !['hbeth','hreading','hwawa'].includes(h.id) && this.points(h).length>=2;},
  points(h){return h.stops.flatMap(([name,lat,lon])=>{const [x,z]=geoXZ(lat,lon); if(x < -6950||x>6950||z < -6350||z>7550)return [];return [[x,z,1,name]];});},
  preview(id){
    const h=this.byId(id); if(!Plus.can()||!h||!this.available(h)||this.owned(id)||Plus.S.r.length>=MAXR)return;
    const p=this.points(h); if(p.length<2){UI.toast('Outside the game map','This corridor needs future terrain.',3);return;}
    let n=1;while(Plus.S.r.some(r=>r.id==='S'+n))n++;
    Plus.ed={id:'S'+n,t:h.type,c:h.type==='rail'?'#885a38':'#2e947b',p:[],heritage:id,n:h.name}; Plus.old=null; Plus.un=[]; Plus.sel=-1; Plus.tool=1;
    for(const a of p){const q=h.type==='tram'?Plus.snap(a[0],a[1],1):a; if(q)Plus.ed.p.push([q[0],q[1],1,a[3]]);}
    Plus.calc(); this.show=false; Plus.panel();MapV.ask();
  }
};
{const panel=Plus.panel;Plus.panel=function(){
  panel.call(this); const el=$('mapinfo'); if(!el||!this.on||!this.can())return;
  const box=document.createElement('section');box.className='heritage-panel';
  if(this.ed?.heritage){
    const h=Heritage.byId(this.ed.heritage), m=Heritage.requirement(this.ed,this.old,this.plan?.l);
    if(!h)return;el.querySelectorAll('[data-t]').forEach(b=>b.disabled=true);box.innerHTML='<h3>'+esc(h.name)+'</h3><p>'+esc(h.operator)+' · '+esc(h.note)+'</p><p>Rail supplies: '+m+' required · '+Heritage.state().supplies+' in stock ($25 each).</p><p class="dim">Modern reconstruction: adjust points to avoid obstacles. Regional track uses grade-separated bridges.</p>';
    const go=$('p-go');if(go&&m&&!Heritage.canSpend(m))go.disabled=true;
    const b=document.createElement('button'); b.textContent='Purchase 10 supplies ($250)';b.onclick=()=>{if(!Heritage.purchase(10))UI.toast('Not enough money','Supplies cost $250.',2);this.panel();};box.append(b);el.prepend(box);
    return;
  }
  if(this.ed)return;
  const restored=HERITAGE.filter(h=>Heritage.owned(h.id)).length;
  box.innerHTML='<h3>Restore Philadelphia</h3><p>'+restored+' / '+HERITAGE.filter(h=>Heritage.available(h)).length+' buildable historical corridors open · '+Heritage.state().supplies+' supplies</p><button class="big" id="heritage-toggle">'+(Heritage.show?'Hide':'Explore')+' historical routes</button>';
  if(Heritage.show){const list=document.createElement('div');for(const h of HERITAGE){const b=document.createElement('button');b.className='big';b.style.marginTop='6px';b.textContent=h.name+(Heritage.owned(h.id)?' ✓':!Heritage.available(h)?' · Future terrain':'');b.disabled=!!Heritage.owned(h.id)||!Heritage.available(h)||this.S.r.length>=MAXR;b.title=h.operator+' — '+h.note;b.onclick=()=>Heritage.preview(h.id);list.append(b);}box.append(list);}
  el.prepend(box);$('heritage-toggle').onclick=()=>{Heritage.show=!Heritage.show;this.panel();};
};}
