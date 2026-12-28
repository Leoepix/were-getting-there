#!/usr/bin/env python3
"""snaps.py out.jpg file.js : file.js holds snippets split by lines of '---'. Runs each in the page and saves a contact sheet of real screenshots (with the interface)."""
import sys,json,urllib.request,io
from PIL import Image
out,f=sys.argv[1:3];cols=int(sys.argv[3]) if len(sys.argv)>3 else 2
parts=[p for p in open(f,encoding='utf8').read().split('\n---\n') if p.strip()];ims=[]
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
for i,p in enumerate(parts):
    body='''const fs=process.getBuiltinModule('fs');const r=await p.evaluate(async()=>{if(!window._ns){window._ns=1;const s=document.createElement('style');s.textContent='*{transition:none!important;animation:none!important}';document.head.append(s)}for(const q of ['menu','title','load'])if($(q))$(q).style.display='none';$('hud').style.display='';$('hud').classList.remove('hide');const v=await (async()=>{%s})();renderFrame();return v});fs.writeFileSync('/tmp/_s.jpg',await p.screenshot({type:'jpeg',quality:85,timeout:60000}));return JSON.stringify(r)'''%p
    print(i,op.open(urllib.request.Request('http://localhost:9000/pw',data=body.encode()),timeout=300).read().decode().strip()[:900])
    ims.append(Image.open(io.BytesIO(open('/tmp/_s.jpg','rb').read())))
w,h=ims[0].size;o=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)))
for i,m in enumerate(ims):o.paste(m,((i%cols)*w,i//cols*h))
o.save(out,quality=85)
