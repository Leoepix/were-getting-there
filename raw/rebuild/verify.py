"""Run from raw/rebuild with Python Playwright and local Chrome."""
import sys,json,os,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright

def run(page,mode):
    if mode.startswith(('retention-','seed-','ride-','latest-','gallery-')):
        page.add_init_script('''let randomState=221417;
          Math.random=()=>((randomState=Math.imul(1664525,randomState)+1013904223>>>0)/4294967296);''')
    # Keep each disposable run pinned to the local checkout.
    page.route('**/updates',lambda r:r.fulfill(json={'available':False}))
    page.route('**/favicon.ico',lambda r:r.fulfill(status=204))
    page.on('response',lambda r: print(r.status,r.url,flush=True) if r.status>=400 else None)
    page.on('pageerror',lambda e: print('ERROR',e,flush=True))
    page.on('console',lambda m: print(m.text[:400]) if m.type=='error' else None)
    page.goto('http://127.0.0.1:'+os.environ.get('PORT','8123')+'/index.html'+('' if not os.getenv('ORIGINAL_CITY') and mode not in ('clip-before','retention-before','gallery-before','before','probe-before','seed-before','ride-before','latest-before','screen','export') else '?originalCity'))
    page.wait_for_function("document.getElementById('load').style.display==='none'",timeout=180000)
    page.evaluate('Game.hold=true')
    page.add_script_tag(content=Path('../t2.js').read_text(encoding='utf8'))
    if mode in ('clip-before','clip-after','mission-check','mission-retry','jobs-check','interior-check','final-check'):
        from regression import execute
        if mode.startswith('clip-'):page.evaluate('TT.start()')
        execute(page,mode)
        return
    if mode not in ('gameplay-check.js','gameplay-perf.js'): page.evaluate('TT.start()')
    if mode.startswith('retention-'):
        from retention import measure
        measure(page,mode)
        return
    if mode=='client':
        page.evaluate("Gfx.set('lite',true);Game.noSave=1;TT.geo(39.925,-75.166,.24,.55)")
        return
    if mode=='room':
        from room import exercise
        exercise(page,run)
        return
    if mode=='gaps':
        import gaps
        gaps.run(page)
        return
    if mode in ('connect','detours'):
        import connect
        connect.run(page,mode=='detours')
        return
    if mode=='network':
        for probe in ('district-connectivity.js','district-transit.js','audit','district-live.js'):
            verify(page,probe)
        return
    verify(page,mode)

