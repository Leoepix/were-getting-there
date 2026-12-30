const field=id=>document.getElementById(id),value=id=>field(id).value.trim();
field('mode').onchange=()=>{field('multi').hidden=value('mode')==='solo';field('ip').hidden=value('mode')!=='join'};
field('go').onclick=async()=>{
 field('go').disabled=true;field('note').textContent='Starting…';
 try{field('note').textContent=await localGame.start({name:value('rider'),room:value('room'),address:value('address'),mode:value('mode')})||''}
 finally{field('go').disabled=false}
};
