// Print the hand-fitted interchange roads (js/interchange.js) for lay.py.
const fs=require('fs'),vm=require('vm'),zlib=require('zlib'),path=require('path'),root=path.join(__dirname,'../..');
const c={clamp:(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp:(a,b,t)=>a+(b-a)*t,tkey:(i,j)=>i*4096+j,Survey:{data:{tiles:{}}},
 Geography:{graph:JSON.parse(zlib.inflateRawSync(fs.readFileSync(root+'/map/network.bin')))}};
vm.runInNewContext(fs.readFileSync(root+'/js/interchange.js','utf8')+`;Interchange.prepare();out=JSON.stringify(Interchange.dump())`,c);
process.stdout.write(c.out);