def verify(page,mode):
    if mode in ('ride-before','ride-after'):
        code=Path('../rig/district-rides.js').read_text()
        result=page.evaluate('async()=>{window.retryLines=true;'+code+'\n}')
        print(mode,result,flush=True)
        Path('evidence',mode+'.json').write_text(json.dumps(result,indent=2)+'\n')
        return
    if mode.startswith('gallery-'):
        from gallery import capture
        capture(page,mode)
        return
    if mode.endswith('.js'):
        code=Path('../rig',mode).read_text(encoding='utf8')
        if mode=='district-links.js':
            links=json.loads(Path('evidence/extensions.json').read_bytes())
            result=page.evaluate('async extensions=>{'+code+'\n}',links)
            Path('evidence/link-checks.json').write_text(json.dumps(result,indent=2)+'\n')
            issues=[r for r in result if not r['junction'] or r['obstacles']]
            print(mode,len(result),sum(r['samples'] for r in result),issues,flush=True)
            if issues: raise RuntimeError('Approach verification failed')
            return
        if mode=='district-connectivity.js':
            graphs=page.evaluate('async()=>{'+code+'\n}')
            Path('evidence/connectivity.json').write_text(json.dumps(graphs,indent=2)+'\n')
            for key,graph in graphs.items():
                print(key,len(graph.pop('isolated')),graph,flush=True)
            return
        if mode in ('dispatch.js','patrol.js'):
            print(mode,page.evaluate('()=>'+code),flush=True)
            return
        result=page.evaluate('async()=>{'+code+'\n}')
        if mode in ('district-journeys.js','district-traversal.js','district-endurance.js','district-movement.js','street-gps.js','district-damage.js','district-live.js','district-transit.js'):
            Path('evidence',mode+'on').write_text(json.dumps(result,indent=2)+'\n')
        if mode in ('district-rides.js','innwalk.js'):
            if isinstance(result,str):result=json.loads(result)
            Path('evidence',mode+'on').write_text(json.dumps(result,indent=2)+'\n')
            if mode=='district-rides.js':
                failed={i:r for i,r in result.items() if r.get('error') or r['travel']<1 or r['extraStep']>1.2}
            else:
                failed={i:r for i,r in result.items() if r['miss'] or r['esc']}
            print(mode,len(result),len(failed),str(failed)[:500],flush=True)
            return
        print(mode,result,flush=True)
        if mode=='gameplay-perf.js':
            label='before' if os.getenv('ORIGINAL_CITY') else 'after'
            Path('evidence/cpu-'+label+'.json').write_text(json.dumps(result,indent=2)+'\n')
        return
    if mode=='tour':
        presets=page.evaluate("Object.keys(Gfx.L)")
        for i,k in enumerate(presets):
            print(k,page.evaluate("""([k,i])=>{
              Gfx.set(k,true)
              const kind=['small','alley','walk','local','avenue','service'][i%6]
              const r=District.roads.find(r=>r.kind===kind && r.len>18 && !solidAt(...r.p[0],.35))
              const p=r.pos(2)
              TT.at(p.x,p.z,r.ang(2)+Math.PI+.12,i%2?.91:.49,.04)
              Game.draw()
              return [r.n,r.kind,District.audit(),!!District.near(p.x,p.z)]
            }""",[k,i]),flush=True)
            page.screenshot(path=f'cache/tour-{k}.jpg',quality=87)
        page.evaluate("Dev.on=1;UI.passport();MapV.k=1.3;MapV.draw()")
        page.screenshot(path='cache/map.jpg',quality=88)
        destruction=page.evaluate("""()=>{
          Dev.on=0;UI.closePass();
          const t=[...Tiles.values()].find(t=>t.g2&&t.lots.some(l=>l.k==='infill'))
          const l=t.lots.find(l=>l.k==='infill'),o=t.colO.find(o=>o.tag==='lot'&&o.x===l.x&&o.z===l.z)
          const ray=new T3.Raycaster(V3(l.x,l.y+l.h+10,l.z),V3(0,-1,0),0,11)
          const hits=()=>ray.intersectObject(t.g0,true).length;
          const before=hits()
          Wreck.hurt(o,100000,V3(l.x,l.y+1,l.z),V3(1,0,0))
          return {before,after:hits(),solid:!!solidAt(l.x,l.z)}
        }""")
        print(destruction)
        if not destruction['before'] or destruction['after'] or destruction['solid']:
            raise RuntimeError('Infill destruction left an invalid mesh or collider')
        return
    if mode=='audit':
        result=page.evaluate("""()=>{
          const totals={},overlaps=[],lotCount={},errors=[];let wings=0,yards=0;
          for(const k of Object.keys(DISTRICTS.tiles)){
            const i=Math.round(+k/4096),j=k-4096*i,t=Tiles.get(+k)||planTile(i,j);
            for(const l of t.lots){
              if(l.k!=='infill' && l.k!=='wing') continue;
              if(l.rear==='yard')yards++;
              if(l.k==='wing')wings++;
              else totals[l.district]=(totals[l.district]||0)+1
              if(!t.colO.some(o=>o.x===l.x&&o.z===l.z&&o.tag==='lot'))errors.push([l.x,l.z])
              if(t.lots.some(m=>m!==l && Town.over(l,m)))overlaps.push([l.x,l.z])
            }
            lotCount[k]=t.lots.length
            if(!Tiles.has(+k))t.colO.forEach(rmCol)
          }
          return {totals,overlaps,errors,lotCount,wings,yards}
        }""")
        Path('cache/audit.json').write_text(json.dumps(result,indent=2))
        print(sum(result['totals'].values()),len(result['overlaps']),len(result['errors']),result['wings'],result['yards'])
        if not result['totals'] or result['overlaps'] or result['errors']:
            raise RuntimeError('Infill audit failed, see cache/audit.json')
        return
    if mode=='screen':
        roads=json.loads(Path('cache/roads.json').read_text())
        accepted=page.evaluate("""rows=>rows.map(([n,k,d,p,w])=>{
            const r=new Road(n,5,p)
            const screen=w=>{
            const intervals=[]
            let start=null,last=0
            for(let i=0;i<=Math.ceil(r.len);i++){
              const s=Math.min(i,r.len),{x,z}=r.pos(s),y=terr(x,z)
              if(isWater(x,z)||overCut(x,z,w)||Fix.onRail(x,z,y-.5,y+2.5,null,w)
                ||Math.abs(y-r.hs(last))>.4){
                if(start!==null && last-start>=2.4)intervals.push([start,last])
                start=null
              }else if(start===null)start=s
              last=s
            }
            if(start!==null && (start===0 || last-start>=2.4))intervals.push([start,last])
            return intervals.map(([a,b])=>{
              const at=s=>{const v=r.pos(s);return [+v.x.toFixed(2),+v.z.toFixed(2)]}
              return [n,k,d,[at(a),...p.filter((_,i)=>r.cum[i]>a+.01&&r.cum[i]<b-.01),at(b)],w]
            })
            }
            const normal=screen(w)
            const length=runs=>runs.reduce((s,row)=>s+new Road(n,5,row[3]).len,0)
            if(w>1.22 && length(normal)<r.len-.4) {
              const narrow=screen(1.22)
              if(length(narrow)>length(normal)+1) return narrow
            }
            return normal
        })""",roads)
        print(len(roads),sum(map(len,accepted)))
        Path('cache/safe.json').write_text(json.dumps([r for runs in accepted for r in runs]))
        return
    if mode=='export':
        data=page.evaluate("""()=>{
          const lots=[], roads=[], fixed=[], markers=[];
          for(const r of ROADS) if(!r.gone && r.p.some(([x,z])=>Math.abs(x)<1800&&Math.abs(z)<3200))
            roads.push([r.n,r.w,r.p,r.c]);
          for(const o of new Set([...COL.values()].flat())) if(!['lot','car','prop'].includes(o.tag))
            fixed.push([o.x,o.z,o.w*2,o.d*2,Math.atan2(o.s,o.c),o.tag,o.y0,o.y1,terr(o.x,o.z)]);
          for(let i=-14;i<=11;i++)for(let j=-23;j<=24;j++){
            const t=Tiles.get(tkey(i,j))||planTile(i,j);
            for(const l of t.lots)lots.push([l.x,l.z,l.w,l.d,l.ry,l.k,!!(l.nm||l.church),l.h,l.nm||null,!!l.church,l.r,l.i4]);
            if(!Tiles.has(tkey(i,j)))t.colO.forEach(rmCol);
          }
          indexSpots(); markers.push(...SPOTS);
          return {roads,lots,fixed,markers}
        }""")
        print({k:len(v) for k,v in data.items()})
        Path('cache/base.json').write_text(json.dumps(data))
        return
    preset='lite' if mode.startswith('latest-') else 'high'
    page.evaluate("preset=>{Gfx.set(preset,true); W.weather='clear'; W.wetT=0; W.dayRate=0}",preset)
    report={}
    for name,lat,lon in [('center',39.9503,-75.166),('south',39.925,-75.166),('north',39.985,-75.159),('old',39.952,-75.144),('west',39.952,-75.208)]:
        if mode.startswith(('probe-','seed-')) and name!='north': continue
        report[name]=page.evaluate("""([lat,lon])=>{
          const street=TT.geo(lat,lon,.24,.52,.04,0);
          const times=[],gl=W.r.getContext();W.r.info.autoReset=false
          for(let i=0;i<14;i++){
            W.r.info.reset()
            const t=performance.now()
            Game.step(.016); Game.draw()
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
            if(i>=4)times.push(performance.now()-t)
          }
          W.r.info.autoReset=true
          return [[W.cam.position.toArray(),W.cam.quaternion.toArray()],times,Tiles.size,[...Tiles.values()].reduce((n,t)=>n+t.lots.length,0),W.r.info.render,W.r.info.memory,typeof District==='undefined'?null:District.audit()]
        }""",[lat,lon])
        print(name,report[name],flush=True)
        Path(f'cache/{mode}.json').write_text(json.dumps(report,indent=2))
        page.screenshot(path=f'cache/{mode}-{name}.jpg',quality=88)

if __name__=='__main__':
    with subprocess.Popen(['node','../../server/server.js','--local']) as srv:
        try:
            with sync_playwright() as p:
                b=p.chromium.launch(channel='chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
                failed=False
                for mode in sys.argv[1:]:
                    page=b.new_page(viewport={'width':960,'height':540})
                    try: run(page,mode)
                    except Exception as e:
                        if len(sys.argv)==2: raise
                        failed=True
                        print('FAIL',mode,e,flush=True)
                    finally: page.close()
                b.close()
                if failed: sys.exit(1)
        finally: srv.terminate()
