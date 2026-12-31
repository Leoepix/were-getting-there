const G=Game,S=G.save,log=[],L=(...a)=>log.push(a.join(' ')),clk=id=>{const b=$(id);if(!b){L('NO',id);return}b.click()};
UI.card(null);Heat.wipe();
/* carjack */
TT.geo(39.952,-75.18,0,.5,0);stp(200);let c=Cars.a.filter(c=>c.r&&c.f>.8).sort((a,b)=>Math.hypot(a.x-G.P.x,a.z-G.P.z)-Math.hypot(b.x-G.P.x,b.z-G.P.z))[0];c.v=0;c.hold=1;G.P.x=c.x-Math.cos(c.a)*1.9;G.P.z=c.z+Math.sin(c.a)*1.9;stp(3);L('jack prompt',ptx(),c.k,c.v.toFixed(1));const n0=Cars.a.filter(c=>c.r).length;G.act&&G.act();stp(120,.03,autoW);L('jacked',G.veh&&G.veh.mot,G.veh&&G.veh.col,'heat',Heat.n,'runner',Steal.runs.length,'traffic',n0,Cars.a.filter(c=>c.r).length);
/* parked again and back in */
Heat.wipe();Drive.off();stp(5);L('off',ptx());G.act&&G.act();stp(5);L('hot again',G.veh&&G.veh.hot,G.veh&&G.veh.mot);
/* body shop */
const B=BODYSHOPS[0],q=L2W(B.P,-2.6,-3);S.cash=10;G.P.x=q.x;G.P.z=q.z;G.veh.v=0;stp(10);L('shop',ptx());G.act();clk('b1');L('poor respray cash',S.cash);clk('b3');L('poor paper',S.garage.length);S.cash=5000;clk('b3');L('paper',JSON.stringify(S.garage),S.cash,G.veh.hot,G.veh.own,UI.open);
stp(10);G.act();L('again',$('card').innerText.replace(/\n/g,'|').slice(0,200));clk('b1');L('respray',S.cash,S.garage[0].col);
/* dealer */
const D=DEALERS[0];Drive.off();const p=L2W(D.P,D.P.spots[0][0],D.P.spots[0][1]);G.P.x=p.x;G.P.z=p.z;S.cash=100;stp(12);L('dealer',ptx());G.act();clk('db');L('poor',S.garage.length,S.cash);S.cash=1300;clk('db');L('bought',S.garage.length,S.cash,G.veh&&G.veh.mot,G.veh&&G.veh.own);S.cash=1e5;stp(5);Drive.off();Deal.show(D,'ridge');clk('db');L('full garage',S.garage.length,S.cash);$('dt').value='0';$('dt').onchange({target:$('dt')});L('trade',$('card').innerText.match(/\$[^\n]*/)[0]);clk('db');L('traded',S.garage.map(g=>g.m).join(),S.cash);
/* test drive */
Deal.show(DEALERS[4],'comet');clk('dd');await WAIT(900);stp(20);L('test',Miss.on&&Miss.on.n,G.veh&&G.veh.mot,G.veh&&G.veh.test);Miss.on.t=.1;stp(5);await WAIT(900);stp(5);L('after',!!Miss.on,!!G.veh,hoodAt(G.P.x,G.P.z).n,S.garage.length);
Deal.show(DEALERS[4],'comet');clk('dd');await WAIT(900);stp(20);Drive.off();stp(5);await WAIT(900);stp(5);L('test, got out',!!Miss.on,!!G.veh,SHARES.filter(s=>!s.taken&&s.mot).map(s=>s.own+s.mot).join());
Motor.pick();L('pick',$('card').querySelectorAll('[data-i]').length);$('card').querySelector('[data-i="1"]').click();stp(5);L('called',G.veh&&G.veh.mot);
/* wreck */
G.veh.hp=5;Motor.crash(G.veh,30);L('wreck',G.veh.hp,S.garage.map(g=>g.hp));Drive.off();Motor.call(S.garage[1]);L('tow',S.cash,G.veh.hp);
/* bust */
S.cash=300;Heat.n=2;Heat.bust();await WAIT(1400);L('bust',S.cash,!!G.veh,UI.open,S.garage.length);UI.card(null);
/* save */
G.store();const sv=JSON.parse(localStorage.getItem(CityScale.save));L('saved',JSON.stringify(sv.garage));
/* ko in a mission */
return log.join('\n')
