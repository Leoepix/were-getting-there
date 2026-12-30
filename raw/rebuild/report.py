"""Summarize source matches and lengths after runtime screening, in original metres."""
from collections import Counter,defaultdict
import csv
from streets import (cache,read,area,existing,g,np,base,inputs,half,project,zoneIndex,names,
                     lots,Path,json)
evidence=Path('evidence')
evidence.mkdir(exist_ok=True)
def save(name,rows):
    with (evidence/name).open('w',newline='',encoding='utf8') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerows(rows)
data=read('safe.json')
def network(rows):
    return g.STRtree([g.LineString(p) for n,k,d,p,w in rows])
def signature(n,k,p):
    return (n,k,tuple(map(tuple,p)))
accepted=network(data)
screened=network(read('roads.json'))
by=defaultdict(Counter)
old=g.STRtree(existing)
def district(p):
    return names[int(zoneIndex.nearest(p))]
out=[]
survey=[]
for n,k,d,p in inputs():
    if len(p)<2: continue
    line=g.LineString(project(np.array(p))).simplify(.16)
    if line.length<1 or not area.contains(line.buffer(half[k]+.48)):
        if area.intersects(line):
            survey.append([district(line.interpolate(.5,normalized=True)),k,n,'excluded',np.round(line.coords,2).tolist()])
        continue
    sig=signature(n,k,np.round(line.coords,2).tolist())
    probes=[line.interpolate(t,normalized=True) for t in (.18,.5,.82)]
    def matches(tree):
        return {i for i,p in enumerate(probes) if tree.query(p,predicate='dwithin',distance=2.2).size}
    original=matches(old)
    if len(original)>=2: state='present'
    elif len(original | matches(accepted))>=2: state='added'
    elif len(original | matches(screened))>=2: state='terrain'
    else: state='unresolved'
    hood=district(line.interpolate(.5,normalized=True))
    survey.append([hood,k,n,state,np.round(line.coords,2).tolist()])
    for key in [(hood,k),('ALL',k)]:
        by[key][state]+=1
        by[key][state+'_m']+=line.length/.3
    if state in ('terrain','unresolved'):
        out.append([hood,k,n,state,*sig[2][0],*sig[2][-1]])
(evidence/'survey.json').write_text(json.dumps(survey,separators=(',',':')))
save('review.csv',[['district','class','street','status','x0','z0','x1','z1'],*out])
fields=[k+s for k in ('present','added','terrain','unresolved') for s in ('','_m')]
save('coverage.csv',[['district','class',*fields]]+[[*key,*[round(v[f],1) for f in fields]] for key,v in sorted(by.items())])
print({k:dict(v) for (h,k),v in by.items() if h=='ALL'})
before=Counter()
lost=Counter()
removed=set(json.loads(Path('../../js/district-data.js').read_text().split('DISTRICTS=')[1].strip(';\n'))['remove'])
for row,p in zip(base['lots'],lots):
    if area.contains(p):
        hood=district(p.centroid)
        before[hood]+=1
        if f'{round(row[0]*100)},{round(row[1]*100)}' in removed: lost[hood]+=1
new=Counter(read('audit.json')['totals'])
generated=json.loads(Path('../../js/district-data.js').read_text().split('DISTRICTS=')[1].strip(';\n'))
metrics=defaultdict(Counter)
for rows in generated['tiles'].values():
    for x,z,w,d,a,f,h,*extras in rows:
        m=metrics[names[h]]
        m['front']+=w
        m['floor_area']+=w*d*f
        m['footprint']+=w*d
        m['low' if f<=3 else 'mid' if f<=6 else 'high']+=1
save('massing.csv',[['district','frontage_units','footprint_sq_units','floor_area_sq_units','floors_2_3','floors_4_6','floors_7_plus']]+
    [[h,*[round(metrics[h][f],2) for f in ['front','footprint','floor_area','low','mid','high']]] for h in sorted(names)])
save('density.csv',[['district','before','removed','new','estimated total']]+
    [[h,before[h],lost[h],new[h],before[h]-lost[h]+new[h]] for h in sorted(names)])
lines=[g.LineString(p) for n,k,d,p,w in data]
graph_file=evidence/'connectivity.json'
if graph_file.exists():
    graphs=json.loads(graph_file.read_bytes())
    assert graphs['walk']['pieces']==len(lines), 'Run verify.py network before reporting'
    # Baseline isolated IDs and first vertices from a92bcb8. Omit
    # comparisons if a future rebake has reordered the source streets.
    baseline=json.loads(Path('access-baseline.json').read_bytes())
    for mode,graph in graphs.items():
        current={r[0] for group in graph['isolated'] for r in group}
        if all(0<=-1-i<len(data) and data[-1-i][0]==name and [x,z] in data[-1-i][3]
               for i,name,x,z in baseline[mode]):
            old={r[0] for r in baseline[mode]}
            graph['recovered']=sorted(old-current)
            print(mode,len(old-current),'reconnected,',len(current-old),'newly isolated')
        else:
            graph['recovered']=[]
        graph['restoredDistricts']={i:district(lines[-1-i].interpolate(.5,normalized=True))
                                    for i in graph['recovered']}
        graph['districts']={row[0]:district(lines[-1-row[0]].interpolate(.5,normalized=True))
                            for group in graph['isolated'] for row in group}
    graph_file.write_text(json.dumps(graphs,indent=2)+'\n')
network=g.STRtree(existing+lines)
ends=[['name','class','x','z']]
for i,line in enumerate(lines):
    for p in line.boundary.geoms:
        if not any(j!=len(existing)+i for j in network.query(p,predicate='dwithin',distance=1.5)):
            ends.append([*data[i][:2],round(p.x,2),round(p.y,2)])
save('ends.csv',ends)
print('isolated ends',len(ends)-1)
print('original intersecting roads',sum(area.intersects(l) for l in existing),
      'metres inside',round(sum(area.intersection(l).length for l in existing)/.3))
print('all added metres',round(sum(l.length for l in lines)/.3))
