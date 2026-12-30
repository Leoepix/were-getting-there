/* Evaluate after raw/t2.js on a disposable browser page. */
(() => {
  TT.start();
  const check=(ok,msg)=>{if(!ok)throw Error(msg);};
  const P=Game.P, passed=[];
  const outdoors=()=>{
    for(const x of [-50000,14001,15000,17000,20000,22000,50000])
      check(!SceneSpace.at(x,0) && !SceneSpace.reserved(x,0),'outdoor sentinel '+x);
  };
  const visit=(name,room,center,enter)=>{
    check(!Under() && !SceneSpace.at(center,0),'uninvited '+name);
    enter();
    check(Under()===room && SceneSpace.at(P.x,P.z)===room,'entry '+name);
    check(!roadAt(P.x,P.z) && !Game.wet(P.x,P.z),'city in '+name);
    check(Math.abs(groundY(P.x,P.z,P.y+.1)-P.y)<1,'floor '+name);
    check(Number.isFinite(terr(P.x,P.z)) && hoodAt(P.x,P.z).n,'terrain '+name);
    check(!SceneSpace.at(center,600) && !SceneSpace.at(center+2000,0),'leaked '+name);
    outdoors();
    Game.step(.03);
    room.out();
    check(!Under() && !SceneSpace.reserved(P.x,P.z) && W.city.visible,'exit '+name);
    Game.step(.03);
    passed.push(name);
  };
  outdoors();
  const entry={x:P.x,z:P.z,ry:P.yaw};
  visit('inn',Inn,IX,()=>Inn.enter('cityhall',1));
  visit('vault',Vault,VX,()=>Vault.enter(Object.keys(BANKS)[0],'quiet'));
  visit('dungeon',Dungeon,DX,()=>Dungeon.enter(0));
  visit('guest',GuestFight,SceneSpace.guest,()=>GuestFight.enter(entry,0,true));
  return passed;
})()
