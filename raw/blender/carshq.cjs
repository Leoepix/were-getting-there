/* Takes the close-up cars out of js/mesheshq.js (made by buildhq.py on main) and packs them alone into js/meshescars.js,
   so the 1:1 build doesn't fetch 5 MB of trees, people and houses it doesn't draw.
   git show origin/main:js/mesheshq.js > /tmp/hq.js; node raw/blender/carshq.cjs /tmp/hq.js */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib');
const w={};w.window=w;vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),w);
const {dir,bin}=w.MESHDHQ,b=zlib.inflateRawSync(Buffer.from(bin,'base64')),out={},parts=[];let at=0;
for(const [k,[o,nv,ni,s,uv,limb]] of Object.entries(dir))if(/^(car|ride)_|^taxi$/.test(k)){
 // kit.py's order: position, index, normal, slot, then what cars don't have. Each starts on an even byte.
 if(uv||limb)throw Error(k+' has more than a car should');
 const even=n=>n+n%2,len=even(nv*6)+even(ni*2)+even(nv*3)+even(nv);
 out[k]=[at,nv,ni,s,0,0];parts.push(b.subarray(o,o+len));at+=len
}
const z=zlib.deflateRawSync(Buffer.concat(parts),{level:9}).toString('base64');
const file=path.join(__dirname,'..','..','js','meshescars.js');
fs.writeFileSync(file,`/* meshescars.js: the close-up cars and rides, modelled in Blender by raw/blender/buildhq.py, packed by raw/blender/carshq.cjs */\n'use strict';\nvar MESHDCARS = {"dir":${JSON.stringify(out)},"bin":"${z}"};\n`);
console.log(Object.keys(out).length,'models',Math.round(fs.statSync(file).size/1024),'KB');
