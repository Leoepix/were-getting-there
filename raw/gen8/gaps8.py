"""gaps8.py: where a route still has no street under it, a real street is missing. Adds those pieces to js/streets8.js. Run after routes8.py; then everything that counts roads must be baked again."""
import json,math,os,re,importlib.util
R=os.path.dirname(os.path.abspath(__file__))+'/..';sp=importlib.util.spec_from_file_location('r8',R+'/gen8/routes8.py');r8=importlib.util.module_from_spec(sp);sp.loader.exec_module(r8)
O=json.load(open('/tmp/routes8.json'));NM={'7':'South Columbus Boulevard','17':'North Columbus Boulevard','29':'South Columbus Boulevard','44':'Neill Drive','49':'South 30th Street','L1_OWL':'North 30th Street','448':'Vine Street','K':'Kelly Drive'};done=[];P=R+'/../js/streets8.js'
for id,o in O.items():
    for k,q in enumerate(o['r']):
        if q[0]>=0:continue
        x=o['x'][q[1]];a=o['r'][k-1] if k else None;b=o['r'][k+1] if k+1<len(o['r']) else None
        if not a or not b:print(id,'open end',len(x)*8,x[0]);continue
        ra,rb=r8.RD[a[0]],r8.RD[b[0]];A=r8.at(ra,a[2]);B=r8.at(rb,b[1]);x=[list(A)]+[p for p in x if math.dist(p,A)>5 and math.dist(p,B)>5]+[list(B)];L=sum(math.dist(u,v) for u,v in zip(x,x[1:]));dh=abs(r8.hat(ra,a[2])-r8.hat(rb,b[1]))
        if any(math.dist(d[0],A)<9 and math.dist(d[1],B)<9 or math.dist(d[1],A)<9 and math.dist(d[0],B)<9 for d in done):continue
        n=ra['n'] if ra['cl'] and ra['n'] else rb['n'] if rb['cl'] else '';n=NM.get(id,n) if not(id=='L1_OWL' and ra['n']!='Market Street') else n;c=max(2,min(4,max(ra['cl'],rb['cl'])));ok=ra['cl'] and rb['cl'] and L<190 and dh<6 or L<60 and ra['cl'] and rb['cl']
        print(id,ra['n'],ra['cl'],'>',rb['n'],rb['cl'],f'L {L:.0f} dh {dh:.1f}',[round(v) for v in A],'ADD' if ok else '-')
        if ok:done.append((A,B,n,c,[[round(u,1),round(v,1)] for u,v in x]))
json.dump([d[2:] for d in done],open(R+'/gen8/gaps8.json','w'))
s=open(P).read().split('/*gaps*/')[0].rstrip();G=[]
for A,B,n,c,x in done:
    q=[(round(u*2),round(v*2)) for u,v in x];G.append([n,c,*q[0]]+[v for a,b in zip(q,q[1:]) for v in(b[0]-a[0],b[1]-a[1])])
import sys
if "-n" not in sys.argv:open(P,'w').write(s+'\n/*gaps*/(()=>{for(const [n,...r] of '+json.dumps(G,ensure_ascii=False,separators=(',',':'))+'){let k=STR.n.indexOf(n);if(k<0){k=STR.n.length;STR.n.push(n)}STR.r.push([k,...r])}})();\n');print(len(G),'streets added')
