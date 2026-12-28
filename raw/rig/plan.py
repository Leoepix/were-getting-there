#!/usr/bin/env python3
"""plan.py name x,z[,half] ...: a drawing from straight above of the roads (grey), railways (red tunnel, brown cut, black ground, blue raised) and bus routes with no street (green), with heights, to see why something clips. Needs a page on $P"""
import sys,json,subprocess,os
from PIL import Image,ImageDraw
here=os.path.dirname(os.path.abspath(__file__)); pl=[]
for a in sys.argv[2:]:
    q=[float(v) for v in a.split(',')]; pl.append(q+[45] if len(q)<3 else q)
js='''const out=[];for(const [x,z,R] of %s){const o={r:[],l:[]},near=(a,b)=>Math.abs(a-x)<R+12&&Math.abs(b-z)<R+12;for(const r of ROADS){if(r.gone)continue;let c=[];for(let s=0;;s=Math.min(s+4,r.len)){const p=r.pos(s);if(near(p.x,p.z))c.push([+p.x.toFixed(1),+p.z.toFixed(1),+r.hs(s).toFixed(1),r.kd(s)]);else if(c.length){o.r.push([r.i,r.n,r.w,c]);c=[]}if(s>=r.len)break}if(c.length)o.r.push([r.i,r.n,r.w,c])}
for(const id in LN){const l=LN[id];const bus=l.kind==='bus'||l.kind==='tless';let c=[];for(let i=0;i<l.n;i+=2){const s=i*DS;if(near(l.X[i],l.Z[i])&&(!bus||l.RR&&l.RR[i]<0))c.push([+l.X[i].toFixed(1),+l.Z[i].toFixed(1),+l.y(s).toFixed(1),l.K[i],+l.off(s).toFixed(1),l.dup?l.dup[i]:0]);else if(c.length){o.l.push([id,bus?1:0,c]);c=[]}}if(c.length)o.l.push([id,bus?1:0,c])}out.push(o)}return out'''%json.dumps(pl)
f='/tmp/plan_%s.js'%sys.argv[1]; open(f,'w').write(js)
t=subprocess.run([here+'/j','-f',f],capture_output=True,text=True).stdout.split('\nPAGE')[0]; D=json.loads(t)
N=760; cols=min(2,len(pl)); im=Image.new('RGB',(N*cols,N*((len(pl)+cols-1)//cols)),'#dfe5d8')
KC={0:'#111',1:'#8a4a10',2:'#d22',3:'#1560d0',4:'#333',9:'#606'}
for n,(q,o) in enumerate(zip(pl,D)):
    t=Image.new('RGB',(N,N),'#dfe5d8'); d=ImageDraw.Draw(t); k=N/2/q[2]; P=lambda a,b:((a-q[0])*k+N/2,(b-q[1])*k+N/2)
    for i,nm,w,c in sorted(o['r'],key=lambda r:max(v[2] for v in r[3])):
        pts=[P(v[0],v[1]) for v in c]; hi=c[len(c)//2][3]==3
        d.line(pts,fill='#8fa0c0' if hi else '#a8a8a8',width=int(w*2*k),joint='curve'); d.line(pts,fill='#ffd',width=1)
        for j in range(0,len(c),4): d.text(pts[j],'%s k%d'%(c[j][2],c[j][3]),fill='#024')
        d.text((pts[len(pts)//2][0],pts[len(pts)//2][1]+11),'%d %s'%(i,nm[:16]),fill='#900')
    for id,b,c in o['l']:
        if len(c)<2: continue
        pts=[P(v[0],v[1]) for v in c]
        for j in range(1,len(c)): d.line(pts[j-1:j+1],fill='#080' if b else KC.get(c[j][3],'#000'),width=2 if c[j][5] else 4)
        if not c[len(c)//2][5] or b:
            for j in range(3,len(c),14): d.text((pts[j][0]+4,pts[j][1]-10),'%s %s k%d'%(id,c[j][2],c[j][3]),fill='#080' if b else '#000')
    d.text((6,6),'%s,%s half %s'%(q[0],q[1],q[2]),fill='#000'); im.paste(t,(N*(n%cols),N*(n//cols)))
im.save(here+'/../../shots/plan_%s.png'%sys.argv[1]); print('ok')
