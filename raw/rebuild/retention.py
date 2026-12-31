"""Compare retained Chrome heap and WebGL resource counts at identical lap ends."""
import json
from pathlib import Path


def measure(page, mode):
    session = page.context.new_cdp_session(page)
    lap = Path('../rig/district-endurance.js').read_text()
    code = 'async renderLap=>{' + lap + '\n}'
    results = []
    for i in range(5):
        sample = page.evaluate(code, True)[0]
        session.send('HeapProfiler.collectGarbage')
        heap = session.send('Runtime.getHeapUsage')
        sample.update(heap=heap, renderer=page.evaluate('()=>({...W.r.info.memory})'))
        results.append(sample)
        print(mode, i, heap, sample['renderer'], flush=True)
    Path('evidence', mode + '.json').write_text(json.dumps(results, indent=2) + '\n')
