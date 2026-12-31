/* start, finish and reset missions from the dev panel. window.PART picks half of them */
const o=[],W8=t=>new Promise(r=>setTimeout(r,t)),G=Game;G.hold=true;if(G.mode==='title')G.begin(false);await W8(900);for(let i=0;i<60&&(UI.fading||!G.space);i++)await W8(100);UI.card(null);if(Talk.on)Talk.end(1);if(!Dev.on){if(G.mode!=='street')Dev.leave(),G.toStreet(0,60,0,{full:true});G.step(.05);Dev.toggle();}if(!Dev.on)return 'dev mode did not open';DevUI.open('ms');
const clear=async()=>{if(G.mode==='mini'){Mini.stop&&Mini.stop();if(G.mode==='mini')G.afterMini()}if(Talk.on)Talk.end(1);UI.card(null);DevUI.stop();if(Under()){Under().out()}if(Final.on){Combat.end(true);Final.end()}for(let i=0;i<30&&UI.fading;i++)await W8(100);Mates.a.slice().forEach(m=>Mates.drop(m.id))};
const what=()=>[Open9.on&&'film',Dungeon.on&&'dungeon '+Dungeon.k,Vault.on&&'vault',Inn.on&&'inside '+Inn.k,typeof Ev8!=='undefined'&&Ev8.a.length&&'event '+Ev8.a[0].k,Miss.on&&'miss:'+Miss.on.n,Talk.on&&'talk:'+Talk.who,G.mode==='mini'&&'game',UI.open==='card'&&'card:'+($('card').querySelector('h2')||{}).textContent,Combat.on&&'fight',Final.on&&'final'].filter(Boolean).join(' ');
const L=DevUI.missions().map(m=>[m.k,m.n]).filter(m=>PART?/Stamps|Venues/.test(m[0]):!/Stamps|Venues/.test(m[0])).filter(m=>!window.PICK||PICK.test(m[1]));let ok=0;
for(const [k,n] of L.slice(FROM,FROM+14)){const g=()=>DevUI.missions().find(m=>m.k===k&&m.n===n);try{await clear();const F=[];
// Ambient events have no completion flag. Assert that the requested event
// actually spawns instead of expecting a persistent mission stamp.
const event=k==='Street events';
if(!event){g().fin();if(!g().d)F.push('fin');g().reset();if(g().d)F.push('reset');}
g().start();
if(event&&!Ev8.a.some(e=>Ev8.K[e.k]?.n===n))F.push('event did not spawn');let w='';for(let i=0;i<90&&!w;i++){await W8(60);if(!UI.open)G.step(.05);w=what()}if(!w)F.push('nothing started, mode '+G.mode);if(F.length)o.push(k+' '+n+': '+F.join(', '));else{ok++;o.push('  '+n+' > '+w.slice(0,60))}}catch(e){o.push(k+' '+n+' THREW '+e.stack.slice(0,300))}}
await clear();o.unshift(ok+' ok of '+L.slice(FROM,FROM+14).length+' ('+L.length+')');return o.join('\n')
