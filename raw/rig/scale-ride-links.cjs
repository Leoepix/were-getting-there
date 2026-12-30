const {capture}=require('./scale-transit.cjs');
const base=require('./scale-transit.json');
capture(true,()=>{
  const links=()=>LIST.slice().sort().map(id=>LN[id].st.map(st=>st.xf.map(s=>s.line.id+'#'+s.i).sort()));
  const before=links();
  linkStops();
  return {before,after:links()};
}).then(({before,after})=>{
  const expected=base.map(l=>l.visits.map(v=>v[6]));
  const difference=a=>a.flatMap((visits,i)=>visits.flatMap((v,j)=>JSON.stringify(v)===JSON.stringify(expected[i][j])?[]:[{line:base[i].id,stop:j,expected:expected[i][j],actual:v}]));
  const pre=difference(before),post=difference(after);
  console.log(JSON.stringify({before:pre.length,after:post.length,examples:post.slice(0,3)}));
  if(pre.length || post.length) process.exitCode=1;
}).catch(e=>{console.error(e);process.exitCode=1;});
