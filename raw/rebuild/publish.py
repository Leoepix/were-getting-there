"""Package only game captures and numeric evidence after the verification runs."""
import json, statistics, shutil
from pathlib import Path
cache=Path('cache')
out=Path('evidence')
out.mkdir(exist_ok=True)
def load(path): return json.loads((cache/path).read_bytes())
def copy(path):
    (out/path).parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(cache/path,out/path)
def gallery():
    before=load('gallery-before/manifest.json')
    after=load('gallery-after/manifest.json')
    assert len(before)==len(after)
    report=['# Matched location review','',
        'Chrome SwiftShader. First 64 views on Lite in clear weather. Last four on Medium, with two rooftop perspectives and two rain scenes. Views include street level, chase, elevated, driving and El cameras. The last column compares the actual camera transforms and time of day. A shifted camera can reflect an obstruction in one version.','',
        '| Target | Original | Reconstruction | Camera |','|---|---|---|---|']
    for a,b in zip(before,after):
        name=a[0]
        assert b[0]==name
        for folder in ['gallery-before','gallery-after']: copy(f'{folder}/{name}.jpg')
        delta=max(abs(x-y) for x,y in zip(a[1]+a[2]+[a[3]],b[1]+b[2]+[b[3]]))
        match='matched' if delta<.001 else 'shifted'
        report.append(f'| {name} | ![before](gallery-before/{name}.jpg) | ![after](gallery-after/{name}.jpg) | {match} |')
    print(len(before),'gallery pairs',sum('shifted |' in r for r in report),'shifted')
    (out/'gallery.md').write_text('\n'.join(report)+'\n',encoding='utf8')
def perf():
    stats={}
    for label in ['before','after']:
        for key,(camera,times,tiles,lots,render,mem,detail) in load(label+'.json').items():
            if label=='after':
                assert camera==stats[key]['before']['camera'], 'Camera moved at '+key
            stats.setdefault(key,{})[label]=dict(camera=camera,fps=round(1000/statistics.mean(times),4),ms=[round(t,2) for t in times],tiles=tiles,lots=lots,
                calls=render['calls'],triangles=render['triangles'],**mem,detail=detail)
            copy(f'{label}-{key}.jpg')
            print(key,label,round(statistics.mean(times)),round(1000/statistics.mean(times),3),max(times))
    (out/'performance.json').write_text(json.dumps(stats,indent=2)+'\n')
    for img in cache.glob('tour-*.jpg'): copy(img.name)
    copy('map.jpg')
def north():
    samples={}
    for label in ('before','boxes','after','seed-before','seed-after'):
        file=(label if label.startswith('seed-') else 'probe-'+label)+'.json'
        if not (cache/file).exists(): continue
        camera,times,tiles,lots,render,mem,_=load(file)['north']
        if samples: assert camera==samples['before']['camera']
        samples[label]=dict(camera=camera,ms=[round(t,2) for t in times],
            mean=round(statistics.mean(times),2),tiles=tiles,lots=lots,**render,**mem)
        print(label,samples[label]['mean'],render['triangles'])
    if 'after' in samples and 'before' in samples:
        (out/'north.json').write_text(json.dumps(samples,indent=2)+'\n')

def latest():
    results={}
    for mode in ('before','after'):
        key='latest-'+mode
        if not (cache/(key+'.json')).exists():return
        views=load(key+'.json')
        assert len(views)==5
        for name,(camera,times,tiles,lots,render,mem,detail) in views.items():
            entry=results.setdefault(name,dict(camera=camera))
            assert entry['camera']==camera
            entry[mode]=dict(ms=[round(t,2) for t in times],mean=round(statistics.mean(times),2),
                fps=round(1000/statistics.mean(times),3),tiles=tiles,lots=lots,**render,**mem,detail=detail)
            copy(key+'-'+name+'.jpg')
    (out/'lite.json').write_text(json.dumps(results,indent=2)+'\n')
    for key,r in results.items(): print(key,r['before']['mean'],r['after']['mean'])

def standalone(destination):
    # A portable copy for local review. Large GIS tile layers stay in the
    # development map so this file opens directly from disk.
    source=Path('audit-map.html').read_text(encoding='utf8')
    data=json.loads(Path('../../js/district-data.js').read_text().split('DISTRICTS=')[1].strip(';\n'))
    def inline(obj):
        return json.dumps(obj,separators=(',',':')).replace('<',r'\u003c')
    source=source.replace('<script src="../../js/district-data.js"></script>',
        '<script>const DISTRICTS='+inline(data)+'</script>')
    source=source.replace('<details id="sources">','<details hidden id="sources">')
    source=source.replace("await Promise.all([load('survey'),load('connectivity'),load('blocks'),load('frontage')])",
        inline([json.loads((out/(key+'.json')).read_bytes()) for key in ('survey','connectivity','blocks','frontage')]))
    Path(destination).write_text(source,encoding='utf8')

if __name__=='__main__':
    gallery()
    perf()
    north()
    latest()
