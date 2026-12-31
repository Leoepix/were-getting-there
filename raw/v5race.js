/* every race end to end with the crude driver, then one rush job */
const G=Game,S=G.save,o=[];TT.start();await (0,eval)(await(await fetch('/raw/v5.js')).text());G.wetOff=1;S.cash=0;S.races={};
for(const [R,m] of RACES.filter(r=>!window.RK||window.RK.includes(r.id)).map((r,i)=>[r,['gt','muscle'][0]])){UI.card(null);Heat.wipe();if(G.veh){G.veh.gone=1;Drive.off(1)}G.toStreet(R.x,R.z,0);stp(3);
 Drive.on('car',R.x,R.z,0,{mot:MOTORS.gt?m:Object.keys(MOTORS).pop(),hp:100,hush:1,hot:0});stp(3);const pr=G.veh?1:0;Race.run(R);stp(62);let t=0,hit=0;const t0=S.cash;
 while(Miss.on&&t<R.bronze+5&&t<(window.RMAX||240)){const M=Miss.on,g=M.goal||M.g||M;let i=+((M.txt||'').match(/Gate (\d+)/)||[])[1]||1;const p=R.p[i],b=S.races[R.id];t+=runTo({x:p.x,z:p.z},60,()=>!Miss.on||!(Miss.on.txt||'').includes('Gate '+i+' '));if(!G.veh)break}
 o.push([R.id,Math.round(t),[R.gold,R.silver,R.bronze],S.races[R.id]||'none',S.cash-t0,G.veh?Math.round(G.veh.hp):'noveh']);}
const p=PLACES.find(p=>p.h&&p.h.food);G.toStreet(p.x,p.z+8,0);if(G.veh){G.veh.gone=1;Drive.off(1)}Jobs.rush(p);const j=Jobs.j;if(j){const c=S.cash,r=[j.d|0,j.t|0];G.toStreet(S.wp.x,S.wp.z,0);stp(400);o.push(['rush',r,'paid',S.cash-c,'job over',!Jobs.j])}
return o
