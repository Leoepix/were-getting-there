// The actual title and pause scripts, with a controllable media element and DOM.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
test('title and pause share the same audio, retry autoplay and stop when play begins',()=>{
 const media=[],docEvents={},events={},nodes={},dialogs=[],radio=[],timers=[];
 const node=()=>{
  const e={style:{display:'none'},dataset:{},children:[],open:false,handlers:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},setAttribute(){},append(){},prepend(){},replaceWith(){},insertAdjacentHTML(){},remove(){},focus(){},contains(){return false},getContext(){return {}},
   querySelector(s){return (this.queries??={})[s]??=node()},querySelectorAll(){return []},closest(){return this},
   addEventListener(k,f){this.handlers[k]=f},showModal(){this.open=true},close(){this.open=false;this.handlers.close?.()}};
  Object.defineProperty(e,'innerHTML',{get(){return this.html||''},set(s){this.html=s;this.children=[...s.matchAll(/<button type="button" data-row="([^"]+)"/g)].map(m=>{const b=node();b.dataset.row=m[1];return b})}});
  return e
 };
 const document={body:node(),documentElement:{style:{setProperty(){}}},hidden:false,createElement(tag){const e=node();e.firstElementChild=node();if(tag==='dialog')dialogs.push(e);return e},querySelector(){return dialogs.find(d=>d.open)||null},addEventListener(k,f){docEvents[k]=f}};
 const $=id=>nodes[id]??=node();
 class Audio {
  constructor(src){this.src=src;this.paused=true;this.currentTime=0;this.attempts=0;this.stops=0;media.push(this)}
  play(){if(++this.attempts===1)return Promise.reject(new Error('autoplay blocked'));this.paused=false;return Promise.resolve()}
  pause(){this.paused=true;this.stops++}
 }
 const Ride={when:0,cash:0,store(){}},Game={P:{x:0,y:0,z:0,yaw:0,pitch:0},save:{stamps:{},stats:{time:0}}};
 const intro={calls:0,after:null,play(f){this.calls++;if(f)this.after=f},on:false};
 const env={Game,LaunchIntro:intro,Loadout:{},localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,removeItem(){}},location:{search:''},navigator:{webdriver:false},URLSearchParams,document,Audio,$,esc:s=>s,$n:n=>String(n),Skills:{me:()=>1},HUBS:[],Ride,Rebuild:{},W:{cam:{getWorldPosition:v=>v},day:.48},THREE:{Vector3:class{set(){return this}}},performance:{now:()=>2000},Dev:{near:()=>({h:'Philadelphia'})},Stations:{},DevUI:{clock:()=>''},UI:{},Inp:{},Driver:{loud(){}},CarRadio:{pauseMenu:on=>radio.push(on)},Tunes:{mix(){}},Event:class{},dispatchEvent(){},addEventListener(k,f){events[k]=f},setTimeout(f,ms){timers.push({f,ms});return timers.length},clearTimeout(){},clearInterval(){},setInterval(){assert.fail('the old title synthesizer must not be scheduled')}};
 const ctx=vm.createContext(env);
 for(const name of ['audio','main-menu','hud'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../../js',name+'.js'),'utf8'),ctx);
 const {Snd,MainMenu,Hud}=vm.runInContext('({Snd,MainMenu,Hud})',ctx);
 Snd.ctx={state:'running',suspend(){this.state='suspended'},resume(){this.state='running'}};
 Snd.init=()=>Snd.ctx.resume();Snd.play=()=>{};Snd.master={gain:{value:.8}};
 let synthTicks=0;Snd.score={tick(){synthTicks++}};
 Hud.init(node());const [title,pause]=dialogs;
 assert.equal(media.length,0);
 let started=0;MainMenu.prepare();assert.equal(intro.calls,1);MainMenu.boot(()=>started++);
 assert.equal(MainMenu.on,false);assert.equal(media.length,0);intro.after();
 assert.equal(MainMenu.on,true);assert.equal(media.length,1);
 const a=media[0];assert.equal(a.src,'audio/pause/menu.mp3');assert.equal(a.loop,true);assert.equal(a.paused,true);
 // Initial autoplay may be blocked; a real title interaction retries it.
 title.handlers.pointerdown();assert.equal(a.paused,false);assert.equal(a.attempts,2);
 Snd.seq();assert.equal(synthTicks,0);
 docEvents.visibilitychange();document.hidden=true;docEvents.visibilitychange();assert.equal(a.paused,true);
 document.hidden=false;docEvents.visibilitychange();assert.equal(a.paused,false);
 Hud.settings().querySelector('[type=range]').oninput({target:{value:.5}});assert.equal(a.volume,.4);
 a.currentTime=37;title.handlers.click({target:title.querySelector('nav').children[0]});
 assert.equal(started,1);assert.equal(MainMenu.on,false);assert.equal(a.paused,true);assert.equal(radio.at(-1),false);
 Snd.seq();assert.equal(synthTicks,1);
 timers.findLast(t=>t.ms===450).f();
 assert.equal(Hud.open(),true);assert.equal(media.length,1);assert.equal(a.currentTime,37);assert.equal(a.paused,false);
 // Native dialog close events are queued: the title can open before that event.
 pause.open=false;const stops=a.stops;MainMenu.open();pause.handlers.close();
 assert.equal(MainMenu.on,true);assert.equal(intro.calls,2);assert.equal(media.length,1);assert.equal(a.stops,stops);assert.equal(a.paused,false);assert.equal(radio.at(-1),true);
 title.handlers.click({target:title.querySelector('nav').children[0]});
 assert.equal(MainMenu.on,false);assert.equal(a.paused,true);assert.equal(radio.at(-1),false);
});
