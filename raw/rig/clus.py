import json,sys,collections
H=[]
for i in range(3): H+=json.loads(open(f'/tmp/hits{i}.json').read().split('\nPAGE')[0])
D=[h for h in H if h[11]]
print('hits',len(H),'deep rows',len(D))
c=collections.defaultdict(lambda:[0,collections.Counter(),collections.Counter(),0,0])
for h in D:
    k=(round(h[5]/40),round(h[6]/40)); q=c[k]; q[0]+=1; q[1][str(h[1])]+=1; q[2][str(h[8])+'/'+str(h[9])]+=1; q[3]+=h[5]; q[4]+=h[6]
t=0
for k,q in sorted(c.items(),key=lambda a:-a[1][0])[:int(sys.argv[1]) if len(sys.argv)>1 else 45]:
    t+=q[0]; print(q[0],t,(round(q[3]/q[0]),round(q[4]/q[0])),dict(q[1].most_common(4)),dict(q[2].most_common(3)))
