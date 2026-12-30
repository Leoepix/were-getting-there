"""Additional game rigs in a disposable Chrome page. No saved profile or server writes."""
from pathlib import Path
import json,re

def execute(page,mode):
    def rig(file,tail=''):
        code=Path('../rig',file+'.js').read_text(encoding='utf8')
        return page.evaluate('async()=>{'+code+'\n'+tail+'\n}')
    if mode.startswith('clip-'):
        page.evaluate('window.CLIP={i:0,n:1,ms:18000}')
        while True:
            progress=rig('clip')
            print(mode,progress,flush=True)
            if progress['err']: raise RuntimeError(progress)
            if progress['at']>=progress['of']:break
        result=page.evaluate("""()=>({samples:CL.S.length,jobs:CL.J.length,
          tunnels:CL.S.filter(q=>q.id && LN[q.id]?.kd(q.s)===2).length,
          hits:[...CL.hits].map(([key,n])=>{
            const [i,m,h]=key.split('|'),q=CL.S[+i];
            return [q.k,q.id,q.n,Math.round(q.s),+q.x.toFixed(1),+q.z.toFixed(1),m,h,n,CL.deep?.has(+i)||false];
          })})""")
        Path('cache',mode+'.json').write_text(json.dumps(result))
        result['contacts']=len(result.pop('hits'))
    elif mode=='mission-check':
        result=[]
        for part in range(2):
            start=0
            while True:
                page.evaluate('([p,i])=>{window.PART=p;window.FROM=i}',[part,start])
                log=rig('devms')
                print(log[:90],flush=True)
                result.append(log)
                start+=14
                if start>=int(re.search(r'\((\d+)\)',log).group(1)):break
    elif mode=='jobs-check':
        result=json.loads(rig('jobbot','return await JB([...new Set([...Object.keys(JOB85),...Object.keys(SHIFTS)])]);'))
    elif mode=='interior-check':
        result=json.loads(rig('innsig'))
    elif mode=='final-check':
        result=rig('dgrun').splitlines()
    else:raise ValueError(mode)
    print(mode,str(result)[:300],flush=True)
    Path('evidence',mode+'.json').write_text(json.dumps(result,indent=2)+'\n')
