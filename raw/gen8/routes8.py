"""routes8.py: lays every SEPTA bus and trackless trolley route on the game's own streets.
   in : raw/gtfs8.json (official feed), raw/roads8.json (every road the finished game has, from raw/gen8/roads8.js)
   out: js/routes8.js   BUS8 = {id:{n,k,e:[end,end],r:[[road,from s,to s]..],st:[[name,s]..],all:[stops in real life, off the map],x:[[x,z]..] pieces with no street}}
   For every 4 units of the real route it looks at the streets nearby and finds the chain of streets that stays closest and turns least (a Viterbi search)."""
import json,math,os,sys
import multiprocessing as mp
R=os.path.dirname(os.path.abspath(__file__))+'/..';G=json.load(open(R+'/gtfs8.json'));RD=json.load(open(R+'/roads8.json'))
inn=lambda x,z:-6860<x<6860 and -6240<z<7240
C=32;IDX={}
for i,r in enumerate(RD):
    p=r['p'];c=[0]
    for a,b in zip(p,p[1:]):c.append(c[-1]+math.dist(a,b))
    r['c']=c;r['len']=c[-1]
    if r.get('gone') or r['len']<3:continue
    for k,(a,b) in enumerate(zip(p,p[1:])):
        for X in range(int((min(a[0],b[0])-20)//C),int((max(a[0],b[0])+20)//C)+1):
            for Z in range(int((min(a[1],b[1])-20)//C),int((max(a[1],b[1])+20)//C)+1):IDX.setdefault((X,Z),[]).append((i,k))
def at(r,s):
    p,c=r['p'],r['c'];s=max(0,min(c[-1],s));k=0;lo,hi=0,len(c)-2
    while lo<hi:
        m=(lo+hi+1)//2
        if c[m]<=s:lo=m
        else:hi=m-1
    k=lo;L=c[k+1]-c[k] or 1;t=(s-c[k])/L;a,b=p[k],p[k+1];return a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t
def hat(r,s):
    h=r['h'];f=max(0,min(len(h)-1,s/8));i=min(len(h)-2,int(f));return h[i]+(h[i+1]-h[i])*(f-i) if len(h)>1 else h[0]
def cands(x,z,ux,uz,M=20):
    o={}
    for i,k in IDX.get((int(x//C),int(z//C)),()):
        r=RD[i];a,b=r['p'][k],r['p'][k+1];dx,dz=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dz) or 1e-6;t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/L/L));d=math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
        if d>M:continue
        cs=(dx*ux+dz*uz)/L
        if i not in o or d<o[i][0]:o[i]=(d,r['c'][k]+L*t,cs)
    return o
def sample(p,D=4):
    P=[(p[i],p[i+1]) for i in range(0,len(p),2)];o=[P[0]];acc=0
    for a,b in zip(P,P[1:]):
        L=math.dist(a,b);d=D-acc
        while d<=L:o.append((a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L));d+=D
        acc=L-(d-D)
    return o
def runs(S):
    o=[];r=[]
    for q in S:
        if inn(*q):r.append(q)
        else:
            if len(r)>8:o.append(r)
            r=[]
    if len(r)>8:o.append(r)
    return o
OFF=-1
def match(S):
    n=len(S);prev={};back=[]
    for i,(x,z) in enumerate(S):
        a,b=S[max(0,i-2)],S[min(n-1,i+2)];L=math.dist(a,b) or 1;ux,uz=(b[0]-a[0])/L,(b[1]-a[1])/L
        c=cands(x,z,ux,uz);cur={};bk={}
        E={OFF:(6.0,0,0)}
        for r,(d,s,cs) in c.items():
            q=RD[r];e=(d/4)**2*.35+(1-abs(cs))*7
            if q['cl']==0 and not q['ramp']:e+=.6
            if q['ramp']:e+=.5
            if q['len']<14:e+=.6
            E[r]=(e,s,cs)
        for r,(e,s,cs) in E.items():
            best=(1e18,None)
            if not prev:best=(0,None)
            for p,(pc,ps,pcs) in prev.items():
                if p==r:
                    t=0 if r==OFF else abs(abs(s-ps)-4)*.35
                elif p==OFF or r==OFF:t=14 if RD[r if p==OFF else p]['cl'] else 230
                else:
                    A=at(RD[p],ps);B=at(RD[r],s);t=4.5+max(0,math.dist(A,B)-5)*.7;dh=abs(hat(RD[p],ps)-hat(RD[r],s))
                    if dh>.9:t+=70+dh*18   # one road passes over the other there
                if pc+t<best[0]:best=(pc+t,p)
            cur[r]=(best[0]+e,s,cs);bk[r]=best[1]
        m=min(v[0] for v in cur.values());cur={k:v for k,v in cur.items() if v[0]<m+500};back.append((bk,{k:v[1] for k,v in cur.items()}));prev=cur
    r=min(prev,key=lambda k:prev[k][0]);o=[]
    for bk,s in reversed(back):o.append((r,s.get(r,0)));r=bk[r]
    return o[::-1]
def segs(S,M):
    """runs of one street; a street that is only touched in passing at a corner is dropped"""
    g=[];i=0;n=len(M)
    while i<n:
        j=i
        while j+1<n and M[j+1][0]==M[i][0]:j+=1
        g.append([M[i][0],i,j]);i=j+1
    ch=True
    while ch:
        ch=False
        for k,q in enumerate(g):
            if q[0]!=OFF and q[2]-q[1]<=2 and 0<k<len(g)-1:
                a,b=g[k-1],g[k+1]
                if a[0]==OFF or b[0]==OFF:continue
                A=at(RD[a[0]],M[a[2]][1]);B=at(RD[b[0]],M[b[1]][1])
                if math.dist(A,B)<16:
                    m=(q[1]+q[2])//2;g.pop(k);ch=True
                    if a[0]==b[0]:a[2]=b[2];g.remove(b)
                    break
    return g
def work(it):
    id,o=it
    if o['type'] not in('3','11') or not o['d']:return None
    v=o['d'].get('0') or o['d']['1'];S=sample(v['p']);RR=runs(S)
    if not RR:return id,None,'route never touches the map'
    # a route that leaves the map and comes back keeps its longest piece
    S=max(RR,key=len);M=match(S);g=segs(S,M);seq=[];X=[];off=0;dev=0;cnt=0
    for r,a,b in g:
        if r==OFF:
            L=(b-a)*4;off+=L;seq.append([-1,len(X)]);X.append([[round(q[0],1),round(q[1],1)] for q in S[a:b+1:2]+[S[b]]]);continue
        s=[M[k][1] for k in range(a,b+1) if M[k][0]==r];s0,s1=s[0],s[-1];seq.append([r,round(s0,1),round(s1,1)])
        for k in range(a,b+1):
            if M[k][0]==r:q=at(RD[r],M[k][1]);dev+=math.dist(q,S[k]);cnt+=1
    # trim to where neighbouring streets really cross
    for q,w in zip(seq,seq[1:]):
        if q[0]<0 or w[0]<0:continue
        best=(1e9,)
        A,B=RD[q[0]],RD[w[0]]
        for i in range(-12,13):
            sa=q[2]+i*2
            if not 0<=sa<=A['len']:sa=max(0,min(A['len'],sa))
            pa=at(A,sa)
            for j in range(-12,13):
                sb=max(0,min(B['len'],w[1]+j*2));d=math.dist(pa,at(B,sb))+(abs(i)+abs(j))*.05
                if d<best[0]:best=(d,sa,sb)
        q[2],w[1]=round(best[1],1),round(best[2],1)
    # the laid path, for placing the stops
    P=[];rs=[]
    for q in seq:
        if q[0]<0:P+=[tuple(a) for a in X[q[1]]];continue
        r=RD[q[0]];n=max(1,int(abs(q[2]-q[1])//4));P+=[at(r,q[1]+(q[2]-q[1])*k/n) for k in range(n+1)]
    c=[0]
    for a,b in zip(P,P[1:]):c.append(c[-1]+math.dist(a,b))
    st=[];lo=0;miss=0
    for nm,x,z in v['st']:
        if not inn(x,z):continue
        b=(1e9,0)
        for k in range(len(P)):
            if c[k]<lo-20:continue
            if c[k]>lo+900 and b[0]<30:break
            d=math.hypot(P[k][0]-x,P[k][1]-z)
            if d<b[0]-.5:b=(d,c[k])
        if b[0]>45:miss+=1;continue
        lo=b[1];st.append([nm,round(b[1],1)])
    ext=[s for s in v['st'] if not inn(s[1],s[2])]
    return id,{'n':o['name'],'k':'tless' if o['type']=='11' else 'bus','r':seq,'x':X,'st0':st,'len':round(c[-1]),'all':[len(v['st']),len(ext)],'e':[v['st'][0][0],v['st'][-1][0]],'trips':sum(q['trips'] for q in o['d'].values())},f"off {off:.0f} dev {dev/max(1,cnt):.1f} pieces {len(seq)} stops {len(st)}/{len(v['st'])} miss {miss} len {c[-1]:.0f} of {len(S)*4}"
if __name__=='__main__':
    with mp.Pool(4) as p:res=[r for r in p.map(work,list(G.items()),chunksize=1) if r]
    out={};rep={}
    for id,o,m in res:
        rep[id]=m
        if o:out[id]=o
    json.dump(out,open('/tmp/routes8.json','w'));tot=sum(o['len'] for o in out.values());print(len(out),'routes',tot)
    for k,m in rep.items():print(k,m)
