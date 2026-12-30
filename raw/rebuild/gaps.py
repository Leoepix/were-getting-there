"""Recheck missed sources against current roads, lot envelopes and live ground.
Only restore continuous sections that connect and cover two survey probes.
"""
from connect import rows,blocked,head,path,data,cache,np,g,area,json,Path
from streets import half,inputs,project,existing

def run(page):
    missing={(n,k,x,z) for _,k,n,state,pts in json.loads(Path('evidence/survey.json').read_bytes())
             if state in ('terrain','unresolved') for x,z in pts[:1]}
    original=g.STRtree(existing)
    report=[]
    options=[]
    for name,kind,direction,coords in inputs():
        if len(coords)<2:continue
        source=g.LineString(project(np.array(coords))).simplify(.16)
        if (name,kind,*np.round(source.coords[0],2)) not in missing:continue
        if not area.contains(source.buffer(half[kind]+.48)):continue
        probes=[source.interpolate(t,normalized=True) for t in (.18,.5,.82)]
        if sum(original.query(p,predicate='dwithin',distance=2.2).size>0 for p in probes)>=2:continue
        w=min(half[kind],1.22)
        row=dict(name=name,kind=kind,start=list(source.coords[0]),reasons={})
        report.append(row)
        def reject(k): row['reasons'][k]=row['reasons'].get(k,0)+1
        if 'Tunl' in name or 'Bridge Walkway' in name or 'Ramp' in name:
            reject('grade-separated infrastructure')
            continue
        for off in (0,.35,-.35,.75,-.75,1,-1,1.45,-1.45,1.75,-1.75,2.1,-2.1):
            line=source.offset_curve(off)
            ids=blocked.query(line,predicate='dwithin',distance=w+.39)
            free=line.difference(g.union_all(g.buffer(blocked.geometries[ids],w+.39)))
            found=False
            for part in g.get_parts(free):
                if part.length<2 or part.geom_type!='LineString':continue
                if sum(p.distance(part)<2.18 for p in probes)<2:continue
                if not area.contains(part.buffer(w+.48)):continue
                p=np.round(part.coords,2).tolist()
                if any(a==b for a,b in zip(p,p[1:])):continue
                options.append([len(report)-1,[name,kind,direction,p,w]])
                found=True
            if not found:reject('blocked or insufficient frontage')
    reasons=page.evaluate("""options=>options.map(([idx,[n,k,d,p,w]])=>{
      const r=new Road(n,5,p);
      let exit=false,last=terr(...p[0]);
      for(let j=0;j<=Math.ceil(r.len*3);j++){
        const s=Math.min(j/3,r.len),{x,z}=r.pos(s),y=terr(x,z);
        if(isWater(x,z))return 'water';
        if(overCut(x,z,w))return 'cut';
        if(Fix.onRail(x,z,y-.5,y+2.5,null,w))return 'rail clearance';
        if(Math.abs(last-y)>.14)return 'grade';
        last=y;
        const near=(q,dist,t)=>{
          if(!q.c||q.gone||q.xt||q.bfb||!District.surface(q,t)||Math.abs(q.hs(t)-y)>.55)return;
          if(w>=1.2 && q.w<1.2)return;
          if(dist<1.4)exit=true;
        };
        Knit.near(-1,x,z,1.4,near);
        District.neighbors(x,z,1.4,near);
      }
      return exit?'accepted':'no connection';
    })""",options)
    for (i,candidate),reason in zip(options,reasons):
        row=report[i]
        if 'id' in row:continue
        if reason=='accepted':
            line=g.LineString(candidate[3])
            if any(r[0]==candidate[0] and g.LineString(r[3]).intersection(line.buffer(.6)).length>1 for r in rows):
                reason='overlaps existing pavement'
            else:
                row['id']=len(rows)
                rows.append(candidate)
        row['reasons'][reason]=row['reasons'].get(reason,0)+1
    print(len(report),[r for r in report if 'id' in r])
    Path('evidence/gaps.json').write_text(json.dumps(report,indent=2)+'\n')
    if any('id' in r for r in report):
        path.write_text(head+'DISTRICTS='+json.dumps(data,separators=(',',':'))+';\n')
        (cache/'safe.json').write_text(json.dumps(rows))
