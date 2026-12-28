import json,collections
H=[]
for i in range(3): H+=json.loads(open(f'/tmp/hits{i}.json').read().split('\nPAGE')[0])
T=[h for h in H if h[11] and h[12]==2]
print('tunnel samples deep in something',len({(h[1],h[3],h[4]) for h in T}))
