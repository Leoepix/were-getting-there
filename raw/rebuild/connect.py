"""Close gaps after the initial bake. Preserve road IDs, sites and original vertices."""
from streets import Path,json,base,lots,fixed,rectangle,area,np,g,cache


path=Path('../../js/district-data.js')
head,raw=path.read_text().split('DISTRICTS=')
data=json.loads(raw.strip(';\n'))
rows=data['roads']
removed=set(data['remove'])
keep=[p for p,r in zip(lots,base['lots']) if f'{round(r[0]*100)},{round(r[1]*100)}' not in removed]
blocked=g.STRtree(fixed+keep+[rectangle(r) for tile in data['tiles'].values() for r in tile])

def approaches(a,b,u,width):
    v=b-a
    size=np.linalg.norm(v)
    if size<1.48 or size>19:return
    along=v@u/size
    if along<-.05 or (size>9 and along<.78):return
    # A single bend can skirt the corner of a protected site. Require
    # a forward departure, enough steering room and no hairpins.
    normal=np.array([-v[1],v[0]])/size
    for offset in (0,1.6,-1.6,3,-3,4.5,-4.5):
        if offset and size<4:continue
        mid=np.round((a+b)/2+normal*offset,2)
        first=mid-a
        if first@u<.36*np.linalg.norm(first) or first@(b-mid)<0:continue
        for setback in (0,1.22):
            z=np.round(b-(b-mid)/np.linalg.norm(b-mid)*setback,2)
            if np.linalg.norm(z-mid)<.8 and offset:continue
            path=[mid.tolist(),z.tolist()] if offset else [z.tolist()]
            link=g.LineString([a,*path])
            if link.length<.4 or link.length>19:continue
            if blocked.query(link,predicate='dwithin',distance=width+.33).size:continue
            if not area.contains(link.buffer(width+.48)):continue
            yield link.length+4*(1-along)+setback*2+abs(offset)*2,path
            break

def detours(a,b,u,width):
    # Search the visible corners of the nearest obstacles. A bend can run
    # beside a wall, but cannot double back or wander into the next block.
    v=b-a
    size=np.linalg.norm(v)
    if size<3 or v@u<.05*size or size>17:return
    edge=g.LineString([a,b])
    ids=blocked.query(edge,predicate='dwithin',distance=width+.34)
    if not len(ids):return
    corners=[]
    for obj in blocked.geometries[ids]:
        for p in obj.buffer(width+.52,join_style='mitre').exterior.coords[:-1]:
            p=np.round(p,2)
            if edge.distance(g.Point(p))<=6:corners.append(p)
    def visible(x,y):
        return not blocked.query(g.LineString([x,y]),predicate='dwithin',distance=width+.33).size
    first=[p for p in corners if (p-a)@u>0 and np.linalg.norm(p-a)>1 and visible(a,p)]
    if not first:return
    last=[p for p in corners if np.linalg.norm(b-p)>1 and visible(p,b)]
    for p in first:
        for q in [*last,b]:
            if np.linalg.norm(q-p)<1 or (p-a)@(q-p)<0 or (q-p)@(b-q)<0:continue
            points=[p.tolist(),np.round(q,2).tolist()]
            if q is not b:points.append(np.round(b,2).tolist())
            link=g.LineString([a,*points])
            if link.length>min(21,size+9) or not visible(p,q):continue
            if area.contains(link.buffer(width+.48)):
                yield 15+link.length,points

