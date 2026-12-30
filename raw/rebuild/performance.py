"""Compare merged Lite with the tuned renderer at the same five camera poses."""
from pathlib import Path
import json,statistics as stats

def performance():
    result={}
    for name,file in [('merged','evidence/merge-lite'),('diffuse','evidence/diffuse-lite'),
                      ('diffuseOriginal','evidence/diffuse-original'),('tuned','cache/latest-after'),
                      ('tunedOriginal','cache/latest-before')]:
        data=json.loads(Path(file+'.json').read_bytes())
        assert len(data)==5 and all(len(row[1])==10 for row in data.values())
        if not result: cameras={k:v[0] for k,v in data.items()}
        assert all(v[0]==cameras[k] for k,v in data.items())
        times=sorted(x for v in data.values() for x in v[1])
        result[name]=dict(mean=round(stats.mean(times),2),median=round(stats.median(times),2),
            p95=round(times[47],2),views={k:round(stats.mean(v[1]),2) for k,v in data.items()})
        print(name,result[name])
    Path('evidence/stages.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':performance()
