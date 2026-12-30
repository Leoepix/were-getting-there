// Run with ./j -f flow-stops.js > stops.json after boot.
const routes = {};
for (const l of Object.values(LN)) if (['bus','tless'].includes(l.kind))
  routes[l.id]=l.st.map(s=>[s.name,s.x,s.z,s.s]);
return JSON.stringify({routes});
