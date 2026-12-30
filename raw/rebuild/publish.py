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
        'Chrome SwiftShader, Lite preset, clear weather. Cameras alternate street, chase and elevated views. The last column compares the actual camera transforms and time of day. A shifted camera can reflect an obstruction in one version.','',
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

if __name__=='__main__':
    gallery()
    perf()
    north()