def candidates(graph,drive,surfaces,second,footpath=False):
    groups=[[-1-r[0] for r in group] for group in graph['isolated']]
    bad=set(sum(groups,[]))
    targets=[(i,g.LineString(r[3])) for i,r in enumerate(rows)
             if i not in bad and (not drive or r[4]>=1.2)]
    targets.extend((-1-i,g.LineString(p)) for i,p,w in surfaces if not drive or w>=1.2)
    tree=g.STRtree([p for _,p in targets])
    for group in groups:
        for i in group:
            _,kind,_,p,w=rows[i]
            for end in (0,-1):
                a=np.array(p[end])
                u=a-p[1 if end==0 else -2]
                u=u/np.linalg.norm(u)
                tip=g.Point(a)
                for key in sorted(tree.query(tip,predicate='dwithin',distance=19)):
                    j,line=targets[key]
                    # Prefer the forward intersection over the closest point
                    # on an oblique street. Never jump sideways to a parallel.
                    cross=g.LineString([a,a+u*19]).intersection(line)
                    s=line.project(tip)
                    offsets=[s]
                    if not cross.is_empty:
                        offsets.append(line.project(g.Point(g.shortest_line(tip,cross).coords[-1])))
                    offsets.extend(s+v for v in (-2,2,-4,4,-6,6,-8,8))
                    for t in sorted(set(offsets)):
                        if t<0 or t>line.length:continue
                        b=np.array(line.interpolate(t).coords[0])
                        v=b-a
                        length=np.linalg.norm(v)
                        if length<1.48 or length>19:continue
                        if v@u<.88*length:
                            tangent=np.array(line.interpolate(min(t+1,line.length)).coords[0])-line.interpolate(max(t-1,0)).coords[0]
                            if abs(tangent@u)>.82*np.linalg.norm(tangent):continue
                        widths=[w]
                        if w>1.22 and g.LineString(p).length<25:widths.append(1.22)
                        if footpath:
                            if w<1.2:continue
                            widths=[.86]
                        for width in widths:
                            for score,path in (detours if second else approaches)(a,b,u,width):
                                yield [score+(width<w)*6,group[0],i,end,j,t,path,width]

def run(page,second=False):
    audit=Path('../rig/district-connectivity.js').read_text()
    graph=page.evaluate('()=>{'+audit+'}')
    surfaces=page.evaluate("""()=>ROADS.filter(r=>r.c&&!r.gone&&!r.xt&&!r.bfb &&
        r.p.some(([x,z])=>Math.abs(x)<1800&&Math.abs(z)<3200)).map(r=>[r.i,r.p,r.w])""")
    assert page.evaluate('()=>DISTRICTS.roads')==rows
    changes=[]
    if second:
        previous=json.loads(Path('evidence/extensions.json').read_bytes())
    for mode in ('drive','walk'):
        options=sorted(candidates(graph[mode],mode=='drive',surfaces,second))
        if second and mode=='walk':
            for corners in (False,True):
                options.extend(sorted(candidates(graph[mode],False,surfaces,corners,True)))
        valid=page.evaluate("""options=>options.map(([,group,i,end,j,t,path,w])=>{
            const r=District.roads[i],q=j<0?ROADS[-1-j]:District.roads[j];
            if(!District.surface(q,t)||Math.abs(q.hs(t)-terr(...path.at(-1)))>.55)return false;
            let start=r.p.at(end);
            for(const z of path){
              const [x,y]=start,dx=z[0]-x,dz=z[1]-y,n=Math.ceil(Math.hypot(dx,dz)*3);
              let last=terr(x,y);
              for(let m=0;m<=n;m++){
                const a=x+dx*m/n,b=y+dz*m/n,h=terr(a,b);
                if(isWater(a,b)||overCut(a,b,w)||Fix.onRail(a,b,h-.5,h+2.5,null,w)
                   ||Math.abs(last-h)>.14)return false;
                last=h;
              }
              start=z;
            }
            return true;
        })""",options)
        done=set()
        for (_,group,i,end,j,t,points,width),ok in zip(options,valid):
            if not ok or group in done:continue
            done.add(group)
            p=rows[i][3]
            if width<1.2 and rows[i][4]>=1.2:
                # Give a foot-only exit its own edge. The vehicle street
                # keeps its original endpoints, classification and width.
                changes.append([mode,len(rows),'',-1,p[end],points,j,width])
                rows.append(['','walk','',[p[end],*points],width])
                continue
            changes.append([mode,i,rows[i][0],end,p[end],points,j,width])
            rows[i][4]=width
            for z in points:p.insert(0 if end==0 else len(p),z)
        print(mode,len(options),sum(valid),len(done),flush=True)
        if mode=='drive':
            # Skip walking components where a vehicle component gains
            # its exit. A walk may already be connected through a side path.
            for group in graph['drive']['isolated']:
                if -1-group[0][0] in done:
                    ids={r[0] for r in group}
                    graph['walk']['isolated']=[q for q in graph['walk']['isolated']
                        if not any(r[0] in ids for r in q)]
    print(changes,flush=True)
    if changes:
        if second:changes=previous+changes
        path.write_text(head+'DISTRICTS='+json.dumps(data,separators=(',',':'))+';\n')
        (cache/'safe.json').write_text(json.dumps(rows))
        Path('evidence/extensions.json').write_text(json.dumps(changes,indent=2)+'\n')
