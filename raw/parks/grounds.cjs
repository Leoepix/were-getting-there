// node raw/parks/grounds.cjs REPO OUT U_V ... : map/ground pages as raw 2048x2048 class grids (rows = z)
const fs=require('fs');const [,,repo,out,...L]=process.argv;const odds=new Uint16Array(new Uint8Array(fs.readFileSync(repo+'/map/ground/odds.bin')).buffer);
const src=fs.readFileSync(repo+'/js/ground-cover.js','utf8');const a=src.indexOf(' function decode('),b=src.indexOf(' function tile(');
const decode=new Function('odds','W0',src.slice(a,b)+';return decode')(odds,256);
for(const n of L){const f=`${repo}/map/ground/${n}.bin`;if(!fs.existsSync(f)){console.log('no',n);continue}
 const p=new Uint8Array(fs.readFileSync(f)).buffer,h=new DataView(p),body=264+h.getUint32(260,true)*8,G=new Uint8Array(2048*2048);
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){const k=i*8+j,x=h.getUint32(k*4,true),y=h.getUint32(k*4+4,true);if(x===y)continue;const q=new Uint8Array(65536);decode(new Uint8Array(p,body+x,y-x),0,q);for(let r=0;r<256;r++)G.set(q.subarray(r*256,r*256+256),(j*256+r)*2048+i*256)}
 fs.writeFileSync(`${out}/${n}.u8`,G)}
