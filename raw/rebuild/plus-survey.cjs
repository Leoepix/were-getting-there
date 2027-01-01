/* map/plus.bin: how high land and roofs are, for SEPTA+ (js/plus-land.js), which
   lays lines through places that are not loaded.
     python3 play.py 8172 &  node raw/rebuild/plus-survey.cjs [port]
   Land: one height every 32 m, in half metres. Roofs: one every 8 m, in steps of
   2 m over the land, only where something stands 11 m or higher. Elevated roads
   count with the 5.5 m a truck needs. Run it again after the land or buildings change. */
const {chromium}=require('playwright'),fs=require('fs'),zlib=require('zlib'),port=process.argv[2]||8172;
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:320,height:200}});p.on('pageerror',e=>console.log(e.message.slice(0,200)));
  await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.fulfill({body:''}));
  await p.goto(`http://127.0.0.1:${port}/?noparks&notraffic`);await p.waitForFunction(()=>typeof Game!=='undefined'&&Game.mode==='street'&&document.querySelector('#report'),null,{timeout:180000});
  await p.evaluate(()=>{window.renderFrame=()=>{};window.requestAnimationFrame=()=>0;
   const X0=-24,Z0=-22,NX=42,NZ=36,G=window.G=new Int16Array((NX*32+1)*(NZ*32+1)).fill(-32768),R=window.R=new Map();
   const read=async n=>{const r=await fetch('map/'+n+'.bin');return r.ok?new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).json():{}};
   const W=NX*32+1,land=(x,z)=>{const u=Math.max(0,Math.min(W-1,Math.round(x/32-X0*32))),v=Math.max(0,Math.min(NZ*32,Math.round(z/32-Z0*32)));return G[v*W+u]/2};
   window.page=async(u,v)=>{
    const name=u+'_'+v,T={};let past=null;
    if(Suburbs.has(name))past=await Suburbs.page(name);
    const city=Geography.available.has(name)?await read(name):{},extra=city&&Geography.available.has(name)?await read('transit/'+name).catch(()=>({})):{};
    const all=[];for(const k in past?.tiles||{})all.push([k,past.tiles[k],past.tiles[k].transit]);for(const k in city)all.push([k,city[k],extra[k]]);
    for(const [k,t] of all){if(!t.h)continue;const [a,c]=un(+k);
     for(let m=0;m<=32;m+=8)for(let n=0;n<=32;n+=8){const x=a*4+n/8-X0*32,z=c*4+m/8-Z0*32;if(x<0||z<0||x>=W||z>NZ*32)continue;G[z*W+x]=Math.round(t.h[m*33+n]/50)}}
    return all
   };
   window.roofs=(all)=>{
    const mark=(x,z,top)=>{const h=top-land(x,z);if(h<11)return;const u=Math.floor(x/1024),v=Math.floor(z/1024),k=u+'_'+v;let r=R.get(k);if(!r)R.set(k,r=new Uint8Array(16384));const i=(Math.floor(z/8)-v*128)*128+Math.floor(x/8)-u*128;r[i]=Math.max(r[i],Math.min(255,Math.ceil(h/2)))};
    for(const [,t,e] of all){
     for(const o of t.b||[]){const top=window.top_(o,land);if(!(top>0))continue;const r=o[1][0];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;if(top-land(r[0][0],r[0][1])<9)continue;
      for(let n=0;n<r.length;n++){const [a,c]=r[n],[d,f]=r[(n+1)%r.length],m=Math.ceil(Math.hypot(d-a,f-c)/4)||1;for(let i=0;i<m;i++)mark(a+(d-a)*i/m,c+(f-c)*i/m,top);x0=Math.min(x0,a);x1=Math.max(x1,a);z0=Math.min(z0,c);z1=Math.max(z1,c)}
      for(let x=x0+4;x<x1;x+=8)for(let z=z0+4;z<z1;z+=8){let c=false;for(let n=0,m=r.length-1;n<r.length;m=n++)if((r[n][1]>z)!==(r[m][1]>z)&&x<(r[m][0]-r[n][0])*(z-r[n][1])/(r[m][1]-r[n][1])+r[n][0])c=!c;if(c)mark(x,z,top)}}
     for(const w of e?.way||[]){const [a,b,wd]=w,l=Math.hypot(b[0]-a[0],b[2]-a[2]),m=Math.ceil(l/4)||1;for(let i=0;i<=m;i++){const f=i/m,y=a[1]+(b[1]-a[1])*f+5.5;for(const o of[-wd/2,0,wd/2])mark(a[0]+(b[0]-a[0])*f-(b[2]-a[2])/(l||1)*o,a[2]+(b[2]-a[2])*f+(b[0]-a[0])/(l||1)*o,y)}}
    }
   }});
  await p.evaluate(()=>{window.un=k=>{const i=Math.round(k/4096);return [i,k-i*4096]};window.top_=(o,land)=>land(...o[1][0][0])+o[0]});
  for(const pass of[0,1])for(let u=-24;u<18;u++){
   await p.evaluate(async([pass,u])=>{for(let v=-22;v<14;v++){const n=u+'_'+v;if(!Suburbs.has(n)&&!Geography.available.has(n))continue;const a=await page(u,v);if(pass)roofs(a)}},[pass,u]);process.stdout.write('.')
  }
  const o=await p.evaluate(()=>{
   // Nothing known: as high as its neighbour to the west, so the steps stay small.
   const W=42*32+1,d=new Uint8Array(G.length*2);let n=0;for(let j=0;j<36*32+1;j++){let l=0;for(let i=0;i<W;i++){const k=j*W+i,v=G[k]===-32768?l:G[k],s=v-l;l=v;const z=s<0?-2*s-1:2*s;if(z<255)d[n++]=z;else{d[n++]=255;d[n++]=z&255;d[n++]=z>>8}}}
   const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};
   return {land:b64(d.subarray(0,n)),roofs:[...R].map(([k,r])=>[k,b64(r)])}});
  const land=Buffer.from(o.land,'base64'),head=Buffer.from(JSON.stringify({x:-24,z:-22,nx:42,nz:36,land:land.length,pages:o.roofs.map(r=>r[0])}));
  const size=Buffer.alloc(4);size.writeUInt32LE(head.length);const f=zlib.deflateRawSync(Buffer.concat([size,head,land,...o.roofs.map(r=>Buffer.from(r[1],'base64'))]),{level:9});
  fs.writeFileSync(__dirname+'/../../map/plus.bin',f);console.log('\n'+o.roofs.length+' pages with roofs, '+(f.length>>10)+' KB')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
