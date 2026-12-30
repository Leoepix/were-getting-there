/* Corrections laid over the railway data at load (raw/rebuild/stationfix.py
   writes map/station-fix.json): stations whose platforms, trains or houses
   stand elsewhere in the City's air photos. phases.cjs applies them too. */
const StationFix={
 apply(D,F){
  if(!F)return D;
  for(const s of F.set){const i=D.stations.findIndex(q=>q.n===s.n&&q.m===s.m);if(i<0){console.warn('No station to correct:',s.n);continue}D.stations[i]=s}
  if(F.extra)D.extra=F.extra;
  D.omit=[...new Set([...D.omit,...F.omit])];for(const i of F.omit)delete D.trim[i];Object.assign(D.trim,F.trim);
  D.poles=(D.poles||[]).filter(p=>!F.poles.some(([a,b,c,d])=>p[0]>a&&p[0]<b&&p[2]>c&&p[2]<d));
  for(const sv of D.services)(F.runs[sv.id]||[]).forEach((f,i)=>{
   const r=sv.runs[i];if(!r)return;
   if(f.add){
    // The kept part of the track, with the new end joined before or after it.
    let x=0,y=0,z=0;const P=[],out=[],open=d=>{let x=0,y=0,z=0;const o=[];for(let k=0;k<d.length;k+=3){x+=d[k];y+=d[k+1];z+=d[k+2];o.push([x,y,z])}return o},old=open(r.p),add=open(f.add),[a,b]=f.keep;
    P.push(...(a?add:[]),...old.slice(a,old.length-b),...(a?[]:add));for(const q of P){out.push(q[0]-x,q[1]-y,q[2]-z);[x,y,z]=q}r.p=out
   }
   r.st=r.st.map(q=>[q[0],f.st[q[0]]??q[1]+(f.shift||0),q[2],f.side?.[q[0]]??q[3]])
  });
  return D
 }
};
if(typeof module!=='undefined')module.exports=StationFix;
