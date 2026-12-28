"""stops8.py: picks which of each route's real stops the game keeps (about one every 130 units, always the ends, stations and shared corners) and writes js/routes8.js"""
import json,re,math,os
R=os.path.dirname(os.path.abspath(__file__))+'/..';O=json.load(open('/tmp/routes8.json'));RS=json.load(open('/tmp/railst.json'))
RD=json.load(open(R+'/roads8.json'))
import importlib.util
sp=importlib.util.spec_from_file_location('r8',R+'/gen8/routes8.py');r8=importlib.util.module_from_spec(sp);sp.loader.exec_module(r8);at=r8.at;RD=r8.RD
def nm(s):
    s=re.sub(r'\s+-\s*(FS|MB|MBFS|MBNS|NS|NB|SB|EB|WB)\b.*$','',s);s=re.sub(r'\s+(Boarding Area|North Berth|South Berth|Berth|Dropoff|dropoff).*$','',s);s=s.replace('Transit Ctr','Transit Center').replace('&  ','& ');return s.strip()
LAB={'BLVDDIR':'Blvd Direct','LUCYGO':'LUCY Gold','LUCYGR':'LUCY Green','L1_OWL':'L Owl','B1_OWL':'B Owl','FOX_BUS':'Fox Chase Bus'};COL={'BLVDDIR':'#7a1fa2','LUCYGO':'#c79a00','LUCYGR':'#2e8b45','L1_OWL':'#0a5f8f','B1_OWL':'#a84a12'}
pole={};out={};n=0
def P(o):
    p=[]
    for q in o['r']:
        if q[0]<0:p+=[tuple(a) for a in o['x'][q[1]]];continue
        r=RD[q[0]];k=max(1,int(abs(q[2]-q[1])//4));p+=[at(r,q[1]+(q[2]-q[1])*i/k) for i in range(k+1)]
    c=[0]
    for a,b in zip(p,p[1:]):c.append(c[-1]+math.dist(a,b))
    return p,c
import bisect
for id,o in sorted(O.items(),key=lambda t:-t[1]['trips']):
    p,c=P(o);S=[]
    for a,s in o['st0']:
        i=min(len(p)-1,bisect.bisect_left(c,s));x,z=p[i];q=0
        if any(math.hypot(x-u,z-v)<70 for u,v in RS):q+=3
        if 'Transit C' in a or 'Station' in a:q+=2
        k=(int(x//14),int(z//14))
        if any((k[0]+u,k[1]+v) in pole for u in(-1,0,1) for v in(-1,0,1)):q+=1.5
        S.append((nm(a),s,q,k))
    if len(S)<2:print('too few stops',id);continue
    K=[S[0]];i=0;L=S[-1][1]
    while True:
        c2=[(q[2]-abs(q[1]-K[-1][1]-130)/45,j) for j,q in enumerate(S) if j>i and 80<=q[1]-K[-1][1]<=230 and L-q[1]>=70]
        if not c2:
            j=next((j for j,q in enumerate(S) if j>i and q[1]-K[-1][1]>=80 and L-q[1]>=70),None)
            if j is None:break
        else:j=max(c2)[1]
        K.append(S[j]);i=j
    if S[-1][1]-K[-1][1]>30:K.append(S[-1])
    for q in K:pole[q[3]]=1
    e=[nm(o['e'][0]),nm(o['e'][1])];ge=[K[0][0],K[-1][0]];note=''
    if o['all'][1]:note='Runs on past the edge of the map'+(' to '+' and '.join(a for a,b in zip(e,ge) if a!=b) if e!=ge else '')+'.'
    q=out[id]={'n':o['n'],'k':o['k'],'e':ge,'a':o['all'][0],'r':[[v if i==0 else round(v) if abs(v-round(v))<.05 else v for i,v in enumerate(t)] for t in o['r']],'st':[[a,round(s)] for a,s,_,_ in K]}
    if o['x']:q['x']=o['x']
    if note:q['o']=note
    if id in LAB:q['l']=LAB[id]
    if id in COL:q['c']=COL[id]
    if id=='BLVDDIR':q['f']=1
    n+=len(K)
out=dict(sorted(out.items(),key=lambda t:(0,int(t[0])) if t[0].isdigit() else (1,0)))
s="/* routes8.js: every SEPTA bus and trackless trolley route that reaches the map, from SEPTA's schedule feed (Dec 2026), laid on the game's streets by raw/gen8/routes8.py and stops8.py. n name, k kind, e ends, a stops in real life, r [road, from, to], st stops kept, o note */\n'use strict';\nconst ROUTES8 = "+json.dumps(out,separators=(',',':'),ensure_ascii=False)+";\n"
open(R+'/../js/routes8.js','w').write(s);print(len(out),'routes',n,'stops',len(pole),'corners',len(s),'bytes')
